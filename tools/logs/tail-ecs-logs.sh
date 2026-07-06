#!/usr/bin/env bash
# tail-ecs-logs.sh — list all ECS tasks in a cluster and tail their CloudWatch logs
#
# Usage:
#   bash tools/logs/tail-ecs-logs.sh [stack]
#   bash tools/logs/tail-ecs-logs.sh stage        # default
#
# Discovers cluster, services, tasks, log groups, and stream prefixes entirely
# from AWS — no Pulumi dependency.

set -euo pipefail

STACK="${1:-stage}"
REGION="us-west-2"
CLUSTER="startup-${STACK}-cluster"

echo "Cluster: $CLUSTER"
echo ""

# ── 1. Collect tasks from every service (running first, then stopped) ─────────

declare -a ALL_ARNS=()
declare -A TASK_SERVICE=()   # taskArn → service short name

SERVICE_ARNS=$(aws ecs list-services \
  --cluster "$CLUSTER" \
  --region "$REGION" \
  --query 'serviceArns' \
  --output json)

# Parse service ARNs with python3 (same pattern as original script)
SERVICES=()
while IFS= read -r s; do SERVICES+=("$s"); done < \
  <(echo "$SERVICE_ARNS" | python3 -c "import json,sys; [print(a) for a in json.load(sys.stdin)]")

for SVC_ARN in "${SERVICES[@]}"; do
  SVC_NAME="${SVC_ARN##*/}"
  ARNS=$(aws ecs list-tasks \
    --cluster "$CLUSTER" \
    --service-name "$SVC_NAME" \
    --region "$REGION" \
    --query 'taskArns' \
    --output json)
  while IFS= read -r arn; do
    ALL_ARNS+=("$arn")
    TASK_SERVICE["$arn"]="$SVC_NAME"
  done < <(echo "$ARNS" | python3 -c "import json,sys; [print(a) for a in json.load(sys.stdin)]")
done

# Fall back to recently stopped tasks if nothing is running
if [[ ${#ALL_ARNS[@]} -eq 0 ]]; then
  echo "No running tasks found. Checking recently stopped tasks..."
  ARNS=$(aws ecs list-tasks \
    --cluster "$CLUSTER" \
    --region "$REGION" \
    --desired-status STOPPED \
    --query 'taskArns[:10]' \
    --output json)
  while IFS= read -r arn; do
    ALL_ARNS+=("$arn")
    TASK_SERVICE["$arn"]="(stopped)"
  done < <(echo "$ARNS" | python3 -c "import json,sys; [print(a) for a in json.load(sys.stdin)]")
fi

if [[ ${#ALL_ARNS[@]} -eq 0 ]]; then
  echo "No tasks found in cluster $CLUSTER."
  exit 1
fi

# ── 2. Describe all tasks in one batch call ───────────────────────────────────

TASK_JSON=$(aws ecs describe-tasks \
  --cluster "$CLUSTER" \
  --region "$REGION" \
  --tasks "${ALL_ARNS[@]}" \
  --output json)

# ── 3. Print menu ─────────────────────────────────────────────────────────────

echo "Available tasks:"
for i in "${!ALL_ARNS[@]}"; do
  ARN="${ALL_ARNS[$i]}"
  TASK_ID="${ARN##*/}"
  SVC="${TASK_SERVICE[$ARN]:-unknown}"

  read -r STATUS TASK_DEF_ARN < <(echo "$TASK_JSON" | python3 -c "
import json, sys
data = json.load(sys.stdin)
task = next((t for t in data['tasks'] if t['taskArn'] == '${ARN}'), None)
if task:
    print(task.get('lastStatus','?'), task.get('taskDefinitionArn','?'))
else:
    print('?', '?')
")
  TASK_DEF="${TASK_DEF_ARN##*/}"
  printf "  [%d] %-40s  %-10s  %s\n" "$i" "$SVC" "$STATUS" "$TASK_DEF"
done

echo ""
if [[ ${#ALL_ARNS[@]} -eq 1 ]]; then
  CHOICE=0
  echo "Auto-selecting the only task [0]."
else
  read -rp "Select task [0-$((${#ALL_ARNS[@]}-1))]: " CHOICE
fi

SELECTED="${ALL_ARNS[$CHOICE]}"
TASK_ID="${SELECTED##*/}"

# ── 4. Resolve log group + stream prefix from the task definition ─────────────

TASK_DEF_ARN=$(echo "$TASK_JSON" | python3 -c "
import json, sys
data = json.load(sys.stdin)
task = next((t for t in data['tasks'] if t['taskArn'] == '${SELECTED}'), None)
print(task['taskDefinitionArn'] if task else '')
")

CONTAINER_INFO=$(aws ecs describe-task-definition \
  --task-definition "$TASK_DEF_ARN" \
  --region "$REGION" \
  --query 'taskDefinition.containerDefinitions[0].{logGroup: logConfiguration.options."awslogs-group", streamPrefix: logConfiguration.options."awslogs-stream-prefix", containerName: name}' \
  --output json)

LOG_GROUP=$(echo "$CONTAINER_INFO"    | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('logGroup') or '')")
STREAM_PREFIX=$(echo "$CONTAINER_INFO" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('streamPrefix') or '')")
CONTAINER_NAME=$(echo "$CONTAINER_INFO" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('containerName') or '')")

if [[ -z "$LOG_GROUP" ]]; then
  echo "No CloudWatch log config found for this task definition."
  exit 1
fi

# Stream name format: {streamPrefix}/{containerName}/{taskId}
STREAM_PREFIX_FULL="${STREAM_PREFIX}/${CONTAINER_NAME}/${TASK_ID}"

echo ""
echo "Log group:  $LOG_GROUP"
echo "Stream:     $STREAM_PREFIX_FULL"
echo "------------------------------------------------------------"

# ── 5. Wait for stream to exist, then tail ────────────────────────────────────

find_stream() {
  aws logs describe-log-streams \
    --region "$REGION" \
    --log-group-name "$LOG_GROUP" \
    --log-stream-name-prefix "$STREAM_PREFIX_FULL" \
    --query 'logStreams[0].logStreamName' \
    --output text 2>/dev/null || true
}

tail_stream() {
  aws logs tail "$LOG_GROUP" \
    --region "$REGION" \
    --log-stream-name-prefix "$STREAM_PREFIX_FULL" \
    --follow \
    --format short
}

# Poll for the stream to appear (container may still be starting)
STREAM=""
for _ in $(seq 1 20); do
  STREAM=$(find_stream)
  if [[ -n "$STREAM" && "$STREAM" != "None" ]]; then
    break
  fi
  echo "  Waiting for log stream..."
  sleep 3
done

if [[ -z "$STREAM" || "$STREAM" == "None" ]]; then
  echo "Log stream not found after waiting. Task may not have started yet."
  exit 1
fi

trap 'echo ""; exit 130' INT TERM
tail_stream
