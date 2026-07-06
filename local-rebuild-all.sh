#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

# Load .env so DEVELOPER_NAME and DEV_SEED_PASSWORD don't need to be passed on the command line
if [[ -f .env ]]; then
  set -a; source .env; set +a
fi

echo "==> Tearing down (including volumes)..."
docker compose down -v

echo ""
echo "==> Clearing Next.js build caches..."
rm -rf frontend/apps/www/.next frontend/apps/app/.next
echo "    Done."

echo ""
echo "==> Building and starting services..."
docker compose up --build -d

echo ""
echo "==> Waiting for database to be healthy..."
until docker compose exec -T db pg_isready -q 2>/dev/null; do
  sleep 2
done
echo "    Database ready."

echo ""
echo "==> Running migrations..."
docker compose run --rm api alembic upgrade head

echo ""
echo "==> Seeding demo users..."
docker compose run --rm api python -m app.seeds.seed_users

echo ""
echo "==> Seeding local-dev auth users (email-only login at /login, no Cognito required)..."
docker compose run --rm api python -m tests.seeds.seed_e2e_users
docker compose run --rm api python -m tests.seeds.seed_local_dev_user pm@local.test --persona pm
docker compose run --rm api python -m tests.seeds.seed_local_dev_user resident@local.test --persona resident
docker compose run --rm api python -m tests.seeds.seed_local_dev_user owner@local.test --persona owner
docker compose run --rm api python -m tests.seeds.seed_local_dev_user vendor@local.test --persona vendor
docker compose run --rm api python -m tests.seeds.seed_local_dev_user internal@local.test --persona internal

# Cognito user seeding disabled — /login is now the local-dev email flow,
# Cognito is not used locally. Re-enable if testing against a live Cognito pool.
# if [[ -n "${DEVELOPER_NAME:-}" && -n "${DEV_SEED_PASSWORD:-}" ]]; then
#   echo ""
#   echo "==> Seeding Cognito + auth users for developer: ${DEVELOPER_NAME}..."
#   docker compose run --rm \
#     -e DEVELOPER_NAME="${DEVELOPER_NAME}" \
#     -e DEV_SEED_PASSWORD="${DEV_SEED_PASSWORD}" \
#     api python -m tests.seeds.seed_auth_users
# else
#   echo ""
#   echo "    Skipping auth user seed (set DEVELOPER_NAME=<your-name> and DEV_SEED_PASSWORD=<password> to include)."
# fi

echo ""
echo "==> Done! Local stack is up."
echo "    www:      http://localhost:${WWW_PORT:-3000}"
echo "    app:      http://localhost:${APP_PORT:-3001}"
echo "    API:      http://localhost:${WEB_PORT:-8000}"
echo "    Logs:     docker compose logs -f"
