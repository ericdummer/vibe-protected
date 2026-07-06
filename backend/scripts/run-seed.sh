#!/usr/bin/env bash
set -euo pipefail

STACK="${1:-stage}"
REGION="us-west-2"
PULUMI_DIR="$(cd "$(dirname "$0")/../../infra/backend" && pwd)"

echo "==> Fetching Pulumi stack outputs for: $STACK"
CLUSTER=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" ecsClusterName)
TASK_FAMILY=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" seedTaskDefinitionFamily 2>/dev/null || true)
LOG_GROUP=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" ecsLogGroupName)
SUBNETS=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" --json privateSubnetIds | jq -r 'join(",")')
SG=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" ecsTasksSecurityGroupId)

if [[ -z "$TASK_FAMILY" || "$TASK_FAMILY" == "undefined" ]]; then
  echo "ERROR: seeding is not enabled for the '$STACK' stack (allowSeeding is not set)."
  exit 1
fi

echo "  Cluster:    $CLUSTER"
echo "  Task:       $TASK_FAMILY"
echo "  Log group:  $LOG_GROUP"

echo ""
echo "==> Starting seed task..."
TASK_ARN=$(aws ecs run-task \
  --region "$REGION" \
  --cluster "$CLUSTER" \
  --task-definition "$TASK_FAMILY" \
  --launch-type FARGATE \
  --network-configuration \
    "awsvpcConfiguration={subnets=[$SUBNETS],securityGroups=[$SG],assignPublicIp=DISABLED}" \
  --query 'tasks[0].taskArn' --output text)

TASK_ID="${TASK_ARN##*/}"
LOG_STREAM="seed/seed/${TASK_ID}"
echo "  Task ARN: $TASK_ARN"

TAIL_PID=""
trap 'kill "$TAIL_PID" 2>/dev/null || true; exit 130' INT TERM

echo ""
LAST_STATUS=""
while true; do
  STATUS=$(aws ecs describe-tasks \
    --region "$REGION" \
    --cluster "$CLUSTER" \
    --tasks "$TASK_ARN" \
    --query 'tasks[0].lastStatus' --output text)

  if [[ "$STATUS" != "$LAST_STATUS" ]]; then
    echo "  $(date +%H:%M:%S)  $STATUS"
    LAST_STATUS="$STATUS"
  fi

  if [[ -z "$TAIL_PID" && "$STATUS" != "None" ]]; then
    echo ""
    echo "==> Tailing logs (stream will appear once container starts)..."
    echo "------------------------------------------------------------"
    aws logs tail "$LOG_GROUP" \
      --region "$REGION" \
      --log-stream-names "$LOG_STREAM" \
      --follow \
      --format short &
    TAIL_PID=$!
  fi

  [[ "$STATUS" == "STOPPED" ]] && break
  sleep 3
done

sleep 3
kill "$TAIL_PID" 2>/dev/null || true

echo ""
echo "------------------------------------------------------------"
CODE=$(aws ecs describe-tasks \
  --region "$REGION" \
  --cluster "$CLUSTER" --tasks "$TASK_ARN" \
  --query 'tasks[0].containers[0].exitCode' --output text)

echo "Seed exit code: $CODE"
if [[ "$CODE" != "0" ]]; then
  echo "ERROR: seed failed — check CloudWatch logs:"
  echo "  aws logs tail $LOG_GROUP --log-stream-names $LOG_STREAM --region $REGION"
  exit 1
fi

echo "Seed succeeded."
