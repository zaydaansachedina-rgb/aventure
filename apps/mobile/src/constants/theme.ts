/**
 * Aventure — "Golden Hour" design tokens (LIGHT). Matches the locked design system
 * in design/tokens/tokens.css + design/DESIGN-SYSTEM.md. Warm linen canvas,
 * terracotta primary, jade secondary. Runtime source of truth for the mobile app.
 */
import '@/global.css';
import { Platform } from 'react-native';

/** Core palette — "Golden Hour" (light, WCAG AA). Warm linen canvas, white cards,
 *  terracotta CTAs (ink text — never white), jade nav. Every screen reads these
 *  semantic tokens, so the whole app re-skins from here. Mirrors theme/natureWarm.ts. */
export const palette = {
  bg: '#FBF6EE', // warm linen — app background (never pure white/grey)
  bgElevated: '#FFFFFF', // raised sections / sheets over bg
  card: '#FFFFFF', // cards / surfaces / input fill
  primary: '#E2693E', // terracotta — brand accent, CTAs, active states
  onPrimary: '#2A2521', // ink text on terracotta (NEVER white — fails AA)
  secondary: '#138A6B', // jade — nav / headers / secondary accent
  success: '#3D8060', // confirmed / paid / positive
  ink: '#2A2521', // primary text (and CTA button text)
  muted: '#7A6E68', // secondary labels / metadata
  placeholder: '#A79E96', // input placeholder text
  divider: '#ECE4D8', // borders / separators (decorative)
  white: '#FFFFFF',
  // supporting avatar fills (read well on light)
  avA: '#E2693E',
  avB: '#138A6B',
  avC: '#C9A24B',
  avD: '#3D8060',
  avGrey: '#D8CFC2',
} as const;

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

export const radius = {
  button: 14,
  card: 16,
  input: 12,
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
    text: palette.ink,
    background: palette.bg,
    backgroundElement: palette.card,
    backgroundSelected: palette.divider,
    textSecondary: palette.muted,
  },
  dark: {
    text: palette.ink,
    background: palette.bg,
    backgroundElement: palette.card,
    backgroundSelected: palette.divider,
    textSecondary: palette.muted,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const BottomTabInset = Platform.select({ ios: 84, android: 76 }) ?? 76;
export const MaxContentWidth = 480;
