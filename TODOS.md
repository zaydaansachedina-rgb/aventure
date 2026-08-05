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

### Currency column

**What:** **No currency column exists anywhere.** `amount_cents`,
`payout_amount_cents` and `price_cents` are bare integers, and `formatMoney`
hardcodes `en-US` / `$`. A CAD amount and a USD amount are the same integer with
nothing recording which one it is.

**Why:** Invisible until the first CAD payout reconciliation. Stripe Connect in
Canada settles CAD (`docs/product-spec.md` §7). `venues.currency` was added by the
pricing-components migration (2026-08-05) but nothing reads it yet.

**Effort:** M (touches money columns)
**Priority:** P2 — must land before the first real payout.
**Depends on:** None.

*(The timezone half of this item shipped 2026-08-12; see Completed.)*

### Realtime subscription for the live doorbell

**What:** Supabase realtime subscription so a new booking request appears without a refresh.

**Why:** Deferred deliberately — SMS is the doorbell per `docs/product-spec.md` §6, not
in-app polling. Revisit only if response-latency instrumentation (added in Step 3 of the
approved plan) shows venues sitting on the dashboard waiting.

**Effort:** M
**Priority:** P3
**Depends on:** Doorbell latency data.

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

### Doorbell: SMS delivery

**What:** Everything except SMS has shipped. The matcher (`match_crew_request`,
`ping_next_venue`, `expire_due_pings`), the `bookings.crew_request_id` link with
ladder resolution when a venue accepts, the `dispatch-pings` Supabase Edge Function,
and a pg_cron schedule running it every minute are all live and verified working in
production, with delivery by email through Resend.

What remains is SMS specifically. Buying a phone number requires government ID
verification, which this project is not doing. Every SMS provider runs the same check
because the carriers require it, so there is no provider swap that gets around it.

**Why:** Email reaches an owner at a desk. The doorbell is meant to reach a front-desk
phone within minutes, and `docs/product-spec.md` §6 names SMS as the doorbell. Until
that path exists, response latency depends on someone watching an inbox.

**Context:** Split out of the spacing/pricing work at the 2026-08-04 premise gate. The
rest of that split has since shipped; SMS is what is left of it. The blocker is
identity verification, not engineering, so this will not move on effort alone.

**Effort:** M
**Priority:** P1
**Depends on:** A decision on ID verification, or a delivery channel that does not
require it.

### Reorder price items

**What:** `offering_price_items.sort_order` is written on create (append to end)
and respected on read, but a venue cannot change it. To reorder, they delete and
re-add.

**Why:** Small, and only cosmetic while offerings carry two or three items. It
starts mattering when a venue has a day pass, shoe rental, harness rental and a
weekend surcharge, and wants the thing most people buy at the top.

**Context:** Split out of the offering price editor, which shipped 2026-08-12
without it (see Completed).

**Effort:** S
**Priority:** P3
**Depends on:** None.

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
**Depends on:** The matcher (see "Doorbell: SMS delivery").

### Dashboard week grid has no empty state

**What:** The "This week" card renders roughly 800px of empty grid for a venue with no
bookings. The "Today" card directly beside it has a warm, well-written empty state for
the same condition.

**Why:** A new venue's first view of their own dashboard is a large blank table. This
is not a missing idea, it is an inconsistency: the copy that handles this well already
exists one card over.

**Context:** Every venue passes through this state, and it is the only state they see
until their first booking arrives, so it is a bigger share of the dashboard's real use
than its size suggests.

**Effort:** S
**Priority:** P3
**Depends on:** None.

### Onboarding accepts a nonsense daily capacity

**What:** `venues.max_groups_per_day` carries only a `>= 1` CHECK, so a venue can enter
123 during onboarding and nothing objects. The dashboard KPI then reads "0 of 123".

**Why:** The KPI is meant to tell an owner how full their day is. Against a number
nobody could ever hit, it reads as noise, and the owner learns to ignore the one number
the dashboard leads with.

**Context:** Live data already contains this, so a fix needs to handle existing rows,
not just new ones. Needs a sane upper bound on the column plus a clearer field label,
since 123 is more likely a misread of the question than a typo.

**Effort:** S
**Priority:** P3
**Depends on:** None.

### Crew-read RLS is broader than a single crew needs

**What:** `offerings_crew_read` and `offering_price_items_crew_read` grant SELECT to any
authenticated user for every published venue.

**Why:** That is intended, so a crew can see pricing. It also means a competing venue
owner can bulk-read every other venue's prices in one API call. Prices are shown to
crews anyway so they are not secret, but scoping reads to the venues actually being
offered to that crew would be tighter.

**Context:** This is a business call, not a bug. Nothing here is broken unless the
answer to "is venue pricing public?" turns out to be no, in which case the policies
need a join through the crew's own request rather than a blanket published filter.

**Effort:** M
**Priority:** P3
**Depends on:** A decision about whether venue pricing is public.

