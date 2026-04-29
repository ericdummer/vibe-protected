# Stage Environment — Remaining Setup Steps

Complete these steps in order after merging the current branch.

---

## 1. Bootstrap the Stage VPC

If a dedicated stage VPC doesn't exist yet, create one:

```bash
cd bootstrap-aws
./create-vpc.sh
# When prompted: region=us-west-2, environment=stage
```

This produces `stage-vpc-outputs.json` with the VPC and subnet IDs.

---

## 2. Fill in `terraform/stage.tfvars`

Open `terraform/stage.tfvars` and populate the four empty fields with the values
from `stage-vpc-outputs.json`:

```hcl
vpc_id             = "vpc-xxxxxxxxxxxxxxxxx"
public_subnet_ids  = ["subnet-xxx", "subnet-xxx"]
private_subnet_ids = ["subnet-xxx", "subnet-xxx"]
db_subnet_ids      = ["subnet-xxx", "subnet-xxx"]
```

Commit and push this change.

---

## 3. First Stage Infra Deploy

Bootstrap the stage app infrastructure. This creates the ECR repo, ECS cluster,
RDS instance, ALB, etc.

Run the existing manual workflow dispatch from the GitHub Actions UI:
- **environment:** `stage`
- **terraform_action:** `apply`
- **registry:** `ecr`

Or locally:

```bash
cd terraform

terraform init -backend-config="key=stage/terraform.tfstate"

terraform apply -var-file="stage.tfvars"
```

---

## 4. Set GitHub Actions Variables

Go to **GitHub → Settings → Secrets and variables → Actions → Variables** and add:

| Variable | Value |
|---|---|
| `STAGE_ECR_REPOSITORY_URL` | `terraform -chdir=terraform output -raw ecr_repository_url` (run after step 3) |

Confirm these existing variables are also set (required by the manual deploy path):

| Variable | Description |
|---|---|
| `AWS_REGION` | e.g. `us-west-2` |
| `AWS_DEPLOY_ROLE_ARN` | IAM role assumed by GitHub Actions |
| `AWS_VPC_ID` | VPC for manual (dev) deploys |
| `AWS_PUBLIC_SUBNET_IDS_JSON` | JSON array string, e.g. `["subnet-xxx","subnet-xxx"]` |
| `AWS_PRIVATE_SUBNET_IDS_JSON` | JSON array string |
| `AWS_DB_SUBNET_IDS_JSON` | JSON array string |

---

## 5. Configure Branch Protection on `main`

**GitHub → Settings → Branches → Add branch protection rule**

- Branch name pattern: `main`
- ✅ Require a pull request before merging
- ✅ Require status checks to pass before merging
  - Required checks (type each name to search):
    - `test`
    - `ruff`
    - `analyze`
    - `trivy-scan`
    - `trivy-docker-scan`
- ✅ Require branches to be up to date before merging
- Save changes

---

## 6. Smoke Test

1. Open a PR with a deliberate failing test → confirm merge is blocked.
2. Fix the test → confirm all 5 checks go green and merge is unblocked.
3. Merge the PR, then trigger **Actions → AWS ECS Deploy** manually:
   - **environment:** `stage`, **terraform_action:** `apply`, **registry:** `ecr`
4. Confirm the deploy job succeeds in GitHub Actions.
5. Hit the stage ALB DNS and confirm HTTP 200.

```bash
cd terraform
terraform init -backend-config="key=stage/terraform.tfstate"
terraform output alb_dns_name
```
