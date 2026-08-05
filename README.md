# aventure

Bun workspaces monorepo for the Aventure platform.

## Structure

Two apps, two sides of one marketplace.

```
aventure/
├── apps/
│   ├── mobile/      Expo / React Native  (THE CONSUMER APP, iOS-first)
│   └── venue/       React 18 + TS + Vite + Tailwind  (venue-facing app, :5174)
├── packages/
│   └── shared/      Shared domain types + design system (@aventure/shared)
├── api/             Node + TypeScript backend (@aventure/api, :3001)
├── supabase/        Database schema, migrations, seed data
├── design/          Design workspace (prototypes, tokens, references)
├── tsconfig.base.json
└── package.json     Workspaces root
```

`apps/mobile` is the product a customer downloads. It is **excluded from the bun
workspace** (`"!apps/mobile"` in package.json) and uses its own npm + Expo
tooling, so `bun install` at the root does not install its dependencies. Run
`npm install` inside `apps/mobile` once, before anything else there.

`bun run typecheck` at the root does cover it, because `bun --filter '*'` walks
the directory tree rather than the workspace list. That only works after the
`npm install` above, since it typechecks against mobile's own `node_modules`.

There is no `apps/crew`. It was a wrong-domain scaffold, deleted 2026-08-05 after
misrouting consumer-app work twice.

## Getting started

Requires [Bun](https://bun.sh) (≥ 1.3).

```bash
bun install          # install all workspace dependencies

bun run dev:venue    # run the venue app  (http://localhost:5174)
bun run dev:api      # run the api        (http://localhost:3001)

bun run typecheck    # typecheck every workspace
bun run test:db      # run the migration test suite (PGlite, no credentials needed)
bun run build        # build every workspace
```

The consumer app is separate tooling:

```bash
cd apps/mobile
npm install
npm run start        # Expo dev server
npm run typecheck
```

## Deploying

The venue app deploys to Vercel from [`apps/venue/vercel.json`](./apps/venue/vercel.json).
See [`docs/deploy.md`](./docs/deploy.md) for project settings, the two build-time env
vars, rollback, and the post-deploy checklist.

Read the checklist before shipping: the SMS doorbell link (`/requests/:id?t=...`) is a
cold deep link, so a host without an SPA fallback rewrite 404s it and venues cannot
answer bookings.

## Workspaces

| Package           | Path               | Description                        |
| ----------------- | ------------------ | ---------------------------------- |
| `@aventure/venue` | `apps/venue`       | Venue-facing web app               |
| `@aventure/shared`| `packages/shared`  | Shared types + design system       |
| `@aventure/api`   | `api`              | Backend HTTP API                   |
| (not a workspace) | `apps/mobile`      | Consumer app, own npm + Expo tooling |

See [`supabase/README.md`](./supabase/README.md) for database workflows.

## Before you touch the database

**Never run `supabase db reset` against the live project.** It drops every table
and replays migrations from scratch, which against production is total data loss.

The migration ledger was reconciled on 2026-08-05 (M92), so `supabase migration
list` now reports 35 applied and 1 pending correctly. Apply single migrations
with `scripts/deploy-migration.mjs`, which records its own ledger row in the same
transaction as the DDL. Use `--dry-run` first: it runs the migration for real and
rolls back, so it proves the thing applies rather than only that it parses.

Full detail in [`supabase/README.md`](./supabase/README.md).
