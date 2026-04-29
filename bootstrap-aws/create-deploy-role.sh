#!/usr/bin/env bash
set -euo pipefail

# Creates the GitHub Actions OIDC provider and deploy IAM role.
# Run once per AWS account — this role is shared across all environments.
# Must be run before any environment Terraform apply.

SCRIPT_DIR="$(dirname "$0")"

log()  { echo "[$(date '+%H:%M:%S')] $*"; }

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
  read -r -p "Project name: " PROJECT_NAME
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

read -r -p "Restrict role to branch [main]: " DEPLOY_BRANCH
DEPLOY_BRANCH="${DEPLOY_BRANCH:-main}"

# ---------------------------------------------------------------------------
# Credentials & derived names
# ---------------------------------------------------------------------------
log "Checking AWS credentials..."
if ! CALLER=$(aws sts get-caller-identity --region "${AWS_REGION}" --output json 2>&1); then
  echo "Error: AWS credentials are not configured or are invalid."
  echo "  Details: ${CALLER}"
  exit 1
fi
AWS_ACCOUNT=$(echo "${CALLER}" | jq -r '.Account')
AWS_ARN=$(echo "${CALLER}" | jq -r '.Arn')

ROLE_NAME="${PROJECT_NAME}-github-deploy"
OIDC_HOST="token.actions.githubusercontent.com"
OIDC_URL="https://${OIDC_HOST}"
OIDC_ARN="arn:aws:iam::${AWS_ACCOUNT}:oidc-provider/${OIDC_HOST}"
TFSTATE_BUCKET="${PROJECT_NAME}-tfstate-${AWS_ACCOUNT}"
TFSTATE_TABLE="${PROJECT_NAME}-tfstate-lock"

# ---------------------------------------------------------------------------
# Preview & confirmation
# ---------------------------------------------------------------------------
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Resources to be created"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  AWS account : ${AWS_ACCOUNT}"
echo "  Identity    : ${AWS_ARN}"
echo "  Region      : ${AWS_REGION}"
echo "  Project     : ${PROJECT_NAME}"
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
echo "    ACM — certificate reads"
echo "    Auto Scaling — ECS service scaling"
echo "    S3 / DynamoDB — Terraform state (${TFSTATE_BUCKET})"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
read -r -p "Create these resources? [y/N]: " CONFIRM
if [[ ! "${CONFIRM}" =~ ^[Yy]$ ]]; then
  echo "Cancelled."
  exit 0
fi
echo ""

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
# Inline policy: Terraform state + IAM role management + EC2/Route53/ACM
# (not covered by the managed policies above)
# ---------------------------------------------------------------------------
log "Writing inline policy..."

INLINE_POLICY=$(jq -n \
  --arg account "${AWS_ACCOUNT}" \
  --arg region "${AWS_REGION}" \
  --arg project "${PROJECT_NAME}" \
  --arg bucket "${TFSTATE_BUCKET}" \
  --arg table "${TFSTATE_TABLE}" \
  '{
    Version: "2012-10-17",
    Statement: [
      {
        Sid: "TerraformStateS3",
        Effect: "Allow",
        Action: ["s3:ListBucket", "s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
        Resource: [
          ("arn:aws:s3:::" + $bucket),
          ("arn:aws:s3:::" + $bucket + "/*")
        ]
      },
      {
        Sid: "TerraformStateLock",
        Effect: "Allow",
        Action: ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:DeleteItem", "dynamodb:DescribeTable"],
        Resource: ("arn:aws:dynamodb:" + $region + ":" + $account + ":table/" + $table)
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
      }
    ]
  }')

aws iam put-role-policy \
  --role-name "${ROLE_NAME}" \
  --policy-name "${PROJECT_NAME}-deploy-inline" \
  --policy-document "${INLINE_POLICY}"

log "Inline policy written."

# ---------------------------------------------------------------------------
# Write output
# ---------------------------------------------------------------------------
OUTPUT_FILE="${SCRIPT_DIR}/deploy-role-outputs.json"
cat > "${OUTPUT_FILE}" <<EOF
{
  "role_arn": "${ROLE_ARN}",
  "role_name": "${ROLE_NAME}",
  "github_repo": "${GITHUB_REPO}",
  "deploy_branch": "${DEPLOY_BRANCH}"
}
EOF

log "Done!"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Deploy role ready"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Role ARN : ${ROLE_ARN}"
echo ""
echo "  Set this GitHub Actions secret:"
echo "    AWS_DEPLOY_ROLE_ARN = ${ROLE_ARN}"
echo ""
echo "  Output saved to: ${OUTPUT_FILE}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
