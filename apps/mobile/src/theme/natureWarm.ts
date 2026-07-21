/**
 * Golden Hour — Aventure's locked design system (design/tokens/tokens.css,
 * design/DESIGN-SYSTEM.md). LIGHT theme: warm linen canvas, white cards, terracotta
 * primary (ink text — never white), jade secondary/nav, ink body text. WCAG AA.
 *
 * (File/name kept as `nw` for import stability across screens; values are the
 * official Golden Hour palette. Mirrors constants/theme.ts `palette`.)
 */
export const nw = {
  color: {
    base: '#FBF6EE', // warm linen — app background
    baseDeep: '#FFFFFF', // white — tab bar / full-bleed light surfaces
    surface: '#FFFFFF', // white cards / panels
    surfaceAlt: '#F3EBDD', // soft warm nested surface / avatar fill
    ember: '#E2693E', // terracotta — primary: CTAs, active states
    emberDeep: '#C2542C', // deeper terracotta — gradients / pressed
    emberInk: '#2A2521', // ink — text/icons that sit ON terracotta (AA-safe)
    secondary: '#138A6B', // jade — nav / headers / secondary actions
    glow: 'rgba(226,105,62,0.10)', // faint terracotta halo
    glowSoft: 'rgba(226,105,62,0.05)',
    cream: '#2A2521', // primary text — ink
    creamDim: '#7A6E68', // secondary text — muted
    sage: '#7A6E68', // tertiary labels / hints — muted
    success: '#3D8060', // confirmed / paid / positive
    line: '#ECE4D8', // hairline divider / card border
  },
  font: {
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
