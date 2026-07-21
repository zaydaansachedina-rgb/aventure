# Routes & screen convention

Every screen is an [expo-router](https://docs.expo.dev/router/introduction/) **file route**
under `src/app`. The filename is the route (`crew-profile.tsx` → `/crew-profile`).
`typedRoutes` is on (`app.json`), so `router.push('/crew-profile')` is type-checked
against the files that exist.

## Where the design lives

- **Code** lives here, in `src/app/<route>.tsx`.
- **Design spec** for each screen lives in the design workspace at
  `design/screens/<slug>/spec.md` (kebab-case slug matches the route name). Read the
  spec before building a screen — it has the anatomy, copy, states, and a11y notes.
- The `design/screens/**/*.html` prototypes are **reference-only**. They are pixel mockups
  in a 390×844 frame, not source. Do not port their inline CSS; build natively in RN
  against the design tokens.

## Groups (route layout)

expo-router group folders `(name)` organize routes **without** adding a URL segment, so
`/quest-command` resolves whether the file is at `app/quest-command.tsx` or
`app/(quest)/quest-command.tsx`.

- **`(tabs)/`** — the hub. 4-tab group (Home / Memories / Explore / Profile). The custom
  jade-active tab bar is in `(tabs)/_layout.tsx`. Home (`index.tsx`) is the Crew Hub.
- **`(quest)/`** — the **live-quest flow**, presented as a **modal** by the root stack
  (`_layout.tsx`). The tab bar is hidden for the whole quest and **swipe-back / dismiss
  gestures are disabled** (`gestureEnabled: false`) so a stray swipe can't drop the crew
  out of a live quest. Steps advance via `router.push`; unwind explicitly (close button).
  Screens in this group: quest-initiated, budget, quest-vote, follow-up-questions,
  waiting-room, waiting-room-timeout, ai-booking, quest-reveal, quest-command,
  between-stops, step-by-step-instructions, restaurant-virtual-card.
- **Flat routes** (onboarding, survey, crew formation, post-quest memories/settlement,
  invite landing, profile detail) are plain stack screens pushed over the root stack.

## Building a screen

Import the design system — never hardcode colors, fonts, radii, or spacing:

- `@/constants/theme` — `palette`, `Fonts`, `type`, `radius`, `Spacing`.
- `@/components/ui` — `Screen`, `AppHeader`, `Button`, `Fab`, `Card`, `Pill` /
  `StatusPill`, `AvatarRow`, `Txt`, `SectionLabel`.
- `@/components/placeholder` — on-brand `Placeholder` for not-yet-designed routes.

Color rules (enforced, fail AA otherwise): terracotta primary always pairs with **ink**
text (never white); jade nav/header pairs with white; success green pairs with white.
Light theme only — no dark backgrounds, cold tones, or purple.
