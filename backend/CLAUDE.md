# Backend — Claude Guidance

Auto-loaded for all work in `backend/`. Follow without exception unless the user explicitly overrides.

## Quick Commands

```bash
# All commands run inside Docker
docker compose run api pytest                               # run all tests
docker compose run api pytest tests/test_api.py -v        # single file
docker compose run api pytest --cov=app --cov-report=term-missing  # with coverage
docker compose run api alembic upgrade head                # apply migrations
docker compose run api alembic revision --autogenerate -m "<msg>"  # generate migration

# Lint & format (can run locally if ruff is installed, or via Docker)
ruff check .           # lint
ruff format --check .  # format check
ruff check --fix .     # auto-fix
ruff format .          # auto-format
```

Run `ruff check` and `ruff format` before every commit.

## Context Docs — Load Before Working in This Domain

| Context doc | When to load |
|---|---|
| `.claude/context/api-fastapi.md` | Any FastAPI route, schema, service, or repository |
| `.claude/context/db-rds.md` | Any SQLAlchemy model, Alembic migration, or query |
| `.claude/context/security-iam.md` | Any IAM auth, credentials, or AWS SDK usage in backend code |
| `.claude/context/security-secrets.md` | Any secrets, env vars, or encrypted columns |

## Skills

| Skill | When to use |
|---|---|
| `/fast-api` | Expert mode for FastAPI/REST architecture |
| `/rds` | Expert mode for DB schema review |
| `/db-migrate` | Step-by-step migration creation procedure |
| `/security-review` | Audit backend code against all security mandates |
