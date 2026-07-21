# Fonts

## Satoshi (body / UI face) — ACTION REQUIRED

Satoshi is the Golden Hour body/UI font. It is **Fontshare-only** and is **not** in
the repo (no Google Fonts package, can't be auto-fetched). Until the files below are
added, the app falls back to the platform system font for body text.

### To add it

1. Download Satoshi from https://www.fontshare.com/fonts/satoshi
2. Drop these three static `.ttf` files into this folder, named exactly:
   - `Satoshi-Regular.ttf`
   - `Satoshi-Medium.ttf`
   - `Satoshi-Bold.ttf`
3. In `src/app/_layout.tsx`, uncomment the three `Satoshi-*` `require()` lines in `useFonts`.
4. In `src/constants/theme.ts`, set `SATOSHI_AVAILABLE = true`.

That's it — `Fonts.body / bodyMedium / bodyBold` then resolve to the real faces and
every screen picks them up automatically (the type scale reads from `Fonts`).

## Fraunces (display face)

Already wired and real via `@expo-google-fonts/fraunces` (500 / 600 / 700). No files
needed here.

> Inter is a **banned/retired** font for this project — do not reintroduce it.
