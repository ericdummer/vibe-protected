#!/usr/bin/env bash
set -euo pipefail

STACK="${1:-stage}"
REGION="${AWS_REGION:-us-west-2}"
PULUMI_DIR="$(cd "$(dirname "$0")/../pulumi" && pwd)"

APP_URL=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" appUrl 2>/dev/null || true)
REDSHIFT_INTEGRATION_ARN=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" redshiftIntegrationArn 2>/dev/null || true)
REDSHIFT_WORKGROUP_NAME=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" redshiftWorkgroupName 2>/dev/null || true)
REDSHIFT_ENDPOINT=$(pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" redshiftEndpoint 2>/dev/null || true)

if [[ -z "$REDSHIFT_INTEGRATION_ARN" || "$REDSHIFT_INTEGRATION_ARN" == "undefined" ]]; then
  echo "ERROR: Redshift is not enabled for stack '$STACK' or the stack has not been updated yet."
  exit 1
fi

STATUS=$(aws rds describe-integrations \
  --region "$REGION" \
  --query "Integrations[?IntegrationArn=='$REDSHIFT_INTEGRATION_ARN'].Status | [0]" \
  --output text)

if [[ -z "$STATUS" || "$STATUS" == "None" ]]; then
  echo "ERROR: Could not find Redshift integration '$REDSHIFT_INTEGRATION_ARN' in region $REGION."
  exit 1
fi

echo "Redshift workgroup: $REDSHIFT_WORKGROUP_NAME"
echo "Redshift endpoint:  $REDSHIFT_ENDPOINT"
echo "Integration status: $STATUS"

STATUS_LOWER=$(printf '%s' "$STATUS" | tr '[:upper:]' '[:lower:]')
if [[ "$STATUS_LOWER" != "active" ]]; then
  echo "ERROR: Redshift zero-ETL integration is not active yet."
  exit 1
fi

if [[ -z "$APP_URL" || "$APP_URL" == "undefined" ]]; then
  echo "ERROR: Stack output 'appUrl' is missing."
  exit 1
fi

SMOKE_URL="${APP_URL%/}/api/v1/reporting/redshift-smoke-test"
TMP_BODY=$(mktemp)
trap 'rm -f "$TMP_BODY"' EXIT

HTTP_CODE=$(curl -sS -o "$TMP_BODY" -w "%{http_code}" "$SMOKE_URL")

if [[ "$HTTP_CODE" != "200" ]]; then
  echo "ERROR: Redshift smoke endpoint returned HTTP $HTTP_CODE"
  cat "$TMP_BODY"
  exit 1
fi

echo ""
echo "Smoke endpoint response:"
cat "$TMP_BODY"
