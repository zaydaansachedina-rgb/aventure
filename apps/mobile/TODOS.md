# Mobile app (apps/mobile) TODOS

Audit date: 2026-08-05. Against commit `e60769c`.

## Where the app actually is

Roughly 60 screens exist and typecheck clean (`npx tsc --noEmit` passes). The
design system is applied, Fraunces and Satoshi both load, the palette refresh
from `docs/build-tasks.md` has landed including dusk mode on the four
high-emotion quest screens.

Almost none of it is connected to anything. Six files in the whole app touch
Supabase: `lib/supabase.ts`, `lib/secureStorage.ts`, `lib/auth/*`, `app/auth.tsx`,
`app/your-details.tsx`, and one query in `data/crews.ts`. Everything else reads
from `src/data/*.ts` mock arrays or `src/app/(quest)/_questSim.ts`, which owns
every piece of fake state in the quest flow by design.

The gap that matters most: the venue side of the matcher is live in production.
`match_crew_request`, `ping_next_venue`, `expire_due_pings`, the `dispatch-pings`
edge function and a pg_cron schedule all work and have been verified end to end.
The mobile app has never called any of it. The supply half of the marketplace is
running and the demand half is a timer.

Priority key: **P0** blocks one real user finishing the core loop. **P1** needed
for launch. **P2** shortly after. **P3** later.
Effort key: **S** under a day, **M** one to three days, **L** more than three.

---

## A. Ship blockers (infrastructure that does not exist)

### M1. ~~No bundle identifier or package name~~ — DONE 2026-08-05
`ios.bundleIdentifier` and `android.package` are both `world.aventure.app`.
Reverse-DNS of `aventure.world`, a domain tied to the registered entity Aventure
World. Chosen deliberately because changing it after first store submit means a
new app listing and a lost download history.

Also renamed the Expo `slug` from the scaffold's `aventure-app` to `aventure`,
because the slug becomes the EAS project identity and is awkward to change once a
project exists. `name` went from `aventure-app` to `Aventure`: it is the label
under the icon on the home screen, and shipping the scaffold string would have
been a visible bug.
**DONE**

### M2. ~~No EAS Build config~~ — DONE 2026-08-06
`apps/mobile/eas.json` exists with development / preview / production profiles,
and `expo-dev-client` is installed. `npx expo-doctor` passes 18/18.

Four things the first draft missed, all caught in review and fixed:

1. `cli.appVersionSource: "remote"` was absent. It is in EAS's own default
   template and newer CLI versions warn or refuse without it.
2. `android.buildType` was unset, which resolves to `app-bundle`. An `.aab`
   cannot be sideloaded, so internal distribution would have produced a file the
   Windows-only developer could not install. Now `apk` on development and
   preview.
3. `expo-notifications` and `expo-media-library` were dependencies but not
   plugins, so their entitlements and permission strings never reached the native
   project. Both are now registered, with real photo-library permission copy.
4. `expo` was a patch behind what the SDK expected, a known EAS build-failure
   cause.

A fifth thing was caught later, in review, and is the reason a build config that
passes `expo-doctor` can still ship a dead app: `EXPO_PUBLIC_*` variables are
inlined at build time and reach EAS through the uploaded project, but `.env` is
gitignored and therefore never uploaded. Every profile now names an
`environment`, and the variables live on the EAS server. Setup is in
`apps/mobile/AGENTS.md`.

The EAS project itself is created and owned by the organization: see M96.

Reasoning for every `eas.json` choice is in `apps/mobile/AGENTS.md`, because
`eas.json` is strict JSON and cannot carry comments.
**DONE**

### M96. ~~The EAS project does not exist yet, and who owns it is a real decision~~ — DONE 2026-08-05
Resolved in favour of an organization. `eas init` bound the project to
`@aventure.world/aventure`, and `extra.eas.projectId` in `app.json` is
`94dc434c-80c1-4ddc-af43-6c3f1d285834`.

An organization is the only shape where a teammate holds their own login instead
of borrowing credentials, and the `projectId` and update URL are tied to the
account, so moving later is disruptive. A personal account would have reproduced
the exact failure this item existed to prevent: a Windows-only developer whose
only path to a running app is an EAS install URL they cannot reach.

The risk turned out to be sharper than written. This login holds **two** owner
accounts, `aventureworld` and `aventure.world`, so `eas init` had a real chance of
silently picking the wrong one. `owner` is now committed in `app.json`, which is
what makes the binding reproducible rather than a property of whoever ran the
command.

`eas.json` also gained `cli.version >= 21.6.0` — the version observed working
here, and how two developers stay on one CLI now that `eas-cli` is deliberately
not a project dependency.
**DONE**

### M3. No EAS Update (OTA)
Already tracked in the root `TODOS.md` as P2. Restating here because it is a
mobile item: `app.json` has no `updates` key and `expo-updates` is not a
dependency, so every JS-only fix waits on App Store review.
**P1 · M**

### M4. ~~No typecheck script~~ — FIXED 2026-08-05
Added `"typecheck": "tsc --noEmit"` to `apps/mobile/package.json`.

Bonus nobody expected: root `bun run typecheck` now covers the mobile app too.
`bun --filter '*'` walks the directory tree rather than the `workspaces` list, so
the app was always reachable, it just had no script to call. One command now
typechecks all four packages.
**DONE**

### M5. Zero tests
No test file exists in `apps/mobile`, no runner is installed. The venue side has
PGlite migration tests (`bun run test:db`); the mobile side has nothing. At
minimum: the survey scorer once it exists, the money math in budget and
settlement, and the auth guard's four-state routing.

