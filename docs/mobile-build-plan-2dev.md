# Mobile build plan, two developers

Written 2026-08-05 against commit `e60769c` on branch `auth-code-only-otp`.
Work items reference `apps/mobile/TODOS.md` by id (M1 to M89).

---

## Part 0: Before either person writes a line

These are not warm-up tasks. Each one blocks parallel work specifically, and
none of them matter when a single person works on a single branch.

### 0.1 `main` is 34 commits stale

`git rev-list --left-right --count origin/main...HEAD` returns `0  34`. Every
commit of venue work since late June lives only on `auth-code-only-otp`. PR #1
(`venue-react-port-supabase`) has been open since 2026-07-21.

Two people branching off `main` today would both branch off a tree that does not
have the doorbell, the matcher, the offerings editor, or the timezone work. The
first merge would then be a 34-commit conflict against whatever they built.

Land it before anything else:

```
/review           # on auth-code-only-otp, against main
/ship             # merges base, bumps, PRs
```

Then decide what PR #1 is: superseded and closed, or still wanted and rebased.
Leaving it open means a third divergent line of history exists while two people
start work.

### 0.2 `/ship` has nothing to bump

There is no `VERSION` file and no `CHANGELOG.md` at the repo root. `/ship`
detects the base branch, runs tests, reviews the diff, bumps `VERSION`, updates
`CHANGELOG.md`, commits, pushes and opens the PR. Two of those steps have no
file to act on.

Create both before the first two-person land, because the version number is what
`/landing-report` uses to detect when two open PRs claim the same slot. Without
it there is no collision detection at all.

### 0.3 Run `/devex-review` once, now

This is the highest value single command in the whole plan and it takes an hour.
`/devex-review` is a live audit of what it takes to actually get running. With a
second developer joining, that audit stops being hygiene and becomes the
onboarding doc.

It will independently surface things already in `TODOS.md`, which is the point:

- **M85**, `apps/mobile/.env` has a garbled `SUPABASE_DB_URL` host
- **M4**, no `typecheck` script, so nobody runs it by name
- **M82**, `AGENTS.md` tells every agent session to read Expo v56 docs for an SDK 54 app
- **M88**, `apps/crew` is a wrong-domain scaffold with a broken typecheck that has already misrouted work once

Fix all four before person two clones. Person two hitting a garbled env var on
day one costs more than the fix.

### 0.4 Agree the data contract

This is the single decision that determines whether two people can actually work
in parallel or spend the quarter blocked on each other. See Part 2.

---

## Part 1: What gstack can and cannot do on this project

Be precise about this or the plan below prescribes commands that fail.

### Unusable here, and a Mac does not change it

`/ios-qa`, `/ios-fix`, `/ios-design-review`, `/ios-sync`, `/ios-clean`.

macOS and Xcode are the smaller half of what these need. The real requirement is
in `ios-qa` Phase 1: it walks the app source for `@Observable` Swift classes,
generates typed accessors from the properties marked `// @Snapshotable`, installs
a `DebugBridge` local SPM dependency into `Package.swift`, and wires a StateServer
from the `@main` App struct's init. It then drives the UI through Objective-C
touch synthesis against iOS 18 SwiftUI hit-testing.

An Expo / React Native app has none of those things. No `@Observable` classes, no
`Package.swift`, no Swift `@main` App struct, and app state that lives entirely
in the JS bundle where a Swift StateServer cannot see it. Codegen stops at Phase 1
with a source diagnostic rather than emitting a broken harness, which is correct
behaviour and also the end of the road.

So a Mac is genuinely useful here (see below), but it does not unlock these five.
They are for native Swift apps.

**What this costs:** there is no gstack path to automated on-device QA for this
app on any operating system. Device testing is manual. Budget for it.

### What the Mac does unlock

Real, and worth using, even on a slow machine:

- **The iOS Simulator.** `npx expo start --ios`. This is the big one. It exercises
  the real `expo-secure-store` path (the web build falls back to AsyncStorage by
  design, so the web build never runs that code at all), deep links via
  `xcrun simctl openurl`, universal links, safe-area and notch layout, and
  iOS font rendering. Everything `/qa` structurally cannot see except push and
  haptics.
