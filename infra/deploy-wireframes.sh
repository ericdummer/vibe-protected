#!/usr/bin/env bash
# deploy-wireframes.sh — Build and deploy the wireframes Next.js app to Cloudflare Pages.
#
# Idempotent: safe to run multiple times. Creates the Pages project and DNS record
# on first run; subsequent runs just build and redeploy.
#
# Usage:
#   ./infra/deploy-wireframes.sh
#
# Prerequisites:
#   CLOUDFLARE_API_TOKEN  — token with Cloudflare Pages:Edit and DNS:Edit permissions
#   CLOUDFLARE_ACCOUNT_ID — Cloudflare account ID
#   CLOUDFLARE_ZONE_ID    — Zone ID for your domain

set -euo pipefail

# ── Config ────────────────────────────────────────────────────────────────────

PROJECT_NAME="wireframes"
CUSTOM_DOMAIN="${WIREFRAMES_DOMAIN:-wireframes.example.com}"
PAGES_SUBDOMAIN="${WIREFRAMES_PAGES_SUBDOMAIN:-wireframes.pages.dev}"
FRONTEND_DIR="$(cd "$(dirname "$0")/../frontend" && pwd)"
OUT_DIR="$FRONTEND_DIR/apps/wireframes/out"
PRODUCTION_BRANCH="main"

: "${CLOUDFLARE_API_TOKEN:?CLOUDFLARE_API_TOKEN must be set}"
: "${CLOUDFLARE_ACCOUNT_ID:?CLOUDFLARE_ACCOUNT_ID must be set}"
: "${CLOUDFLARE_ZONE_ID:?CLOUDFLARE_ZONE_ID must be set}"

CF_API="https://api.cloudflare.com/client/v4"
AUTH_HEADER="Authorization: Bearer $CLOUDFLARE_API_TOKEN"

# ── Helpers ───────────────────────────────────────────────────────────────────

cf_get() {
  local endpoint="$1"
  local tmpfile; tmpfile=$(mktemp)
  local http_code
  http_code=$(curl -s -o "$tmpfile" -w "%{http_code}" -X GET "$CF_API$endpoint" \
    -H "$AUTH_HEADER" -H "Content-Type: application/json")
  local body; body=$(cat "$tmpfile"); rm -f "$tmpfile"
  if [[ "$http_code" -lt 200 || "$http_code" -ge 300 ]]; then
    echo "✗ CF API GET $endpoint → HTTP $http_code" >&2
    echo "  $body" >&2
    return 1
  fi
  local success
  success=$(echo "$body" | python3 -c \
    "import sys,json; d=json.load(sys.stdin); print(str(d.get('success',True)).lower())" 2>/dev/null)
  if [[ "$success" = "false" ]]; then
    local errors
    errors=$(echo "$body" | python3 -c \
      "import sys,json; d=json.load(sys.stdin); print(d.get('errors',''))" 2>/dev/null)
    echo "✗ CF API GET $endpoint → success=false: $errors" >&2
    echo "  $body" >&2
    return 1
  fi
  echo "$body"
}

cf_post() {
  local endpoint="$1"
  local payload="$2"
  local tmpfile; tmpfile=$(mktemp)
  local http_code
  http_code=$(curl -s -o "$tmpfile" -w "%{http_code}" -X POST "$CF_API$endpoint" \
    -H "$AUTH_HEADER" -H "Content-Type: application/json" -d "$payload")
  local body; body=$(cat "$tmpfile"); rm -f "$tmpfile"
  if [[ "$http_code" -lt 200 || "$http_code" -ge 300 ]]; then
    echo "✗ CF API POST $endpoint → HTTP $http_code" >&2
    echo "  Payload: $payload" >&2
    echo "  Response: $body" >&2
    return 1
  fi
  local success
  success=$(echo "$body" | python3 -c \
    "import sys,json; d=json.load(sys.stdin); print(str(d.get('success',True)).lower())" 2>/dev/null)
  if [[ "$success" = "false" ]]; then
    local errors
    errors=$(echo "$body" | python3 -c \
      "import sys,json; d=json.load(sys.stdin); print(d.get('errors',''))" 2>/dev/null)
    echo "✗ CF API POST $endpoint → success=false: $errors" >&2
    echo "  Payload: $payload" >&2
    echo "  Response: $body" >&2
    return 1
  fi
  echo "$body"
}

