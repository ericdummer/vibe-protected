#!/usr/bin/env bash
# teardown-stage.sh — Destroy all stage Pulumi stacks in reverse deploy order.
#
# Usage:
#   ./infra/teardown-stage.sh           # destroys 'stage' (default)
#   ./infra/teardown-stage.sh prod      # destroys 'prod'
#
# ⚠️  WARNING: This permanently destroys all AWS resources for the stack,
#    including the database and all data in it. This cannot be undone.
#
# Destroy order (reverse of deploy):
#   1. www + app + backend  ← parallel (they are independent of each other)
#   2. events  (EventBridge bus, SQS queues, Lambdas, Mailpit — backend depends on this)
#   3. foundation (VPC, DB, Cognito, ALB, ECS cluster, container postgres) ← destroys the database

set -euo pipefail

STACK="${1:-stage}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

fmt_duration() {
  local secs=$1
  if (( secs < 60 )); then
    echo "${secs}s"
  else
    echo "$(( secs / 60 ))m $(( secs % 60 ))s"
  fi
}

step() {
  echo ""
  echo "════════════════════════════════════════════════════"
  echo "  $*"
  echo "════════════════════════════════════════════════════"
  _STEP_START=$(date +%s)
}

step_done() {
  local now
  now=$(date +%s)
  local step_secs=$(( now - _STEP_START ))
  local total_secs=$(( now - TEARDOWN_START ))
  echo ""
  echo "  ✓ done in $(fmt_duration "$step_secs")  |  elapsed $(fmt_duration "$total_secs")"
}

TEARDOWN_START=$(date +%s)

# ── Confirmation prompt ───────────────────────────────────────────────────────

echo ""
echo "  ██████████████████████████████████████████████████"
echo "  ██  TEARDOWN: $STACK stack"
echo "  ██"
echo "  ██  This will permanently destroy ALL AWS resources,"
echo "  ██  including the database and all data."
echo "  ██  This cannot be undone."
echo "  ██████████████████████████████████████████████████"
echo ""
read -r -p "  Type the stack name to confirm ('$STACK'): " CONFIRM

if [[ "$CONFIRM" != "$STACK" ]]; then
  echo "Aborted — input did not match '$STACK'."
  exit 1
fi

echo ""
echo "Proceeding with teardown of '$STACK'..."

# ── Parallel helper ───────────────────────────────────────────────────────────
# Runs `pulumi destroy` for one service stack in the background.
# Output is prefixed with [svc] so interleaved lines are identifiable.
# Exit code is saved to $LOG_DIR/<svc>.rc for later inspection.
# The function itself returns pulumi's exit code so `wait $pid` is meaningful.

LOG_DIR=$(mktemp -d)
# shellcheck disable=SC2064
trap 'rm -rf "$LOG_DIR"' EXIT

parallel_destroy() {
  local svc="$1"
  (
    set -eo pipefail
    cd "$SCRIPT_DIR/$svc"
    pulumi destroy --stack "$STACK" --yes 2>&1
  ) | awk -v p="[$svc] " '{ print p $0; fflush() }'
  local rc="${PIPESTATUS[0]}"
  echo "$rc" > "$LOG_DIR/$svc.rc"
  return "$rc"
}

# ── Step 1: Destroy service stacks in parallel ───────────────────────────────

step "[1/3] www + app + backend — parallel pulumi destroy --stack $STACK"

SVCS=(www app backend)
PIDS=()
for svc in "${SVCS[@]}"; do
  parallel_destroy "$svc" &
  PIDS+=($!)
done

# Wait for all three; failures are warnings (don't block events/foundation destroy).
WARN=()
for i in "${!PIDS[@]}"; do
  svc="${SVCS[$i]}"
  if ! wait "${PIDS[$i]}"; then
    echo "  ⚠  $svc destroy failed or stack not found — continuing."
    WARN+=("$svc")
  fi
done

step_done

# ── Step 2: Events — must come after backend (backend has a StackReference to events) ──

step "[2/3] events — pulumi destroy --stack $STACK"
(cd "$SCRIPT_DIR/events" && pulumi destroy --stack "$STACK" --yes) || {
  echo "  ⚠  events destroy failed or stack not found — continuing."
  WARN+=(events)
}
step_done

# ── Step 3: Foundation last — it owns the VPC, DB, and Cognito pool ──────────

step "[3/3] foundation — pulumi destroy --stack $STACK"
(cd "$SCRIPT_DIR/foundation" && pulumi destroy --stack "$STACK" --yes)
step_done

TOTAL=$(( $(date +%s) - TEARDOWN_START ))
echo ""
echo "════════════════════════════════════════════════════"
echo "  ✓  Teardown of '$STACK' complete in $(fmt_duration "$TOTAL")"
echo "════════════════════════════════════════════════════"

if (( ${#WARN[@]} > 0 )); then
  echo ""
  echo "  ⚠  These stacks had destroy errors (may have been already gone): ${WARN[*]}"
fi

echo ""
echo "  Stack state files are still in the Pulumi backend (S3)."
echo "  To remove them entirely:"
echo "    cd infra/foundation && pulumi stack rm $STACK --yes"
echo "    cd infra/events     && pulumi stack rm $STACK --yes"
echo "    cd infra/backend    && pulumi stack rm $STACK --yes"
echo "    cd infra/app        && pulumi stack rm $STACK --yes"
echo "    cd infra/www        && pulumi stack rm $STACK --yes"
