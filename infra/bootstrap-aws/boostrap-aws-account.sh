#!/usr/bin/env bash
set -euo pipefail

# Creates the Pulumi state S3 bucket and the GitHub Actions OIDC deploy role.
# Run once per AWS account before the first `pulumi up`.
#
# MIRROR RULE: every resource created here must be destroyed in
# unbootstrap-aws-account.sh. When you add, remove, or rename anything in this
# script (domains, certs, IAM resources, buckets), make the equivalent change
# in unbootstrap-aws-account.sh in the same commit.
#
# VPC, subnets, ACM certificates, and all other infrastructure are
# managed by Pulumi — this script only handles the bootstrap chicken-and-egg:
# the state bucket must exist before Pulumi can store any state.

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
# Auto-detect GitHub repo from git remote
# ---------------------------------------------------------------------------
DETECTED_REPO=""
if command -v git &>/dev/null; then
  REMOTE=$(git -C "${SCRIPT_DIR}" remote get-url origin 2>/dev/null || true)
  if [[ "${REMOTE}" =~ github\.com[:/]([^/]+/[^/.]+)(\.git)?$ ]]; then
    DETECTED_REPO="${BASH_REMATCH[1]}"
  fi
fi

# ---------------------------------------------------------------------------
# Prompts
# ---------------------------------------------------------------------------
read -r -p "AWS region [us-west-2]: " AWS_REGION
AWS_REGION="${AWS_REGION:-us-west-2}"

while true; do
  read -r -p "Project name [startup]: " PROJECT_NAME
  PROJECT_NAME="${PROJECT_NAME:-startup}"
  validate_name "${PROJECT_NAME}" "project name" && break
done

if [[ -n "${DETECTED_REPO}" ]]; then
  read -r -p "GitHub repo owner/repo [${DETECTED_REPO}]: " GITHUB_REPO
  GITHUB_REPO="${GITHUB_REPO:-${DETECTED_REPO}}"
else
  read -r -p "GitHub repo (owner/repo, e.g. acme/my-app): " GITHUB_REPO
fi

if [[ -z "${GITHUB_REPO}" || ! "${GITHUB_REPO}" =~ ^[^/]+/[^/]+$ ]]; then
  echo "Error: GitHub repo must be in owner/repo format."
  exit 1
fi

read -r -p "Restrict deploy role to branch [main]: " DEPLOY_BRANCH
DEPLOY_BRANCH="${DEPLOY_BRANCH:-main}"

read -r -p "Base domain (e.g. example.com): " BASE_DOMAIN
while [[ -z "${BASE_DOMAIN}" ]]; do
  echo "  Error: base domain cannot be empty."
  read -r -p "Base domain (e.g. example.com): " BASE_DOMAIN
done

read -r -p "API domain (ALB) [api.${BASE_DOMAIN}]: " API_DOMAIN
API_DOMAIN="${API_DOMAIN:-api.${BASE_DOMAIN}}"

read -r -p "App domain (ALB frontend) [app.${BASE_DOMAIN}]: " APP_DOMAIN
APP_DOMAIN="${APP_DOMAIN:-app.${BASE_DOMAIN}}"

read -r -p "Demo domain (ALB frontend) [pm-demo.${BASE_DOMAIN}]: " DEMO_DOMAIN
DEMO_DOMAIN="${DEMO_DOMAIN:-pm-demo.${BASE_DOMAIN}}"

read -r -p "Chat domain (chatbot) [chat.${BASE_DOMAIN}]: " CHAT_DOMAIN
CHAT_DOMAIN="${CHAT_DOMAIN:-chat.${BASE_DOMAIN}}"

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  read -r -p "Cloudflare API token: " CLOUDFLARE_API_TOKEN
fi
if [[ -z "${CLOUDFLARE_ZONE_ID:-}" ]]; then
  read -r -p "Cloudflare Zone ID: " CLOUDFLARE_ZONE_ID
fi

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" || -z "${CLOUDFLARE_ZONE_ID:-}" ]]; then
  echo "Error: CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID are required for DNS validation."
  exit 1