### Login shows two error styles for one field

**What:** Empty email renders the app's own styled message. A malformed address
renders the browser's native grey tooltip, which also covers the "Email me a
code" button and vanishes on blur. Same field, same failure class, two unrelated
presentations.

**Why:** Small, but it is the first screen a venue ever sees, and the native
tooltip is the one that looks like the app broke rather than like the input was
wrong.

**Context:** Found by /qa 2026-08-05. Validation itself is correct: no OTP
request is issued for a malformed address, so a typo cannot burn a send.

**Effort:** S
**Priority:** P3
**Depends on:** None.

### RLS policies re-evaluate auth.uid() per row

**What:** `venues_select`, `venues_insert`, `venues_update` and policies on
`crew_members`, `profiles`, `personality_profiles`, `personality_answers` call
`auth.uid()` per row instead of `(select auth.uid())`.

**Why:** Irrelevant at five venues, real at scale. Flagged by the Supabase
performance advisor (`auth_rls_initplan`).

**Context:** Found by /qa 2026-08-05. This touches the core security boundary,
so it needs PGlite coverage proving the policies still deny cross-venue access
in the same change. Not a quick edit.

**Effort:** M
**Priority:** P3
**Depends on:** None.

### Do NOT revoke anon EXECUTE on owns_venue

**What:** The Supabase security advisor flags `public.owns_venue` and
`public.is_crew_member` as SECURITY DEFINER functions callable by `anon`. The
obvious fix is to revoke EXECUTE, matching what 20260809000000 did for the
publication helpers.

**Why this is recorded as a non-fix:** Both functions are called from inside RLS
policies (`availability_hours_all` among others). RLS is evaluated as the
querying role, so revoking EXECUTE from anon converts today's clean empty result
into a `42501` error for any anon query touching those tables, including paths
the public doorbell depends on. Both already pin `search_path=public` and both
return false for anon, so the finding has no impact to trade away.

**Context:** Found and deliberately declined by /qa 2026-08-05. Written down so
the next person reading the advisor does not "fix" it and break the doorbell.

**Effort:** n/a
**Priority:** n/a — do not action without a doorbell regression test.
**Depends on:** A test proving the public doorbell survives it.

### Doorbell token read access never expires (security)

**What:** `get_booking_by_token` filters on exactly three things: booking id,
hash not null, hash matches. It returns `b.status` and `b.request_expires_at`
to the client but never filters on either. `respond_to_booking`, in the same
migration, checks both. The write path expires; the read path does not.

**Why:** The returned payload includes `booking_notes`, whose enum is
`accessibility | dietary | occasion | other`, plus the crew leader's name and
party size. So a doorbell link sitting in a shared front-desk inbox keeps
rendering a crew's accessibility and dietary notes indefinitely, months after
the session. Those are third-party, health-adjacent personal data about people
who never agreed to be retained in a venue's mailbox.

**Not a compromise:** the token cannot write once the booking is answered
(`respond_to_booking` returns `already_answered`). This is disclosure only.

**Fix:** give the read path a cutoff like the write path has. Cheapest:
`and (b.request_expires_at is null or b.request_expires_at > now() - interval '30 days')`
in the WHERE clause, which keeps the confirmation reference reachable for a
sensible window then closes. Stronger: stop returning the notes jsonb once
status is past pending/confirmed. Do NOT null `doorbell_token_hash` on
completion, that breaks the `already_answered` path that hands back the
confirmation reference.

**Context:** Found by /cso 2026-08-05, confidence 9/10, verified by quoting the
WHERE clause. Also the reason the token-in-URL finding was accepted rather than
fixed: a recovered token stops mattering once read access expires.

**Effort:** S
**Priority:** P2
**Depends on:** None. Needs a PGlite assertion that an old token reads nothing.

## Completed

### Availability editing wired to `availability_hours` — done 2026-08-13

**What it was:** Weekly hours and blocked dates were React state on the calendar
screen with small print admitting nothing saved, while settings persisted the day
toggles for the same week.

**What shipped:** `AvailabilityRange` gained its `id`, `DayHours` carries it, and
hours now write by row id rather than by (venue, day), so a venue with split
shifts is not flattened. Blocked dates read and write `availability_overrides`.
The pause toggle writes too. Covered by 8 new PGlite assertions including the
cross-venue cases.

### Venue app made usable by a stranger — 2026-08-13

**The doorbell became an email.** Delivery moved to Resend on 2026-08-08 and the
database had been mailing venues since, but the app still demanded a phone number
at onboarding and showed a "Doorbell SMS number" in settings, while
`doorbell_email` had no UI at all. `doorbell_email` was also missing from the
authenticated column grant, so the write would have failed even with a field.
`doorbell_phone` is now nullable and no longer collected; the column stays
because five live venues have numbers in it.

