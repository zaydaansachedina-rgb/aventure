# Aventure — Expo app

Mobile app for Aventure (AI-powered group experiences). Built on the **Golden Hour**
design system (`../aventure-design/DESIGN-SYSTEM.md`).

## Run it

```bash
npm install          # first time
npx expo start --tunnel
```

Scan the QR in **Expo Go** (App Store / Play Store). `--tunnel` works from any network;
drop it for `npx expo start` if your phone is on the same Wi-Fi (faster).

Edits to any file under `src/` hot-reload on your phone instantly.

## Where things live

- `src/constants/theme.ts` — design tokens (palette, fonts, type scale, radius). **Edit colors here.**
- `src/components/ui.tsx` — UI kit: `Screen`, `AppHeader`, `Button`, `Card`, `Pill`, `AvatarRow`, `Txt`.
- `src/components/placeholder.tsx` — on-brand scaffold used by not-yet-designed screens.
- `src/app/` — every screen is a file (expo-router). Filename = route.
  - `(tabs)/index.tsx` — **Crew Hub** (home, Option B dashboard)
  - `(tabs)/memories.tsx · explore.tsx · profile.tsx` — the other 3 tabs
  - quest flow: `quest-initiated → budget → quest-vote → waiting-room → ai-booking → quest-reveal → quest-command`
  - crew: `create-crew · join-crew · crew-profile · public-crew-profile · empty-crew-hub`
  - onboarding/survey/post-quest: scaffolded placeholders (real routes — flesh out in place)

## Fonts

- **Fraunces** (headlines) — real, via `@expo-google-fonts/fraunces`.
- **Satoshi** (body) — the design spec font. It is **Fontshare-only** and not in the repo,
  so body text currently falls back to the platform system font. To enable it, follow
  `assets/fonts/README.md` (drop three `.ttf`s in, uncomment the requires in
  `src/app/_layout.tsx`, set `SATOSHI_AVAILABLE = true` in `theme.ts`).
- **Inter is banned/retired** for this project — do not reintroduce it.

## Notes

- Light theme only (per design system).
- The custom bottom tab bar lives in `src/app/(tabs)/_layout.tsx`.
- Status-bar/home-indicator chrome is drawn by the real device (no mockup chrome needed).
