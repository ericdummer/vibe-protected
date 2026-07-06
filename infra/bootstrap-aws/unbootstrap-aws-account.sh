#!/usr/bin/env bash
set -euo pipefail

# Destroys everything created by boostrap-aws-account.sh.
#
# MIRROR RULE: this script must stay in sync with boostrap-aws-account.sh.
# When that script adds, removes, or renames a resource, make the equivalent
# change here in the same commit.
#
# Destroys everything created by boostrap-aws-account.sh:
#   - ACM certificates (api + app + demo domains)
#   - Cloudflare DNS validation CNAME records for those certs
#   - GitHub Actions OIDC provider
#   - GitHub deploy IAM role and all attached policies
#   - Pulumi state S3 bucket (empties all versions first)
#   - Local deploy-role-outputs.json

SCRIPT_DIR="$(dirname "$0")"

log() { echo "[$(date '+%H:%M:%S')] $*"; }

validate_name() {
  local name="$1" label="$2"
  if [[ -z "${name}" ]]; then
    echo "  Error: ${label} cannot be empty."
    return 1
  elif [[ ! "${name}" =~ ^[a-z0-9][a-z0-9-]*[a-z0-9]$ ]]; then
    echo "  Error: ${label} must be lowercase letters, numbers, and hyphens only,"
    echo "         must start and end with a letter or number (e.g. my-project)."
    return 1
  elif [[ ${#name} -gt 32 ]]; then
    echo "  Error: ${label} must be 32 characters or fewer (${#name} given)."
    return 1
  fi
  return 0
}

# ---------------------------------------------------------------------------
# Inputs
# ---------------------------------------------------------------------------
read -r -p "AWS region [us-west-2]: " AWS_REGION
AWS_REGION="${AWS_REGION:-us-west-2}"

while true; do
  read -r -p "Project name [startup]: " PROJECT_NAME
  PROJECT_NAME="${PROJECT_NAME:-startup}"
  validate_name "${PROJECT_NAME}" "project name" && break
done

# ---------------------------------------------------------------------------
# Credentials & derived names
# ---------------------------------------------------------------------------
log "Checking AWS credentials..."
if ! CALLER=$(aws sts get-caller-identity --region "${AWS_REGION}" --output json 2>&1); then
  echo "Error: AWS credentials are not configured or are invalid."
  echo "  Run 'aws configure' or set AWS_PROFILE to fix this."
  echo "  Details: ${CALLER}"
  exit 1
fi
AWS_ACCOUNT=$(echo "${CALLER}" | jq -r '.Account')
AWS_ARN=$(echo "${CALLER}" | jq -r '.Arn')

PULUMI_STATE_BUCKET="${PROJECT_NAME}-pulumi-state-${AWS_ACCOUNT}"
ROLE_NAME="${PROJECT_NAME}-github-deploy"
OIDC_HOST="token.actions.githubusercontent.com"
OIDC_ARN="arn:aws:iam::${AWS_ACCOUNT}:oidc-provider/${OIDC_HOST}"

# ---------------------------------------------------------------------------
# Preview
# ---------------------------------------------------------------------------
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Resources to be PERMANENTLY DESTROYED"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  AWS account : ${AWS_ACCOUNT}"
echo "  Identity    : ${AWS_ARN}"
echo "  Region      : ${AWS_REGION}"
echo "  Project     : ${PROJECT_NAME}"
echo ""
echo "  ACM certs     : api + app + demo domain certs deleted from AWS"
echo "  Cloudflare    : DNS validation CNAMEs removed (requires token+zone)"
echo "  S3 bucket     : ${PULUMI_STATE_BUCKET}"
echo "                  ALL versions and delete markers will be wiped"
echo "  IAM role      : ${ROLE_NAME}"
echo "                  All inline and managed policies detached, role deleted"
echo "  OIDC provider : ${OIDC_HOST}"
echo "                  Deleted from this account (shared — check other projects)"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ---------------------------------------------------------------------------
# ASCII art warning
# ---------------------------------------------------------------------------
echo ""
echo "                                                                    "
echo "   ██████╗  █████╗ ███╗   ██╗ ██████╗ ███████╗██████╗             "
echo "   ██╔══██╗██╔══██╗████╗  ██║██╔════╝ ██╔════╝██╔══██╗            "
echo "   ██║  ██║███████║██╔██╗ ██║██║  ███╗█████╗  ██████╔╝            "
echo "   ██║  ██║██╔══██║██║╚██╗██║██║   ██║██╔══╝  ██╔══██╗            "
echo "   ██████╔╝██║  ██║██║ ╚████║╚██████╔╝███████╗██║  ██║            "
echo "   ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝            "
echo "                                                                    "
echo "   ████████╗██╗  ██╗██╗███████╗    ██╗███████╗                    "
echo "   ╚══██╔══╝██║  ██║██║██╔════╝    ██║██╔════╝                    "
echo "      ██║   ███████║██║███████╗    ██║███████╗                    "
echo "      ██║   ██╔══██║██║╚════██║    ██║╚════██║                    "
echo "      ██║   ██║  ██║██║███████║    ██║███████║                    "
echo "      ╚═╝   ╚═╝  ╚═╝╚═╝╚══════╝    ╚═╝╚══════╝                    "
echo "                                                                    "
echo "   ██╗██████╗ ██████╗ ███████╗██╗   ██╗███████╗██████╗ ███████╗   "
echo "   ██║██╔══██╗██╔══██╗██╔════╝██║   ██║██╔════╝██╔══██╗██╔════╝   "
echo "   ██║██████╔╝██████╔╝█████╗  ██║   ██║█████╗  ██████╔╝███████╗   "
echo "   ██║██╔══██╗██╔══██╗██╔══╝  ╚██╗ ██╔╝██╔══╝  ██╔══██╗╚════██║   "
echo "   ██║██║  ██║██║  ██║███████╗ ╚████╔╝ ███████╗██║  ██║███████║   "
echo "   ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝  ╚═══╝  ╚══════╝╚═╝  ╚═╝╚══════╝   "
echo "                                                                    "
echo "  All Pulumi state will be lost. Any infrastructure already"
echo "  deployed via Pulumi will become orphaned and unmanageable."
echo "  GitHub Actions deploys will stop working immediately."
echo ""

read -r -p "  Type 'yes, destroy everything' to confirm: " CONFIRM
if [[ "${CONFIRM}" != "yes, destroy everything" ]]; then
  echo "Cancelled."
  exit 0
fi
echo ""

# ---------------------------------------------------------------------------
# IAM role: inline policies → managed policies → role
# ---------------------------------------------------------------------------
log "Checking deploy role ${ROLE_NAME}..."
if aws iam get-role --role-name "${ROLE_NAME}" 2>/dev/null | grep -q '"RoleId"'; then
  log "Removing inline policies..."
  while IFS= read -r POLICY; do
    [[ -z "${POLICY}" ]] && continue
    aws iam delete-role-policy --role-name "${ROLE_NAME}" --policy-name "${POLICY}"
    log "  Deleted inline policy: ${POLICY}"
  done < <(aws iam list-role-policies --role-name "${ROLE_NAME}" --query 'PolicyNames[]' --output text \
    | tr '\t' '\n')

  log "Detaching managed policies..."
  while IFS= read -r POLICY_ARN; do
    [[ -z "${POLICY_ARN}" ]] && continue
    aws iam detach-role-policy --role-name "${ROLE_NAME}" --policy-arn "${POLICY_ARN}"
    log "  Detached: $(basename "${POLICY_ARN}")"
  done < <(aws iam list-attached-role-policies --role-name "${ROLE_NAME}" \
    --query 'AttachedPolicies[].PolicyArn' --output text | tr '\t' '\n')

  aws iam delete-role --role-name "${ROLE_NAME}"
  log "Role ${ROLE_NAME} deleted."
else
  log "Role ${ROLE_NAME} not found — skipping."
fi

# ---------------------------------------------------------------------------
# OIDC provider
# ---------------------------------------------------------------------------
log "Checking GitHub OIDC provider..."
if aws iam get-open-id-connect-provider \
    --open-id-connect-provider-arn "${OIDC_ARN}" 2>/dev/null | grep -q '"Url"'; then
  aws iam delete-open-id-connect-provider --open-id-connect-provider-arn "${OIDC_ARN}"
  log "OIDC provider deleted."
else
  log "OIDC provider not found — skipping."
fi

# ---------------------------------------------------------------------------
# S3 state bucket — empty all versions then delete
# ---------------------------------------------------------------------------
log "Checking Pulumi state bucket (${PULUMI_STATE_BUCKET})..."
if aws s3api head-bucket --bucket "${PULUMI_STATE_BUCKET}" --region "${AWS_REGION}" 2>/dev/null; then
  log "Deleting object versions..."
  while true; do
    BATCH=$(aws s3api list-object-versions \
      --bucket "${PULUMI_STATE_BUCKET}" \
      --max-items 1000 \
      --query '{Objects: Versions[].{Key:Key,VersionId:VersionId}}' \
      --output json 2>/dev/null || echo '{"Objects":null}')
    COUNT=$(echo "${BATCH}" | jq '.Objects | if . == null then 0 else length end')
    [[ "${COUNT}" -eq 0 ]] && break
    aws s3api delete-objects --bucket "${PULUMI_STATE_BUCKET}" \
      --delete "$(echo "${BATCH}" | jq '{Objects:.Objects,Quiet:true}')" > /dev/null
    log "  Removed ${COUNT} version(s)."
  done

  log "Deleting delete markers..."
  while true; do
    BATCH=$(aws s3api list-object-versions \
      --bucket "${PULUMI_STATE_BUCKET}" \
      --max-items 1000 \
      --query '{Objects: DeleteMarkers[].{Key:Key,VersionId:VersionId}}' \
      --output json 2>/dev/null || echo '{"Objects":null}')
    COUNT=$(echo "${BATCH}" | jq '.Objects | if . == null then 0 else length end')
    [[ "${COUNT}" -eq 0 ]] && break
    aws s3api delete-objects --bucket "${PULUMI_STATE_BUCKET}" \
      --delete "$(echo "${BATCH}" | jq '{Objects:.Objects,Quiet:true}')" > /dev/null
    log "  Removed ${COUNT} delete marker(s)."
  done

  aws s3api delete-bucket --bucket "${PULUMI_STATE_BUCKET}" --region "${AWS_REGION}"
  log "Bucket ${PULUMI_STATE_BUCKET} deleted."
else
  log "Bucket ${PULUMI_STATE_BUCKET} not found — skipping."
fi

# ---------------------------------------------------------------------------
# ACM certificates + Cloudflare validation CNAMEs
# ---------------------------------------------------------------------------
OUTPUT_FILE="${SCRIPT_DIR}/deploy-role-outputs.json"

delete_cf_validation_cname() {
  local CERT_ARN="$1"
  local REGION="$2"
  local CF_TOKEN="$3"
  local CF_ZONE="$4"

  RECORD=$(aws acm describe-certificate \
    --certificate-arn "${CERT_ARN}" \
    --region "${REGION}" \
    --query 'Certificate.DomainValidationOptions[0].ResourceRecord' \
    --output json 2>/dev/null || echo 'null')

  CNAME_NAME=$(echo "${RECORD}" | jq -r '.Name // empty')
  [[ -z "${CNAME_NAME}" ]] && return

  # Look up the record ID in Cloudflare by name
  RECORD_ID=$(curl -s \
    "https://api.cloudflare.com/client/v4/zones/${CF_ZONE}/dns_records?type=CNAME&name=${CNAME_NAME}" \
    -H "Authorization: Bearer ${CF_TOKEN}" \
    | jq -r '.result[0].id // empty')

  if [[ -n "${RECORD_ID}" ]]; then
    curl -s -X DELETE \
      "https://api.cloudflare.com/client/v4/zones/${CF_ZONE}/dns_records/${RECORD_ID}" \
      -H "Authorization: Bearer ${CF_TOKEN}" > /dev/null
    log "  Cloudflare CNAME ${CNAME_NAME} deleted."
  else
    log "  Cloudflare CNAME ${CNAME_NAME} not found — skipping."
  fi
}

if [[ -f "${OUTPUT_FILE}" ]]; then
  API_CERT_ARN=$(jq -r '.api_cert_arn // empty' "${OUTPUT_FILE}" 2>/dev/null || true)
  APP_CERT_ARN=$(jq -r '.app_cert_arn // empty' "${OUTPUT_FILE}" 2>/dev/null || true)
  DEMO_CERT_ARN=$(jq -r '.demo_cert_arn // empty' "${OUTPUT_FILE}" 2>/dev/null || true)
  MAIL_STAGE_CERT_ARN=$(jq -r '.mail_stage_cert_arn // empty' "${OUTPUT_FILE}" 2>/dev/null || true)
  CHAT_CERT_ARN=$(jq -r '.chat_cert_arn // empty' "${OUTPUT_FILE}" 2>/dev/null || true)

  # Collect Cloudflare credentials for CNAME cleanup
  if [[ -n "${API_CERT_ARN}" || -n "${APP_CERT_ARN}" || -n "${DEMO_CERT_ARN}" || -n "${MAIL_STAGE_CERT_ARN}" || -n "${CHAT_CERT_ARN}" ]]; then
    if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
      read -r -p "Cloudflare API token (for CNAME cleanup, enter to skip): " CLOUDFLARE_API_TOKEN
    fi
    if [[ -z "${CLOUDFLARE_ZONE_ID:-}" && -n "${CLOUDFLARE_API_TOKEN:-}" ]]; then
      read -r -p "Cloudflare Zone ID: " CLOUDFLARE_ZONE_ID
    fi
  fi

  if [[ -n "${API_CERT_ARN}" ]]; then
    log "Deleting API cert (${AWS_REGION}): ${API_CERT_ARN}..."
    [[ -n "${CLOUDFLARE_API_TOKEN:-}" && -n "${CLOUDFLARE_ZONE_ID:-}" ]] && \
      delete_cf_validation_cname "${API_CERT_ARN}" "${AWS_REGION}" "${CLOUDFLARE_API_TOKEN}" "${CLOUDFLARE_ZONE_ID}"
    aws acm delete-certificate --certificate-arn "${API_CERT_ARN}" --region "${AWS_REGION}" 2>/dev/null \
      && log "API cert deleted." || log "API cert not found or already deleted."
  fi

  if [[ -n "${APP_CERT_ARN}" ]]; then
    log "Deleting app cert (${AWS_REGION}): ${APP_CERT_ARN}..."
    [[ -n "${CLOUDFLARE_API_TOKEN:-}" && -n "${CLOUDFLARE_ZONE_ID:-}" ]] && \
      delete_cf_validation_cname "${APP_CERT_ARN}" "${AWS_REGION}" "${CLOUDFLARE_API_TOKEN}" "${CLOUDFLARE_ZONE_ID}"
    aws acm delete-certificate --certificate-arn "${APP_CERT_ARN}" --region "${AWS_REGION}" 2>/dev/null \
      && log "App cert deleted." || log "App cert not found or already deleted."
  fi

  if [[ -n "${DEMO_CERT_ARN}" ]]; then
    log "Deleting demo cert (${AWS_REGION}): ${DEMO_CERT_ARN}..."
    [[ -n "${CLOUDFLARE_API_TOKEN:-}" && -n "${CLOUDFLARE_ZONE_ID:-}" ]] && \
      delete_cf_validation_cname "${DEMO_CERT_ARN}" "${AWS_REGION}" "${CLOUDFLARE_API_TOKEN}" "${CLOUDFLARE_ZONE_ID}"
    aws acm delete-certificate --certificate-arn "${DEMO_CERT_ARN}" --region "${AWS_REGION}" 2>/dev/null \
      && log "Demo cert deleted." || log "Demo cert not found or already deleted."
  fi

  if [[ -n "${MAIL_STAGE_CERT_ARN}" ]]; then
    log "Deleting mail.stage cert (${AWS_REGION}): ${MAIL_STAGE_CERT_ARN}..."
    [[ -n "${CLOUDFLARE_API_TOKEN:-}" && -n "${CLOUDFLARE_ZONE_ID:-}" ]] && \
      delete_cf_validation_cname "${MAIL_STAGE_CERT_ARN}" "${AWS_REGION}" "${CLOUDFLARE_API_TOKEN}" "${CLOUDFLARE_ZONE_ID}"
    aws acm delete-certificate --certificate-arn "${MAIL_STAGE_CERT_ARN}" --region "${AWS_REGION}" 2>/dev/null \
      && log "Mail stage cert deleted." || log "Mail stage cert not found or already deleted."
  fi

  if [[ -n "${CHAT_CERT_ARN}" ]]; then
    log "Deleting chat cert (${AWS_REGION}): ${CHAT_CERT_ARN}..."
    [[ -n "${CLOUDFLARE_API_TOKEN:-}" && -n "${CLOUDFLARE_ZONE_ID:-}" ]] && \
      delete_cf_validation_cname "${CHAT_CERT_ARN}" "${AWS_REGION}" "${CLOUDFLARE_API_TOKEN}" "${CLOUDFLARE_ZONE_ID}"
    aws acm delete-certificate --certificate-arn "${CHAT_CERT_ARN}" --region "${AWS_REGION}" 2>/dev/null \
      && log "Chat cert deleted." || log "Chat cert not found or already deleted."
  fi
else
  log "No output file found — skipping ACM cert and Cloudflare CNAME deletion."
fi

# ---------------------------------------------------------------------------
# Chatbot signing key secret (stage)
# ---------------------------------------------------------------------------
log "Checking chatbot signing key secret (stage)..."
CHATBOT_SECRET_NAME="${PROJECT_NAME}-stage/chatbot/chat-token-signing-key"
if aws secretsmanager describe-secret \
    --secret-id "${CHATBOT_SECRET_NAME}" \
    --region "${AWS_REGION}" &>/dev/null 2>&1; then
  aws secretsmanager delete-secret \
    --secret-id "${CHATBOT_SECRET_NAME}" \
    --force-delete-without-recovery \
    --region "${AWS_REGION}" > /dev/null
  log "Secret ${CHATBOT_SECRET_NAME} deleted."
else
  log "Secret ${CHATBOT_SECRET_NAME} not found — skipping."
fi

# ---------------------------------------------------------------------------
# Local output file
# ---------------------------------------------------------------------------
if [[ -f "${OUTPUT_FILE}" ]]; then
  rm "${OUTPUT_FILE}"
  log "Removed ${OUTPUT_FILE}."
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Done. All bootstrap resources have been removed."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
