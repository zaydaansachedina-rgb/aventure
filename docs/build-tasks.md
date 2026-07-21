# Build Tasks: Consumer App Color System Refresh

## Context

Aventure is an Expo/React Native mobile app (group-outing app for Gen Z, iOS-first) at
`apps/mobile`. The app currently ships a light color system ("Golden Hour": warm cream
background, terracotta orange primary, jade green secondary). The product team decided
to replace this palette because they were unhappy with it, informed by a competitive
design teardown of a rival app. The new direction keeps every screen's layout, spacing,
and typography positions exactly as they are — this is a color and chrome change, not a
redesign — with one deliberate, approved exception on a single screen (Task 6 below).

The new system has two modes:

- **Light mode** — used on ~35 of the app's 42 screens (everything except the four
  screens listed under "Dusk mode" below). A refreshed, more considered warm-neutral
  palette, replacing the old cream/terracotta/jade combination.
- **Dusk mode** — used only on 4 screens: the quest reveal, waiting room, waiting room
  timeout, and quest vote screens (`apps/mobile/src/app/(quest)/quest-reveal.tsx`,
  `waiting-room.tsx`, `waiting-room-timeout.tsx`, `quest-vote.tsx`). A deliberately richer,
  more saturated, more theatrical treatment — a deep plum/burnt-umber background, not
  near-black — reserved for the app's highest-emotion moments (a group of friends who
  already paid finding out where they're going tonight, watching a live payment
  countdown, voting together in real time).

Both modes share **one accent color** used sparingly: primary buttons, live/active
status indicators, countdown numerals, and the reveal moment. Never used decoratively,
never a second accent introduced.

**Fonts are unchanged.** Display text still uses Fraunces; body/UI text still uses the
existing body font. This work only touches colors, chrome (shadows, borders, radius),
and one specific layout exception called out below. Do not change font families, font
sizes beyond what's specified in Task 2, or reposition any existing element.

**No new dependencies.** Everything below is buildable with the packages already in
`apps/mobile/package.json` (Expo, React Native, `expo-status-bar`, `expo-linear-gradient`
if a gradient background effect is desired for the dusk mode's bloom effect — optional
polish, not required for functional completion).

---

## Task 0 — Blocking prerequisite (not a coding task)

**Before starting Task 6 (dusk-mode screen implementation) or treating the accent hex
below as final:** the product team must do a real-world comparison — view the current
shipped reveal screen next to a mock of the new dusk-mode reveal screen, on an actual
phone, at night, for about ten seconds each, without over-explaining it to themselves
first. This is a deliberate gate, not a formality: no user or outside party has reacted
to either the old or new palette yet, and this is the only real-world signal available
before locking a visual identity change at or near the app's launch.

**What this means for implementation:** Tasks 1-5 (light-mode tokens, mode-switching
architecture, StatusBar fix, contrast verification, the 15+ file audit) can proceed
immediately — they are not blocked by this gate. **Task 6 (building out the dusk-mode
screens) should not be merged to the main branch or shipped to users until this gate is
explicitly confirmed as passed by the product team.** It is fine to build and test Task 6
in a branch/preview build ahead of that confirmation; it should not ship past that point
without it.

---

## Design tokens

All hex values below were computed and WCAG-verified (contrast ratio ≥ 4.5:1 for body
text, ≥ 3:1 for large text/icons) using the standard relative-luminance formula. Ratios
are noted next to each pairing that needs one.

### Light mode

| Token | Hex | Role | Verified contrast |
|---|---|---|---|
| `background` | `#F3EFE7` | App canvas | — |
| `surface` | `#FFFFFF` | Cards, raised panels, input fill | — |
| `textPrimary` | `#2A2521` | Body text, headlines | 13.22:1 on `background` |
| `textMuted` | `#6B5F58` | Secondary labels, timestamps | 5.38:1 on `background`, 6.17:1 on `surface` |
| `accent` / `primary` | `#E8577F` | The one accent (see usage rule below) | — |
| `onAccent` | `#2A0F16` | Text/icons on top of an `accent`-filled surface | 5.18:1 on `accent` |
| `success` | `#2F5E46` | Confirmed/paid/positive states, filled with white text | 6.52:1 on `background` (as text), 7.47:1 white-on-fill |
| `danger` | `#B8483A` | Errors, destructive actions, unpaid/failure states | 4.55:1 on `background`, 5.22:1 on `surface` |
| `border` | `#E4DCCE` | Hairline strokes on inputs/unselected cards | decorative, no contrast requirement |

