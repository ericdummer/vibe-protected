#!/usr/bin/env bash
# list-images.sh — Read-only rollback helper for ECR + ECS
#
# Lists all images in each ECR repository, shows which is currently deployed,
# and prints the commands needed to roll back to any previous image.
#
# Usage:
#   ./infra/scripts/list-images.sh [stage|dev]   (default: stage)
#
# Requirements:
#   - aws CLI configured with permissions to ECR + ECS
#   - pulumi CLI with access to the target stack
#   - jq
#
# NOTE — ECR IMMUTABLE tag recovery:
#   If Pulumi state is lost and it tries to push an existing tree-SHA tag to an
#   IMMUTABLE ECR repo, the push will fail. To recover:
#     1. Flip the repo to MUTABLE temporarily:
#        aws ecr put-image-tag-mutability \
#          --repository-name <repo> --image-tag-mutability MUTABLE
#     2. Re-run pulumi up (it will overwrite the tag, which is safe — same digest)
#     3. Flip back to IMMUTABLE once state is consistent.
#   Or just delete the specific tag:
#     aws ecr batch-delete-image \
#       --repository-name <repo> --image-ids imageTag=<sha>

set -euo pipefail

STACK="${1:-stage}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PULUMI_DIR="$(dirname "$SCRIPT_DIR")"   # infra/

# ── Resolve stack outputs ─────────────────────────────────────────────────────

echo "Reading stack outputs for stack: $STACK ..."
echo ""

get_output() {
    pulumi -C "$PULUMI_DIR" stack output --stack "$STACK" "$1" 2>/dev/null || echo ""
}

# Stack outputs come from the individual service stacks in the new multi-stack layout.
# Run this script from infra/ with: ./scripts/list-images.sh [stage|dev]
BACKEND_REPO_URL=$(pulumi -C "$PULUMI_DIR/backend" stack output --stack "$STACK" ecrRepositoryUrl 2>/dev/null || echo "")
APP_REPO_URL=$(pulumi -C "$PULUMI_DIR/app" stack output --stack "$STACK" ecrRepositoryUrl 2>/dev/null || echo "")
WWW_REPO_URL=$(pulumi -C "$PULUMI_DIR/www" stack output --stack "$STACK" ecrRepositoryUrl 2>/dev/null || echo "")
CLUSTER=$(pulumi -C "$PULUMI_DIR/foundation" stack output --stack "$STACK" ecsClusterName 2>/dev/null || echo "")
BACKEND_SERVICE=$(pulumi -C "$PULUMI_DIR/backend" stack output --stack "$STACK" ecsServiceName 2>/dev/null || echo "")

# Extract just the repo name from the full ECR URL (everything after the last /)
repo_name() { echo "${1##*/}"; }

BACKEND_REPO=$(repo_name "$BACKEND_REPO_URL")
APP_REPO=$(repo_name "$APP_REPO_URL")
WWW_REPO=$(repo_name "$WWW_REPO_URL")

# ── Helpers ───────────────────────────────────────────────────────────────────

# Returns the image tag currently running in an ECS service
current_image_tag() {
    local cluster="$1" service="$2"
    local task_def_arn service_info container_image tag

    service_info=$(aws ecs describe-services \
        --cluster "$cluster" --services "$service" \
        --query 'services[0].taskDefinition' --output text 2>/dev/null || echo "")
    [[ -z "$service_info" || "$service_info" == "None" ]] && echo "" && return

    container_image=$(aws ecs describe-task-definition \
        --task-definition "$service_info" \
        --query 'taskDefinition.containerDefinitions[0].image' --output text 2>/dev/null || echo "")
    # Extract the tag portion after the last colon
    echo "${container_image##*:}"
}

