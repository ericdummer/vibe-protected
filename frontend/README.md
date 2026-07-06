# Frontend

Next.js multi-zone application deployed via Pulumi + ECS Fargate on a shared ALB.

## Zones

| Zone | Directory | Domain | Dev port |
|---|---|---|---|
| `www` | `apps/www` | your-domain.com (configure in infra/www/Pulumi.stage.yaml) | 3000 |
| `app` | `apps/app` | app.your-domain.com (configure in infra/app/Pulumi.stage.yaml) | 3001 |

Each zone is an independent ECS Fargate service behind the shared ALB with host-based routing. Cross-zone navigation uses the `APP_URL` environment variable (`www` → `app`).

## Local development

```bash
# From the frontend/ directory
pnpm install

# Start each zone independently
cd apps/www && pnpm dev              # http://localhost:3000
cd apps/app && pnpm dev --port 3001  # http://localhost:3001
```

Local URLs:
- Marketing site: http://localhost:3000
- App login: http://localhost:3001/login

Auth requires Cognito — see `.env.local` setup below.

## Environment variables

`apps/app` requires a `.env.local` file:

```bash
cp apps/app/.env.local.example apps/app/.env.local
# Fill in AUTH_SECRET, COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID, COGNITO_CLIENT_SECRET
```

## Docker builds

Each app has two Dockerfiles:

| File | Purpose |
|---|---|
| `Dockerfile` | Production — multi-stage standalone build, used by ECS/CI |
| `Dockerfile.dev` | Local dev — installs deps and runs `pnpm dev` with hot reload |

`docker-compose.yml` uses `Dockerfile.dev`. CI uses `Dockerfile`.

Production build (for testing the production image locally):
```bash
# app zone
docker build --platform linux/amd64 \
  -f apps/app/Dockerfile \
  -t app .

# www zone
docker build --platform linux/amd64 \
  -f apps/www/Dockerfile \
  -t www .
```

## Deployment

Each zone deploys independently via GitHub Actions on push to `main`:
- `deploy-app-stage.yml` — triggers on `frontend/apps/app/**` changes
- `deploy-www-stage.yml` — triggers on `frontend/apps/www/**` changes

Manual deploy (runs `pulumi up` which builds images, pushes to ECR, and updates ECS):

```bash
cd infra/app && pulumi up --stack stage   # app zone
cd infra/www && pulumi up --stack stage   # www zone
```

## Health check

Each app exposes `GET /api/health` → `{ "status": "ok" }` (used by ALB health checks).
