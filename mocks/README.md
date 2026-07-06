# Mock API Server

Local mock server for third-party APIs used by this service. Runs as a Docker Compose service alongside the main stack and is always-on — no profile flag needed.

## URLs

| URL | Purpose |
|---|---|
| `http://localhost:9000/health` | Health check |
| `http://localhost:9000/qbo/docs` | QBO Swagger UI |

## Start / stop

```bash
docker compose up mocks -d        # start
docker compose logs -f mocks      # tail logs
docker compose stop mocks         # stop
```

The server hot-reloads on code changes — no rebuild needed when editing routes or fixtures.

## Auth

All endpoints require a Bearer token:

```
Authorization: Bearer <QBO_MOCK_TOKEN>
```

`QBO_MOCK_TOKEN` is set in `.env`. The default in `.env.example` is `mock-token-qbo`.

## ID-based response routing

The first three digits of the integer resource ID determine the HTTP status returned. IDs 1–399 return the happy-path fixture. Sentinel IDs trigger errors that mirror real QBO response shapes.

| ID prefix | HTTP status | Fault type |
|---|---|---|
| `400` | 400 | ValidationFault / Error parsing query |
| `401` | 401 | AUTHENTICATION (lowercase keys — QBO auth quirk) |
| `403` | 403 | AUTHORIZATION |
| `404` | **400** | ValidationFault / Object Not Found (QBO returns 400, not 404) |
| `409` | 409 | SERVICE_EXCEPTION / Duplicate Entity |
| `422` | 422 | ValidationFault |
| `500` | 500 | SystemFault |
| `503` | 503 | SystemFault |
| `1`–`399` | 200 | happy path |

Example:
```bash
# Happy path
curl -H "Authorization: Bearer mock-token-qbo" http://localhost:9000/qbo/v3/company/123/account/1

# Not found (QBO actually returns HTTP 400 for missing objects)
curl -H "Authorization: Bearer mock-token-qbo" http://localhost:9000/qbo/v3/company/123/account/404

# Server error
curl -H "Authorization: Bearer mock-token-qbo" http://localhost:9000/qbo/v3/company/123/account/500
```

## Directory structure

```
mocks/
  QBO/                              # Postman collections — source of truth for endpoint shapes
  server/
    main.py                         # FastAPI app — mounts all provider sub-apps
    auth.py                         # QBOAuthFailed exception + require_qbo_token dependency
    errors.py                       # QBO-shaped error builder (verified against sandbox)
    apps/
      qbo.py                        # QBO sub-app — /qbo/docs, routes QBOAuthFailed exceptions
    routers/
      qbo/
        utils.py                    # Shared helpers: load_fixture, resolve_status, timestamp
        query.py                    # POST /query — parses FROM clause, dispatches to fixture
        accounts.py                 # GET/POST /account and /account/{id}
        invoices.py                 # GET/POST /invoice and /invoice/{id} (incl. delete/void)
    fixtures/
      qbo/
        account.json                # Canonical Account object (field-verified against sandbox)
        invoice.json                # Canonical Invoice object
    requirements.txt
    Dockerfile
```

## QBO endpoints

### Accounts

| Method | Path | Notes |
|---|---|---|
| `GET` | `/qbo/v3/company/{companyId}/account/{id}` | ReadById — ID routing |
| `POST` | `/qbo/v3/company/{companyId}/account` | Create (no `Id` in body) or Update (`Id` in body) |
| `POST` | `/qbo/v3/company/{companyId}/query` | ReadAll — `SELECT * FROM Account` |

### Invoices

| Method | Path | Notes |
|---|---|---|
| `GET` | `/qbo/v3/company/{companyId}/invoice/{id}` | ReadById — ID routing |
| `POST` | `/qbo/v3/company/{companyId}/invoice` | Create or Update |
| `POST` | `/qbo/v3/company/{companyId}/invoice?operation=delete` | Delete — returns `{"status": "Deleted"}` |
| `POST` | `/qbo/v3/company/{companyId}/invoice?operation=void` | Void — returns zeroed `TotalAmt`/`Balance` |
| `POST` | `/qbo/v3/company/{companyId}/query` | ReadAll — `SELECT * FROM Invoice` |

The `companyId` is pass-through — the mock ignores it. Any value works.

## Adding a new entity

1. Create `fixtures/qbo/{entity}.json` — one canonical object, field-verified against the sandbox
2. Create `routers/qbo/{entity}s.py` — follow the pattern in `accounts.py` or `invoices.py`
3. Add `"{entity}": "{entity}"` to `_ENTITY_FIXTURE` in `routers/qbo/query.py`
4. Include the router in `apps/qbo.py`

## Adding a new provider (e.g. Plaid)

1. Add `routers/plaid/` and `fixtures/plaid/`
2. Add a `require_plaid_token` dependency in `auth.py` (new env var `PLAID_MOCK_TOKEN`)
3. Create `apps/plaid.py` — new FastAPI sub-app with its own exception handler
4. Mount it in `main.py` at `/plaid`
5. Add `PLAID_MOCK_TOKEN` to `.env.example` and the `mocks` service in `docker-compose.yml`

Provider docs will be at `http://localhost:9000/plaid/docs`.

## QBO fidelity tool

`tools/qbo/` is a companion CLI that runs scenarios against both the real QBO sandbox and this mock, printing side-by-side output so you can spot field gaps and error envelope differences.

```bash
docker compose run --rm qbo-tool                        # all scenarios
docker compose run --rm qbo-tool --scenario read_all    # one scenario
docker compose run --service-ports qbo-tool --auth      # OAuth2 browser flow (get initial tokens)
docker compose run --rm qbo-tool --refresh              # refresh expired access token
```

See [tools/qbo/](../tools/qbo/) for auth setup and scenario details.

## Error envelope shapes (verified against QBO sandbox)

Most errors follow the title-case Fault/Error/Message pattern:
```json
{
  "Fault": {
    "Error": [{ "Message": "...", "Detail": "...", "code": "..." }],
    "type": "ValidationFault"
  },
  "time": "2024-01-01T00:00:00.000-08:00"
}
```

**Exception — 401 auth failures use lowercase keys** (unique to QBO's auth layer):
```json
{
  "fault": {
    "error": [{ "message": "message=AuthenticationFailed; errorCode=003200; statusCode=401", "detail": "...", "code": "3200", "element": null }],
    "type": "AUTHENTICATION"
  }
}
```

**Exception — 404 (not found) returns HTTP 400**, not 404:
```json
{
  "Fault": {
    "Error": [{ "Message": "Object Not Found", "Detail": "Object Not Found : {0}", "code": "610" }],
    "type": "ValidationFault"
  }
}
```
