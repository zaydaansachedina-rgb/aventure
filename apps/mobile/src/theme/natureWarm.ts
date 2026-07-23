/**
 * Aventure design tokens — LIGHT mode values, retinted to the refreshed palette
 * locked in docs/build-tasks.md (warm-neutral canvas, single #E8577F accent).
 * Mirrors `lightPalette` in constants/theme.ts.
 *
 * (File/name kept as `nw` for import stability across screens; only the values
 * changed. The old Golden Hour hexes — linen, terracotta, jade — are retired.
 * `secondary` now maps to the one accent: its call sites
 * did accent-like work — nav active states, header accents — and the new system
 * allows exactly one accent. `emberDeep` collapses to the accent hex: the new
 * system has no second accent tone. `surfaceAlt` collapses to the background
 * hex: the new system has a single tonal step below `surface`.)
 */
export const nw = {
  color: {
    base: '#F3EFE7', // background — app canvas
    baseDeep: '#FFFFFF', // surface — tab bar / full-bleed light surfaces
    surface: '#FFFFFF', // surface — cards / panels
    surfaceAlt: '#F3EFE7', // background — nested tonal step under surface / avatar fill
    ember: '#E8577F', // accent — primary: CTAs, active states
    emberDeep: '#E8577F', // accent — gradients / pressed (single accent tone, see header)
    emberInk: '#2A0F16', // onAccent — text/icons that sit ON the accent fill (AA-safe)
    secondary: '#E8577F', // accent — retired jade token remapped to the one accent
    glow: 'rgba(232,85,127,0.10)', // faint accent halo
    glowSoft: 'rgba(232,85,127,0.05)',
    cream: '#2A2521', // textPrimary — primary text
    creamDim: '#6B5F58', // textMuted — secondary text
    sage: '#6B5F58', // textMuted — tertiary labels / hints
    success: '#2F5E46', // success — confirmed / paid / positive
    line: '#E4DCCE', // border — hairline divider / card border
  },
  font: {
    serif: 'Fraunces_700Bold',
    serifMid: 'Fraunces_600SemiBold',
    body: 'Satoshi-Regular',
    bodyMed: 'Satoshi-Medium',
    bodyBold: 'Satoshi-Bold',
    bodyBlack: 'Satoshi-Black',
  },
  radius: { card: 8, tile: 8, pill: 100, chip: 8 },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
} as const;

export type NW = typeof nw;