**First deliverable, before any test is written: the two missing runners.**

1. **Vitest for `apps/venue`** (and `apps/mobile` behind it). No React code in
   this repo has ever had a runner. `repo.ts`, the Settings offerings editor, the
   Calendar hours editor and the OTP login screen are all untested because there
   is nothing to test them with.
2. **A Deno test harness for `supabase/functions`.** Both edge functions are
   untested, including two pure functions that are trivially testable the moment
   a runner exists (`esc()` and `secretMatches()` in `dispatch-pings/index.ts`).

Only the SQL layer has coverage today, and `bun run test:db` covers it well. The
gap is everything above Postgres.

This unblocks the **14 code paths v0.1.0.0 shipped uncovered** (see that release's
coverage override: 56% AI-assessed, SQL layer 100%). Those 14 are the concrete
first backlog for whoever picks this up, so the runners land against real work
rather than a hello-world spec.
**P1 · L** (Track B)

### M6. Invite links cannot open the app
`invite-screen.tsx` shares `aventure.world/j/A7K2Q9`. The app's scheme is
`aventureapp://` with no `associatedDomains` (iOS) and no intent filters
(Android), so that link opens a browser, not the app.
`invite-link-landing-web.tsx` is a 13-line placeholder meant to catch it and does
nothing. The entire crew growth loop runs through this link.
**P0 · M**

### M7. ~~No error boundary~~ — DONE 2026-12-02
Nothing catches a render throw. One bad row from a query that finally goes live
white-screens the app with no recovery path.

`src/components/AppErrorBoundary.tsx`, exported as `ErrorBoundary` from the root layout so expo-router wraps every route. System fonts only, retry button, error message shown in dev builds only. A throw inside the root layout itself is still uncaught; reporting it anywhere waits on M8.
**DONE**

### M90. No UGC moderation, and it is a hard store gate
Crew chat (M12, M34) and photo dump (M67) make this a user-generated-content app.
App Store Guideline 1.2 then requires, as a review gate: a method for filtering
objectionable material, a way to report offensive content with timely response,
the ability to block abusive users, and published developer contact information.
None of it exists. The audience starting at 16 raises the bar rather than
lowering it.
**P1 · M** (Track B, Phase 2)

### M8. No analytics, no crash reporting
`docs/product-spec.md` §11 names PostHog and Sentry. Neither is installed. There
is no way to know whether anyone finished the survey or where a first user fell
out of the quest flow.
**P1 · M**

### M91. A ladder of ineligible rungs never resolves, and the crew is never told
`ping_next_venue` (`supabase/migrations/20260811000000_matcher_hardening.sql:250`)
picks the next rung with three conditions: `status = 'offered'`,
`venue_slot_is_free(...)`, and `venue_has_day_capacity(...)`. When nothing is
picked, the fallback at `:268` checks only the first of the three before deciding
the request is dead:

```sql
if not exists (
  select 1 from public.booking_offers
   where crew_request_id = p_crew_request_id and status = 'offered'
) then
  update public.crew_requests set status = 'unmatched' ...
```

So a ladder whose rungs are all still `'offered'` but all fail the slot or
capacity re-check (the venues got booked through another path between fan-out and
ping) is neither pinged nor marked `unmatched`. The request sits in `'matching'`
until its `starts_at` passes. Two consequences: the crew is never told the match
failed, and the request holds a slot in the dispatcher's oldest-50 batch
(`supabase/functions/dispatch-pings/index.ts:130`) every minute until then, which
for a five-weeks-out quest is five weeks. That is the head-of-line starvation the
code at `:265` and `:419` says it is preventing.

**The open question, which is why this is not already fixed.** The two states are
not distinguishable by the predicates alone:

- A rung held by `notify_after` is **not due yet**. Quiet hours are working as
  designed, and the request must stay `'matching'`.
- A ladder where every rung permanently fails the slot or capacity re-check is
  **dead**, and must resolve to `'unmatched'` with the crew notified.

Telling them apart needs a timeout or attempt-count policy, and nobody has chosen
one. Candidates: give up after N ticks with no eligible rung; give up once the
last `notify_after` has passed and nothing is eligible; give up at a fixed lead
time before `starts_at`. Each has a different failure mode for a crew booking far
ahead. Decide the policy first, then implement, or the implementation invents a
product rule by accident.

**Test gap.** `supabase/tests/venue-matcher-hardening.test.mjs:220-227` covers
only the empty-ladder case (a party of 99 that no venue fits, so zero rungs are
ever created). The ineligible-rungs case has no test, which is why this shipped.

Gate: must close before Phase 1's done-definition in
`docs/mobile-build-plan-2dev.md`, because that definition is the production
matcher firing.
**P1 · M** (Track A, Phase 1)

### M92. The migration ledger does not describe this database
`supabase_migrations.schema_migrations` holds 21 rows. `supabase/migrations/`
holds 36 files. Not one of the 21 recorded `version` values matches the filename
prefix it came from: the ledger says `20260712194441 helpers`, the file is
`20260626115900_helpers.sql`. Only the `name` column lines up, and `name` is
descriptive. **`version` is the key the CLI matches on**, so by the CLI's own
semantics all 21 rows are orphans and all 36 files are unapplied.