# Lists ECR images for a repo sorted newest-first, marks the active one with ★
list_repo_images() {
    local label="$1" repo="$2" active_tag="$3"

    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "  $label"
    echo "  repo: $repo"
    [[ -n "$active_tag" ]] && echo "  currently deployed: $active_tag" || echo "  currently deployed: (unknown)"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

    if [[ -z "$repo" ]]; then
        echo "  (not deployed for this stack)"
        echo ""
        return
    fi

    local images
    images=$(aws ecr describe-images \
        --repository-name "$repo" \
        --query 'sort_by(imageDetails, &imagePushedAt) | reverse(@)' \
        --output json 2>/dev/null || echo "[]")

    local count
    count=$(echo "$images" | jq 'length')
    if [[ "$count" -eq 0 ]]; then
        echo "  (no images found)"
        echo ""
        return
    fi

    printf "  %-4s %-10s  %-22s  %s\n" "  " "TAG (8-char)" "PUSHED AT" "DIGEST"
    printf "  %-4s %-10s  %-22s  %s\n" "  " "----------" "----------------------" "------------"

    echo "$images" | jq -r '.[] | [
        (.imageTags // ["<untagged>"])[0],
        (.imagePushedAt | todate),
        (.imageDigest // "")
    ] | @tsv' | while IFS=$'\t' read -r tag pushed_at digest; do
        local short_tag="${tag:0:8}"
        local short_digest="${digest:7:12}"   # strip "sha256:" prefix, take 12 chars
        local marker="  "
        [[ "$tag" == "$active_tag" ]] && marker="★ "
        printf "  %s %-10s  %-22s  %s\n" "$marker" "$short_tag" "$pushed_at" "$short_digest"
    done
    echo ""
}

# ── Current image tags ────────────────────────────────────────────────────────

echo "Fetching currently deployed images from ECS ..."
BACKEND_ACTIVE=""
[[ -n "$CLUSTER" && -n "$BACKEND_SERVICE" ]] && \
    BACKEND_ACTIVE=$(current_image_tag "$CLUSTER" "$BACKEND_SERVICE")

APP_SERVICE=$(pulumi -C "$PULUMI_DIR/app" stack output --stack "$STACK" ecsServiceName 2>/dev/null || echo "")
WWW_SERVICE=$(pulumi -C "$PULUMI_DIR/www" stack output --stack "$STACK" ecsServiceName 2>/dev/null || echo "")
APP_ACTIVE=""
WWW_ACTIVE=""
[[ -n "$CLUSTER" && -n "$APP_SERVICE" ]] && \
    APP_ACTIVE=$(current_image_tag "$CLUSTER" "$APP_SERVICE" 2>/dev/null || echo "")
[[ -n "$CLUSTER" && -n "$WWW_SERVICE" ]] && \
    WWW_ACTIVE=$(current_image_tag "$CLUSTER" "$WWW_SERVICE" 2>/dev/null || echo "")

echo ""

# ── Listings ──────────────────────────────────────────────────────────────────

list_repo_images "BACKEND  (api.dummer.us)" "$BACKEND_REPO" "$BACKEND_ACTIVE"
list_repo_images "APP      (app.dummer.us)" "$APP_REPO" "$APP_ACTIVE"
list_repo_images "WWW      (pm-demo.dummer.us)" "$WWW_REPO" "$WWW_ACTIVE"

# ── Rollback instructions ─────────────────────────────────────────────────────

cat <<'EOF'
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  HOW TO ROLL BACK

  1. Find the task definition revision that used the target image:
       aws ecs list-task-definitions \
         --family-prefix <task-family-prefix> \
         --sort DESC --output table

  2. Describe a specific revision to confirm its container image:
       aws ecs describe-task-definition \
         --task-definition <family>:<revision> \
         --query 'taskDefinition.containerDefinitions[0].image'

  3. Roll the service back to that revision:
       aws ecs update-service \
         --cluster <cluster> \
         --service  <service> \
         --task-definition <family>:<revision>

  4. Wait for the rollback to stabilise:
       aws ecs wait services-stable \
         --cluster <cluster> --services <service>

  Stack outputs for this environment ($STACK):
    cluster (foundation):  $CLUSTER
    backend service:       $BACKEND_SERVICE
    backend repo:          $BACKEND_REPO
    app service:           $APP_SERVICE
    www service:           $WWW_SERVICE

  Substitute values from the listings above.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EOF