**Light-mode accent usage rule:** `accent` (`#E8577F`) used as bare text color directly
on `background` or `surface` only reaches ~3:1 contrast — not sufficient for small text.
**In light mode, `accent` must always appear as a filled surface (button, pill, badge,
status ring) with `onAccent` text on top of it, never as small bare-colored text.** Large
display-scale text or icon-only uses (≥24px) may use `accent` as a bare color since the
3:1 large-text threshold is met.

### Dusk mode

| Token | Hex | Role | Verified contrast |
|---|---|---|---|
| `background` | `#21151B` | App canvas (deep plum/burnt-umber, not near-black) | — |
| `surfaceRaised` | `#2B1A22` | Cards, panels, tonal blocks | — |
| `textPrimary` | `#F0E6DA` | Body text, headlines (warm off-white, never pure white) | 14.34:1 on `background` |
| `textMuted` | `#9C8C7B` | Secondary labels, timestamps | 5.43:1 on `background` |
| `accent` / `primary` | `#E8577F` | Same hex as light mode — one accent across the whole app | 5.14:1 on `background` |
| `onAccent` | `#2A0F16` | Same value as light mode | 5.18:1 on `accent` |
| `success` | `#8FBB9C` | Confirmed/paid/positive states | 8.21:1 on `background`, 8.28:1 dark-ink-on-fill |
| `danger` | `#CE7A5E` | Errors, destructive/timeout states | 5.53:1 on `background` |

**Dusk-mode accent usage rule:** unlike light mode, `accent` passes contrast as bare text
directly on `background` (5.14:1), so it may be used both as a fill AND as bare text/icon
color in dusk mode — e.g., a small uppercase eyebrow label directly in `accent` color on
the dusk background is fine; the equivalent would NOT be fine in light mode (see above).

### Shared rules (both modes)

- **Radius:** 8px for cards, buttons, and inputs (down from the current 14-16px). 100px
  (fully rounded) reserved for true pill-shaped elements: status chips, avatar rings, the
  tab-bar segmented control. Do not use 8px and 100px interchangeably — 8px is the
  default, pill is the exception for specific status/tag UI only.
- **Shadows:** none, anywhere, in either mode. Depth comes from the `surface`/
  `surfaceRaised` tonal step, not elevation/shadow styles. If a component currently has
  `shadowOpacity`, `shadowColor`, `shadowOffset`, or Android `elevation` for decorative
  depth (not for a genuine floating overlay like a modal), remove it.
