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
├── api/             Node + TypeScript backend (@aventure/api, :3001) — STUB, see below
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

cp apps/venue/.env.example apps/venue/.env.local    # then fill in the two values
bun run dev:venue    # run the venue app  (http://localhost:5174)

bun run dev:api      # run the api stub   (http://localhost:3001, serves /health only)

bun run typecheck    # typecheck every workspace
bun run test:db      # run the migration test suite (PGlite, no credentials needed)
bun run build        # build every workspace
```

**Do the `cp` before `dev:venue`.** Without it the app boots to an error screen,
because Vite reads env at startup and there is nothing to read. The two values come
from the Supabase dashboard under Project Settings, and both are safe in a browser
bundle: row-level security is the boundary, not key secrecy. Vite inlines them at
build time, so editing `.env.local` means restarting the dev server.

**`api/` is a placeholder.** It answers `GET /health` and returns an empty list
from `GET /venues`, and that is all. Nothing in either app calls it: the venue app
and the consumer app both talk to Supabase directly, and server-side work runs in
Postgres functions and `supabase/functions`. If `dev:api` starts and serves
nothing useful, you have not broken it. The real backend (the AI matching layer)
is tracked as M54 in `apps/mobile/TODOS.md`.

`bun run test:db` needs no credentials at all. It runs every migration against an
in-process Postgres, so it is the one command that works on a fresh clone before
any setup, and the fastest way to prove the checkout is sound.

The consumer app is separate tooling:

```bash
cd apps/mobile
npm install                          # root `bun install` does not cover this
cp .env.example .env                 # then fill in the two EXPO_PUBLIC_ values
npm run start                        # Expo dev server
npm run typecheck
```

Only the two `EXPO_PUBLIC_` values are needed to run the app. Everything below the
line in `apps/mobile/.env.example` is optional admin credentials for applying
migrations, and you do not need them, or a service role key, to develop.

## Deploying

The venue app deploys to Vercel from [`apps/venue/vercel.json`](./apps/venue/vercel.json).
See [`docs/deploy.md`](./docs/deploy.md) for project settings, the two build-time env
vars, rollback, and the post-deploy checklist.

Read the checklist before shipping: the doorbell link (`/requests/:id?t=...`) is a
cold deep link, so a host without an SPA fallback rewrite 404s it and venues cannot
answer bookings.

The doorbell is delivered by **email**, not SMS. Buying a phone number needs
government ID verification this project does not have, so delivery goes through
Resend. Some older docs and a `venues.doorbell_phone` column still say SMS; nothing
sends to that column.

## Workspaces

| Package           | Path               | Description                        |
| ----------------- | ------------------ | ---------------------------------- |
| `@aventure/venue` | `apps/venue`       | Venue-facing web app               |
| `@aventure/shared`| `packages/shared`  | Shared types + design system       |
| `@aventure/api`   | `api`              | Backend HTTP API (stub until M54)  |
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
