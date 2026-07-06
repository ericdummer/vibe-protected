# Docker Compose Setup

Use this path when you want to run the full local stack in containers.

## Prerequisites

- Docker Engine or Docker Desktop
- Docker Compose (`docker compose`)
- AWS credentials configured (needed for Cognito auth — see [Auth Setup](../../README.md#local-auth-setup-first-time-per-developer))

## 1) Configure environment variables

Copy the example env file and edit it with your values:

```bash
cp .env.example .env
```

Set `COGNITO_USER_POOL_ID` and `COGNITO_APP_CLIENT_ID` from the dev Pulumi stack before starting.

## 2) Start services

From the repository root:

```bash
docker compose up --build
```

This starts:

| Service | Container | URL |
|---|---|---|
| `api` | `dev-api` | http://localhost:8000 |
| `db` | `dev-postgres` | localhost:5432 |
| `app` | `dev-app` | http://localhost:3001/app |
| `www` | `dev-www` | http://localhost:3000 |
| `mocks` | `dev-mocks` | http://localhost:9000 |

## 3) Verify

- Backend API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs
- Health: http://localhost:8000/health
- App login: http://localhost:3001/app/login
- Marketing site: http://localhost:3000
- Mock server health: http://localhost:9000/health
- Mock server docs: http://localhost:9000/docs

## 4) Stop services

```bash
docker compose down
```

Remove volumes (including local DB data):

```bash
docker compose down -v
```

## Useful commands

Run migrations:

```bash
docker compose run api alembic upgrade head
```

Run tests in the container:

```bash
docker compose run api pytest
```

View logs:

```bash
docker compose logs -f api
docker compose logs -f app
```

Back to docs index: [Docs index](../README.md)
Back to project overview: [README.md](../../README.md)