fi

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
OIDC_URL="https://${OIDC_HOST}"
OIDC_ARN="arn:aws:iam::${AWS_ACCOUNT}:oidc-provider/${OIDC_HOST}"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Current"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  AWS account : ${AWS_ACCOUNT}"
echo "  Identity    : ${AWS_ARN}"
echo "  Region      : ${AWS_REGION}"
echo "  Project     : ${PROJECT_NAME}"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Resources to be created"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Pulumi state bucket : ${PULUMI_STATE_BUCKET}"
echo "    versioned, AES256 encrypted, HTTPS-only, public access blocked"
echo ""
echo "  OIDC provider : ${OIDC_URL}  (account-level, idempotent)"
echo "  IAM role      : ${ROLE_NAME}"
echo "    Trusted repo   : ${GITHUB_REPO}"
echo "    Trusted branch : ${DEPLOY_BRANCH}"
echo ""
echo "  Permissions cover:"
echo "    ECR — build & push images"
echo "    ECS — task definitions, services, clusters"
echo "    RDS — manage database instances and secrets"
echo "    ALB — load balancers, target groups, listeners"
echo "    WAF — web ACLs"
echo "    IAM — ECS task roles (scoped to ${PROJECT_NAME}-* prefix)"
echo "    EC2 — security groups, VPC endpoints, describe calls"
echo "    CloudWatch — log groups, metrics, alarms"
echo "    Secrets Manager — application and DB secrets"
echo "    Route53 — DNS record management"
echo "    ACM — certificate reads and provisioning"
echo "    Auto Scaling — ECS service scaling"
echo "    S3 — Pulumi state (${PULUMI_STATE_BUCKET})"
echo ""
echo "  ACM certificates (all in ${AWS_REGION} — ALB/NLB requires regional certs):"
echo "    ${API_DOMAIN}              → ${AWS_REGION}  (ALB / backend API)"
echo "    ${APP_DOMAIN}              → ${AWS_REGION}  (ALB / pm app frontend)"
echo "    ${DEMO_DOMAIN}             → ${AWS_REGION}  (ALB / pm-demo marketing site)"
echo "    mail.stage.${BASE_DOMAIN}  → ${AWS_REGION}  (NLB / Mailpit UI)"
echo "    ${CHAT_DOMAIN}             → ${AWS_REGION}  (ALB / chatbot SSE)"
echo ""
echo "  Secrets Manager:"
echo "    startup-stage/chatbot/chat-token-signing-key  (HS256 SSE token signing)"
echo ""
echo "  Everything else (VPC, subnets, ECS, RDS, ALB) is"
echo "  managed by Pulumi and created on the first 'pulumi up'."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
read -r -p "Create these resources? [y/N]: " CONFIRM
if [[ ! "${CONFIRM}" =~ ^[Yy]$ ]]; then
  echo "Cancelled."
  exit 0
fi
echo ""

# ---------------------------------------------------------------------------
# S3 state bucket
# ---------------------------------------------------------------------------
log "Checking Pulumi state bucket (${PULUMI_STATE_BUCKET})..."
if aws s3api head-bucket --bucket "${PULUMI_STATE_BUCKET}" --region "${AWS_REGION}" 2>/dev/null; then
  log "Bucket already exists — skipping creation."
