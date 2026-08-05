# aventure

## Product context

Read [`docs/product-spec.md`](./docs/product-spec.md), [`docs/build-plan.md`](./docs/build-plan.md), and [`docs/venue-workflow.md`](./docs/venue-workflow.md) for full product context.

## Repo layout

- `apps/venue` — venue-facing web app (React + Vite + Tailwind, bun workspace). The supply side: booking dashboard, calendar, offerings, earnings.
- `apps/mobile` — **the consumer app** (Expo / React Native, iOS-first). The demand side. Excluded from the bun workspace; uses its own npm + Expo tooling. See [`apps/mobile/AGENTS.md`](./apps/mobile/AGENTS.md).

> There is no `apps/crew`. It was a wrong-domain scaffold (event-staffing, not
> this product) that never had a working typecheck, and it was deleted on
> 2026-08-05 after misrouting consumer-app work twice. The consumer app is
> `apps/mobile`. Recover from git history if you ever need the shell.
- `packages/shared` — shared domain types + design system
- `api` — Node + TypeScript backend
- `supabase` — schema, migrations, seed data. Migration validation (PGlite, in-memory Postgres) lives in `supabase/tests/`; run `bun run test:db` from the root before applying any trigger/RLS migration. `scripts/deploy-migration.mjs` applies one migration file to the live project.
- `design/` — design workspace (prototypes, tokens, references). See [`design/CLAUDE.md`](./design/CLAUDE.md), [`design/SCREENS.md`](./design/SCREENS.md), [`design/DESIGN-SYSTEM.md`](./design/DESIGN-SYSTEM.md). Formerly the separate `aventure-design` repo.

## gstack

This project uses [gstack](https://github.com/garrytan/gstack) for browsing and workflows.

- **Web browsing:** Use the `/browse` skill from gstack for ALL web browsing.
- **Never** use `mcp__claude-in-chrome__*` tools.

Install gstack (per teammate, once):

```
git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup
```

### Available gstack skills

`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/plan-design-review`, `/design-consultation`, `/design-shotgun`, `/design-html`, `/review`, `/ship`, `/land-and-deploy`, `/canary`, `/benchmark`, `/browse`, `/connect-chrome`, `/qa`, `/qa-only`, `/design-review`, `/setup-browser-cookies`, `/setup-deploy`, `/setup-gbrain`, `/retro`, `/investigate`, `/document-release`, `/document-generate`, `/codex`, `/cso`, `/autoplan`, `/plan-devex-review`, `/devex-review`, `/careful`, `/freeze`, `/guard`, `/unfreeze`, `/gstack-upgrade`, `/learn`
