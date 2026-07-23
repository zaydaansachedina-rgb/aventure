/**
 * Aventure — design tokens. Two color modes share ONE accent (#E8577F):
 *   - light: refreshed warm-neutral palette. Default; used by ~35 of 42 screens.
 *   - dusk:  deep plum/burnt-umber. Only the 4 high-emotion quest screens
 *     (quest-reveal, waiting-room, waiting-room-timeout, quest-vote).
 * Hex values are locked and WCAG-verified in docs/build-tasks.md (Design Tokens).
 * Fonts are unchanged: Fraunces display, Satoshi body/UI.
 * Runtime source of truth for the mobile app. theme/natureWarm.ts (`nw`) mirrors
 * lightPalette for the screens that read tokens from there.
 */
import '@/global.css';
import { Platform } from 'react-native';

/** Light mode (default). Contrast pairings verified in docs/build-tasks.md.
 *  USAGE RULE: in light mode `accent` must always appear as a FILLED surface
 *  (button, pill, badge, status ring) with `onAccent` on top — never as small
 *  bare-colored text (~3:1 on background fails AA). Bare accent is allowed only
 *  for large display-scale text/icons (>=24px, 3:1 large-text threshold). */
export const lightPalette = {
  background: '#F3EFE7', // app canvas
  surface: '#FFFFFF', // cards, raised panels, input fill
  textPrimary: '#2A2521', // body text, headlines — 13.22:1 on background
  textMuted: '#6B5F58', // secondary labels, timestamps — 5.38:1 on background, 6.17:1 on surface
  accent: '#E8577F', // the one accent: primary CTA fill, live status, countdowns, reveal
  primary: '#E8577F', // alias of accent (same hex, one accent across the app)
  onAccent: '#2A0F16', // text/icons on an accent fill — 5.18:1
  success: '#2F5E46', // confirmed/paid/positive — 6.52:1 as text on background; 7.47:1 white-on-fill
  danger: '#B8483A', // errors, destructive, unpaid/failure — 4.55:1 on background, 5.22:1 on surface
  border: '#E4DCCE', // hairline strokes on inputs/unselected cards (decorative)
} as const;

/** Dusk mode — reserved for quest-reveal, waiting-room, waiting-room-timeout,
 *  quest-vote. Same accent hex as light mode. No `border` token by design:
 *  depth comes from the background -> surfaceRaised tonal step.
 *  USAGE RULE: in dusk mode accent passes as bare text on background (5.14:1),
 *  so it may be used as a fill AND as bare text/icon color. */
export const duskPalette = {
  background: '#21151B', // app canvas — deep plum/burnt-umber, not near-black
  surfaceRaised: '#2B1A22', // cards, panels, tonal blocks
  textPrimary: '#F0E6DA', // warm off-white, never pure white — 14.34:1 on background
  textMuted: '#9C8C7B', // secondary labels, timestamps — 5.43:1 on background
  accent: '#E8577F', // the one accent — 5.14:1 on background
  primary: '#E8577F', // alias of accent
  onAccent: '#2A0F16', // text/icons on an accent fill — 5.18:1
  success: '#8FBB9C', // confirmed/paid/positive — 8.21:1 on background; 8.28:1 dark-ink-on-fill
  danger: '#CE7A5E', // errors, destructive/timeout — 5.53:1 on background
} as const;

export type PaletteMode = 'light' | 'dusk';

/**
 * Body/UI face is Satoshi (Fontshare). Its .ttf files are NOT in the repo —
 * TODO: add Satoshi .ttf from Fontshare → apps/mobile/assets/fonts/
 *   Satoshi-Regular.ttf · Satoshi-Medium.ttf · Satoshi-Bold.ttf
 * Then flip SATOSHI_AVAILABLE to true and uncomment the require() block in
 * src/app/_layout.tsx. Until then, body text falls back to the platform system
 * font so the app still runs. (Inter is a banned/retired font — never reintroduce.)
 */
export const SATOSHI_AVAILABLE = true;

// On iOS, 'System' selects San Francisco; on Android, undefined yields Roboto.
const systemBody = Platform.select({ ios: 'System', default: undefined });

/** Loaded font family names. Fraunces is real; body falls back until Satoshi lands. */
export const Fonts = {
  display: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
  displayMedium: 'Fraunces_500Medium',
  bodyLight: SATOSHI_AVAILABLE ? 'Satoshi-Light' : systemBody,
  body: SATOSHI_AVAILABLE ? 'Satoshi-Regular' : systemBody,
  bodyMedium: SATOSHI_AVAILABLE ? 'Satoshi-Medium' : systemBody,
  bodyBold: SATOSHI_AVAILABLE ? 'Satoshi-Bold' : systemBody,
  bodyBlack: SATOSHI_AVAILABLE ? 'Satoshi-Black' : systemBody,
} as const;

/** Shared across both modes: 8px is the default for cards/buttons/inputs;
 *  100px (fully rounded) is reserved for true pills: status chips, avatar
 *  rings, the tab-bar segmented control. Not interchangeable. */
export const radius = {
  button: 8,
  card: 8,
  input: 8,
  pill: 100,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  card: 18,
  four: 16,
  section: 24,
  five: 32,
  six: 64,
} as const;

/** Type scale → { fontFamily, fontSize, lineHeight } helpers used across screens. */
export const type = {
  display: { fontFamily: Fonts.displayBold, fontSize: 32, lineHeight: 38 },
  section: { fontFamily: Fonts.display, fontSize: 22, lineHeight: 28 },
  crew: { fontFamily: Fonts.display, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 22 },
  secondary: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 20 },
  button: { fontFamily: Fonts.bodyMedium, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: Fonts.body, fontSize: 12, lineHeight: 16 },
  label: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase' as const,
  },
} as const;

/* ---- legacy keys kept so the template's themed-* components still compile ---- */
export const Colors = {
  light: {
    text: lightPalette.textPrimary,
    background: lightPalette.background,
    backgroundElement: lightPalette.surface,
    backgroundSelected: lightPalette.border,
    textSecondary: lightPalette.textMuted,
  },
  dark: {
    text: lightPalette.textPrimary,
    background: lightPalette.background,
    backgroundElement: lightPalette.surface,
    backgroundSelected: lightPalette.border,
    textSecondary: lightPalette.textMuted,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const BottomTabInset = Platform.select({ ios: 84, android: 76 }) ?? 76;
export const MaxContentWidth = 480;
