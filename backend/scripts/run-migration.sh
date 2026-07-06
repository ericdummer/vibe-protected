#!/usr/bin/env bash
set -euo pipefail

STACK="${1:-stage}"
REGION="us-west-2"
PULUMI_DIR="$(cd "$(dirname "$0")/../../infra/backend" && pwd)"

echo "==> Fetching Pulumi stack outputs for: $STACK"
CLUSTER=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" ecsClusterName)
TASK_FAMILY=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" migrationTaskDefinitionFamily)
LOG_GROUP=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" ecsLogGroupName)
SUBNETS=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" --json privateSubnetIds | jq -r 'join(",")')
SG=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" ecsTasksSecurityGroupId)

echo "  Cluster:    $CLUSTER"
echo "  Task:       $TASK_FAMILY"
echo "  Log group:  $LOG_GROUP"

echo ""
echo "==> Starting migration task..."
TASK_ARN=$(aws ecs run-task \
  --region "$REGION" \
  --cluster "$CLUSTER" \
  --task-definition "$TASK_FAMILY" \
  --launch-type FARGATE \
  --network-configuration \
    "awsvpcConfiguration={subnets=[$SUBNETS],securityGroups=[$SG],assignPublicIp=DISABLED}" \
  --query 'tasks[0].taskArn' --output text)

TASK_ID="${TASK_ARN##*/}"
LOG_STREAM="migrate/migrate/${TASK_ID}"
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

TASK_DETAIL=$(aws ecs describe-tasks \
  --region "$REGION" \
  --cluster "$CLUSTER" --tasks "$TASK_ARN" \
  --output json)

CODE=$(echo "$TASK_DETAIL" | python3 -c "
import sys, json
t = json.load(sys.stdin)['tasks'][0]
containers = t.get('containers', [])
if not containers:
    print('NO_CONTAINERS')
else:
    code = containers[0].get('exitCode')
    print(code if code is not None else 'NO_EXIT_CODE')
")

STOP_REASON=$(echo "$TASK_DETAIL" | python3 -c "
import sys, json
t = json.load(sys.stdin)['tasks'][0]
print(t.get('stoppedReason', ''))
" 2>/dev/null || echo "")

echo "Migration exit code: $CODE"
[[ -n "$STOP_REASON" ]] && echo "Stop reason: $STOP_REASON"

if [[ "$CODE" != "0" ]]; then
  echo ""
  echo "ERROR: migration failed (exit code: $CODE) — check CloudWatch logs:"
  echo "  aws logs tail $LOG_GROUP --log-stream-names $LOG_STREAM --region $REGION"
  exit 1
fi

echo "Migration succeeded."