The schema itself is fine and ahead of the ledger. 14 migrations that no row
mentions are verifiably live, confirmed read-only against the project on
2026-08-05: `match_crew_request`, `ping_next_venue`, `rollback_ping`,
`venue_slot_is_free`, `venue_has_day_capacity`, `offering_price_items`,
`compute_offering_total`, `create_venue_from_onboarding`, `mint_doorbell_token`,
`venue_dashboard_kpis`, `venue_is_published`, `bookings.crew_request_id`, the
`doorbell_phone` constraint, the `create_profile_on_signup` trigger, and a
`dispatch-pings` cron job that had 60 successful ticks in the preceding hour.

**Root cause.** `scripts/deploy-migration.mjs` applies a file in a transaction
and never writes a ledger row. Its own header says migrations "have historically
been applied by hand" and it "keeps the same one-shot semantics." The 21 rows are
residue from an earlier dashboard or CLI path that stamped apply-time timestamps.
Tracking stopped the day the script became the tool.

**What it costs.** Nothing is corrupt and nothing is at risk of silent damage;
every unrecorded migration either no-ops or fails loudly on re-apply (see the
report that filed this). The cost is that CLI-based migration work is blocked. A
teammate running `supabase migration up` sees 36 pending migrations, the first
non-idempotent one aborts, and no later migration is ever reached. Anyone
bootstrapping a local database from the ledger gets a schema that does not match
production. **This is why it blocks onboarding: the second developer cannot use
the standard tooling at all until it is reconciled.**

The dangerous version of this is a `supabase db reset` aimed at the live project
by someone trying to "fix" the pending list. That drops and replays everything.
Nothing in the repo warns against it today.

**Fix, in order:**
1. Rewrite the ledger to match filenames: 36 rows whose `version` is each file's
   timestamp prefix and whose `name` is the rest, replacing the 21 residue rows.
   Do it in one transaction, against a backup, and verify by confirming
   `supabase migration list` reports zero pending afterwards.
2. Make `scripts/deploy-migration.mjs` insert its own ledger row inside the same
   transaction as the migration it applies, so the row and the DDL commit or roll
   back together. Refuse to apply a file whose version is already recorded.
3. Add the `db reset` warning to `supabase/README.md`.

Gate: must close before a second developer clones. It is not a code defect, it is
a tooling-state defect that makes the documented workflow fail on their first
command.

**RECONCILED 2026-08-05.** Took the `supabase migration repair` path rather than
hand-writing rows, so the row format comes from the CLI itself. 35 files marked
`applied`, the 21 orphan rows marked `reverted` (which deletes them), and
`20260816000000_offering_must_keep_a_price` deliberately left pending because it
is genuinely unapplied. Verified two ways: `supabase migration list` shows 35
matched / 1 pending / 0 orphans, and a direct count confirms 35 rows spanning
`20260626115900` to `20260815000000`.

A `pg_dump` of schema, data and roles was taken first and stored off-machine.
Note the backup was only possible after fixing [M85], which had the wrong pooler
port: `pg_dump` cannot use transaction mode, so until that was corrected there
was no way to back this project up at all.

Root cause is closed too. `scripts/deploy-migration.mjs` now writes its ledger
row inside the same transaction as the DDL, refuses a version that is already
recorded, and has a `--dry-run` that rehearses against the live schema and rolls
back. A migration that applies without recording itself is no longer a state this
repo can produce.

Not done here, tracked separately: the free-tier project still has no automated
backups. Every restore point is a manual dump someone has to remember to take.
**DONE**

### M94. ~~Nothing records how two people are supposed to work together~~ — DONE 2026-12-02
There is no `CONTRIBUTING.md`. The branch convention, the PR convention, and
`/ship`'s version-claim protocol exist only in the heads of whoever has been
running them, and a second full-time developer starts soon.

Specifically undocumented, all of it discovered by doing rather than reading:

- **Branch naming.** `auth-code-only-otp`, `ledger-reconciliation-m92`,
  `devex-onboarding` are three different conventions across three branches.
- **The version-claim protocol.** `/ship` bumps `VERSION` and expects the
  4-digit `MAJOR.MINOR.PATCH.MICRO` form; a 3-digit value makes
  `gstack-version-bump` refuse. `/landing-report` uses that number to detect two
  open PRs claiming the same slot, which is the entire mechanism stopping two
  developers from colliding, and nothing says so.
- **PR titles must start with `v<VERSION>`.** Enforced by the tooling, written
  down nowhere.
- **Bump level.** Which changes are MICRO vs PATCH vs MINOR. v0.1.0.1 was
  repairs-only; nothing records that rule.
- **What gates a merge.** `/review` before landing, `bun run test:db` green,
  and that `apps/crew`-style pre-existing failures must be proven pre-existing
  against `origin/main` rather than asserted.
- **Which app is which.** Now in the README, but a contributing guide is where
  someone looks for "where do I start".

The cost is not confusion, it is collision: two people bumping to the same
version, or one merging past the other's claimed slot, on a repo where that
number is load-bearing.

`CONTRIBUTING.md` at the root: branch naming, the four-part version as a collision guard, which part to bump, the `v<VERSION>` PR title rule, and the four merge gates. Proposes `<area>/<desc>-m<id>` as the branch convention; adjust if the team prefers another.
**DONE**

### M93. ~~The README implies a working API backend~~ — DONE 2026-12-02
`README.md` lists `bun run dev:api` on `:3001` and the workspace table carries
`@aventure/api` with no qualifier, but `api/src/index.ts` is roughly 30 lines of
placeholder. A new developer runs the command, gets a server that serves nothing,
and cannot tell whether they broke it.

