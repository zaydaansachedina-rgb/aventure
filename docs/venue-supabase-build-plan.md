# Venue app: Supabase wiring — build plan

Status: APPROVED 2026-07-31 · Branch: `kimi-build-auth` · Reviewed via `/autoplan`
(CEO + design + eng phases, 24 findings, 2 human gates).

This is the build spec. Every claim below was verified against code at commit `9ebe193`.
**Re-verify before trusting any file:line — the tree moves.**

---

## What you are building

`apps/venue` is the supply side of Aventure (B2B dashboard for experience venues —
escape rooms, bouldering gyms, axe throwing). Today its data layer
(`apps/venue/src/data/repo.ts`) is 10 mock getters returning module-scope constants.
The goal is a founding venue owner logging in and accepting a real booking.

**The obvious plan — "build auth, then swap the mocks" — was reviewed and rejected in
that order.** Read the next section before writing any code.

## Why the obvious order fails

Three blockers, each verified:

1. **Nothing creates a `venues` row.** `apps/venue/src/onboarding/OnboardingWizard.tsx`
   `submit()` is a `setTimeout` that writes nothing; the draft lives in localStorage via
   `useOnboardingDraft`. `venues` requires `name`, `venue_type`, `contact_name`,
   `doorbell_phone` NOT NULL, so no stub row can be created at signup. Auth-first means:
   sign up → `getVenue()` finds nothing → route to `/onboarding` → finish wizard → still
   nothing → `/onboarding` forever.
2. **A login guard on `/requests/:id` breaks the doorbell.** That route is deliberately
   outside the shell (`apps/venue/src/App.tsx`) because it opens from an SMS link. The
   response window is 60 min at ≥3h lead, **30 min under 3h, 10 min floor**
   (`supabase/migrations/20260626120600_response_windows.sql`). The SMS goes to
   `venues.doorbell_phone` — a front-desk phone — but RLS is single-owner
   (`owner_user_id = auth.uid()`), and multi-staff login is Phase 3. A password prompt
   inside that window routes the crew to a backup venue.
3. **There is no deployment.** No `vercel.json`, `netlify.toml`, `Dockerfile`,
   `fly.toml`, or `.github/` anywhere in the repo. `.env.example` points at
   `localhost:54321`.

Also note: the read path points at tables **nothing writes to**. There is no matcher, no
Twilio, and `api/src/index.ts` is a 34-line stub. Wiring reads perfectly still yields an
empty dashboard until something creates bookings. Plan the empty state accordingly.

---

## Step 1 — RLS hardening migration (no app code)

Purely additive, revertable, and **every hole here is exploitable the moment a browser
holds a session**. Do this first.

In `supabase/migrations/`:

- **S1 — `bookings`.** `bookings_update` (`20260626120800_rls.sql`) has no column list,
  and Supabase's default grant gives `authenticated` UPDATE on every column. A venue
  owner can set `payout_amount_cents` and `status='completed'` + `completed_at` from
  devtools — and `completed_at` is documented as the trigger that releases the payout
  (`20260626120500_payouts.sql`). Fix:
  ```sql
  revoke update on public.bookings from authenticated;
  grant update (status, responded_at, arrived_at, completed_at)
    on public.bookings to authenticated;
  ```
  Plus a `before update` trigger asserting `amount_cents`, `payout_amount_cents`,
  `commission_cents`, `venue_id`, `offering_id`, `starts_at`, `request_expires_at` are
  unchanged when the caller is not `service_role`.
- **S2 — `stripe_accounts`.** `stripe_accounts_all` is `FOR ALL`, so a venue can set its
  own `status='connected'` and `payouts_enabled=true`. Narrow to
  `for select using (owns_venue(venue_id))`; all writes come from the Stripe webhook via
  service role.
- **S3 — `venues`.** `venues_update` has no column list, so a venue can zero its own
  `commission_rate` and flip `is_founding` / `doorbell_verified`. Column-grant the
  editable fields only (`name`, `venue_type`, `venue_type_other`, `contact_name`,
  `doorbell_phone`, address fields, `timezone`, `accepting_bookings`).
