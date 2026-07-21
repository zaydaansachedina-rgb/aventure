# Aventure Player App — Design Sprint Plan

> Output of an office-hours interrogation (2026-06-27). Covers the **consumer/player** app only (the venue operator app is already built). Two keystone decisions are locked; the rest are recommendations to confirm during the sprint.

## Locked decisions

1. **Stack:** Expo / React Native (`apps/mobile`). Not Capacitor. Reveal/loading run on the UI thread via Reanimated 3 at 60fps; native iOS scroll/gesture/haptics.
2. **Reveal aesthetic:** stays in light **Golden Hour**. No dark immersive moment. The reveal earns energy from choreography, type scale, the crew's real avatars, haptics, and pacing.

## Design-system facts (do not re-derive)

- Tokens: **Golden Hour**, locked 2026-06-06. Source of truth `design/tokens/tokens.css` + `design/tokens/DESIGN.md`. Reconcile against `packages/shared/src/design/tokens.ts` before building (two token sources must agree).
- Background Warm Linen `#FBF6EE`, surface white, primary Terracotta `#E2693E` (CTA bg + **ink** text, never white — fails AA), secondary Jade `#138A6B` (nav/header + white), success `#3D8060`.
- Type: Fraunces (display) + Satoshi (body). **Satoshi is Fontshare-only** — bundle `.otf`/`.ttf` via `expo-font`. **Rip out `@expo-google-fonts/inter`** (banned font, currently in `apps/mobile`).
- Light theme only. No dark backgrounds. No purple. No cold tones.

## Spec bugs to resolve before drawing the affected screens

- `restaurant-virtual-card` (P6, V1.1) is **obsolete** — Stripe Issuing not available in Canada (spec v0.2). Cut or mark US/phase-3.
- **Fee: 7% (spec §12) vs 8% (CLAUDE.md / budget-tier).** Pick one — it prints on `budget-tier-selection`.
- **Waiting-room timer** must be `min(24h, time-to-lead-cutoff)` or same-day quests (8h min lead) break.
- **Waiting-room anonymity** contradiction: avatars fill publicly as members pay, but `waiting-room-timeout` claims "no names revealed." Resolve (lean: who's-paid is visible).
- **"Crew Roles" (your Phase 4)** has no distinct screens — it lives in `crew-settings-and-governance` under Crew Formation. Confirm it's not a missing phase.

## Shared component templates (build first — highest reuse)

| Component | Reused by |
|---|---|
| **App shell** (jade top bar + bottom tab bar + status bar + home indicator) | every hub screen; mirror the venue app's app-shell pattern |
| **Button** (primary 52px / FAB 56px / ghost / secondary) | exists at `packages/shared/src/design/Button.tsx` — port to RN |
| **Avatar / AvatarRow / StatusPill** (ring codes status; pill variants active/waiting/none) | crew-hub, browse, profiles, waiting room, loading |
| **Crew card / crew row** | crew-hub, browse-public-crews, public-crew-profile, crew-profile |
| **Survey-question template** | 10 questions — **single highest-leverage template** |
| **Welcome-panel template** | 4 onboarding panels |
| **Empty-state template** (SVG illustration + headline + subline + CTA) | crew-hub, quest-history, browse |

## Screens needing motion + approach

| Screen | Motion | Approach |
|---|---|---|
| Welcome panels 1-4 | Auto-advance carousel (Strava-style) | Reanimated shared timing, progress dots |
| Survey question | Auto-advance on tap, card select, bg drift | Tappable answer cards, no Next button, haptic on select, warm gradient drift within Golden Hour |
| Waiting room | Avatars fill real-time, 24h countdown | Supabase Realtime `postgres_changes`; layout animation as each avatar fills (grey→photo, success ring + check) |
| AI booking in progress | Avatar pulse loop + snippet cross-fade, 60-90s | Reanimated + Moti; real crew avatars pulsing; reasoning snippets driven by real backend stages if available; Lottie only for ambient particles |
| **Quest reveal** | Build → hold → **bloom** (scale + fade) | Choreographed, light-theme; Fraunces display at large scale; terracotta as single accent; warm radial glow within palette; haptic punctuation; fired simultaneously to all members via Realtime broadcast |
| Shareable quest card | Entrance + native share sheet | Compose 3-photo grid + branding; growth engine |
| Transitions (global) | push / modal / fade | expo-router: push within flows, modal-present to enter quest flow, fade+scale for reveal |

## Build sequence (exercises the design system early, saves risk for last)

**Phase 0 — Foundations.** Reconcile tokens; bundle Satoshi + remove Inter; commit 6-10 real reference screenshots into `design/references/`; build app shell, Button, Avatar/AvatarRow/StatusPill, empty-state illustration style. *Exercises tokens across the most-reused primitives before any screen.*

**Phase 1 — First real screen: Crew Hub (Option B, already designed).** Rebuild the existing HTML prototype as RN. Uses card + avatar + pill + button + shell + empty state — validates the whole token→component pipeline in RN on one screen.

**Phase 2 — Survey-question template.** 10× leverage; get the auto-advance/no-form-feel pattern right once.

**Phase 3 — Onboarding + Crew Formation linear flows.** Welcome panels, auth, details, crew create/join/browse/profile/settings.

**Phase 4 — Quest initiation + payment.** quest-initiated, budget-tier, vote, follow-up.

**Phase 5 — The risk trio (do last, with a mature component library + locked motion language):** waiting room → AI loading → quest reveal → command centre.

**Phase 6 — Post-quest.** photo dump, recap, shareable card, settlement, bucket lists.

## Highest-risk screens (most iteration)

1. **Quest reveal** — no precedent, pure motion/timing/simultaneity, must hit "Wrapped energy" in a *light* frame.
2. **AI booking in progress** — 60-90s holding attention with no spinner; real-time stages; sets up the reveal.
3. **Waiting room** — real-time multiplayer state + countdown + timeout edges + anonymity contradiction.
