# docs/

What each file here is, and how far to trust it. Read this before acting on
anything in this folder: several files are point-in-time records of a past
session, and they read like standing instructions.

- **Canonical**: the current source of truth. If code disagrees, one of them is a bug.
- **Working**: an active plan or runbook. Mostly right, check against the code.
- **Historical**: a snapshot of a past session. Useful for *why*, never for *what to do now*.

| File | Status | What it is |
|---|---|---|
| [`product-spec.md`](./product-spec.md) | Canonical | What Aventure is: the marketplace, the three booking channels, money, launch scope. Outranks everything else here. |
| [`venue-workflow.md`](./venue-workflow.md) | Canonical | The venue's journey through `apps/venue`, screen by screen. The colour values in its header are the old Golden Hour palette; `design/DESIGN-SYSTEM.md` wins on tokens. |
| [`build-plan.md`](./build-plan.md) | Canonical | How the product gets built and launched: the gstack method, team, phase order. |
| [`deploy.md`](./deploy.md) | Working | Runbook for shipping `apps/venue` to Vercel: env vars, rollback, post-deploy checks. |
| [`mobile-build-plan-2dev.md`](./mobile-build-plan-2dev.md) | Working | How two developers split the consumer-app backlog. References `apps/mobile/TODOS.md` by M-number; that file is the live status, this is the plan. |
| [`venue-supabase-build-plan.md`](./venue-supabase-build-plan.md) | Historical | The approved 2026-07-31 plan for wiring the venue app to Supabase. Shipped. Its `file:line` references are to commit `9ebe193`. |
| [`venue-auth-v0-design.md`](./venue-auth-v0-design.md) | Historical | Office-hours design for venue auth (2026-06-23). Shipped. |
| [`auth-status.md`](./auth-status.md) | Historical | Status report from the 2026-07-23 auth pass. **Snapshot, not a setup guide.** It recorded the wrong database pooler port as correct for a month (M85). For env setup use `apps/mobile/.env.example`. |
| [`build-tasks.md`](./build-tasks.md) | Historical | The task list for the consumer-app colour refresh. Its Task 0 night-time gate is still unconfirmed (M78). |
| [`player-app-design-sprint.md`](./player-app-design-sprint.md) | Historical | 2026-06-27 office-hours output for the consumer app. Its "reveal stays in Golden Hour" decision was later superseded by the palette refresh and dusk mode. |
| [`reference/`](./reference/) | Reference | Competitive teardowns (`222-analysis.md`). Input to decisions, not decisions. |

## Where the live status is

Not in this folder. Open work is tracked in:

- [`/TODOS.md`](../TODOS.md): venue app, design system, cross-cutting items.
- [`/apps/mobile/TODOS.md`](../apps/mobile/TODOS.md): the consumer app, by M-number.
- [`/CHANGELOG.md`](../CHANGELOG.md): what has shipped, by version.

## Adding a file

Add a row here in the same change, with a status. A doc with no row is the
problem this file exists to stop.