else
  log "Creating S3 bucket..."
  if [[ "${AWS_REGION}" == "us-east-1" ]]; then
    aws s3api create-bucket \
      --bucket "${PULUMI_STATE_BUCKET}" \
      --region "${AWS_REGION}" \
      --object-ownership BucketOwnerEnforced > /dev/null
  else
    aws s3api create-bucket \
      --bucket "${PULUMI_STATE_BUCKET}" \
      --region "${AWS_REGION}" \
      --create-bucket-configuration LocationConstraint="${AWS_REGION}" \
      --object-ownership BucketOwnerEnforced > /dev/null
  fi

  aws s3api put-bucket-versioning \
    --bucket "${PULUMI_STATE_BUCKET}" \
    --versioning-configuration Status=Enabled

  aws s3api put-bucket-encryption \
    --bucket "${PULUMI_STATE_BUCKET}" \
    --server-side-encryption-configuration \
      '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"},"BucketKeyEnabled":true}]}'

  aws s3api put-public-access-block \
    --bucket "${PULUMI_STATE_BUCKET}" \
    --public-access-block-configuration \
      "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

  BUCKET_POLICY=$(jq -n --arg bucket "${PULUMI_STATE_BUCKET}" '{
    Version: "2012-10-17",
    Statement: [{
      Sid: "DenyNonSSL",
      Effect: "Deny",
      Principal: "*",
      Action: "s3:*",
      Resource: [
        "arn:aws:s3:::\($bucket)",
        "arn:aws:s3:::\($bucket)/*"
      ],
      Condition: { Bool: { "aws:SecureTransport": "false" } }
    }]
  }')
  aws s3api put-bucket-policy --bucket "${PULUMI_STATE_BUCKET}" --policy "${BUCKET_POLICY}"

  LIFECYCLE_CONFIG=$(jq -n '{
    Rules: [{
      ID: "expire-noncurrent-state-versions",
      Status: "Enabled",
      Filter: { Prefix: "" },
      NoncurrentVersionExpiration: { NoncurrentDays: 90 },
      AbortIncompleteMultipartUpload: { DaysAfterInitiation: 7 }
    }]
  }')
  aws s3api put-bucket-lifecycle-configuration \
    --bucket "${PULUMI_STATE_BUCKET}" \
    --lifecycle-configuration "${LIFECYCLE_CONFIG}"

  log "Bucket created: versioned, AES256, HTTPS-only, 90-day version lifecycle."
fi

# ---------------------------------------------------------------------------
# GitHub OIDC provider (account-level, idempotent)
# ---------------------------------------------------------------------------
log "Checking GitHub OIDC provider..."
if aws iam get-open-id-connect-provider \
    --open-id-connect-provider-arn "${OIDC_ARN}" 2>/dev/null | grep -q '"Url"'; then
  log "OIDC provider already exists — skipping."
else
  log "Creating GitHub OIDC provider..."
  # Two thumbprints: GitHub rotated their intermediate CA in 2023
  aws iam create-open-id-connect-provider \
    --url "${OIDC_URL}" \
    --client-id-list "sts.amazonaws.com" \
    --thumbprint-list \
      "6938fd4d98bab03faadb97b34396831e3780aea1" \
      "1c58a3a8518e8759bf075b76b750d4f2df264fcd" \
    > /dev/null
  log "OIDC provider created."
fi

# ---------------------------------------------------------------------------
# IAM role
# ---------------------------------------------------------------------------
TRUST_POLICY=$(jq -n \
  --arg oidc_arn "${OIDC_ARN}" \
  --arg sub "repo:${GITHUB_REPO}:ref:refs/heads/${DEPLOY_BRANCH}" \
  '{
    Version: "2012-10-17",
    Statement: [{
      Effect: "Allow",
      Principal: { Federated: $oidc_arn },
      Action: "sts:AssumeRoleWithWebIdentity",
      Condition: {
        StringEquals: {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
        },
        StringLike: {
          "token.actions.githubusercontent.com:sub": $sub
        }
      }
    }]
  }')

log "Checking deploy role ${ROLE_NAME}..."
if aws iam get-role --role-name "${ROLE_NAME}" 2>/dev/null | grep -q '"RoleId"'; then
  log "Role already exists — updating trust policy."
  aws iam update-assume-role-policy \
    --role-name "${ROLE_NAME}" \
    --policy-document "${TRUST_POLICY}"
else
  log "Creating deploy role..."
  aws iam create-role \
    --role-name "${ROLE_NAME}" \
    --assume-role-policy-document "${TRUST_POLICY}" \
    --description "GitHub Actions deploy role for ${GITHUB_REPO}" \
    --tags Key=Project,Value="${PROJECT_NAME}" Key=ManagedBy,Value=bootstrap \
    > /dev/null
  log "Role created."
