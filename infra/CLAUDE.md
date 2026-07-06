# Infrastructure — Claude Guidance

Auto-loaded for all work in `infra/`. Follow without exception unless the user explicitly overrides.

## Pulumi Commands

Always use `--stack <stack>` inline. **Never run `pulumi stack select`** — it mutates shared state and breaks parallel workflows.

```bash
# Run from the specific project directory
cd infra/foundation && pulumi up --stack stage
cd infra/backend && pulumi preview --stack stage
cd infra/app && pulumi stack output ecrRepositoryUrl --stack stage
cd infra/www && pulumi up --stack stage
```

**Deploy order:** `foundation` must be deployed before any service stack.

| Directory | Project | Deploys |
|---|---|---|
| `infra/foundation/` | `foundation` | VPC, DB, Cognito, ALB, ECS cluster |
| `infra/backend/` | `backend` | FastAPI service (ECR + ECS + task definitions) |
| `infra/app/` | `app` | app.dummer.us Next.js service |
| `infra/www/` | `www` | pm-demo.dummer.us Next.js service |

## Context Docs — Load Before Working in This Domain

| Context doc | When to load |
|---|---|
| `.claude/context/infra-pulumi.md` | Any file under `infra/` — component model, IAM ownership, naming rules |
| `.claude/context/security-iam.md` | Any IAM role, policy, or ECS task definition |
| `.claude/context/security-vpc.md` | Any VPC, subnet, security group, or VPC endpoint |
| `.claude/context/security-waf.md` | Any ALB, WAF ACL, or rate-limiting change |
| `.claude/context/security-secrets.md` | Any Secrets Manager secret or encrypted value |

## Skills

| Skill | When to use |
|---|---|
| `/pulumi-infra` | Expert mode for Pulumi component architecture |
| `/new-pulumi-service` | Generate a new `http-api` service file |
| `/security-review` | Audit infra changes against all security mandates |