- **`npx expo run:ios`** for a local dev build when the EAS queue is slow.
- **Xcode** when an EAS build log is not enough to explain a native failure.

Treat it as a **station, not a workstation**. It is not the daily driver. Batch
Simulator passes onto it at the end of each screen cluster rather than trying to
develop there.

Note that M78, the dusk-mode Task 0 gate, calls for a real phone at night, not a
simulator. That one is an iPhone in a dark room, and the Simulator cannot stand
in for it.

### What Windows alone can still do, which is nearly everything

This matters because one person is Windows-only and half this app is iOS.

EAS exists precisely so a Mac is not required. From Windows, with `eas.json` in
place (M2):

- **iOS builds** run in EAS Build's cloud
- **APNs push credentials** are generated and managed by EAS
- **Provisioning profiles and signing** are managed by EAS
- **App Store submission** goes through EAS Submit
- **Installing a dev build on a physical iPhone** happens over the air from an
  EAS install URL or QR code, with no cable and no Xcode

The one thing Windows cannot do is run the iOS Simulator. A physical device
covers that gap, and covers it better.

**This makes M2 the most load-bearing item in Phase 1.** It is not just "set up
builds." It is the thing that makes a Windows-only developer able to work on an
iOS-first app at all. Do it in week 1.

### Usable, but only against the web build

`/qa`, `/qa-only`, `/browse`, `/design-review`, `/benchmark`, `/canary`.

All six drive the browse daemon against a URL. Expo can produce one:
`react-native-web` @0.21.0 is already a dependency and `app.json` sets
`web.output: "static"`, so `npx expo start --web` serves the app.

This genuinely works for layout, copy, empty states, navigation, form validation
and most visual regression. It will **not** exercise anything native, which
means it cannot test:

- `expo-secure-store` (the session persistence adapter falls back to
  AsyncStorage on web by design, so the web build never runs the real code path)
- `expo-notifications` (M61 to M64)
- `expo-media-library` (M68)
- `expo-haptics`
- Deep links and universal links (M6)

Those five need a real device and a real dev build, which is M2.

### Fully usable

Everything else. `/office-hours`, `/spec`, `/autoplan`, the four `plan-*`
reviews, `/review`, `/cso`, `/investigate`, `/ship`, `/landing-report`,
`/land-and-deploy`, `/freeze`, `/guard`, `/careful`, `/learn`, `/retro`,
`/document-release`, `/health`, `/codex`.

Two of these change character with a second person on the team:

- **`/retro`** is team-aware. It breaks contributions down per person with
  praise and growth areas. Solo it was a summary; with two people it is the
  weekly sync.
- **`/landing-report`** shows which versions are claimed by open PRs. Solo it
  was noise; with two people it is the thing that stops a double-claimed version
  bump.

---

## Part 2: The split

### The principle

Do not split by feature. Two people splitting "you take crews, I take quests"
both end up editing `src/data/`, `src/app/(quest)/` and the same migrations, and
spend more time merging than building.

Split by **layer**, with a typed contract between them. This is not a theory:
the venue app already proved it in this repo. `apps/venue/src/data/repo.ts` was
built as typed async view-model accessors over mock data, "intentionally shaped
as a drop-in swap for real Supabase queries." That swap then happened cleanly.
Do the same thing here, deliberately, as the interface between two people.

### What actually decides this

Two full-time developers. The differences that matter are narrow:

| | Machines | Apple account | Engagement |
|---|---|---|---|
| **You** | Windows and Mac | Owner | Deeper in it |
| **Teammate** | Windows only | Needs adding to the team | Full time |

Both people carry a full load. The split below is about **which work benefits
most from sustained context**, not about who has more time.

**The governing rule: the critical path goes to whoever holds the most context
across it.** Two chains in this plan are strictly serial and each link needs the
previous one in your head to build well: survey to scorer to AI matcher, and
crews to invites to `crew_requests` to the live matcher firing. Handing those
between two people costs a re-explanation at every link. Everything below follows
from that.

Track B is a full workload, not a lighter one. It is the entire screen layer of
a sixty-screen app plus the store compliance gate, and it is what a user
actually touches.