fi

ROLE_ARN=$(aws iam get-role --role-name "${ROLE_NAME}" --query 'Role.Arn' --output text)

# ---------------------------------------------------------------------------
# Managed policies
# ---------------------------------------------------------------------------
log "Attaching managed policies..."

MANAGED_POLICIES=(
  "arn:aws:iam::aws:policy/AmazonECS_FullAccess"
  "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryFullAccess"
  "arn:aws:iam::aws:policy/AmazonRDSFullAccess"
  "arn:aws:iam::aws:policy/ElasticLoadBalancingFullAccess"
  "arn:aws:iam::aws:policy/AWSWAFFullAccess"
  "arn:aws:iam::aws:policy/CloudWatchFullAccess"
  "arn:aws:iam::aws:policy/SecretsManagerReadWrite"
  "arn:aws:iam::aws:policy/AutoScalingFullAccess"
)

for POLICY_ARN in "${MANAGED_POLICIES[@]}"; do
  POLICY_NAME=$(basename "${POLICY_ARN}")
  ALREADY=$(aws iam list-attached-role-policies \
    --role-name "${ROLE_NAME}" \
    --query "AttachedPolicies[?PolicyArn=='${POLICY_ARN}'].PolicyArn" \
    --output text 2>/dev/null || true)
  if [[ -n "${ALREADY}" ]]; then
    log "  ${POLICY_NAME} — already attached"
  else
    aws iam attach-role-policy --role-name "${ROLE_NAME}" --policy-arn "${POLICY_ARN}"
    log "  ${POLICY_NAME} — attached"
  fi
done

# ---------------------------------------------------------------------------
# Inline policy: Pulumi state + IAM role management + EC2/Route53/ACM
# ---------------------------------------------------------------------------
log "Writing inline policy..."