- **S4 — crew PII leak.** `bookings.crew_id` is readable by the venue;
  `crew_members_insert` (`20260722100200_crew_rls.sql`) lets any authenticated user join
  a known `crew_id`; that then satisfies `profiles_select_crewmates`, exposing crew
  members' `first_name`, `last_initial`, `avatar_url`, **`date_of_birth`**. The existing
  TODO in `crew_rls.sql` says fix this before any discoverable-crew-id feature ships —
  **venue auth is that event.** Cheapest correct fix: column-grant `bookings` SELECT to
  omit `crew_id`, `crew_leader_user_id`, `payment_intent_id`, `commission_cents`. The
  venue app reads none of them (`BookingSummary` / `BookingDetail` use only snapshot
  columns).

**Test, written first:** `supabase/tests/verify-venue-rls.mjs`, modeled line-for-line on
`apps/mobile/scripts/verify-auth-rls.mjs` (which scored 23/23 live on the crew side).
Two real venue-owner accounts, real sessions, cleanup in `finally`. Assert owner A cannot
read/write B's rows, cannot update their own money columns, cannot set
`payouts_enabled`, cannot change `commission_rate`, cannot self-join a crew and read
profiles. **Every one of those assertions currently fails — the attacks work. That is the
point of writing it first.**

`bun run test:db` runs the PGlite suite.

## Step 2 — Onboarding persistence

A `security definer` RPC creating `venues` + `offerings` + `availability_hours`
atomically (PostgREST has no client-side transaction).

Blocked on fixing the draft first — it cannot currently produce a valid row:

- **T2.** `apps/venue/src/onboarding/types.ts` defines a local `VenueType` union with
  `"climbing"` and `"event_organizer"`, which **do not exist** in the `venue_type` enum
  (`20260626120000_enums.sql`) → `22P02` on insert. `bouldering_gym` is unreachable from
  the wizard. Delete the local union, import from `@aventure/shared`, map
  `climbing → bouldering_gym` and `event_organizer → other` + `venue_type_other`. Note
  the `venue_type_other_present` CHECK then requires `venue_type_other` non-null.
- **T3.** `offerings.duration_minutes` is NOT NULL and onboarding never collects it →
  `23502`. It also drives `bookings.ends_at`, which drives WeekGrid block heights.
- **T4.** `availability_hours` needs one row per open range per day. The draft has a
  single global `openTime`/`closeTime` and **no day selector**. Separately
  `maxGroupsPerNight` is validated as required but has no column in any table — give it
  one (`venues.daily_capacity`) or cut it.

## Step 3 — Tokenized doorbell (the actual product promise)

- Signed one-time token on `/requests/:id?t=…`, verified inside a `security definer` RPC
  scoped to that single booking. **No session required** — this is what survives the
  30-minute window and the front-desk phone.
- `respond_to_booking` RPC asserts `status = 'pending' AND request_expires_at > now()`
  **server-side** and returns a typed outcome: `accepted` / `already_answered` /
  `expired`. Mints `confirmation_reference` server-side with retry, ≥6 chars.
  - Why: `BookingRequestScreen.tsx` currently computes `expired` from the **browser
    clock**. A slow client leaves Accept enabled past the deadline, the UPDATE succeeds
    (no expiry predicate in RLS), and the sweeper may already have routed the crew to a
    backup — two venues confirmed for one crew.
  - `mintReference()` in that file draws 4 chars from a 32-char alphabet against a
    `unique` column. Collisions surface as raw `23505`.
- **Add `getRequest(id)`.** `BookingRequestScreen.tsx` calls `useParams()` and
  **discards the result**, then calls `getLiveRequest()` with no argument. With two
  pending bookings, the SMS link for booking B renders booking A — a venue accepting the
  wrong crew. Keep `getLiveRequest()` only for the nav badge and return a count
  (`AppShell.tsx` and `DashboardScreen.tsx` both hardcode `1` today).