# ── Step 1: Build ─────────────────────────────────────────────────────────────

echo "▶ Installing dependencies..."
cd "$FRONTEND_DIR"
pnpm install --no-frozen-lockfile
echo "✓ Dependencies installed"

echo "▶ Building wireframes static export..."
pnpm --filter @frontend/wireframes build
echo "✓ Build complete → $OUT_DIR"

# ── Step 2: Ensure Pages project exists ───────────────────────────────────────

echo "▶ Checking Cloudflare Pages project '$PROJECT_NAME'..."
project_response=$(curl -s -o /dev/null -w "%{http_code}" \
  -H "$AUTH_HEADER" \
  "$CF_API/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/$PROJECT_NAME")

if [ "$project_response" = "200" ]; then
  echo "✓ Pages project '$PROJECT_NAME' already exists"
else
  echo "  Creating Pages project '$PROJECT_NAME'..."
  CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN" \
  CLOUDFLARE_ACCOUNT_ID="$CLOUDFLARE_ACCOUNT_ID" \
    npx wrangler pages project create "$PROJECT_NAME" --production-branch "$PRODUCTION_BRANCH"
  echo "✓ Pages project created"
fi

# ── Step 3: Deploy ────────────────────────────────────────────────────────────

echo "▶ Deploying to Cloudflare Pages..."
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN" \
CLOUDFLARE_ACCOUNT_ID="$CLOUDFLARE_ACCOUNT_ID" \
  npx wrangler pages deploy "$OUT_DIR" \
    --project-name "$PROJECT_NAME" \
    --branch "$PRODUCTION_BRANCH" \
    --commit-dirty=true
echo "✓ Deploy complete"

# ── Step 4: Ensure custom domain is attached ──────────────────────────────────

echo "▶ Checking custom domain '$CUSTOM_DOMAIN'..."
domains_json=$(cf_get "/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/$PROJECT_NAME/domains")
domain_exists=$(echo "$domains_json" | python3 -c "
import sys, json
data = json.load(sys.stdin)
names = [r['name'] for r in data.get('result', [])]
print('true' if '$CUSTOM_DOMAIN' in names else 'false')
")

if [ "$domain_exists" = "true" ]; then
  echo "✓ Custom domain '$CUSTOM_DOMAIN' already attached"
else
  echo "  Attaching custom domain '$CUSTOM_DOMAIN'..."
  cf_post "/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/$PROJECT_NAME/domains" \
    "{\"name\":\"$CUSTOM_DOMAIN\"}"
  echo "✓ Custom domain attached"
fi

# ── Step 5: Ensure CNAME DNS record exists ────────────────────────────────────

echo "▶ Checking DNS CNAME for '$CUSTOM_DOMAIN'..."
dns_json=$(cf_get "/zones/$CLOUDFLARE_ZONE_ID/dns_records?type=CNAME&name=$CUSTOM_DOMAIN")
record_exists=$(echo "$dns_json" | python3 -c "
import sys, json
data = json.load(sys.stdin)
print('true' if data.get('result') else 'false')
")

if [ "$record_exists" = "true" ]; then
  echo "✓ CNAME record already exists"
else
  echo "  Creating CNAME $CUSTOM_DOMAIN → $PAGES_SUBDOMAIN..."
  cf_post "/zones/$CLOUDFLARE_ZONE_ID/dns_records" \
    "{\"type\":\"CNAME\",\"name\":\"wireframes\",\"content\":\"$PAGES_SUBDOMAIN\",\"proxied\":true}"
  echo "✓ CNAME created"
fi

# ── Done ──────────────────────────────────────────────────────────────────────

echo ""
echo "✅ Wireframes deploy complete"
echo "   Live: https://$CUSTOM_DOMAIN"
echo "   Pages: https://dash.cloudflare.com/?to=/:account/pages/view/$PROJECT_NAME"
