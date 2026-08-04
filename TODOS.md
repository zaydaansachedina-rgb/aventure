# TODOS

## Design System

### Cross-product visual consistency pass (venue + mobile)

**What:** Extend the consumer app's refreshed palette (canvas, accent, chrome discipline) to `apps/venue` once it's locked and shipped.

**Why:** The two products currently share design-system lineage (Golden Hour) but will diverge once the consumer app's palette changes. Left unaddressed indefinitely, this becomes visual drift between the two Aventure surfaces.

**Context:** Surfaced during CEO review (via `/autoplan`) of the consumer-app palette refresh, 2026-07-21. Deliberately deferred — `apps/venue` is a separate product with its own team concern and its own design system already established (including a Jade secondary override), and propagating an unvalidated palette to a second product before real usage validates it on the first is premature. Revisit only after the consumer app's new palette has shipped and been used for real.

**Effort:** M
**Priority:** P3
**Depends on:** Consumer app palette refresh shipping and being validated by real usage first.

### Revisit imagery on quest-reveal once venue photography exists

**What:** Reassess whether the reveal screen should incorporate real venue photography (currently type-only timeline layout, no imagery anywhere).

**Why:** Design review (via `/autoplan`) flagged zero imagery on the app's single flagship emotional moment as a real gap, not a stylistic choice — but the project has no venue photography yet, so this is correctly deferred rather than faked with stock/AI imagery.

**Context:** Surfaced 2026-07-21 during the consumer-app palette refresh design review. The original `docs/reference/222-analysis.md` teardown already established the "degrade gracefully, upgrade when photography exists" principle — this TODO is that upgrade path, not a new idea.

**Effort:** S (revisit/decide) / M (implement if yes)
**Priority:** P3
**Depends on:** Real venue photography becoming available.

### Add a small brand mark to quest-reveal (or accept it stays post-payment-only)

**What:** Outside-voice design review flagged brand/product unmistakability on the reveal screen as WEAK — no wordmark or mark anywhere on screen.

**Why:** Lower stakes than a first-impression screen (this is deep in-app, post-payment), but still a real gap worth a conscious decision rather than silence.

**Context:** Surfaced 2026-07-21 during the consumer-app palette refresh design review (cross-model outside voice, Claude subagent). Not blocking — explicitly lower priority than the imagery question above since brand recognition matters more at first-touch screens than mid-flow ones.

**Effort:** S
**Priority:** P4
**Depends on:** None.

### Set up EAS Update (OTA) for the mobile app

**What:** Configure `expo-updates` + EAS Update so JS/TS-only changes (like token/color changes) can ship without a full App Store review cycle.

**Why:** Surfaced during Eng review (via `/autoplan`) of the consumer-app palette refresh — the rollback plan for that change is "git revert + new build submission," which takes 1-3+ days through App Store review. A JS-only visual change like a token file has no technical reason to require that cycle; OTA updates would make it minutes instead of days, and de-risks not just this change but every future visual-only change.

