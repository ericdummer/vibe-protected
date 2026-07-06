#!/usr/bin/env bash
# deploy-stage.sh — Full stage deploy: all Pulumi stacks, migrations, and seeding.
#
# Usage:
#   ./infra/deploy-stage.sh                    # full deploy to 'stage'
#   ./infra/deploy-stage.sh prod               # full deploy to 'prod'
#   ./infra/deploy-stage.sh --skip-data        # all stacks, skip migrations + DB seeding
#   ./infra/deploy-stage.sh prod --skip-data   # prod, skip migrations + DB seeding
#   ./infra/deploy-stage.sh --frontend         # app + www only; auto-deploys foundation if it has changes
#   ./infra/deploy-stage.sh --backend          # backend only; auto-deploys foundation if it has changes
#   ./infra/deploy-stage.sh --foundation       # foundation only (lambda layer + pulumi up)
#
# Flags can be combined with a stack name:
#   ./infra/deploy-stage.sh prod --frontend
#   ./infra/deploy-stage.sh prod --backend
#
# Prerequisites:
#   DEV_SEED_PASSWORD must be set in your environment (or .env).
#   Must meet Cognito password policy: 8+ chars, uppercase, lowercase, number.
#
# Deploy order (full):
#   1. foundation  (VPC, DB, Cognito, ALB, ECS cluster)
#   2. Cognito user seeding  (creates demo-{persona}@dev.test users)
#   3. events  (EventBridge bus, SQS queues, Lambdas, Mailpit — backend depends on this)
#   4. backend + app + www  ← parallel
#   5. migrations  (Alembic via ECS Fargate task)         ← skipped with --skip-data
#   6. DB seeding  (links Cognito users → Postgres via ECS Fargate task)  ← skipped with --skip-data

set -euo pipefail

SKIP_DATA=false
FRONTEND_ONLY=false
BACKEND_ONLY=false
FOUNDATION_ONLY=false
STACK="stage"
for arg in "$@"; do
  case "$arg" in
    --skip-data)   SKIP_DATA=true ;;
    --app-only)    SKIP_DATA=true ;;  # legacy alias
    --frontend)    FRONTEND_ONLY=true ;;
    --backend)     BACKEND_ONLY=true ;;
    --foundation)  FOUNDATION_ONLY=true ;;
    *) STACK="$arg" ;;
  esac
done
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REGION="${AWS_REGION:-us-west-2}"

# Auto-source .env from the repo root so DEV_SEED_PASSWORD and other vars are
# available without having to export them manually before running this script.
if [[ -f "$ROOT_DIR/.env" ]]; then
  # shellcheck disable=SC1091
  set -o allexport
  source "$ROOT_DIR/.env"
  set +o allexport
fi

DEPLOY_START=$(date +%s)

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
  local total_secs=$(( now - DEPLOY_START ))
  echo ""
  echo "  ✓ done in $(fmt_duration "$step_secs")  |  elapsed $(fmt_duration "$total_secs")"
}

finish() {
  TOTAL=$(( $(date +%s) - DEPLOY_START ))
  echo ""
  echo "════════════════════════════════════════════════════"
  echo "  ✓  Deploy to '$STACK' complete in $(fmt_duration "$TOTAL")"
  echo "════════════════════════════════════════════════════"
}

# ── Parallel helper ───────────────────────────────────────────────────────────
# Runs `pulumi up` for one service stack in the background.
# Output is prefixed with [svc] so interleaved lines are identifiable.

LOG_DIR=$(mktemp -d)
# shellcheck disable=SC2064
trap 'rm -rf "$LOG_DIR"' EXIT

parallel_up() {
  local svc="$1"
  (
    set -eo pipefail
    cd "$SCRIPT_DIR/$svc"
    pulumi up --stack "$STACK" --yes 2>&1
  ) | awk -v p="[$svc] " '{ print p $0; fflush() }'
  local rc="${PIPESTATUS[0]}"
  echo "$rc" > "$LOG_DIR/$svc.rc"
  return "$rc"
}