### Track A: Spine and Release. Yours.

**Owns:** `supabase/migrations/`, `apps/mobile/src/data/`,
`apps/mobile/src/lib/`, `api/`, `packages/shared/src/types.ts`,
`apps/mobile/app.json`, `eas.json`

**Ships:** schema, RLS, the data accessor modules, auth, the realtime helper,
the AI layer, the Stripe server half. **Plus the entire release spine:** EAS
config, Apple credentials, entitlements, App Store submission, and the Mac
Simulator verification passes.

Three reasons this is yours, not a preference:

1. **It is the critical path**, and it is the chain that costs the most to hand
   off mid-link.
2. **It is the security-sensitive half.** The unfixed RLS holes at
   `crew_rls.sql:52` and `crew_rls.sql:74` live here, plus Stripe and escrow.
3. **It is Apple-account-bound.** The Developer account, the signing
   credentials, the entitlements and the submission are the account owner's job,
   and you are also the only person with a Simulator to verify them against.

### Track B: Surface. Your teammate's.

**Owns:** `apps/mobile/src/app/`, `apps/mobile/src/components/`,
`apps/mobile/src/constants/`, `apps/mobile/src/theme/`

**Ships:** every screen wiring across roughly sixty screens, the quest-flow UI,
payments UI, chat UI, design debt, accessibility, and the UGC compliance gate.

What makes this track work as an independent full-time load:

- **It is never blocked.** Screens consume the accessor signatures described
  below, which land before the tables do. Track B never waits on a migration.
- **It needs no credentials.** No Apple account, no Stripe dashboard, no service
  role key. Track B runs entirely against `expo start` and the anon key, which
  is exactly what a Windows-only machine can provide.
- **It owns the thing users judge.** Every screen in `TODOS.md` sections C, D,
  I, J and K is here. That is more than half the list by item count.
- **`/qa` and `/design-review` cover it** against `expo start --web`, so this
  track has real automated feedback. Track A mostly does not.

### If your teammate is strong on Postgres

Move the schema work to them and keep the release spine plus the AI layer. But
keep the critical-path ordering with whoever works more, and keep
`crew_requests` (M37) on your side either way. It is the item that makes the
production matcher fire, and it should not wait on anyone's Tuesday.

### The contract that makes it work

**Track 1 ships the accessor signature before it ships the implementation.**

Concretely: before building the `quests` table (M9), Track 1 writes
`src/data/quests.ts` exporting typed async functions returning the shape the
screens need, backed initially by the existing mock arrays. Track 2 immediately
codes every screen against those signatures. Track 1 then swaps the body for
real queries without touching a single screen file.

This is exactly the `repo.ts` pattern that already worked on the venue side, and
it means:

- Track 2 is never blocked waiting for a migration
- Track 1 is never blocked waiting for a screen
- The merge surface between two people is a handful of function signatures
  rather than sixty files

**Enforce it with `/freeze`.** At the start of each session:

```
Track A:  /guard supabase              (then unfreeze, /guard apps/mobile/src/data)
Track B:  /guard apps/mobile/src/app
```

`/guard` is `/freeze` plus `/careful`, so it blocks Edit and Write outside the
path **and** warns before destructive commands. When one person is working in
live Supabase and the other is not, that second half matters.

If a change genuinely needs to cross the boundary, that is a signal to talk, not
to `/unfreeze` quietly.

---

## Part 3: The phases

Each phase lists the work, who owns it, and the gstack command for each step.
The commands are not decoration. Where one is called out it is because that
specific skill catches something specific to that work.

---

### Phase 1, weeks 1 to 4: Real data flowing

**Definition of done:** a real person signs up, takes the survey, creates a real
crew, invites a friend by a link that opens the app, starts a quest, and the
production matcher fires a doorbell email against a live venue row.

That last clause is the whole point of this phase. The venue half already works
in production and has never once been triggered by the app.

**Note on the venue rows:** the venues currently in the live project are test
fixtures, not recruited partners. That does not change any engineering item in
this phase, since the matcher does not care whether the row belongs to a real
business. It does mean Phase 1's done-definition is a technical milestone, not a
business one, and that real supply has to be recruited on a parallel track. See
Part 7.