**Context:** Not currently configured (`app.json` has no `"updates"` key, `expo-updates` isn't a dependency). This is real infrastructure work, not a quick add — out of scope for the palette refresh itself, but directly motivated by it.

**Effort:** M
**Priority:** P2
**Depends on:** None, but highest-value if done before the palette refresh ships (so the refresh itself can benefit).

## Venue app (deferred from the 2026-07-31 /autoplan review)

Full findings: `~/.gstack/projects/zaydaansachedina-rgb-aventure/kimi-build-auth-venue-supabase-plan-20260731-204831.md`

### Currency column + America/Toronto default

**What:** `venues.timezone` defaults to `America/New_York`, `apps/venue/src/lib/format.ts:4`
hardcodes it, and the seed story is Brooklyn. The company launches in the GTA. Separately,
**no currency column exists anywhere** — `amount_cents`, `payout_amount_cents`, and
`group_price_cents` are bare integers and `formatMoney` hardcodes `en-US` / `$`.

**Why:** Toronto and New York share DST rules, so the offsets coincide and this produces no
visible bug. That is exactly why it will survive until the first CAD payout reconciliation.
Stripe Connect in Canada settles CAD (`docs/product-spec.md` §7).

**Effort:** S (timezone) / M (currency, touches money columns)
**Priority:** P2 — must land before the first real payout.
**Depends on:** None.

### Realtime subscription for the live doorbell

**What:** Supabase realtime subscription so a new booking request appears without a refresh.

**Why:** Deferred deliberately — SMS is the doorbell per `docs/product-spec.md` §6, not
in-app polling. Revisit only if response-latency instrumentation (added in Step 3 of the
approved plan) shows venues sitting on the dashboard waiting.

**Effort:** M
**Priority:** P3
**Depends on:** Doorbell latency data.

### Availability editing wired to `availability_hours`

**What:** Let a venue edit weekly hours and block dates from the calendar/settings screens.

**Why:** Outside the blast radius of the Supabase wiring work. Note `AvailabilityRange`
must gain an `id` first — `availability_hours` allows multiple rows per day (split shifts)
and both `WeekGrid.tsx:117` and `SettingsScreen.tsx:359` currently `.find()` and silently
drop every row after the first.

**Effort:** M
**Priority:** P3
**Depends on:** `AvailabilityRange.id` (Step 5 of the approved plan).

### Multi-staff venue logins

**What:** More than one account per venue.

**Why:** RLS is single-owner (`owner_user_id = auth.uid()`). The SMS doorbell goes to
`venues.doorbell_phone`, typically a front-desk phone, not the owner's. The tokenized
doorbell (Step 3) removes the urgency by letting anyone with the link respond, but the
dashboard stays owner-only. Phase 3 per `docs/product-spec.md` §13.

**Effort:** L
**Priority:** P3
**Depends on:** None.

## Venue app (deferred from the 2026-08-04 /autoplan review)

Full plan: `~/.gstack/projects/zaydaansachedina-rgb-aventure/main-venue-doorbell-spacing-pricing-plan.md`

### Doorbell end to end

**What:** Make the SMS doorbell actually reachable. The DB layer is done
(`20260731020000_doorbell_token.sql`: `mint_doorbell_token`, `get_booking_by_token`,
`respond_to_booking`) and `BookingRequestScreen` is live at the public route
`/requests/:id`. Nothing reaches it, because nothing creates bookings.

Needs, in order: a real backend service (`api/src/index.ts` is 34 lines of
`node:http` with an in-memory array and no Supabase client, plus a deploy target);
a Twilio account and credentials; a matcher that writes `booking_offers`; a
`bookings.crew_request_id` column so sibling offers can be cancelled when one venue
accepts; and the crew app creating `crew_requests` against real venues.

**Why:** This is the actual product gap. The venue dashboard has nothing to display
and the doorbell has nothing to ring, regardless of how either is styled or priced.

**Context:** Split out of the spacing/pricing work at the 2026-08-04 premise gate.
The three items shared no files and differed by roughly 10x in size; bundling meant
two hours of work waiting on several days of it.

**Effort:** L
**Priority:** P1
**Depends on:** A Twilio account, and a decision on where the backend runs.

### DESIGN-SYSTEM.md §4 is a phone spec

**What:** §4 gives card padding as 18px (16-20 range) and element gap as 12px. §5,
immediately after, defines the device as 390x844. Two products read that one table:
`apps/mobile` correctly, and `apps/venue` (a desktop dashboard) incorrectly.

**Why:** Following it is what made the venue dashboard feel cramped. The venue app
now uses 24/32px card padding, so the doc and the code disagree until this is fixed.
Add a desktop column rather than leaving one table with two readings.

**Effort:** S
**Priority:** P3
**Depends on:** None.

### Settings "Save" does not save

**What:** `useEditable.save()` in `apps/venue/src/screens/settings/SettingsScreen.tsx`
sets a local baseline and flashes "Saved" for 2.2 seconds. It writes nothing to
Supabase. Every section on V10 uses it: venue profile, doorbell number, availability,
and (until 2026-08-05) offering prices.

**Why:** This is worse than a missing feature. An owner changes their doorbell phone
number, sees a confirmation, and drives home believing bookings will reach them. It
is the one screen where silent failure is indistinguishable from success.

**Context:** Found 2026-08-05 while wiring pricing components. The offerings section
was made read-only rather than left lying; the other sections still lie. Fixing it
needs write paths in `repo.ts` plus optimistic-update and error handling per section.

**Effort:** M
**Priority:** P1
**Depends on:** None.

### Offering price editor (line items)

**What:** Let a venue add, edit, reorder and deactivate `offering_price_items` from
settings: name, amount, basis (per person / per group / flat), required flag,
condition note.

**Why:** Pricing components shipped 2026-08-05 with owner-write RLS and grants
already in place, but no UI. A venue can only get pricing in via onboarding (one
required item) or via Ryan doing it by hand. The second item a gym wants to add
(shoe rental) has nowhere to go.

**Context:** The settings section renders items read-only today. Blocked behind the
save-does-not-save item above; building an editor on a fake save would ship the same
lie with more surface.

**Effort:** M
**Priority:** P2
**Depends on:** "Settings Save does not save".

### Budget filter needs a budget to filter on

**What:** `crew_requests` has no budget column, and `(quest)/budget.tsx` in the mobile
app is a range picker that persists nothing. Matching cannot filter on price until
both exist.

**Why:** When it is built, the filter must compare against
`compute_offering_total(offering_id, party_size).per_person_cents` for the ACTUAL
party size, never a stored number. With `per_group` items the per-head cost moves
with group size: eight people splitting a $90 room is $11.25 each, two people is $45
each. Filtering on a static price is wrong in both directions.

**Effort:** M
**Priority:** P2
**Depends on:** The matcher (see "Doorbell end to end").

## Completed
