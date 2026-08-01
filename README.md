# aventure

Bun workspaces monorepo for the Aventure platform.

## Structure

```
aventure/
├── apps/
│   ├── crew/        React 18 + TS + Vite + Tailwind  (crew-facing app, :5173)
│   └── venue/       React 18 + TS + Vite + Tailwind  (venue-facing app, :5174)
├── packages/
│   └── shared/      Shared domain types + design system (@aventure/shared)
├── api/             Node + TypeScript backend (@aventure/api, :3001)
├── supabase/        Database schema, migrations, seed data
├── tsconfig.base.json
└── package.json     Workspaces root
```

## Getting started

Requires [Bun](https://bun.sh) (≥ 1.3).

```bash
bun install          # install all workspace dependencies

bun run dev:crew     # run the crew app   (http://localhost:5173)
bun run dev:venue    # run the venue app  (http://localhost:5174)
bun run dev:api      # run the api        (http://localhost:3001)

bun run typecheck    # typecheck every workspace
bun run build        # build every workspace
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
| `@aventure/crew`  | `apps/crew`        | Crew-facing web app                |
| `@aventure/venue` | `apps/venue`       | Venue-facing web app               |
| `@aventure/shared`| `packages/shared`  | Shared types + design system       |
| `@aventure/api`   | `api`              | Backend HTTP API                   |

See [`supabase/README.md`](./supabase/README.md) for database workflows.
