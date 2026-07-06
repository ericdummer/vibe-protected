# Wireframes

Internal design reference for Best Renter. Not deployed via the standard ECS pipeline.

## Local dev

```bash
docker compose up wireframes    # starts at http://localhost:3002
```

## Manual deploy to Cloudflare Pages

**Prerequisites:**
- `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `CLOUDFLARE_ZONE_ID` set in your shell
- Node 24 + pnpm installed locally

**Build and deploy (handles project creation, custom domain, and DNS automatically):**
```bash
CLOUDFLARE_API_TOKEN=<token> CLOUDFLARE_ACCOUNT_ID=<account-id> CLOUDFLARE_ZONE_ID=<zone-id> ./infra/deploy-wireframes.sh
```

## CI/CD

`.github/workflows/deploy-wireframes.yml` auto-deploys on every push to `main` that touches `frontend/apps/wireframes/**` or `frontend/packages/ui/**`.

Requires `CLOUDFLARE_API_TOKEN` secret and `CLOUDFLARE_ACCOUNT_ID` repository variable in GitHub Actions (both already configured).