#### Track A, yours

| Work | Items | gstack |
|---|---|---|
| **Bundle ids, EAS, dev build** | M1, M2 | **Day one, before your own schema work.** Until `eas.json` exists your teammate cannot install a build, cannot test on a device, and cannot see their own screens anywhere but the web build. This is the one Track A item that blocks Track B, so it goes first. |
| Survey persistence and scorer | M22, M23 | `/office-hours` first. The mapping from ten answers to six traits is a product decision nobody has made. Do not let it get invented inside an implementation. |
| Close the score-forgery hole | M19 | `/cso` after. `crew_rls.sql:74` documents it: users can currently write their own trait scores and game matching. The definer RPC is the fix. |
| Crews schema and invites | M13, M14, M16 | `/autoplan` on the plan first. `/review` before landing. |
| The crew join RLS gate | M13 | `/cso`. `crew_rls.sql:52` says explicitly this must land **with** the invite feature, not after. Any authenticated user who guesses a crew UUID currently joins it. |
| `crew_requests` gets budget and choice | M15 | `/review` |
| **Write the `crew_requests` row** | **M37** | `/investigate` if the matcher does not fire. Server side works; if nothing happens the fault is in the write. |
| quests / votes / payments tables | M9, M10, M11 | `/autoplan`, then `/review`. Largest schema work in the plan. |
| One realtime helper | M65 | Build once, four features consume it. Do not let four ad hoc subscriptions appear. |
| Deep links and universal links | M6 | Entitlements and the Apple-hosted association file, so it is yours. Verify on the Mac with `xcrun simctl openurl`. `/qa` structurally cannot see this. |
| Push credentials and registration | M61, M62, M63 | Needs M2. EAS manages the APNs key. M62 is urgent on its own: the app currently raises the permission dialog and throws the grant away. |
| Apple sign-in | M20 | Mandatory for review if Google ships. **Start the Apple Developer account in week 1** and add your teammate to the team while approval processes. |

#### Track B, your teammate's

| Work | Items | gstack |
|---|---|---|
| Cleanup sweep | M45, M75, M76, M80, M81, M89 | `/review` once at the end, not six times. A good first task for getting oriented in the codebase. |
| **Collapse the two token files** | M77 | **Pull this forward from Phase 3, do it before wiring any screen.** `constants/theme.ts` and `theme/natureWarm.ts` hold the same hexes under different names across 64 files. Every styling change is currently two edits that can silently disagree. Doing it after forty screens get wired means doing it twice. |
| Error boundary | M7 | Before real queries land, not after they start throwing. |
| Crew formation screens | M27, M28, M29, M35, M72 | `/design-review` against `expo start --web` |
| Quest-flow UI against the signatures | M38, M39, M40, M41 | The budget screen, the live vote, the waiting room and the countdown. All four are built and fake today; this is rewiring them onto Track A's accessors and the M65 realtime helper as it lands. Substantial work, and the highest-visibility screens in the app. |
| Invite landing and in-app routing | M6, app side | The entitlements half is yours; the `invite-link-landing-web.tsx` screen and the route handling are theirs. 13 lines today. |
| Notification settings UI | M64 | The screen and its persistence. The credentials half is yours. |

#### Both, at the end of the phase

```
/review          # each PR, before landing
/landing-report  # before /ship if the other person has an open PR
/ship
/retro           # Friday, both present
```

---

### Phase 2, weeks 5 to 10: Money moves

**Definition of done:** a crew pays real money into escrow, a venue is booked,
the venue is paid out, and a cancellation refunds correctly.

#### Track A, yours

| Work | Items | gstack |
|---|---|---|
| The API backend | M54 | `/autoplan`. `api/src/index.ts` is 30 lines of placeholder today. |
| Stripe escrow, server half | M48 | `/cso` mandatory. Money plus a 16+ audience. |
| Currency, everywhere | M52 | Already tracked in root `TODOS.md` as must-land-before-first-payout. |
| Cancellation, refund, no-show | M53 | `/office-hours` first. `docs/product-spec.md` §7 defines the policy; nobody has designed the flow. |
| AI stage one, the matcher | M55 | Blocked on M22 and M23. Load the `claude-api` skill before writing any of it. |
| AI stage two, sourcer | M55, M56 | |
| Curated Channel B and C data | M57 | Two of three supply channels have no data model at all. |
| Messages table | M12 | |
| Account deletion | M25 | Store requirement on both platforms, and a real data-erasure path, so it is yours. Your teammate builds the screen. |