INLINE_POLICY=$(jq -n \
  --arg account "${AWS_ACCOUNT}" \
  --arg region "${AWS_REGION}" \
  --arg project "${PROJECT_NAME}" \
  --arg bucket "${PULUMI_STATE_BUCKET}" \
  '{
    Version: "2012-10-17",
    Statement: [
      {
        Sid: "PulumiStateS3",
        Effect: "Allow",
        Action: ["s3:ListBucket", "s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
        Resource: [
          ("arn:aws:s3:::" + $bucket),
          ("arn:aws:s3:::" + $bucket + "/*")
        ]
      },
      {
        Sid: "IamManageProjectRoles",
        Effect: "Allow",
        Action: [
          "iam:CreateRole", "iam:DeleteRole", "iam:GetRole",
          "iam:ListRolePolicies", "iam:ListAttachedRolePolicies",
          "iam:AttachRolePolicy", "iam:DetachRolePolicy",
          "iam:PutRolePolicy", "iam:DeleteRolePolicy", "iam:GetRolePolicy",
          "iam:PassRole", "iam:TagRole", "iam:UntagRole",
          "iam:CreateInstanceProfile", "iam:DeleteInstanceProfile",
          "iam:GetInstanceProfile", "iam:ListInstanceProfilesForRole",
          "iam:AddRoleToInstanceProfile", "iam:RemoveRoleFromInstanceProfile"
        ],
        Resource: [
          ("arn:aws:iam::" + $account + ":role/" + $project + "-*"),
          ("arn:aws:iam::" + $account + ":instance-profile/" + $project + "-*")
        ]
      },
      {
        Sid: "Ec2NetworkingAndEndpoints",
        Effect: "Allow",
        Action: [
          "ec2:CreateSecurityGroup", "ec2:DeleteSecurityGroup",
          "ec2:DescribeSecurityGroups", "ec2:DescribeSecurityGroupRules",
          "ec2:AuthorizeSecurityGroupIngress", "ec2:RevokeSecurityGroupIngress",
          "ec2:AuthorizeSecurityGroupEgress", "ec2:RevokeSecurityGroupEgress",
          "ec2:ModifySecurityGroupRules",
          "ec2:CreateVpcEndpoint", "ec2:DeleteVpcEndpoints",
          "ec2:DescribeVpcEndpoints", "ec2:ModifyVpcEndpoint",
          "ec2:DescribeVpcs", "ec2:DescribeSubnets",
          "ec2:DescribeRouteTables", "ec2:DescribeInternetGateways",
          "ec2:DescribeAvailabilityZones", "ec2:DescribePrefixLists",
          "ec2:GetManagedPrefixListEntries",
          "ec2:DescribeNetworkInterfaces", "ec2:DescribeInstances",
          "ec2:DescribeInstanceTypes", "ec2:DescribeImages",
          "ec2:CreateTags", "ec2:DeleteTags", "ec2:DescribeTags"
        ],
        Resource: "*"
      },
      {
        Sid: "Route53",
        Effect: "Allow",
        Action: [
          "route53:ListHostedZones", "route53:GetHostedZone",
          "route53:ChangeResourceRecordSets", "route53:ListResourceRecordSets",
          "route53:GetChange"
        ],
        Resource: "*"
      },
      {
        Sid: "AcmRead",
        Effect: "Allow",
        Action: [
          "acm:DescribeCertificate", "acm:ListCertificates",
          "acm:ListTagsForCertificate"
        ],
        Resource: "*"
      },
      {
        Sid: "AppAutoScalingTags",
        Effect: "Allow",
        Action: ["application-autoscaling:ListTagsForResource"],
        Resource: "*"
      }
    ]
  }')

aws iam put-role-policy \
  --role-name "${ROLE_NAME}" \
  --policy-name "${PROJECT_NAME}-deploy-inline" \
  --policy-document "${INLINE_POLICY}"

log "Inline policy written."

# ---------------------------------------------------------------------------
# ACM certificates
# All certs are in the deployment region (ALB requires regional certs).
# ---------------------------------------------------------------------------
log "Setting up ACM certificates..."

request_and_validate_cert() {
  local DOMAIN="$1"
  local REGION="$2"

  log "Requesting ACM certificate for ${DOMAIN} in ${REGION}..." >&2

  # Check if a valid cert already exists
  EXISTING_ARN=$(aws acm list-certificates \
    --region "${REGION}" \
    --certificate-statuses ISSUED PENDING_VALIDATION \
    --query "CertificateSummaryList[?DomainName=='${DOMAIN}'].CertificateArn" \
    --output text 2>/dev/null | head -1)

  if [[ -n "${EXISTING_ARN}" ]]; then
    CERT_STATUS=$(aws acm describe-certificate \
      --certificate-arn "${EXISTING_ARN}" \
      --region "${REGION}" \
      --query 'Certificate.Status' --output text 2>/dev/null)
    if [[ "${CERT_STATUS}" == "ISSUED" ]]; then
      log "Certificate for ${DOMAIN} already issued in ${REGION} — skipping." >&2
      echo "${EXISTING_ARN}"
      return
    fi
  fi

  CERT_ARN=$(aws acm request-certificate \
    --domain-name "${DOMAIN}" \
    --validation-method DNS \
    --region "${REGION}" \
    --query 'CertificateArn' --output text)

  log "Certificate requested: ${CERT_ARN}" >&2
  log "Waiting for validation record to become available..." >&2

  VALIDATION_NAME=""
  VALIDATION_VALUE=""
  for _ in $(seq 1 30); do
    RECORD=$(aws acm describe-certificate \
      --certificate-arn "${CERT_ARN}" \
      --region "${REGION}" \
      --query 'Certificate.DomainValidationOptions[0].ResourceRecord' \
      --output json 2>/dev/null)
    VALIDATION_NAME=$(echo "${RECORD}" | jq -r '.Name // empty')
    VALIDATION_VALUE=$(echo "${RECORD}" | jq -r '.Value // empty')
    [[ -n "${VALIDATION_NAME}" && -n "${VALIDATION_VALUE}" ]] && break
    sleep 5
  done

  if [[ -z "${VALIDATION_NAME}" ]]; then
    echo "Error: timed out waiting for validation record for ${DOMAIN}." >&2
    exit 1
  fi

  log "Creating Cloudflare DNS validation record for ${DOMAIN}..." >&2
  CF_RESPONSE=$(curl -s -X POST \
    "https://api.cloudflare.com/client/v4/zones/${CLOUDFLARE_ZONE_ID}/dns_records" \
    -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
    -H "Content-Type: application/json" \
    --data "{\"type\":\"CNAME\",\"name\":\"${VALIDATION_NAME}\",\"content\":\"${VALIDATION_VALUE}\",\"ttl\":60,\"proxied\":false}")

  if ! echo "${CF_RESPONSE}" | jq -e '.success' > /dev/null 2>&1; then
    CF_ERROR=$(echo "${CF_RESPONSE}" | jq -r '.errors[0].message // "unknown error"')
    # Ignore "record already exists" — idempotent
    if [[ "${CF_ERROR}" != *"already exists"* ]]; then
      echo "Error creating Cloudflare record: ${CF_ERROR}" >&2
      exit 1
    fi
    log "  Cloudflare record already exists — skipping." >&2
  else
    log "  Cloudflare validation record created." >&2
  fi

  log "Waiting for certificate ${CERT_ARN} to be issued (may take 1-2 min)..." >&2
  aws acm wait certificate-validated \
    --certificate-arn "${CERT_ARN}" \
    --region "${REGION}"
  log "Certificate issued: ${CERT_ARN}" >&2

  echo "${CERT_ARN}"
}

API_CERT_ARN=$(request_and_validate_cert "${API_DOMAIN}" "${AWS_REGION}")
APP_CERT_ARN=$(request_and_validate_cert "${APP_DOMAIN}" "${AWS_REGION}")
DEMO_CERT_ARN=$(request_and_validate_cert "${DEMO_DOMAIN}" "${AWS_REGION}")
MAIL_STAGE_CERT_ARN=$(request_and_validate_cert "mail.stage.${BASE_DOMAIN}" "${AWS_REGION}")
CHAT_CERT_ARN=$(request_and_validate_cert "${CHAT_DOMAIN}" "${AWS_REGION}")

# ---------------------------------------------------------------------------
# Chatbot HS256 signing key — Secrets Manager (stage)
# ---------------------------------------------------------------------------
log "Checking chatbot signing key secret (stage)..."
CHATBOT_SECRET_NAME="${PROJECT_NAME}-stage/chatbot/chat-token-signing-key"
if aws secretsmanager describe-secret \
    --secret-id "${CHATBOT_SECRET_NAME}" \
    --region "${AWS_REGION}" &>/dev/null 2>&1; then
  log "Secret ${CHATBOT_SECRET_NAME} already exists — skipping."
else
  SIGNING_KEY=$(openssl rand -base64 32)
  aws secretsmanager create-secret \
    --name "${CHATBOT_SECRET_NAME}" \
    --description "HS256 signing key for chatbot SSE tokens" \
    --secret-string "{\"value\":\"${SIGNING_KEY}\"}" \
    --region "${AWS_REGION}" > /dev/null
  log "Secret ${CHATBOT_SECRET_NAME} created."
fi

# ---------------------------------------------------------------------------
# Write output
# ---------------------------------------------------------------------------
OUTPUT_FILE="${SCRIPT_DIR}/deploy-role-outputs.json"
cat > "${OUTPUT_FILE}" <<EOF
{
  "role_arn": "${ROLE_ARN}",
  "role_name": "${ROLE_NAME}",
  "github_repo": "${GITHUB_REPO}",
  "deploy_branch": "${DEPLOY_BRANCH}",
  "api_cert_arn": "${API_CERT_ARN}",
  "app_cert_arn": "${APP_CERT_ARN}",
  "demo_cert_arn": "${DEMO_CERT_ARN}",
  "mail_stage_cert_arn": "${MAIL_STAGE_CERT_ARN}",
  "chat_cert_arn": "${CHAT_CERT_ARN}"
}
EOF

log "Done!"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Done!"
echo ""
echo "  ── GitHub Actions secrets/vars ──────────────────────────────"
echo "  Set ALL of these before pushing to ${DEPLOY_BRANCH}:"
echo ""
echo "    # Shared (backend + frontend)"
echo "    AWS_DEPLOY_ROLE_ARN      = ${ROLE_ARN}"
echo "    AWS_REGION               = ${AWS_REGION}  (Actions variable, not secret)"
echo "    CLOUDFLARE_API_TOKEN     = <Cloudflare DNS edit token>"
echo "    CLOUDFLARE_ZONE_ID       = <Cloudflare zone ID for your domain>"
echo ""
echo "    # Backend (Pulumi)"
echo "    PULUMI_BACKEND_URL       = s3://${PULUMI_STATE_BUCKET}"
echo "    PULUMI_CONFIG_PASSPHRASE = <any strong passphrase>"
echo ""
echo "  ── First deploy: Pulumi ─────────────────────────────────────"
echo "  Deploy order: foundation → events → backend / app / www / chatbot"
echo ""
echo "    export PULUMI_BACKEND_URL=s3://${PULUMI_STATE_BUCKET}"
echo "    export PULUMI_CONFIG_PASSPHRASE=<your-passphrase>"
echo "    export CLOUDFLARE_API_TOKEN=<token>"
echo "    export CLOUDFLARE_ZONE_ID=<zone-id>"
echo ""
echo "  1) Init all stacks and configure foundation certs:"
echo ""
echo "    cd infra/foundation && pulumi stack init stage"
echo "    cd infra/events     && pulumi stack init stage"
echo "    cd infra/backend    && pulumi stack init stage"
echo "    cd infra/app        && pulumi stack init stage"
echo "    cd infra/www        && pulumi stack init stage"
echo ""
echo "    cd infra/foundation"
echo "    pulumi config set foundation:acmCertificateArn    ${API_CERT_ARN} --stack stage"
echo "    pulumi config set foundation:appAcmCertificateArn ${APP_CERT_ARN} --stack stage"
echo "    pulumi config set foundation:wwwAcmCertificateArn ${DEMO_CERT_ARN} --stack stage"
echo "    pulumi config set foundation:authSecretArn <auth-secret-arn> --stack stage"
echo "    pulumi up --stack stage"
echo ""
echo "  2) Configure and deploy events stack:"
echo ""
echo "    cd infra/events"
echo "    pulumi config set events:mailAcmCertificateArn ${MAIL_STAGE_CERT_ARN} --stack stage"
echo "    pulumi config set --secret events:slackWebhookUrl <webhook-url> --stack stage"
echo "    pulumi up --stack stage"
echo ""
echo "  3) Configure and deploy chatbot stack:"
echo ""
echo "    cd infra/chatbot && pulumi stack init stage"
echo "    pulumi config set chatbot:certArn ${CHAT_CERT_ARN} --stack stage"
echo "    pulumi config set chatbot:bedrockKbId <kb-id from AWS console> --stack stage"
echo "    # Deploy after provisioning the Bedrock KB + OpenSearch collection via AWS console"
echo "    pulumi up --stack stage"
echo ""
echo "  4) Deploy remaining stacks:"
echo ""
echo "    cd infra/backend && pulumi up --stack stage"
echo "    cd infra/app     && pulumi up --stack stage"
echo "    cd infra/www     && pulumi up --stack stage"
echo ""
echo "  ── Avoiding state drift (backend) ───────────────────────────"
echo "  Add these to ~/.zshrc or ~/.bash_profile so local Pulumi commands"
echo "  use the same S3 backend as GitHub Actions:"
echo ""
echo "    export PULUMI_BACKEND_URL=s3://${PULUMI_STATE_BUCKET}"
echo "    export PULUMI_CONFIG_PASSPHRASE=<your-passphrase>"
echo ""
echo "  Output saved to: ${OUTPUT_FILE}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
