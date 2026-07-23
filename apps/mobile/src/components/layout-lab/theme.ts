/**
 * LAYOUT LAB — "Nature × Warm" shared theme.
 *
 * ISOLATED & THROWAWAY. All 10 Home-screen layout concepts import this one file
 * so the color scheme + type stay identical and only structure varies. This does
 * NOT touch the global design system (constants/theme.ts). Delete the whole
 * `layout-lab` folder + the layout-picker route to remove.
 *
 * Feeling: bonfire at night — deep mossy earth, firelight amber, warm cream.
 */
export const nw = {
  color: {
    base: '#0E1410', // deep moss near-black — app canvas
    baseDeep: '#080C09', // darker, for full-bleed scenes
    surface: '#18211B', // lifted green-charcoal card
    surfaceAlt: '#212C24', // slightly lifted card / row
    ember: '#E8965A', // firelight amber — primary accent
    emberDeep: '#C9763F', // deeper ember (gradients, pressed)
    emberInk: '#23150C', // dark text that sits ON ember (AA-safe)
    glow: 'rgba(232,85,127,0.18)', // ambient warm halo
    glowSoft: 'rgba(232,85,127,0.08)',
    cream: '#EDE6D6', // primary text — warm cream
    creamDim: 'rgba(237,230,214,0.66)', // secondary text
    sage: '#9FB39A', // muted sage — tertiary labels / hints
    success: '#7FB069', // sage-green — paid / active / live
    line: 'rgba(237,230,214,0.10)', // hairline divider / card border
  },
  font: {
    // Display = Fraunces (repo serif, editorial). Body = Satoshi (installed).
    serif: 'Fraunces_700Bold',
    serifMid: 'Fraunces_600SemiBold',
    body: 'Satoshi-Regular',
    bodyMed: 'Satoshi-Medium',
    bodyBold: 'Satoshi-Bold',
    bodyBlack: 'Satoshi-Black',
  },
  radius: { card: 20, tile: 16, pill: 100, chip: 10 },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
} as const;

export type NW = typeof nw;