#### Track B, your teammate's

| Work | Items | gstack |
|---|---|---|
| Payment UI | M49, M50, M51 | `/qa` on the web build for the non-native parts |
| Crew chat over realtime | M34 | Consumes Track A's M65 helper |
| Compatibility percentage, the display | M33 | The formula is a product decision: run `/office-hours` **together**, then they build the surface. `docs/product-spec.md` §4 makes it load-bearing for joining a crew and nobody has defined it. |
| Location and distance | M58 | |
| **UGC moderation** | M90, see Part 5 | Hard App Store gate, not on the 89-item list. Well-bounded and off the critical path, which makes it a good fit for this track. |

---

### Phase 3, weeks 11 to 13: The rest, and the gates

#### Track A, yours
Memories and photos schema plus the Storage bucket policy (M18), join requests
(M16), Channel B and C link flows (M59, M60), remaining hardening, and the App
Store submission itself.

#### Track B, your teammate's
Memories screens (M66, M67, M68, M69), avatar upload (M71), discovery
(M31, M32), account settings (M73, M74), accessibility (M79, M83), token
consolidation (M77).

#### Gates that are neither person's feature work

| Gate | Items | gstack |
|---|---|---|
| Full security audit | | `/cso` across auth, RLS, payments, Storage |
| Design pass | M78, M83 | `/design-review`. M78 is `docs/build-tasks.md` Task 0, an explicit blocking gate on dusk mode that has never been recorded as run. Either run it or write down that it passed. |
| Analytics and crash reporting | M8 | Install before launch, not after the first crash |
| Test suite | M5 | `/health` to see where coverage is worst |
| Docs | | `/document-release` per shipped cluster, not in one batch at the end |

---

## Part 4: The working rhythm

### Daily, each person

```
/guard <your track's path>     # start of session
... work ...
/review                        # before any land
/landing-report                # only if the other has an open PR
/ship
```

### Per work cluster, not per item

```
/office-hours    # only when the product decision is genuinely open
/spec            # file the GitHub issue
/autoplan        # full CEO + design + eng + DX review, auto-decided
... build ...
/review
/ship
/document-release
```

`/spec` is the handoff primitive between two people. It files the issue and can
spawn a Claude Code agent in a fresh worktree, and `/ship` closes the source
issue on merge. Use it for every cluster so both people see the same queue on
GitHub rather than two private mental lists.