**The fake verification is gone.** "Send a test text" sent nothing and "Yes, it
works" confirmed a message that never existed, then wrote a verification settings
read back as proof. Replaced with a `send-doorbell-test` edge function that sends
a real message. It takes no destination from the caller (resolved server-side
from their own venue) so it cannot be used as an open relay, and it is
rate-limited on a timestamp only written after the provider accepts. It still
does not claim "verified": provider acceptance is not delivery.

**Offerings can be created.** `create_offering_with_price` does it in one
transaction, so an offering with no price items (which totals zero and is
bookable free) cannot exist.

**The calendar saves.** Weekly hours, blocked dates and the pause toggle were all
local state. All three write now, per control, with failures rolling the control
back. Blocked dates also load; they were seeded from an empty array.

**Harness fix:** the PGlite grant replay re-ran whole migration files, which
inverted migration order and re-executed superseded function bodies. It replays
the grant statements themselves now.

**Still open:** multi-venue per account (`getVenue` uses `.maybeSingle()`, so a
second venue under one owner breaks the app) and the concierge path for
onboarding a venue on a partner's behalf. Both were considered and deferred on
2026-08-13 in favour of making single-venue signup solid first.

### Two screens claimed money had moved — fixed 2026-08-12

**What it was:** `BookingDetailScreen` told the owner "Crew already paid", then on
completion "The payout has been released and is on its way to your account" under
a green "Payout released" badge. `DashboardScreen` captioned pending revenue
"Clears on your next payout" and no-shows "Charged to the crew". None of it is
true: no Stripe integration, nothing writes to `public.payouts`,
`venues.payouts_enabled` is false, and every live booking has a null
`payment_intent_id`.

"Crew already paid" was the same claim removed from the doorbell screen on
2026-08-04. It survived because that fix was applied to the screen in front of me
rather than to the claim. Grep for the sentence, not the file.

**What shipped:** Copy that states what a booking is worth instead of what has
been collected, success green reserved for the arrival (which really happened),
and a line saying the arrival and completion taps are local-only and reset on
reload. The founding-venue commission line stayed: `venues.commission_rate` and
`bookings.commission_cents` both default to 0, so that one is schema-backed.

**Still open:** the mark-arrived / mark-done actions still do not persist.

### Venue timezone threaded through the client — fixed 2026-08-12

**What it was:** `America/New_York` was hardcoded in three places (the `VENUE_TZ`
fallback, a second private constant inside `WeekGrid`, and an inline `timeZone`
on the dashboard greeting). `venues.timezone` existed and was load-bearing
server-side; the client never read it.

**What shipped:** Every formatter call site now passes the venue's own zone, from
the venue row or from the doorbell token payload. The fallback moved to Toronto
and is documented as a fallback. The column default moved to Toronto so it stops
disagreeing with the onboarding RPC.

**Note:** the migration originally backfilled every `America/New_York` row to
Toronto, on the assumption those rows had inherited the old default. Live has two:
The Vault and Summit Boulders, the Brooklyn seed fixtures, which are correctly
New York. The backfill was dropped. Both zones agree on every instant, so it
would never have been noticed.

### Offering price editor — shipped 2026-08-12

**What it was:** Pricing components landed 2026-08-05 with owner-write RLS and
grants, but no UI. A venue could only get pricing in through onboarding (one
required item) or by hand.

**What shipped:** Add, edit and remove line items from settings (name, amount,
basis, required flag), plus removing a whole offering behind a two-tap confirm.
Each action saves on its own rather than behind one page-level Save, and removals
soft-delete via `is_active` so past bookings can still explain what they charged.

**Not included:** reordering. Split into its own P3 item above.

### DESIGN-SYSTEM.md §4 was a phone spec — fixed 2026-08-12

**What it was:** §4 gave one spacing table (card padding 18px, element gap 12px) while
§5 immediately after defined the device as 390x844. Two products read that single
table: `apps/mobile` correctly, and `apps/venue`, a desktop dashboard, incorrectly.
Following it is what made the venue dashboard feel cramped in the first place.

**What shipped:** §4 now carries an intro explaining the split, a shared radius and
density table, the original mobile values unchanged, and a third table of the desktop
values `apps/venue` actually uses: card padding 24px rising to 32px at `sm`+, page
gutter 24/32px, and gaps of 8 / 16 / 24 / 32px. The doc and the code agree again.


### Settings "Save" did not save — fixed 2026-08-06

**What it was:** `useEditable.save()` in `apps/venue/src/screens/settings/SettingsScreen.tsx`
set a local baseline and flashed "Saved" for 2.2 seconds without writing anything to
Supabase. Every section on V10 used it. An owner could change their doorbell phone
number, see a confirmation, and drive home believing bookings would reach them.

**What shipped:** Venue basics, the availability day toggles and the bookings pause
toggle all persist now. The offerings section was made read-only rather than left
lying, since the editor it needs is still open work (see "Offering price editor").

Found 2026-08-05 while wiring pricing components. Fixed 2026-08-06 in commit `2d7e0dd`.