- Instrument response latency and decline reason from day one. It is the only way to
  learn whether poor response rates come from the UI, a scheduling conflict, or price.

**Do not** implement the live request as `booking_offers`. That table has none of the
fields `BookingRequest` needs (no party size, no leader name, no money), and the tables
that do (`crew_requests`, `crews`) have RLS enabled with **zero policies** — a venue JWT
gets zero rows, always. The doorbell is a `bookings` row with `status='pending'`.

## Step 4 — Auth (OTP, not password)

Reuse `apps/mobile/src/lib/auth/` wholesale — `AuthProvider.tsx`, `errors.ts`, `log.ts`.
It shipped 2026-07-23 with 23/23 live RLS verification (`docs/auth-status.md`).

- **Use OTP, not password.** The password decision (`docs/venue-workflow.md`, 2026-06-23)
  was made when auth was a stub. Password requires forgot-password → transactional email
  → custom SMTP, which `docs/auth-status.md` lists as **not completed**. Supabase's
  built-in sender is rate-limited; onboarding several founding venues in one afternoon
  would fail most of them.
- **`detectSessionInUrl: true, flowType: 'pkce'`** in `apps/venue/src/lib/supabase.ts`.
  Mobile sets it `false` because it uses native OTP flows — copying that verbatim
  silently breaks any web recovery link. Comment the difference.
- **Three-state session provider** (`loading` / `signed_out` / `ready`) that redirects
  before any screen renders. Without it, RLS returning zero rows is indistinguishable
  from not-found, and two screens respond with confident falsehoods:
  `BookingDetailScreen` renders *"That booking isn't here"* and `BookingRequestScreen`
  renders *"This request is no longer open."* The mobile app already hit and fixed this
  exact bug — see the comment at the top of `apps/mobile/src/lib/auth/AuthProvider.tsx`.
- Preserve the intended path across login so an SMS deep link returns to
  `/requests/:id`, not the dashboard.
- **Add an account-type marker before the first venue signup.**
  `trg_auth_users_create_profile` (`20260723000000_auth_profiles_bootstrap.sql`) fires on
  every `auth.users` insert and there is no role column anywhere, so a venue owner
  silently becomes a consumer `profiles` row with NULL DOB — and the mobile
  `AuthProvider` force-routes NULL-DOB users into teen onboarding. Cheap now, a live-table
  data migration later.
- V0a's invite-link pre-fill **cannot work as designed**: `venue_invites` is RLS-enabled
  with zero policies (service-role only), so an anon read returns nothing. Either add a
  token-resolution RPC or drop the pre-fill.

## Step 5 — Read path

Do these three **before** swapping any getter. Retrofitting after six screens are live is
the expensive order.

- **`VenueProvider`** holding `{venue, timezone, session}`, fetched once above the router,
  gating render. Timezone is currently hardcoded in four files across ~20 call sites:
  `apps/venue/src/lib/format.ts` (`VENUE_TZ`, a default parameter),
  `components/WeekGrid.tsx` (`TZ`), `screens/dashboard/DashboardScreen.tsx` (inline), and
  `data/repo.ts` (`VENUE_TZ_DATE`). Real source is `venues.timezone`.
- **`useAsync` needs cache + invalidation.** Today it has neither, plus no cancellation.
  `Shell` remounts per navigation, so the dashboard costs ~8 requests, and after an
  accept nothing refetches — badge, dashboard and grid stay stale until a hard reload.
- **Generate `Database` types** (`supabase gen types typescript` into
  `packages/shared/`). Without them all 10 snake_case→camelCase mappers are unchecked
  `any`, which is exactly where the shape bugs below hide.

Then the getters:

- **Skip `getEarnings`.** No Stripe integration exists (`StripeConnectStub.tsx` is a
  stub, no SDK dependency), so live V9 is permanently "$0, payouts disabled" — which
  contradicts the recruitment pitch. `docs/venue-workflow.md` already says Stripe appears
  at first real payout, not onboarding.
- **Delete `requestAsSummary`.** It appends a synthetic pending row that the real query
  already returns → duplicate React keys and two blocks in one slot. The real query is
  simpler than the mock.
- **Fix status filtering.** Both list getters exclude only `cancelled`, but the enum has
  `declined`, `expired`, `no_show` too. `DashboardScreen.tsx` uses a binary ternary, so a
  declined booking renders a green "Confirmed" pill. Filter
  `.in('status', ['pending','confirmed','arrived','completed'])` and switch on the full
  union.
- **`getDashboardKpis` cannot be a PostgREST aggregate** (gated, version-dependent) and
  needs venue-local day/week boundaries. Make it one `security definer` SQL function.
  Note `dailyCapacity = 60` is fabricated and drives `occupancyPct` on the hero strip —
  either source it from Step 2's `daily_capacity` or cut the Occupancy KPI. An
  escape-room owner knows their own capacity.
- **`AvailabilityRange` needs an `id`.** `availability_hours` allows multiple rows per
  day (split shifts are the documented reason for the shape), but `WeekGrid.tsx` and
  `SettingsScreen.tsx` both `.find()` and silently drop every row after the first.
- **Postgres `time` serializes as `"11:00:00"`**, view models expect `"11:00"`.
  `.slice(0,5)` in the mapper, or the dirty-check in `SettingsScreen.tsx` marks the form
  dirty on load with no user edit.
- **`venues.city` and the address fields are nullable** but typed `string` in
  `VenueSummary` and fed into controlled inputs — a null flips the input to uncontrolled
  mid-render.
- **`getVenue()` must use `.maybeSingle()`**, not `.single()` — a signed-up owner with no
  venue yet gets `PGRST116` otherwise.
- **`WeekGrid` hardcodes `CAL_START=11 / CAL_END=23`** to match the seed. A venue open
  09:00–01:00 gets bookings clamped and post-midnight bookings dropped. Derive from
  `min(opens_at)` / `max(closes_at)`.
- **Every screen except Earnings ignores `useAsync`'s `error`**, collapsing network
  failure into the same path as empty.

**Refresh `supabase/seed.sql` first.** Every seeded timestamp is in the past
(`starts_at = 2026-07-10`), so the first live run shows zero KPIs, empty lists, empty
grid, no doorbell. Rewrite as `now()`-relative and leave `request_expires_at` null so the
trigger recomputes. The mock used relative `nyAt(dayOffset)` precisely to avoid this.

## Step 6 — Deploy

No hosting config exists. "Ryan can open the URL on his phone" is the acceptance test for
every step above. Add `apps/venue/.env.example` — there is none today, so a new dev gets
a runtime throw with no hint. Settle env naming (`VITE_SUPABASE_*` vs mobile's
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).

---

## Deferred — do not build now

Realtime doorbell subscription; availability editing; multi-staff logins; currency column
+ `America/Toronto` default. See `TODOS.md`. The currency one matters before the first
CAD payout: **no currency column exists anywhere**, amounts are bare integer cents, and
`formatMoney` hardcodes `en-US`/`$` while Stripe Connect in Canada settles CAD.

## Design constraints (non-negotiable)

Golden Hour: bg `#FBF6EE`, card `#FFFFFF`, primary `#E2693E`, secondary `#2D6A4F`,
success `#3D8060`, ink `#2A2521`, muted `#7A6E68`, divider `#ECE4D8`. Fraunces headlines,
Satoshi body. Ink on orange CTAs, never white. No em dashes on screen. No dark
backgrounds. See `docs/venue-workflow.md`.

**Empty states are the product here.** Until a matcher exists, the founding venue's
dashboard is empty. It must say the system is live and waiting (e.g. "You're live. We'll
text you the moment a crew books."), not render as a broken product.