- **One accent, no exceptions.** `accent` is used only for: the primary call-to-action
  button fill, live/active status indicators (e.g. an avatar's "currently active" ring),
  countdown numerals, and the reveal-moment display text. It must never be used as a
  second button style, a decorative flourish, or a section-header color.
- **Status bar:** `expo-status-bar`'s `style` prop must be `"dark"` (dark-colored icons)
  on every light-mode screen and `"light"` (light-colored icons) on every dusk-mode
  screen. See Task 3 — this is currently hardcoded to `"light"` everywhere, which is a
  real bug once light-mode screens stop having a colored header bar behind the status bar.

---

## Task 1 — Add mode-aware theming to the shared component primitives

**File:** `apps/mobile/src/components/ui.tsx`
**File:** `apps/mobile/src/constants/theme.ts`
**Depends on:** nothing — this is the foundational task everything else builds on.

Today, the shared components in `ui.tsx` (`Screen`, `AppHeader`, `Button`, `Card`,
`Pill`, `Avatar`/`AvatarRow`) import a single flat `palette` object from `theme.ts` and
use its values directly (some inline, some in a module-scope `StyleSheet.create()` call).
There is no mechanism today for a screen to render in a different color mode than any
other screen.

Add a `mode?: 'light' | 'dusk'` prop (default `'light'`) to each of these primitives,
and define two palette objects in `theme.ts` (`lightPalette` and `duskPalette`, using the
exact hex values from the Design Tokens section above) instead of the current single
`palette` export. Each primitive should select which palette object to read from based
on its own `mode` prop — do not build this as global app-wide state/context unless doing
so is clearly simpler in this codebase; a per-screen/per-component prop is sufficient
since only 4 screens ever use `'dusk'` and the rest default to `'light'`.

Also update the retired token: the old `palette.secondary` (jade) is not carried into
either new palette object. Any component that still references `palette.secondary` after
this change should fail to compile (this is intentional — see Task 5).

**Acceptance criteria:**
- `theme.ts` exports `lightPalette` and `duskPalette`, each containing every token listed
  in the Design Tokens tables above, with the exact hex values given.
- Every primitive in `ui.tsx` accepts a `mode` prop and renders using the correct
  palette object for that mode. Default mode (no prop passed) is `'light'`.
- `radius` values are updated to 8px (card/button/input) and 100px (pill) as specified,
  shared across both modes.
- No component in `ui.tsx` retains a hardcoded reference to the old `palette.secondary`,
  `#FBF6EE`, `#E2693E`, or `#138A6B` values.
- The app still compiles and every existing screen still renders (in light mode, since
  that's the default) with no visual regression beyond the intended color change.

---

## Task 2 — Fix the StatusBar style bug

**File:** `apps/mobile/src/components/ui.tsx`
**Depends on:** Task 1 (needs the `mode` prop to exist on `Screen`).

The `Screen` component currently hardcodes `<StatusBar style="light" />` unconditionally.
This is correct today only because every screen currently has a colored (jade) header
bar behind the status bar. Once Task 1 removes that colored header fill from light-mode
screens, light-colored status bar icons will render directly on the new light background
and become very hard to see.

Change `Screen` to set the `StatusBar` style based on its `mode` prop: `"dark"` when
`mode` is `'light'` (or unset), `"light"` when `mode` is `'dusk'`.

**Acceptance criteria:**
- A light-mode screen shows dark-colored status bar icons.
- A dusk-mode screen shows light-colored status bar icons.
- No screen hardcodes a `StatusBar` style outside of what `Screen` sets based on its
  `mode` prop.

---

## Task 3 — Contrast verification script

**New file:** `scripts/contrast-check.ts` (or `.js` — match whatever the repo's existing
`scripts/` directory convention is; if no `scripts/` directory exists at the repo root,
create one).
**Depends on:** nothing — can be written in parallel with Task 1.

Write a small standalone script (Node, no dependencies beyond what's already available)
that computes the WCAG relative-luminance contrast ratio between two hex colors, and runs
it against every text/background pairing listed in the Design Tokens tables above (both
light and dusk mode). The script should print each pairing and its computed ratio, and
exit with a non-zero code if any pairing falls below its required threshold (4.5:1 for
body-scale text pairings, 3:1 for the large-text/icon exceptions explicitly noted in the
Design Tokens section).

This script exists so contrast can be re-verified automatically if any token value
changes in the future — it is not a one-time check to throw away after this task.

**Acceptance criteria:**
- Running the script reports every pairing from the Design Tokens tables above and its
  computed ratio.
- All pairings pass their required threshold (they were pre-verified manually while
  writing this document — the script should confirm the same results, not find new
  failures. If it does find a failure, that's a sign the token values were transcribed
  incorrectly into `theme.ts` in Task 1 — fix the transcription, not the token values,
  unless a genuine calculation error is found).

---

## Task 4 — Light/dusk transition and cross-mode navigation

**Files:** `apps/mobile/src/app/(quest)/waiting-room.tsx`, `quest-reveal.tsx`, `quest-command.tsx` (if it exists in this codebase under a similar path — locate via search for the screen that shows quest tabs/navigation after the reveal)
**Depends on:** Task 1.

The user's real path through the app crosses the light/dusk boundary at least twice:
navigating from the (light-mode) crew/vote screens into the (dusk-mode) waiting room and
reveal, and again if a screen after the reveal mixes both modes (e.g., a tabbed screen
where some tabs feel like a continuation of the dusk reveal and others feel like ordinary
light-mode navigation).

Decide and implement one consistent transition behavior for crossing the boundary: either
a hard cut (simplest, acceptable default if no motion library work is wanted) or an
animated cross-fade using whatever animation library is already a dependency in this
project (check `apps/mobile/package.json` for `react-native-reanimated` or similar before
adding any new animation approach). Apply the same transition behavior consistently at
every point in the app where mode changes.

**Acceptance criteria:**
- Navigating from a light-mode screen into a dusk-mode screen (and back) uses one
  consistent, intentional transition treatment — not an inconsistent mix of instant cuts
  in some places and animations in others.
- If a single screen shows both light-mode-feeling and dusk-mode-feeling content (e.g.
  tabs), that screen's own background/mode is picked deliberately (document the choice in
  a code comment at the top of that file) rather than left ambiguous.

---

## Task 5 — Audit direct palette references outside the shared primitives

**Files:** search the full `apps/mobile/src/app/` directory for any `.tsx` file
importing `palette` from `constants/theme` and using `palette.primary`, `palette.secondary`,
or any other retired/renamed token directly, bypassing the `ui.tsx` primitives entirely.
At the time this document was written, at least these files were known to do this (there
may be more — search is required, this list is not guaranteed complete):
`index.tsx`, `explore.tsx`, `profile.tsx`, `budget.tsx`, `crew-profile.tsx`,
`create-crew.tsx`, `join-crew.tsx`, `ai-booking.tsx`.
**Depends on:** Task 1 (the old `palette.secondary` token must be gone from `theme.ts`
before this audit can find every break via a compiler error).

After Task 1 removes `palette.secondary` from `theme.ts`, run the TypeScript compiler
across the whole `apps/mobile` project. Every file that still references the removed
token will fail to compile — that is the audit. For each failure, replace the reference
with the correct new token from the Design Tokens tables (in almost every case, a
reference to the old jade `palette.secondary` used for a small decorative or icon color
should become `accent` if it was doing accent-like work, or simply removed/replaced with
`textMuted` if it was doing muted/secondary-label work — use judgment per call site, there
is no single mechanical find-and-replace that is correct for all of them).

**Acceptance criteria:**
- `tsc --noEmit` (or the project's equivalent typecheck command) passes with zero errors
  across `apps/mobile`.
- No file in `apps/mobile/src/app/` references a token name that no longer exists in
  `theme.ts`.
- Spot-check at least 3 of the files in the list above visually (light mode should look
  correct with the new token values, nothing left over from the old jade/terracotta
  palette).

---

## Task 6 — Build the dusk-mode screens (gated by Task 0)

**Files:** `apps/mobile/src/app/(quest)/quest-reveal.tsx`, `waiting-room.tsx`,
`waiting-room-timeout.tsx`, `quest-vote.tsx`
**Depends on:** Tasks 1-4. **Blocked from shipping by Task 0** (see above — safe to build
and preview, not to merge/ship without the founder gate passing).

Apply `mode="dusk"` to these four screens using the primitives from Task 1. Each screen
keeps its exact current layout and content — this task changes colors and chrome only,
with one explicit, approved exception on the reveal screen's itinerary list (below).

**Quest reveal screen — approved layout exception:** the itinerary/stop list on this
screen specifically should change from a list of separate stacked rows/cards (each stop
in its own bordered box) to a single connected vertical thread with each stop as a
numbered waypoint node along it (a continuous vertical line connecting node 1 → node 2 →
node 3, each node containing the stop number, with the stop name and a small "Now" /
"Next" / "Later" label next to each node). This was found during design review to read as
a more intentional, bespoke layout for the app's single highest-emotion screen, versus the
generic stacked-card pattern the plain retint would have produced. This is the one
deliberate exception to "no layout changes" in this entire body of work — every other
screen keeps its existing layout exactly as-is.

On this screen, apply `accent` coloring to: the small uppercase "your quest is ready"
eyebrow label above the headline, the first (current/"Now") waypoint node, and the
primary CTA button at the bottom. The second and third waypoint nodes should use
`surfaceRaised`-family tones, not `accent` — the fading-to-muted pattern signals "this
hasn't happened yet" versus "this is happening now."

**Waiting room screen:** the countdown timer numerals should render in `accent` color
(this is one of the four sanctioned uses of the accent listed in the shared rules above).
The existing paid/idle avatar-status-ring mechanic (if this screen already has one) should
keep its current logic, just re-tinted: paid = `success`, idle = a muted/neutral tone, not
`accent` — `accent` is reserved for the countdown and the CTA only on this screen, not for
avatar status.

**Quest vote screen:** the leading/winning option's progress-bar or highlight fill should
use `accent`; other options should use a muted/neutral fill, not `success` — a common
mistake to avoid here is using `success` (which should mean "paid/confirmed") to also mean
"currently winning the vote," which conflates two different meanings under one color.

**Waiting room timeout screen:** this screen's dominant color should be `danger`, not
`accent` — this is a cancellation/failure state, and mixing the CTA-and-good-news accent
color into a "this didn't work out" screen would undercut the semantic meaning
established everywhere else.

**Acceptance criteria:**
- All four screens render in dusk mode (verified by checking each uses `mode="dusk"` on
  its root `Screen` component and any nested primitives).
- Quest reveal's itinerary uses the connected-waypoint layout described above, not
  stacked cards.
- No screen in this task uses `accent` outside the specific role(s) called out for that
  screen above.
- Zero shadows, 8px radius on non-pill elements, consistent with the shared rules.
- Task 0's founder validation gate has been explicitly confirmed as passed before this
  task's changes are merged to the main branch or included in a build shipped to users.