The backend itself is already tracked as **M54**. This is only the doc-accuracy
half: say plainly in the README that `api/` is a stub until M54 lands.

README now labels `api/` as a stub in the tree, the command list and the workspace table, with a paragraph saying what it serves, that nothing calls it, and that M54 is the real backend.
**DONE**

### M95. ~~`docs/` has eleven files and no index~~ — DONE 2026-12-02
`docs/` holds product-spec, build-plan, build-tasks, venue-workflow, deploy,
auth-status, mobile-build-plan-2dev, player-app-design-sprint,
venue-auth-v0-design, venue-supabase-build-plan, and a `reference/` directory.
Nothing says which outrank which, which are current, or which are historical
records of a past session.

`auth-status.md` is a good example of the hazard: it is a point-in-time report,
it recorded the wrong pooler port as correct for a month, and nothing marks it as
a snapshot rather than a standing instruction. A new developer cannot tell
`product-spec.md` (canonical) from `build-tasks.md` (a session's task list).

Fix is a short `docs/README.md`: one line per file, marked canonical / working /
historical.
**P2 · S**

---

## B. Crew-side schema that does not exist

The shared Supabase project has 20 tables. The venue side owns most of them. What
the crew app needs and does not have:

`docs/README.md` lists every file as canonical, working or historical, flags `auth-status.md` as a snapshot, and points to where live status actually lives.
**DONE**

### M9. No `quests` table
The crew-facing record of an outing. `bookings` exists but is venue-shaped:
keyed on `venue_id` and `offering_id`, carrying a venue's payout math. A crew's
quest spans multiple stops, three supply channels, and a pre-booking phase that
`bookings` has no row for. `data/quests.ts` invents this shape in TypeScript
(`MY_QUESTS`, statuses live / scheduled / pending); it needs a real table.
**P0 · L**

### M10. No `quest_votes` table
`_questSim.ts:140` carries the TODO. The vote is the moment the crew decides,
and it currently drifts on a `setInterval` that randomizes other members'
ballots every 2.6 seconds.
**P0 · M**

### M11. No escrow or payment ledger
No table records who has paid into a quest. `_questSim.ts:89` names
`quest_payments` as the target. The waiting room's whole purpose is showing who
has paid, on timers of 5s and 4.5s intervals.
**P0 · M**

### M12. No `messages` table
`data/chatStore.tsx:9` carries the TODO. Crew chat is React state and dies on
reload. Chat is the surface the crew actually lives in between quests.
**P1 · M**

### M13. No `crew_invites` table
There is no invite code system at all. `crews` has no `invite_code` column and
`join-crew.tsx` accepts any six characters and validates none of them.
`crew_rls.sql:52` documents this as a security TODO: `crew_members_insert` has no
authorization check beyond "you are inserting yourself", so any authenticated
user who guesses a crew UUID joins it. That comment says it must be fixed before
any invite-link feature ships. M6 is that feature.
**P0 · M**

### M14. `crews` is missing every column the UI collects
The table is `id`, `name`, `leader_user_id`, `created_at`. `create-crew.tsx`
collects a public/private toggle. `SCREENS.md` specifies max size 2 to 20. The
crews tab renders `memberCount / capacity` and a blurb. None of those columns
exist.
**P0 · S**

### M15. `crew_requests` is missing budget and the chosen option
Four columns: crew, starts_at, party_size, status. `(quest)/budget.tsx` is a
range picker persisting nothing, and there is nowhere to record which option won
the vote. Root `TODOS.md` already flags the budget half from the venue side, and
notes the filter must compare against
`compute_offering_total(offering_id, party_size).per_person_cents` for the actual
party size, never a stored number.
**P0 · M**

### M16. No `join_requests` table
`data/joinRequests.tsx:8` carries the TODO. Explore's request-to-join is
in-memory, so a crew leader never sees a request and the requester's pending
state vanishes on reload.
**P1 · S**

### M17. No device token storage
Push cannot be delivered to anyone. No table, no registration call. See M45.
**P0 · M**

### M18. No memories, photos, or bucket list tables
Three screens are placeholders waiting on them (`memory-and-recap.tsx`,
`photo-dump.tsx`, `bucket-lists.tsx`). Also needs a Supabase Storage bucket with
its own RLS, which does not exist.
**P2 · L**

### M19. Users can write their own personality scores
`crew_rls.sql:74` documents it: `personality_profiles_all` lets a client write
its own trait values directly, so a user can skip the test and set flattering
numbers to game compatibility matching. The comment says this must move behind a
security definer RPC that validates the scores came from real
`personality_answers` rows, once the scorer exists. M22 is that scorer.
**P1 · M**

---

## C. Onboarding, auth, and the survey

Auth is the most finished part of the app. `docs/auth-status.md` records email
OTP verified live with 23/23 RLS assertions passing.

### M20. Apple and Google sign-in are still stubs
`auth.tsx:89`. Both buttons navigate to `/your-details` without authenticating.
Deferred on provider config lead time, not design: the structure is ready and
`AuthProviderId` already includes all four. Apple sign-in is mandatory for App
Store review if any third-party sign-in ships.
**P0 · M**

### M21. Phone sign-in not built
Deferred on Twilio A2P registration. Given the SMS doorbell is blocked on the
same identity verification problem (root `TODOS.md`), this may stay deferred.
**P2 · M**

### M22. The survey saves nothing
Ten questions in `survey-question.tsx` (evening, energy, food, crowd, budget,
pace, newthings, music, time, memory), a full animated flow, and no Supabase
call anywhere in the file. `personality_answers` and `personality_profiles` both
exist and are empty. This is the input to the entire AI matching layer, and
right now the app throws it away.
**P0 · M**

### M23. No scoring function
`personality_profiles` wants six 0-100 traits (social_energy, spontaneity,
adventurousness, budget_comfort, pace, social_openness). Nothing in the repo maps
ten multiple-choice answers onto them. The table was designed to keep raw answers
so profiles can be re-scored when weights change; that only pays off once a
scorer exists.
**P0 · M**

### M24. The survey cannot be resumed
Progress lives in component state. Quit at question 8 and you start over, having
already been told the test cannot be skipped.
**P1 · S**

### M25. Account deletion is a stub
`privacy-data.tsx:30`, the destructive alert action is wired to nothing. This is
a store review requirement on both platforms and a GDPR/PIPEDA obligation for an
app whose audience starts at 16.
**P1 · M**

### M26. Nothing verifies age beyond one date field
`profiles_age_16_plus` rejects under-16 at the database, verified live with a
23514. A user types any date they like. `docs/auth-status.md` lists moderation
for age lies as explicitly out of scope. Worth a conscious decision rather than
silence, given the audience.
**P2 · M**

---

## D. Crew formation (the whole phase is mock)

### M27. `create-crew.tsx` writes nothing
71 lines. Collects a name and a public/private toggle, then navigates on. No
insert, and per M14 no columns to insert into.
**P0 · M**

### M28. `join-crew.tsx` validates nothing
Six characters, any six, then forward. No code exists to check against.
**P0 · M**

### M29. `invite-screen.tsx` shows a hardcoded code
`CREW`, `CODE = 'A7K2Q9'` and `LINK` are module constants. Every user sees the
same code.
**P0 · S**

### M30. ~~The copy button on the invite screen does not copy~~ — DONE 2026-12-02
`invite-screen.tsx:16` says no clipboard module is bundled. `expo-clipboard`
@8.0.8 has been in `package.json` since at least August 2. The comment is stale
and the button is a visual affordance that lies. Share does work.

Both copy targets now write through `Clipboard.setStringAsync`, and the check mark only shows after the write resolves. The code itself is still the hardcoded one; that is M29.
**DONE**

### M31. `browse-public-crews.tsx` is a 16-line placeholder
The route exists and is reachable. There is no discovery query behind it.
**P2 · M**

### M32. Explore's feed is a hardcoded array
343 lines of real interaction work (live search, filter chips, layout animation,
persisted request state) over invented crews. The interaction layer is done; only
the data is missing.
**P2 · M**

### M33. Compatibility percentage does not exist anywhere
`docs/product-spec.md` §4 makes it a load-bearing part of joining a crew ("a user
starts a crew or joins one, informed by a compatibility percentage"). Nothing
computes it, no column stores it, and the screens that show one are printing a
literal.
**P1 · M**

### M34. Crew chat is in-memory
`crew-chat.tsx` is 55 lines over `chatStore.tsx`, 59 lines of React state.
Messages vanish on reload. Needs M12 plus a realtime subscription.
**P1 · M**

### M35. Two of three crews break if the members screen is opened
`data/crews.ts:39` explains it: only one mock crew carries a real seeded UUID.
The other two use slug ids, and `crew_members.crew_id` is a uuid column, so
querying it with `'frosh-forever'` throws a Postgres 22P02 cast error rather than
returning nothing. `hasRealBackingData()` guards it and `crew-members.tsx` shows a
"mock-only" state. Resolves itself when crews are real; until then do not remove
the guard.
**P1 · S**

### M36. Crew settings and the vote-to-remove flow are not built
`SCREENS.md` specifies anonymous vote-to-remove under crew governance.
`crew-settings.tsx` does not implement it, and there is no schema for a vote.
**P2 · L**

---

## E. The quest loop (the product, entirely simulated)

Every screen below is visually built and behaviourally fake.
`(quest)/_questSim.ts` owns the fake state deliberately so the screens stay
declarative, and each consumer carries a TODO naming its real source. That was
good discipline; this is the bill.

### M37. Nothing creates a `crew_requests` row
`quest-initiated.tsx` is 60 lines and inserts nothing. This row is what the
production matcher reads. Until it is written, `match_crew_request` has nothing
to match and the live venue ladder never fires. **This is the single highest
leverage item in the file**: the server side of it already works.
**P0 · M**

### M38. The budget screen persists nothing
See M15. It is a range picker over a column that does not exist.
**P0 · S**

### M39. The vote is randomized on a timer
`useVoteSim` in `_questSim.ts:142`. Other members' ballots flip to random options
every 2.6 seconds so the bars move. Tie-breaking to the cheaper option is
correctly implemented and worth keeping when this goes real.
**P0 · M**

### M40. The waiting room's payments are timers
`useWaitingRoomSim`, `_questSim.ts:92`. Two members are pre-paid on mount, the
rest arrive at 5000ms and +4500ms intervals.
**P0 · M**

### M41. The countdown is a fixed 8 hours
`questDeadline()` hardcodes `leadCutoffMs = 8 * HOUR_MS` to demo the
`min(24h, time-to-cutoff)` rule. The `min()` logic is right; the input is
invented. `_questSim.ts:56` names the fix: `quest.leadCutoffAt - Date.now()`.
**P1 · S**

### M42. The AI booking screen is a nine second progress bar
`AI_BOOKING_DEMO_MS = 9000` with five hardcoded reasoning snippets ("Reading the
crew...", "Holding a table for five..."). No AI, no pipeline, no per-stage events.
Real bookings are expected to take 60 to 90 seconds, so the real version also
needs a different waiting design than a compressed one.
**P0 · L**

### M43. The reveal never receives a real signal
`quest-reveal.tsx:17` names it: trigger from a server Realtime broadcast. This is
the app's flagship emotional moment and it currently fires on a local timer.
**P0 · M**

### M44. `follow-up-questions.tsx` shows a fixed question set
`:12` says which groups appear should be decided by the chosen quest's tags.
Nothing tags a quest.
**P2 · M**

### M45. `restaurant-virtual-card.tsx` is a screen for a cancelled feature
13-line placeholder. `docs/product-spec.md` v0.2 removed the virtual card model
outright, because Stripe Issuing is unavailable in Canada. Delete the route.
**P1 · S**

### M46. `between-stops` and `step-by-step-instructions` have no route data
Both open map URLs via `Linking.openURL`. Neither receives a real itinerary,
because no quest carries stops.
**P2 · M**

### M47. Nothing handles a venue declining or timing out
Server-side, `expire_due_pings` moves down the ladder and `waiting-room-timeout.tsx`
exists as a screen. The app has no path from the real ping expiring to that
screen, and `docs/product-spec.md` §6 is explicit that the crew should never know
a fallback happened. That constraint shapes the UI, so decide it before building
M42.
**P1 · M**

---

## F. Payments and escrow (nothing exists)

### M48. Stripe is not installed
No Stripe SDK in `package.json`. `docs/product-spec.md` §7 puts every crew
payment through a Stripe escrow wallet, and Channel A is the launch engine
precisely because Aventure holds the whole transaction. None of that is started
on the mobile side.
**P0 · L**

### M49. `payment-methods.tsx` is an honest stub
113 lines, one mock Visa ending 4242, and an "Add" that opens an alert saying the
provider sheet would appear here. The file documents itself as deliberately not
collecting card data, which is the right call. It just is not payment.
**P0 · M**

### M50. `budget-settlement.tsx` is hardcoded arithmetic
`ESCROW = 64.2` and a three-item `LINE_ITEMS` array that reconciles by
construction. Real settlement has to read the booking and the escrow ledger.
**P1 · M**

### M51. ~~The service fee is a literal in two files~~ — DONE 2026-12-02
`SERVICE_FEE_PCT = 7` in `budget-settlement.tsx:9`, and again in
`(quest)/budget.tsx`. `docs/product-spec.md` §12 sets the take at roughly 12%,
7% crew plus 5% venue. Two copies of a number that will change.

One constant, `CREW_SERVICE_FEE_PCT` in `src/lib/pricing.ts`, with a `serviceFee()` helper. Settlement now derives its fee line from the venue spend instead of a literal. The rate is still 7% (crew half of §12's split); making it server-configured is future work.
**DONE**

### M52. No currency anywhere
Root `TODOS.md` tracks this from the venue side as P2, must land before the first
real payout. The mobile side is the same problem: money is bare integers and
`formatMoney` hardcodes `en-US` and a dollar sign, while Stripe Connect in Canada
settles CAD.
**P1 · M**

### M53. No cancellation window, no refund path, no no-show handling
`docs/product-spec.md` §7 defines all three: a defined cancellation window,
refund minus a fee, and no-show cost falling on the crew. The app implements
none, and there is no screen for any of them.
**P1 · L**

---

## G. The AI matching layer (nothing exists)

### M54. `api/` is a 30-line placeholder
`api/src/index.ts` is a `node:http` server with `/health`, and `/venues`
returning an empty in-memory array. `docs/product-spec.md` §11 specifies Node on
Railway for the multi-step booking logic. Nothing has been built.
**P0 · L**

### M55. No Claude integration anywhere in the repo
Both AI stages are unbuilt. Stage one takes every member's personality profile
and proposes experiences that fit the group. Stage two sources and validates a
specific real available booking across the three channels. Stage one is blocked
on M22 and M23, because there are no profiles to read.
**P0 · L**

### M56. Reasoning snippets are five hardcoded strings
`BOOKING_STAGES` in `_questSim.ts:193`. The spec is explicit that the crew sees
short human reasoning ("picked because it is ten minutes away") and never the
internal chain. That contract is fine; the strings need to come from the model.
**P1 · M**

### M57. No curated venue or restaurant database
`docs/product-spec.md` §8 describes a hand-built database of name, link or
reservation id, price band, type, vibe, and group sizes. Channel A venues exist
as real rows. There is no table for Channel B restaurants or Channel C events,
so two of three supply channels have no data model at all.
**P1 · L**

### M58. No distance or location handling
Google Maps SDK is specified in §11 for distance optimization and is not
installed. The app never asks for location permission. "Ten minutes away" cannot
be computed or shown.
**P1 · M**

### M59. Channel B one-tap reservation links are not built
The launch mechanism for restaurants per §3: a prefilled link tapped during
planning, not on the night. No screen and no data behind it.
**P2 · M**

### M60. Channel C affiliate links are not built
Same shape as M59 for events.
**P2 · M**

---

## H. Notifications and realtime

### M61. No push token is ever registered
`expo-notifications` @0.32.17 is installed. It appears in exactly one file,
`notifications-pre-prompt.tsx`, which lazily requires it to raise the permission
dialog and then does nothing with the result. No token is read, stored, or sent
anywhere. Push is how a crew learns their quest was revealed.
**P0 · M**

### M62. ~~That screen's comment says the package is not installed~~ — DONE 2026-12-02
`notifications-pre-prompt.tsx:11`. Stale, same class as M30. The lazy require now
succeeds, which means the permission prompt fires and the app silently discards
what it was granted, which is worse than not asking.

Static import, stale comment removed, and the screen now only asks while the status is undetermined. Registering the token is still M61.
**DONE**

### M63. No APNs or FCM credentials
Blocked behind M2, since credentials are configured through EAS.
**P0 · M**

### M64. `notification-settings.tsx` saves nothing
50 lines of toggles over `data/settings.tsx`, which is React state with a TODO at
`:6` about persisting to AsyncStorage or the profile row. Toggles reset on
restart.
**P1 · S**

### M65. Not one Supabase Realtime subscription exists
Grep for `.channel(` returns nothing. Four separate features need it: chat
messages, the live vote, waiting-room payments, and the reveal broadcast. Worth
building one subscription helper rather than four ad hoc ones.
**P0 · M**

---

## I. Post-quest and memories

### M66. `memory-and-recap.tsx` is 16 lines
Placeholder.
**P2 · M**

### M67. `photo-dump.tsx` is 16 lines
Placeholder. Needs Storage plus a bucket policy (M18).
**P2 · L**

### M68. `shareable-quest-card.tsx` cannot save or share an image
`:33` names the work: capture the card view to a PNG with `expo-media-library`,
which is installed at @18.2.1 and unused. The quest on the card is a module
constant. This is the app's organic growth surface.
**P2 · M**

### M69. `quest-history.tsx` reads the mock array
84 lines over `MY_QUESTS`. `data/quests.ts:14` names the fix.
**P2 · S**

### M70. `bucket-lists.tsx` is 13 lines
Placeholder. Not in `SCREENS.md` at all, so scope it before building it.
**P3 · M**

---

## J. Profile and settings

### M71. No avatar upload
`edit-profile.tsx:38` says "Photo upload coming soon". `profiles.avatar_url`
exists and is never written. No Storage bucket.
**P2 · M**

### M72. Profile stats are literals
`(tabs)/profile.tsx:18`: 12 quests, 3 crews, 48 memories, hardcoded in a `STATS`
array. Routing off them is real and works.
**P1 · S**

### M73. Account settings sub-screens are stubs
`account-settings.tsx:3` says so, and `user-profile.tsx:180` carries the matching
TODO to route to them once they exist.
**P2 · M**

### M74. `personality-answers.tsx` has no answers to show
44 lines. Blocked on M22; the answers are never saved.
**P2 · S**

---

## K. Design and code debt

### M75. ~~The home tab ships a developer toggle~~ — DONE 2026-12-02
`(tabs)/index.tsx:23`, a Live / Idle segmented control that forces the home
state, not gated behind `__DEV__`. It renders for real users on the first screen
after sign-in.

Gated on `__DEV__`. Release builds render a spacer with the same top inset, so the layout below does not shift.
**DONE**

### M76. `layout-picker.tsx` and `components/layout-lab/` are a design lab
Ten layout mockups plus a route to browse them. `layout-picker.tsx:4` says delete
the route and the folder to remove. That is about 12 files of dead weight in the
bundle.
**P1 · S**

### M77. Two token files mirror each other
`constants/theme.ts` (`lightPalette`) and `theme/natureWarm.ts` (`nw`) hold the
same hexes in different names, 21 files reading `nw` and 43 reading
`constants/theme`. `natureWarm.ts` says outright that it mirrors `lightPalette`
and was kept only for import stability. Every future palette change is now two
edits that can silently disagree.
**P1 · M**

### M78. Dusk mode may not have passed its own gate
`docs/build-tasks.md` Task 0 is an explicit blocking gate: compare the old and
new reveal screens on a real phone, at night, ten seconds each, before shipping.
The code has landed on all four dusk screens. Whether the gate was ever run is
not recorded anywhere. Either run it or write down that it passed.
**P1 · S**

### M79. Reduced motion is honoured on exactly one screen
`useReducedMotion` is imported only by `(tabs)/explore.tsx`. Animated drives the
splash, the survey questions, survey complete, the reveal bloom, and the
countdown. An accessibility setting that works on one screen reads as broken
rather than absent.
**P1 · M**

### M80. `SCREENS.md` is badly stale
It lists splash, auth, your-details, survey, create-a-crew and most of Phase 1
through 3 as "Not Started". All of them are built. Anyone using it to plan work
will plan the wrong work.
**P1 · S**

### M81. ~~Stale "dependency not installed" comments in four files~~ — DONE 2026-12-02
`survey-question.tsx:20` (haptics), `invite-screen.tsx:16` (clipboard),
`notifications-pre-prompt.tsx:11` (notifications), and the media-library note in
`shareable-quest-card.tsx`. All four packages are installed now. Two of them
(M30, M62) hide real broken behaviour behind the excuse.

All four resolved. Clipboard (M30) and notifications (M62) in their own commits; haptics is now a static import; the quest card's Save no longer claims a save that did not happen (real saving is still M68).
**DONE**

### M82. ~~`AGENTS.md` points at the wrong Expo docs~~ — FIXED 2026-08-05
Corrected to v54 to match `expo ^54.0.35`, and the file now tells the reader to
check `package.json` rather than trust the line, since it was wrong for a month.
**DONE**

<details><summary>original entry</summary>
It says read the v56 docs before writing code. The app is on SDK 54.0.35 and
`docs/auth-status.md` already flagged this. Every agent session starts by reading
docs for a version this app is not on.
**P1 · S**

### M83. No accessibility pass has been done
No `accessibilityLabel` audit, no dynamic type handling, no VoiceOver run, no
contrast verification on the dusk palette in situ (the token hexes were verified
on paper in `docs/build-tasks.md`, which is not the same as verifying the built
screens).
**P2 · M**

### M84. Deep relative imports into `packages/shared`
`data/crews.ts:7` and `lib/auth/AuthProvider.tsx:27` both reach out with
`../../../../packages/shared/src/types`. `apps/mobile` is deliberately outside
the bun workspace so it has no `@aventure/shared` alias. Works, but breaks on any
move and gives no build-time guarantee the two stay in sync.
**P2 · S**

---

## L. Environment and hygiene

### M85. ~~`.env` has a mangled DB URL~~ — misdiagnosed, actually a pooler mode. FIXED 2026-08-05
The host was never garbled. `apps/mobile/.env` held
`postgres.fekzpwzyheonjvzlhdoz@aws-1-us-east-2.pooler.supabase.com`, which is
byte-identical to the string the dashboard hands out. Ref correct, host correct.

The real defect was the **port**: `.env` used **6543** where it needed **5432**.
Those are two different Supavisor modes, not a typo.

- **6543, transaction mode.** A connection is taken per transaction and returned
  on commit. Fine for `scripts/deploy-migration.mjs`, which is why
  `docs/auth-status.md:22` recorded it as the "working connection" and why the
  error stayed hidden for a month.
- **5432, session mode.** Holds a real session. Required by anything needing
  session state, `pg_dump` above all.

The consequence was not a broken script, it was **no backups**. `supabase db
dump` against 6543 cannot work, so the only route to a restore point was closed
and nobody knew, on a free-tier project that has no automated backups either.
Found on 2026-08-05 while taking the pre-M92 dump.

Fixed by changing the port only, leaving the credential untouched.
`docs/auth-status.md` lines 22-23 and 42-43 corrected to match.

**Lesson worth keeping:** "it connects" is not "it is configured correctly." The
value was verified against one consumer and written down as correct for all of
them.
**DONE**

### M86. ~~No env validation at startup~~ — DONE 2026-12-02
A missing or wrong `EXPO_PUBLIC_SUPABASE_URL` surfaces as a network error inside
a screen rather than a clear boot failure.

`src/lib/env.ts` validates both values at module load: present, a parseable https URL with no path (http allowed only for localhost), and a key that looks publishable. A `sb_secret_` key is refused outright so it can never ship in a bundle. Errors name the variable and say how to fix it locally and on EAS.
**DONE**

### M87. No offline or network-failure handling
Every future query needs it, and the pattern should be decided once before there
are forty call sites rather than after.
**P2 · M**

### M88. ~~`apps/crew` still exists and is wrong~~ — DELETED 2026-08-05
Deleted rather than documented. A README saying "this is not the mobile app"
would have left it first in the root README's structure block, still bound to
`bun run dev:crew`, and still breaking `bun run typecheck` — which is not
unambiguous, it is a labelled trap.

46 lines of event-staffing scaffold, nothing imported it, and `bun run typecheck`
now exits 0 for the first time. Root `README.md` and `CLAUDE.md` both say plainly
that the consumer app is `apps/mobile` and that no `apps/crew` exists. Recoverable
from git history if the shell is ever wanted.
**DONE**

<details><summary>original entry</summary>

33 lines of an event-staffing scaffold with a broken typecheck. It is not the
consumer app; `apps/mobile` is. It has already caused work to be routed to the
wrong directory once. Delete it or empty it.
**P1 · S**
</details>

### M89. ~~`kickbacks.vsix` is committed at the app root~~ — DONE 2026-12-02
A 280KB VS Code extension binary sitting in `apps/mobile/`. Also
`aventure-qr.png` and `.env.bak-20260802-113208`.
**P2 · S**

---

## Suggested order

The dependency spine, ignoring priority labels:

1. **M2** (dev build) unblocks anything native: push, secure storage on device,
   media library. Nothing hardware-facing can be tested before it.
2. **M22 + M23** (survey saves, survey scores) unblock the entire AI layer, which
   has no input without them, and unblock M19's security fix.
3. **M13 + M14 + M27 + M28 + M29 + M6** are one project, not six: real crews with
   real invite codes reachable by a real link. The security TODO in `crew_rls.sql`
   says the RLS gate must land with it, not after.
4. **M37** writes the `crew_requests` row. The moment it does, the production
   matcher, the venue ladder, the email doorbell and the pg_cron dispatcher all
   start working for a real crew. Highest ratio of value to effort in this file.
5. **M9 + M10 + M11 + M65** replace `_questSim.ts` with real tables and one
   realtime helper. This is the largest single body of work.
6. **M48 + M49** put real money through it.
7. **M54 + M55** replace the nine second progress bar with an actual pipeline.

M1, M75, M76 and M45 are an afternoon of cleanup that should not wait for any of
the above.

Removed `kickbacks.vsix` and `aventure-qr.png` (nothing referenced either) and added `*.vsix` to `.gitignore`. The `.env.bak` was never tracked; `.env.*` already ignores it. Both binaries remain in git history if wanted.
**DONE**
