# Contributing

How two or more people work on this repo without colliding. Start with
[`README.md`](./README.md) to get a running app; this file is about the
conventions around a change, not the code in it.

## Which app is which

| You want to change | It lives in | Tooling |
|---|---|---|
| What a customer downloads | `apps/mobile` | npm + Expo, **not** in the bun workspace |
| What a venue uses | `apps/venue` | bun |
| Types or tokens both use | `packages/shared` | bun |
| The database | `supabase/` | migrations + PGlite tests |

There is no `apps/crew`. Consumer-app work goes in `apps/mobile`.

Open work is tracked by id: `M<n>` in [`apps/mobile/TODOS.md`](./apps/mobile/TODOS.md),
named items in [`TODOS.md`](./TODOS.md). Put the id in your branch, commit and
PR title so the trail can be followed back.

## Branches

```
<area>/<short-description>[-m<id>]
```

`area` is one of `mobile`, `venue`, `db`, `docs`, `chore`. Examples:
`mobile/invite-copy-m30`, `db/currency-column`, `docs/contributing-m94`.

Branches created by tooling (`claude/...` sessions) keep their generated name.
Never push to `main` directly.

## Versions are claims, and they are load-bearing

`VERSION` holds a **four-part** version, `MAJOR.MINOR.PATCH.MICRO`
(read the file for the current value). `/ship` bumps it and refuses a three-part value.

The version is also how two open PRs avoid colliding: `/landing-report` flags
two branches that claim the same number. So:

1. Bump `VERSION` and add the matching `CHANGELOG.md` entry **in the PR**, not
   after merge.
2. Before opening, check no other open PR already claims that number. If one
   does, take the next slot.
3. If `main` moves past your claim before you merge, re-bump rather than merge
   with a stale number.

### Which part to bump

| Bump | When | Example |
|---|---|---|
| MICRO | Repairs, docs, onboarding fixes. Nothing a user can newly do. | `0.1.0.1` reconcile the migration ledger |
| PATCH | A capability that did not exist, inside the current phase. | `0.1.1.0` the app can be built |
| MINOR | A phase boundary in `docs/build-plan.md`. | — |
| MAJOR | Public launch. | — |

## Pull requests

- **Title starts with `v<VERSION>`**, then a plain sentence about the outcome:
  `v0.1.1.0 the app can be built (M1, M2, M96)`. Tooling reads the prefix.
- The body says what changed for a person using the app, what was verified and
  how, and what is still open.
- One logical change per commit. Commit subjects use
  `type(scope): summary`, e.g. `fix(mobile): ...`, `docs: ...`, `chore: ...`.

## What gates a merge

All of these, every time:

1. `bun run typecheck` exits 0 at the root (it covers `apps/mobile` too, once
   `npm install` has been run there).
2. `bun run test:db` is green. Required for anything touching `supabase/`, and
   cheap enough to run always.
3. `/review` has been run on the diff and its findings are fixed or answered.
4. Any failure you believe is pre-existing is **proven** pre-existing by
   running the same command on `origin/main`, not asserted.

## Database changes

Read the migration rules in [`apps/mobile/AGENTS.md`](./apps/mobile/AGENTS.md)
before writing one. In short: never `supabase db reset` against production;
pick a filename prefix greater than `ls supabase/migrations | tail -1`; never
edit an applied migration, add a new one with `create or replace`; apply with
`scripts/deploy-migration.mjs --dry-run` first.

## Docs

Adding a file to `docs/`? Add its row to [`docs/README.md`](./docs/README.md)
with a status (canonical, working, historical) in the same change.