wait_parallel() {
  local -n _svcs=$1
  local -n _pids=$2
  local failed=()
  for i in "${!_pids[@]}"; do
    local svc="${_svcs[$i]}"
    if ! wait "${_pids[$i]}"; then
      failed+=("$svc")
    fi
  done
  if (( ${#failed[@]} > 0 )); then
    echo ""
    echo "  ✗ Deploy FAILED for: ${failed[*]}"
    exit 1
  fi
}

# ── Shared helpers ────────────────────────────────────────────────────────────

# Polls Service Discovery until the postgres instance is registered and healthy.
# Exits the script with an error if it doesn't come up within the timeout.
wait_for_postgres() {
  local timeout=300
  local elapsed=0
  local interval=10

  echo ""
  echo "  Waiting for postgres to register in Service Discovery (timeout ${timeout}s)..."

  # Derive the SD namespace/service from the stack name — avoids hardcoding project name.
  local sd_ns_id
  sd_ns_id=$(AWS_REGION="$REGION" aws servicediscovery list-namespaces --output json \
    | python3 -c "
import sys, json
nss = json.load(sys.stdin)['Namespaces']
match = next((n['Id'] for n in nss if 'db.' in n['Name'] and '${STACK}' in n['Name']), '')
print(match)
" 2>/dev/null)

  if [[ -z "$sd_ns_id" ]]; then
    echo "  ✗ Could not find Service Discovery namespace for stack '${STACK}' — is foundation deployed?"
    exit 1
  fi

  local sd_svc_id
  sd_svc_id=$(AWS_REGION="$REGION" aws servicediscovery list-services \
    --filters "Name=NAMESPACE_ID,Values=$sd_ns_id" \
    --query "Services[?Name=='postgres'].Id" \
    --output text 2>/dev/null)

  if [[ -z "$sd_svc_id" ]]; then
    echo "  ✗ Could not find postgres Service Discovery service — is foundation deployed?"
    exit 1
  fi

  while true; do
    local count
    count=$(AWS_REGION="$REGION" aws servicediscovery list-instances \
      --service-id "$sd_svc_id" \
      --query "length(Instances)" --output text 2>/dev/null || echo "0")

    if [[ "$count" -gt "0" ]]; then
      echo "  ✓ Postgres registered in Service Discovery — allowing 5s for DNS propagation"
      sleep 5
      return 0
    fi

    if [[ "$elapsed" -ge "$timeout" ]]; then
      echo "  ✗ Timed out after ${timeout}s waiting for postgres Service Discovery registration"
      echo "    Check ECS service: aws ecs describe-services --cluster startup-${STACK}-cluster --services startup-${STACK}-postgres"
      exit 1
    fi

    echo "  ... not yet registered (${elapsed}/${timeout}s elapsed)"
    sleep "$interval"
    elapsed=$(( elapsed + interval ))
  done
}

build_lambda_layer() {
  echo ""
  echo "  Building Lambda dependency layer (linux/amd64 Docker build)..."
  rm -rf "$ROOT_DIR/infra/foundation/lambda-layer/python"
  mkdir -p "$ROOT_DIR/infra/foundation/lambda-layer/python"
  docker run --rm \
    --platform linux/amd64 \
    -v "$ROOT_DIR/infra/events/lambdas/requirements.txt:/requirements.txt:ro" \
    -v "$ROOT_DIR/infra/foundation/lambda-layer/python:/out" \
    python:3.12-slim \
    pip install -r /requirements.txt -t /out --quiet
  echo "  ✓ Lambda layer built"
}

# Checks if foundation has pending Pulumi changes and deploys it if so.
# Used by --frontend and --backend to self-heal when foundation is stale.
maybe_deploy_foundation() {
  echo ""
  echo "  Checking foundation for pending changes..."
  if (cd "$SCRIPT_DIR/foundation" && pulumi preview --stack "$STACK" --expect-no-changes --non-interactive > /dev/null 2>&1); then
    echo "  ✓ Foundation up to date — skipping"
  else
    echo "  Foundation has pending changes — deploying foundation first..."
    build_lambda_layer
    step "[auto] foundation — pulumi up --stack $STACK"
    (cd "$SCRIPT_DIR/foundation" && pulumi up --stack "$STACK" --yes)
    step_done
  fi
}

# ── --foundation fast path ────────────────────────────────────────────────────

if [[ "$FOUNDATION_ONLY" == "true" ]]; then
  build_lambda_layer
  step "[1/1] foundation — pulumi up --stack $STACK"
  (cd "$SCRIPT_DIR/foundation" && pulumi up --stack "$STACK" --yes)
  step_done
  finish
  exit 0
fi

# ── --frontend fast path ──────────────────────────────────────────────────────

if [[ "$FRONTEND_ONLY" == "true" ]]; then
  maybe_deploy_foundation
  step "[frontend] app + www — parallel pulumi up --stack $STACK"
  SVCS=(app www)
  PIDS=()
  for svc in "${SVCS[@]}"; do
    parallel_up "$svc" &
    PIDS+=($!)
  done
  wait_parallel SVCS PIDS
  step_done
  finish
  exit 0
fi

# ── --backend fast path ───────────────────────────────────────────────────────

if [[ "$BACKEND_ONLY" == "true" ]]; then
  maybe_deploy_foundation
  wait_for_postgres
  step "[backend] backend — pulumi up --stack $STACK"
  (cd "$SCRIPT_DIR/backend" && pulumi up --stack "$STACK" --yes)
  step_done
  finish
  exit 0
fi

# ── Full deploy ───────────────────────────────────────────────────────────────

# ── Pre-build: Lambda dependency layer ───────────────────────────────────────
# Must run before foundation so pulumi can hash the built directory.

build_lambda_layer

# ── Step 1: foundation ────────────────────────────────────────────────────────

step "[1/6] foundation — pulumi up --stack $STACK"
# Deploys: VPC, DB, Cognito, ALB, ECS cluster, Service Connect namespace
(cd "$SCRIPT_DIR/foundation" && pulumi up --stack "$STACK" --yes)
step_done

# ── Step 2: Cognito user seeding ──────────────────────────────────────────────

step "[2/6] Cognito user seeding — demo-{persona}@dev.test"
if [[ -z "${DEV_SEED_PASSWORD:-}" ]]; then
  echo "ERROR: DEV_SEED_PASSWORD is not set."
  echo "  Add it to your .env and re-run, or export it before running this script."
  echo "  Password must satisfy Cognito policy: 8+ chars, uppercase, lowercase, digit."
  exit 1
fi

COGNITO_USER_POOL_ID=$(
  pulumi -C "$SCRIPT_DIR/foundation" stack output cognitoUserPoolId --stack "$STACK"
)
echo "  Cognito pool: $COGNITO_USER_POOL_ID"

COGNITO_USER_POOL_ID="$COGNITO_USER_POOL_ID" \
DEVELOPER_NAME="${DEVELOPER_NAME:-demo}" \
DEV_SEED_PASSWORD="$DEV_SEED_PASSWORD" \
AWS_REGION="$REGION" \
  bash "$ROOT_DIR/backend/scripts/seed-dev-users.sh"
step_done

# ── Step 3: events stack ──────────────────────────────────────────────────────

step "[3/6] events — pulumi up --stack $STACK"
# Deploys: EventBridge bus, SQS queues, Lambda notifiers, Mailpit ECS + NLB
(cd "$SCRIPT_DIR/events" && pulumi up --stack "$STACK" --yes)
step_done

# ── Steps 4: backend + app + www in parallel ──────────────────────────────────

step "[4/6] backend + app + www — parallel pulumi up --stack $STACK"
# backend: FastAPI ECS service (registers as 'api' in Service Connect namespace)
# app:     app.dummer.us Next.js (client in Service Connect namespace, API_URL=http://api:8000)
# www:     Next.js marketing site

SVCS=(backend app www)
PIDS=()
for svc in "${SVCS[@]}"; do
  parallel_up "$svc" &
  PIDS+=($!)
done
wait_parallel SVCS PIDS
step_done

# ── Step 5: database migrations ───────────────────────────────────────────────

if [[ "$SKIP_DATA" == "true" ]]; then
  echo ""
  echo "  ⚡ --skip-data: skipping migrations and DB seeding"
else
  wait_for_postgres
  step "[5/6] database migrations"
  bash "$ROOT_DIR/backend/scripts/run-migration.sh" "$STACK"
  step_done

  # ── Step 6: database seeding ────────────────────────────────────────────────

  step "[6/6] database seeding (persona users → Postgres)"
  bash "$ROOT_DIR/backend/scripts/run-seed.sh" "$STACK"
  step_done
fi

finish
echo ""
echo "Stage login credentials:"
echo "  demo-admin@dev.test     → /app/items"
echo "  Password: (DEV_SEED_PASSWORD)"
echo ""
echo "If URLs don't resolve immediately, flush your local DNS cache:"
echo "  macOS:   sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder"
echo "  Linux:   sudo systemd-resolve --flush-caches"
echo "  Chrome:  chrome://net-internals/#dns  → Clear host cache"
