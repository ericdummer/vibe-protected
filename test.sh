#!/usr/bin/env bash
# Run all test suites: frontend unit → backend pytest → Playwright E2E.
# Collects failures and prints a summary at the end rather than stopping early.
set -uo pipefail

cd "$(dirname "$0")"

# Load root .env — strip \r so Windows line endings don't corrupt variable values
if [[ -f .env ]]; then
  set -a; source <(sed 's/\r//' .env); set +a
fi
# Load test config — committed, static, safe to share. Overrides nothing from .env.
if [[ -f .env.test ]]; then
  set -a; source <(sed 's/\r//' .env.test); set +a
fi

PASS=0
FAIL=0
RESULTS=()

section() { echo; echo "==> $*"; }
record() {
  local label=$1 code=$2
  if [[ $code -eq 0 ]]; then
    RESULTS+=("  PASS  $label")
    (( PASS++ )) || true
  else
    RESULTS+=("  FAIL  $label")
    (( FAIL++ )) || true
  fi
}

# ── 1. Frontend unit tests ─────────────────────────────────────────────────
section "Frontend unit tests (pnpm test)..."
(cd frontend && pnpm test 2>&1)
record "Frontend unit tests" $?

# ── 2. Docker check ────────────────────────────────────────────────────────
section "Checking Docker services..."
docker_ready=false
for i in $(seq 1 30); do
  if docker info > /dev/null 2>&1; then
    docker_ready=true
    break
  fi
  echo "  Docker engine not ready yet, waiting... ($i/30)"
  sleep 2
done

if [[ "$docker_ready" != "true" ]]; then
  echo "  'docker info' failed. Actual error:"
  docker info 2>&1 | sed 's/^/    /'
  echo "  If Docker Desktop is running, try opening a fresh Git Bash terminal and re-running."
  exit 1
fi

if ! docker compose ps --services --filter status=running 2>/dev/null | grep -q "^api$"; then
  echo "  API container not running — starting db and api..."
  docker compose up -d --build db api
  section "Waiting for API to be ready..."
  for i in $(seq 1 30); do
    if curl -sf http://localhost:8000/api/v1/info &>/dev/null; then
      echo "  API ready."
      break
    fi
    echo "  Waiting... ($i/30)"
    sleep 5
  done
  curl -sf http://localhost:8000/api/v1/info &>/dev/null || {
    echo "API did not become ready in time."
    exit 1
  }
else
  echo "  API is already running."
fi

# ── 3. Backend pytest ──────────────────────────────────────────────────────
section "Backend pytest..."
docker compose run --rm api pytest tests/ -v --tb=short 2>&1
record "Backend pytest" $?

# ── 4. Playwright E2E ──────────────────────────────────────────────────────
section "Playwright E2E..."

# Guard: NEXTAUTH_TEST_BYPASS must be true and secret must be set
if [[ "${NEXTAUTH_TEST_BYPASS:-false}" != "true" ]]; then
  echo "  NEXTAUTH_TEST_BYPASS is not 'true' in .env — skipping E2E."
  echo "  Set NEXTAUTH_TEST_BYPASS=true and NEXTAUTH_BYPASS_SECRET=\$(openssl rand -hex 32) in .env to enable."
  record "Playwright E2E" 1
else
  if [[ -z "${NEXTAUTH_BYPASS_SECRET:-}" ]]; then
    echo "  NEXTAUTH_BYPASS_SECRET is not set in .env — skipping E2E."
    echo "  Run: echo \"NEXTAUTH_BYPASS_SECRET=\$(openssl rand -hex 32)\" >> .env"
    record "Playwright E2E" 1
  else
    section "Running migrations..."
    docker compose run --rm api alembic upgrade head 2>&1

    section "Seeding E2E users..."
    docker compose run --rm api python -m tests.seeds.seed_e2e_users 2>&1

    section "Restarting API with E2E bypass vars..."
    docker compose up -d --force-recreate api 2>&1
    for i in $(seq 1 20); do
      if curl -sf http://localhost:8000/api/v1/info &>/dev/null; then
        echo "  API ready."
        break
      fi
      echo "  Waiting... ($i/20)"
      sleep 2
    done
    curl -sf http://localhost:8000/api/v1/info &>/dev/null || {
      echo "API did not come back after restart."
      record "Playwright E2E" 1
    }

    section "Clearing port 3001 for a fresh Next.js start..."
    # Kill any existing dev server so Playwright starts Next.js with NEXTAUTH_TEST_BYPASS in its env.
    if command -v lsof &>/dev/null; then
      # Mac / Linux
      lsof -ti:3001 | xargs kill 2>/dev/null || true
    else
      # Windows Git Bash — find PID via netstat, kill via taskkill.
      # MSYS_NO_PATHCONV=1 prevents Git Bash from converting /PID to a Windows path.
      port_pid=$(netstat -ano 2>/dev/null | grep "LISTENING" | grep -E "[:.]3001\b" | awk '{print $NF}' | head -1)
      if [[ -n "$port_pid" && "$port_pid" =~ ^[0-9]+$ ]]; then
        echo "  Stopping PID $port_pid on port 3001..."
        MSYS_NO_PATHCONV=1 taskkill /PID "$port_pid" /F &>/dev/null || true
      fi
    fi
    # Wait until port 3001 is fully released so reuseExistingServer doesn't pick up
    # the old server (which lacks NEXTAUTH_TEST_BYPASS=true in its env).
    for i in $(seq 1 15); do
      if ! curl -sf --connect-timeout 1 http://localhost:3001 &>/dev/null; then
        break
      fi
      echo "  Waiting for port 3001 to clear... ($i/15)"
      sleep 1
    done

    section "Running Playwright tests..."
    (
      cd frontend/apps/app
      # Install browser if missing (no-op if already installed).
      # --with-deps installs Linux system packages; skip on Mac/Windows.
      if [[ "$(uname -s)" == "Linux" ]]; then
        pnpm exec playwright install chromium --with-deps &>/dev/null
      else
        pnpm exec playwright install chromium &>/dev/null
      fi
      pnpm exec playwright test --grep-invert @cognito 2>&1
    )
    record "Playwright E2E" $?
  fi
fi

# ── Summary ────────────────────────────────────────────────────────────────
echo
echo "══════════════════════════════════════════"
echo "  Test Results"
echo "══════════════════════════════════════════"
for r in "${RESULTS[@]}"; do echo "$r"; done
echo "──────────────────────────────────────────"
echo "  $PASS passed, $FAIL failed"
echo "══════════════════════════════════════════"
echo

[[ $FAIL -eq 0 ]]
