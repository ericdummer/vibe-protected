# Frontend — Claude Guidance

Auto-loaded for all work in `frontend/`. Follow without exception unless the user explicitly overrides.

## Rules

All frontend rules live in `.claude/context/frontend-nextjs.md`. Read it before writing any frontend code.

When building or modifying any UI component, also read `.claude/context/frontend-components.md` — it covers component placement, the theme system, CSS var contract, and the component lookup/promotion workflow.

Key topics covered there:
- Pinned versions (Next.js 16, Node 24, React 19) — do not upgrade without instruction
- Two-zone architecture (app + www), zone boundaries, cross-zone navigation via `APP_URL`
- `proxy.ts` auth middleware (Next.js 16 rename from `middleware.ts`)
- Route rules — `PUBLIC_PATHS`, `PERSONA_HOME`, basePath removal
- Route map (all current routes with auth requirements)
- Sitemap ownership
- README maintenance checklist

Persona definitions: `.claude/context/personas.md` *(create this file when adding the first persona)*

## Quick Commands

```bash
# From frontend/ — pnpm only, never npm or yarn
pnpm install             # install all workspace deps
pnpm dev                 # start all apps (turbo)
pnpm build               # build all apps (turbo)
pnpm --filter @frontend/app dev    # start app zone only (port 3001)
pnpm --filter @frontend/www dev    # start www zone only (port 3000)
```

## Zone & Route Summary

| Zone | Directory | Domain | Dev port |
|---|---|---|---|
| Marketing site | `apps/www` | `pm-demo.dummer.us` | 3000 |
| App | `apps/app` | `app.dummer.us` | 3001 |

For the full route map see `.claude/context/frontend-nextjs.md`.
