/**
 * Aventure — "Golden Hour" design tokens (light theme only).
 * Mirrors /aventure-design/DESIGN-SYSTEM.md and tokens.css.
 */
import '@/global.css';
import { Platform } from 'react-native';

/** Core palette */
export const palette = {
  bg: '#FBF6EE', // warm linen — app background
  card: '#FFFFFF', // cards / surfaces
  primary: '#E2693E', // terracotta — CTAs, active states
  secondary: '#138A6B', // jade — nav/header/brand
  success: '#3D8060', // confirmed / paid / positive
  ink: '#2A2521', // body + CTA text
  muted: '#7A6E68', // secondary labels / metadata
  divider: '#ECE4D8', // borders / separators
  white: '#FFFFFF',
  // supporting avatar fills
  avA: '#C8643F',
  avB: '#138A6B',
  avC: '#B98A3E',
  avD: '#3D8060',
  avGrey: '#CDBFB0',
} as const;

/** Loaded font family names (Fraunces real; Inter stands in for Satoshi). */
export const Fonts = {
  display: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
  displayMedium: 'Fraunces_500Medium',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodyBold: 'Inter_700Bold',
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
