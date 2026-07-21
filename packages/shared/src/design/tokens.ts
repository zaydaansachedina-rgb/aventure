// Golden Hour design tokens. Single source of truth, mirrored into each app's
// Tailwind theme. Page backgrounds stay light (cream/card); orange is only ever
// paired with ink text, never white.

export const colors = {
  cream: "#FBF6EE", // page background
  card: "#FFFFFF", // card / surface
  primary: "#E2693E", // orange (buttons, accents) - always with ink text
  primaryDark: "#C9572F", // orange hover
  secondary: "#138A6B", // jade accent (nav/header) — matches tokens.css --secondary
  success: "#3D8060", // success accent
  ink: "#2A2521", // primary text, and the text color used on orange
  muted: "#7A6E68", // muted text - large sizes only (fails AA at body size)
  mutedDark: "#5C534D", // muted text safe for body copy (passes AA on cream)
  divider: "#ECE4D8", // hairlines, borders, progress track
  error: "#8C3A1B", // form error text (dark, readable on cream)
} as const;

export const radius = {
  sm: "0.5rem",
  md: "0.75rem",
  lg: "1rem",
  full: "9999px",
} as const;

export const fontFamily = {
  // Fraunces for headlines, Satoshi for UI and body.
  display: ["Fraunces", "Georgia", "serif"],
  sans: ["Satoshi", "system-ui", "sans-serif"],
} as const;
