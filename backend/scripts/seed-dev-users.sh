#!/usr/bin/env bash
# Creates one Cognito user per persona for a given developer.
# Users are auto-confirmed with a permanent password — no email flow.
# Run AFTER `pulumi up` so COGNITO_USER_POOL_ID is available.
#
# Usage:
#   COGNITO_USER_POOL_ID=us-west-2_xxx DEVELOPER_NAME=eric ./scripts/seed-dev-users.sh
set -euo pipefail

POOL_ID="${COGNITO_USER_POOL_ID:?Set COGNITO_USER_POOL_ID (from: pulumi stack output cognitoUserPoolId)}"
DEVELOPER_NAME="${DEVELOPER_NAME:?Set DEVELOPER_NAME to your first name (e.g. DEVELOPER_NAME=eric)}"
REGION="${AWS_REGION:-us-west-2}"
PASSWORD="${DEV_SEED_PASSWORD:?Set DEV_SEED_PASSWORD in your .env (see .env.example)}"

PERSONAS=("pm" "resident" "owner" "vendor" "internal")

for PERSONA in "${PERSONAS[@]}"; do
  EMAIL="${DEVELOPER_NAME}-${PERSONA}@dev.test"
  FIRST="${DEVELOPER_NAME^}"  # capitalize first letter
  LAST="${PERSONA^}"

  echo "==> Creating ${EMAIL} (${PERSONA})"

  set +e
  CREATE_OUTPUT=$(aws cognito-idp admin-create-user \
    --region "${REGION}" \
    --user-pool-id "${POOL_ID}" \
    --username "${EMAIL}" \
    --user-attributes \
      "Name=email,Value=${EMAIL}" \
      "Name=email_verified,Value=true" \
      "Name=custom:persona,Value=${PERSONA}" \
      "Name=custom:first_name,Value=${FIRST}" \
      "Name=custom:last_name,Value=${LAST}" \
    --message-action SUPPRESS \
    --output json 2>&1)
  CREATE_EXIT=$?
  set -e
  if [[ $CREATE_EXIT -ne 0 ]]; then
    if echo "$CREATE_OUTPUT" | grep -q "UsernameExistsException"; then
      echo "  (user already exists, updating password and group)"
    else
      echo "ERROR: admin-create-user failed for ${EMAIL}:"
      echo "$CREATE_OUTPUT"
      exit 1
    fi
  fi

  aws cognito-idp admin-set-user-password \
    --region "${REGION}" \
    --user-pool-id "${POOL_ID}" \
    --username "${EMAIL}" \
    --password "${PASSWORD}" \
    --permanent

  aws cognito-idp admin-add-user-to-group \
    --region "${REGION}" \
    --user-pool-id "${POOL_ID}" \
    --username "${EMAIL}" \
    --group-name "${PERSONA}"

  echo "  email: ${EMAIL}"
  echo "  password: (DEV_SEED_PASSWORD)"
done

echo ""
echo "Done. Run the DB seed next:"
echo "  DEVELOPER_NAME=${DEVELOPER_NAME} docker compose run api python -m tests.seeds.seed_auth_users"
