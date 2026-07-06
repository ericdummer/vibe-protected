#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   ./run-migrations-and-seeds.sh [stack]
#
# To also create/update Cognito dev users, set these env vars:
#   DEVELOPER_NAME=eric DEV_SEED_PASSWORD=MyPass1! ./run-migrations-and-seeds.sh stage
#
# Order:
#   1. Alembic migration (ECS task)
#   2. Cognito user creation (local AWS CLI) — only if DEVELOPER_NAME + DEV_SEED_PASSWORD are set
#   3. DB seed ECS task (syncs Cognito subs → DB rows)

STACK="${1:-stage}"

echo "==> Fetching stack outputs for stack: $STACK"
CLUSTER=$(pulumi stack output ecsClusterName --stack "$STACK")
MIGRATE_TASK=$(pulumi stack output migrationTaskDefinitionFamily --stack "$STACK")
SEED_TASK=$(pulumi stack output seedTaskDefinitionFamily --stack "$STACK")
PRIVATE_SUBNETS=$(pulumi stack output --json privateSubnetIds --stack "$STACK" | jq -r 'join(",")')
TASK_SG=$(pulumi stack output ecsTasksSecurityGroupId --stack "$STACK")
COGNITO_USER_POOL_ID=$(pulumi stack output cognitoUserPoolId --stack "$STACK")

NETWORK_CONFIG="awsvpcConfiguration={subnets=[$PRIVATE_SUBNETS],securityGroups=[$TASK_SG],assignPublicIp=DISABLED}"

# ── Migration ─────────────────────────────────────────────────────────────────

echo ""
echo "==> Running Alembic migration..."
MIGRATION_ARN=$(aws ecs run-task \
  --cluster "$CLUSTER" \
  --task-definition "$MIGRATE_TASK" \
  --launch-type FARGATE \
  --network-configuration "$NETWORK_CONFIG" \
  --query 'tasks[0].taskArn' --output text)

echo "    Task ARN: $MIGRATION_ARN"
echo "    Waiting for migration to complete..."
aws ecs wait tasks-stopped --cluster "$CLUSTER" --tasks "$MIGRATION_ARN"

MIGRATION_EXIT=$(aws ecs describe-tasks \
  --cluster "$CLUSTER" --tasks "$MIGRATION_ARN" \
  --query 'tasks[0].containers[0].exitCode' --output text)

if [[ "$MIGRATION_EXIT" != "0" ]]; then
  echo "ERROR: Migration failed (exit code: $MIGRATION_EXIT). Check CloudWatch logs (prefix: migrate)."
  exit 1
fi
echo "    Migration succeeded (exit code: 0)"

# ── Cognito users (local) ─────────────────────────────────────────────────────

if [[ -z "${DEVELOPER_NAME:-}" || -z "${DEV_SEED_PASSWORD:-}" ]]; then
  echo ""
  echo "==> Skipping Cognito user creation (set DEVELOPER_NAME and DEV_SEED_PASSWORD to enable)."
else
  echo ""
  echo "==> Creating Cognito dev users for: $DEVELOPER_NAME"
  COGNITO_USER_POOL_ID="$COGNITO_USER_POOL_ID" \
  DEVELOPER_NAME="$DEVELOPER_NAME" \
  DEV_SEED_PASSWORD="$DEV_SEED_PASSWORD" \
    "$(dirname "$0")/../../backend/scripts/seed-dev-users.sh"
fi

# ── DB seed (ECS task) ────────────────────────────────────────────────────────

if [[ -z "$SEED_TASK" || "$SEED_TASK" == "undefined" || "$SEED_TASK" == "None" ]]; then
  echo ""
  echo "==> Seeding not enabled for stack '$STACK', skipping."
  exit 0
fi

echo ""
echo "==> Running DB seed task..."
SEED_ARN=$(aws ecs run-task \
  --cluster "$CLUSTER" \
  --task-definition "$SEED_TASK" \
  --launch-type FARGATE \
  --network-configuration "$NETWORK_CONFIG" \
  --query 'tasks[0].taskArn' --output text)

echo "    Task ARN: $SEED_ARN"
echo "    Waiting for seed to complete..."
aws ecs wait tasks-stopped --cluster "$CLUSTER" --tasks "$SEED_ARN"

SEED_EXIT=$(aws ecs describe-tasks \
  --cluster "$CLUSTER" --tasks "$SEED_ARN" \
  --query 'tasks[0].containers[0].exitCode' --output text)

if [[ "$SEED_EXIT" != "0" ]]; then
  echo "ERROR: Seed failed (exit code: $SEED_EXIT). Check CloudWatch logs (prefix: seed)."
  exit 1
fi
echo "    Seed succeeded (exit code: 0)"

echo ""
echo "==> Done."
echo "    Login with: ${DEVELOPER_NAME:-<your-name>}-admin@dev.test"
