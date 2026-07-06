## Manual Deployment (ECS)

Infrastructure is split into 4 independent Pulumi stacks. Deploy order: `foundation` first, then
any of `backend`, `app`, `www` in any order.

### Full deploy (all stacks + migrations + seeding)

Use the helper script for a complete stage deploy:

```bash
DEV_SEED_PASSWORD=<your-password> ./infra/deploy-stage.sh
```

### Full teardown

Destroys all AWS resources for the stack in reverse order (service stacks first, foundation last). **This permanently deletes the RDS database and all data.**

```bash
./infra/teardown-stage.sh
```

You will be prompted to type the stack name (`stage`) to confirm before anything is destroyed. Each service stack failure is non-fatal so the script keeps going — foundation is always destroyed last.

This runs all 7 steps in order:
1. `foundation` — VPC, DB, Cognito, ALB, ECS cluster
2. Cognito user seeding — creates `demo-{persona}@dev.test` accounts
3. `backend` — FastAPI service (ECR + ECS task definitions)
4. `app` — app.dummer.us Next.js frontend
5. `www` — pm-demo.dummer.us marketing site
6. Alembic migrations — via ECS Fargate one-shot task
7. DB seeding — links Cognito users → Postgres (personas + tenants)

### Re-deploy a service stack (code-only change)

Use this when you've already run `pulumi up` locally and just need to ship new code.

**1. Authenticate Docker to ECR (pick the target stack):**
```bash
# backend
aws ecr get-login-password --region us-west-2 | \
  docker login --username AWS --password-stdin \
  $(cd infra/backend && pulumi stack output --stack stage ecrRepositoryUrl | cut -d/ -f1)
```

**2. Build and push the image:**
```bash
SHA=$(git rev-parse HEAD)
ECR_URL=$(cd infra/backend && pulumi stack output --stack stage ecrRepositoryUrl)
docker buildx build --platform linux/amd64 -t "$ECR_URL:$SHA" --push .
```

> **Always build with `--platform linux/amd64`** — ECS runs on x86_64 instances. Omitting the platform flag on Apple Silicon (ARM64) machines produces an ARM-only image that ECS cannot pull.

**3. Force a new ECS deployment:**
```bash
CLUSTER=$(cd infra/foundation && pulumi stack output --stack stage ecsClusterName)
SERVICE=$(cd infra/backend   && pulumi stack output --stack stage ecsServiceName)
aws ecs update-service --cluster "$CLUSTER" --service "$SERVICE" --force-new-deployment --region us-west-2
```

The app will be live once the new task reaches running state (~1–2 min).

### Full pulumi up per stack

```bash
cd infra/foundation && pulumi up --stack stage   # shared infra (manual only)
cd infra/backend    && pulumi up --stack stage   # FastAPI service
cd infra/app        && pulumi up --stack stage   # app.dummer.us Next.js
cd infra/www        && pulumi up --stack stage   # pm-demo.dummer.us Next.js
```

### Cognito user seeding (standalone)

To (re)create Cognito demo users without a full deploy:

```bash
POOL_ID=$(cd infra/foundation && pulumi stack output cognitoUserPoolId --stack stage)

COGNITO_USER_POOL_ID="$POOL_ID" \
DEVELOPER_NAME="demo" \
DEV_SEED_PASSWORD="<your-password>" \
  bash backend/scripts/seed-dev-users.sh
```

This creates (or resets passwords for) `demo-pm@dev.test`, `demo-resident@dev.test`, etc.
It is idempotent — safe to re-run at any time.

### Stage login credentials

| Email | Password | Lands on |
|---|---|---|
| `demo-admin@dev.test` | _(DEV_SEED_PASSWORD)_ | `/app/items` |

## Stage helper scripts

Operational ECS helpers live under `backend/scripts/`:

```bash
backend/scripts/seed-dev-users.sh          # create/reset Cognito users (local AWS CLI)
backend/scripts/run-migration.sh stage     # run Alembic migrations via ECS Fargate
backend/scripts/run-seed.sh stage          # run DB persona seeding via ECS Fargate
infra/tail-ecs-logs.sh stage               # tail ECS CloudWatch logs (any service)
```

## Rollback to a Previous Version

List all images and currently deployed tags across all services:
```bash
./infra/scripts/list-images.sh stage
```

List recent task definition revisions for a specific service:
```bash
CLUSTER=$(cd infra/foundation && pulumi stack output --stack stage ecsClusterName)
SERVICE=$(cd infra/backend    && pulumi stack output --stack stage ecsServiceName)
TASK_FAMILY=$(cd infra/backend && pulumi stack output --stack stage appTaskDefinitionFamily)
aws ecs list-task-definitions --family-prefix "$TASK_FAMILY" --region us-west-2 --sort DESC
```

Roll back to a specific revision (e.g. revision 3) — no rebuild needed:
```bash
aws ecs update-service --cluster "$CLUSTER" --service "$SERVICE" \
  --task-definition "$TASK_FAMILY:3" --region us-west-2
```

## Querying RDS and Redshift via the AWS Console

See [query-console.md](./query-console.md) for step-by-step instructions on connecting to both databases using the AWS Query Editor, including IAM setup, secret ARN lookups, and troubleshooting.