**On `/autoplan`:** run it on plans, and take its rejections seriously. On
2026-07-31 it reviewed the obvious venue plan ("build auth, then swap the
mocks") and rejected that ordering outright, finding three verified blockers
including an onboarding wizard whose submit was a `setTimeout` that would have
dead-ended auth in a redirect loop. It has already earned its runtime on this
repo once.

### The Mac station, batched

Do not develop on the Mac. Move to it in batches, at the end of a screen
cluster, and run one pass covering everything the web build cannot see:

```
npx expo start --ios          # Simulator
xcrun simctl openurl booted "aventureapp://..."   # deep links (M6)
```

Check in that pass: the real `expo-secure-store` session path, deep and universal
links, safe-area and notch layout, and iOS font rendering. Write down what broke,
then go back to the fast machine to fix it. A slow Mac is fine for a
twenty-minute verification pass and painful for a day of editing.

Push (M61 to M64) and haptics are not covered even here. Those need a physical
device with a dev build, which either person can install from EAS.

### Weekly, both present

```
/retro     # team-aware, per-person breakdown
/learn     # capture what was learned, so the other person inherits it
```

`/learn` matters more with two people than with one. A pattern one person
discovers is otherwise lost to the other.

### When something breaks

```
/investigate
```

It has the freeze hook built in, so a debugging session cannot wander into the
other person's track and "fix" something they are mid-way through.

---

## Part 5: The item that is not in TODOS.md

Crew chat (M12, M34) and photo dump (M67) make this a user-generated-content
app. App Store Guideline 1.2 then requires, as a hard review gate:

- a method for filtering objectionable material
- a mechanism to report offensive content, with timely response
- the ability to block abusive users
- published developer contact information

None of it exists, none of it is in the 89 items, and it is not a small feature.
Call it **M90**, effort M, priority P1, Track 2, Phase 2. The audience starts at
16, which raises rather than lowers the bar.

---

## Part 6: Timeline

## Part 7: The track that is not code

Neither developer owns this and it is not in the 89 items, but the launch date
depends on it as hard as anything in Phase 3.

**Real venues.** The venues in the live project are test fixtures. At launch the
app needs actual GTA businesses in it, because a crew that starts a quest and
gets matched to a seeded row called The Vault has no night out. Recruitment is
in-person and high-touch by design (`docs/venue-workflow.md`), and the concierge
onboarding path exists precisely so a partner can enter a venue's details during
that conversation.

Treat it as a parallel track with its own owner and its own weekly number, and
start it in Phase 1 rather than Phase 3. Two reasons it cannot wait:

1. **Venue recruitment is calendar time, not effort time.** Same class as the
   Apple Developer account and Stripe verification. Ten venues at one meeting
   each, scheduled around their opening hours, is weeks regardless of how fast
   anyone works.
2. **Recruited venues go cold.** A venue that signs up and then hears nothing for
   two months has to be re-recruited, and the second conversation is harder than
   the first. So recruit toward a launch date you believe, not as early as
   possible.

**How many.** `docs/product-spec.md` §14 lists founding cohort size as an open
question. It still is. The number that matters for launch is not the cohort cap,
it is how many venues one crew needs to see to get a real match on a Friday
night in one neighbourhood, and that is a density question, not a total.

**The first booking.** Whoever owns this track should put one real crew through
one real booking before Phase 2 ends, by hand if necessary. Every manual booking
before launch is free information about what the AI layer in Phase 2 actually
needs to do.

---

## Part 8: Timeline

### The arithmetic

Solo, the 89 items were 4 to 6 months, call it 22 weeks of one person's work.
Two people is not half of that. The critical path is serial in two places that no
amount of staffing changes:

- survey persistence, then the scorer, then AI stage one. Nothing about the
  matching layer can start before the survey saves an answer.
- crews, then invites, then `crew_requests`, then the matcher fires.

Two full-time developers on a split like this give roughly **1.6x, not 2x**. The
serial chains above are why: no second person can shorten survey to scorer to
matcher, and the accessor contract removes most but not all of the remaining
coupling.

| Milestone | Solo | Two people | Lands |
|---|---|---|---|
| Real data flowing, matcher fires | 5 to 7 weeks | **3 to 4 weeks** | early September |
| Money moves, launch capable | +8 to 12 weeks | **+5 to 7 weeks** | early to mid October |
| Full list plus M90 | +4 to 6 weeks | **+2 to 3 weeks** | late October |

**About 14 weeks, so roughly 3 months, versus 4 to 6 solo.**

The one thing that would push this out is not either person's hours. It is Track
B stalling on a signature Track A has not written yet. Keep the accessor
contract ahead of the screens and the date holds.

The velocity evidence is this repo's own: the venue app went from mock `repo.ts`
on 2026-06-28 to deployed, authenticated, matcher-live and offerings-editable by
2026-08-13. Roughly six and a half weeks, one person. Mobile is a larger surface
with payments and AI on top, and now has two people on it.

### What does not compress

None of these respond to a second developer:

- Apple Developer account approval, then 1 to 3 days per App Store review, and a
  first submission of a 16+ social app should expect at least one rejection
- Stripe Connect platform verification in Canada
- The SMS doorbell blocker in root `TODOS.md`, which is government ID
  verification, not engineering, and will not move on effort at all

Start the Apple and Stripe applications in **week 1**, in parallel with Phase 1
build work. They are calendar time, and calendar time spent during Phase 1 is
free.

### Note on the original target

`design/CLAUDE.md` and the project memory carry a target launch of late July
2026. That date has passed. The plan above puts a launch-capable build in late
October, and that assumes both people are working on this substantially
full-time.
