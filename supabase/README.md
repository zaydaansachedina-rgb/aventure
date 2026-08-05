# Aventure venue app — Supabase schema

> ## NEVER run `supabase db reset` against the live project
>
> It drops every table and replays the migrations from scratch. Against
> production that is total data loss: every venue, booking, payout and account.
> There is no undo beyond a point-in-time restore.
>
> **The migration ledger does not match the files, and the CLI will tell you 36
> migrations are pending. They are not.** `supabase_migrations.schema_migrations`
> records 21 rows whose `version` values match no filename, while 35 of the 36
> files are genuinely applied and live. The mismatch is a bookkeeping defect
> (`scripts/deploy-migration.mjs` never wrote ledger rows), not a schema defect.
>
> The failure mode this warning exists to prevent: you see "36 pending", assume
> the database is behind, and reach for `db reset` to force it into line. That
> command believes the ledger and destroys the database that is actually correct.
>
> Tracked as **M92** in `apps/mobile/TODOS.md`. Until it is reconciled with
> `supabase migration repair`, treat `supabase migration up` and `supabase db
> push` against production as blocked too: the first non-idempotent file aborts
> and nothing after it runs.

Migrations live in `supabase/migrations/`, derived from the venue screens (V0–V10)
and `docs/venue-workflow.md`. They apply in filename order.

For a local or branch database, `supabase db reset` is the right tool and replays
everything cleanly. For the live project, apply one file at a time with
`scripts/deploy-migration.mjs`.

**Naming a new one: check the last file, do not trust the date.** Filename order
is the only thing that governs when a migration runs, and the existing prefixes
run ahead of real time (they reach `20260815000000`). Stamping a new file with
today's true date therefore sorts it *before* migrations that are already applied,
so it never runs in the right place. Run `ls supabase/migrations/ | tail -1` and
pick a higher prefix; go back to real dates once the calendar passes the highest
one.

**Applied migrations are immutable.** Change a shipped function by adding a new
migration with `create or replace`, the way `…20260811000000_matcher_hardening.sql`
replaces `…20260808000000_matcher.sql`. Editing the original leaves the live
database on the old definition with nothing recording the divergence.

## Migration order

| File | Holds |
|---|---|
| `…115900_helpers.sql` | `set_updated_at()` |
| `…120000_enums.sql` | all enum types |
| `…120050_shared_consumer.sql` | `profiles`, `crews`, `crew_requests` (crew-app owned) |
| `…120100_venues.sql` | `venues`, `venue_invites`, `owns_venue()` |
| `…120200_offerings.sql` | `offerings`, `offering_slots` (dormant) |
| `…120300_availability.sql` | `availability_hours`, `availability_overrides` |
| `…120400_bookings.sql` | `bookings`, `booking_notes`, `booking_roster`, `booking_offers` |
| `…120500_payouts.sql` | `stripe_accounts`, `payouts`, `payout_bookings` |
| `…120600_response_windows.sql` | dynamic response-window function + triggers |
| `…120700_availability_guard.sql` | closed-hours guard function + triggers |
| `…120800_rls.sql` | Row-Level Security policies |

## Dynamic response window (the core booking-timing rule)

A venue's response window is **never a flat 10 minutes** — crews book quests for a
future time. `compute_response_window(from_ts, starts_at, tz)` is the single source
of truth (`…120600`). It sets `bookings.request_expires_at` / `notify_after` and
`booking_offers.expires_at` / `notify_after` on insert, scaled to quest proximity:

- quest **≥ 48h** away → respond by **9:00 AM venue-local tomorrow**
- quest **≥ 12h** away → **3 hours**
- quest **≥ 3h** away → **60 minutes**
- quest **< 3h** away → **30 minutes**

Bounded so the window never runs past `starts_at − 60m` (room to route a backup) and
never below a 10-minute floor. `notify_after` holds the SMS out of quiet hours
(22:00–08:00 venue-local) for far-out quests; genuinely soon quests (lead < 6h) ping
immediately, even at night. Change the tiers in that one function — nothing else
hardcodes a timeout.

## Closed-hours guard

`booking_within_availability()` + BEFORE INSERT triggers (`…120700`) reject any
booking or offer whose slot falls outside the venue's `availability_hours` /
`availability_overrides`, so a closed-hours request never reaches a sleeping venue.
(Allows inserts when a venue has no hours configured yet, e.g. mid-onboarding.)

## Resolved decisions

The five open questions from the schema plan are now decided:

1. **One Supabase project**, shared by venue + crew apps, with **real foreign keys**.
   `bookings.crew_id` → `crews`, `crew_leader_user_id` / `booking_roster.user_id` →
   `profiles`, `booking_offers.crew_request_id` → `crew_requests`. Those tables are
   defined minimally in `…120050_shared_consumer.sql` and owned/extended by the crew
   app — if the crew app already defines them in the shared project, drop that
   migration and keep only the FKs.
2. **Offering duration** is a captured, **required** field: `offerings.duration_minutes
   NOT NULL`, added to V2 onboarding (`design/screens/venue-offerings`). It sets the
   V5 calendar slot length and `bookings.ends_at`. **Slot start times** are still held
   for later — `offering_slots` exists but stays dormant.
3. **Commission** → both: `venues.commission_rate` (current terms) and
   `bookings.commission_cents` (frozen per-booking snapshot, protects founding terms).
4. **Payout** → **per booking on completion**, with a worker auto-releasing 24h after
   `starts_at` as a failsafe. The V9 "by week" view is **display-only**. `payout_bookings`
   stays a link table to leave room for a future batch mode without a schema change.
5. **Booking notes** → typed `booking_notes` table, not fixed columns.

## Conventions

- UUID PKs, `timestamptz` everywhere, **money as integer cents**.
- Day-of-week `0 = Monday … 6 = Sunday` (matches V3 row order).
- Soft delete via `is_active` where rows are user-removable (`offerings`).
- RLS: a venue owner sees only their venue's data; engine/workers use the
  service-role key (bypasses RLS) for `bookings` / `booking_offers` / `payouts` /
  `venue_invites` inserts.

## Not yet modelled

- **Venue profile** (left-nav item, no screen yet): description, hero photo, gallery.
- Multi-staff logins (explicitly out of scope for launch).
