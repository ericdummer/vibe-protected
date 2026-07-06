# GitHub Copilot Instructions

Coding guidance for GitHub Copilot in this repository. For full rule detail, read the context docs listed below — this file covers Copilot-specific concerns and summarizes the most commonly violated rules.

## Authoritative Context Docs

These files are the source of truth. When Copilot suggestions conflict with them, the context doc wins.

| Context doc | Covers |
|---|---|
| `.claude/context/api-fastapi.md` | FastAPI project structure, REST naming, HTTP status codes, async patterns, Alembic |
| `.claude/context/db-rds.md` | SQLAlchemy models, migrations, Redshift Zero-ETL, primary keys, soft deletes, encryption |
| `.claude/context/security-iam.md` | **HARD MANDATE**: IAM auth over DB passwords, no hardcoded AWS credentials, least-privilege |
| `.claude/context/security-vpc.md` | **HARD MANDATE**: VPC endpoints, private subnets for ECS, security group rules |
| `.claude/context/security-secrets.md` | **HARD MANDATE**: Secrets Manager in prod, no secrets in Git/state, Fernet column encryption |
| `.claude/context/frontend-nextjs.md` | Next.js 16 zones, proxy.ts auth middleware, route rules, pnpm workspace |

## FastAPI Project Structure

```
app/
├── main.py
├── api/
│   ├── router.py          # central include_router()
│   ├── dependencies.py    # shared Depends() helpers
│   └── v1/
│       └── <resource>.py  # one file per resource
├── core/
│   ├── config.py          # pydantic-settings + @lru_cache
│   └── security.py
├── db/
│   ├── database.py
│   └── base.py            # imports all models for Alembic autogenerate
├── models/                # SQLAlchemy ORM models
├── schemas/               # Pydantic request/response models
├── services/              # business logic
└── repositories/          # database queries
```

## Non-Negotiable Rules

### REST Naming
- Resource paths use **singular** nouns: `/user`, `/customer/123`, `/account/45/invoice`
- Never use verbs in URI paths: `GET /user`, not `GET /getUser`
- Use lowercase and hyphens: `/service-request`, not `/serviceRequest`

### FastAPI
- Every endpoint must declare `response_model`
- Use `async def` for all I/O endpoints
- Separate Pydantic schemas for input, output, and DB entities
- Add `model_config = ConfigDict(from_attributes=True)` on all response schemas
- Group endpoints with `APIRouter(prefix="/api/v1/...", tags=[...])`

### Status Codes
- 200 — GET, PUT, PATCH success
- 201 — POST success
- 204 — DELETE success (no body)
- 400 — invalid request data
- 401 — unauthenticated
- 403 — forbidden
- 404 — resource not found
- 409 — conflict (duplicate, stale)
- 429 — rate limited (**AWS WAF enforces this, not application code**)
- Never expose raw 500s for expected failures

### Database
- Table names: **singular, snake_case** (`user`, `property_manager`)
- Primary key: `id = Column(Integer, Identity(always=True), unique=True, nullable=False)`
- External/URL-exposed ID: `uuid` column (UUIDv7), not used for joins
- User-managed tables require: `created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_at`
- All `*_at` columns use `TIMESTAMPTZ`
- Soft delete via `deleted_at IS NULL` — never hard delete user-managed rows
- Use JSONB, never JSON
- Encrypted columns: append `_enc` suffix, use Fernet — never roll a custom cipher

### Secrets
- **Never** hardcode credentials, API keys, or connection strings in source code
- **Never** commit `.env` files (only `.env.example` with dummy values)
- In production: secrets come from **AWS Secrets Manager** via ECS task execution role
- Use `pydantic-settings` with `@lru_cache` for config — all values from env vars

```python
# ❌ NEVER
DATABASE_URL = "postgresql://admin:password@host/db"

# ✅ ALWAYS
from app.core.config import get_settings
settings = get_settings()  # reads DATABASE_URL from environment
```

### Configuration Pattern

```python
from functools import lru_cache
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str
    debug: bool = False

    model_config = {"env_file": ".env", "case_sensitive": False}

@lru_cache()
def get_settings() -> Settings:
    return Settings()
```

### Database Session

```python
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

## Code Quality

### Ruff (Required)

Run after every code change:

```bash
ruff check --fix .   # lint + auto-fix
ruff format .        # format
```

All Python code must pass `ruff check` and `ruff format --check` before a PR is opened.

### Testing

- `pytest` + `TestClient` for API tests
- Run inside Docker: `docker compose run api pytest`
- Unit and integration tests separated
- Mock external dependencies where practical
- Use `docker compose run api pytest --cov=app` for coverage

### SonarQube

After generating or modifying code files, call `analyze_file_list` if the SonarQube MCP tool is available. See `.github/instructions/sonarqube_mcp.instructions.md` for full usage.

## Docker

- Build images with platform `linux/amd64`
- Use multi-stage builds
- Run as non-root user
- Never copy `.env` into an image

## Git

Never commit: `.env`, `__pycache__`, credentials, local DB files
Always commit: `.env.example` (dummy values), `pyproject.toml`, source, tests, docs

## Scope and Enforcement

This file is assistant guidance, not a security control. Security is enforced through:
- Code review and branch protection
- CI: Trivy, CodeQL, Ruff, SonarQube
- Runtime IAM controls on ECS task roles
- AWS WAF on all public ALBs

Treat generated code as untrusted when it conflicts with the context docs above.
