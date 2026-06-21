// Design tokens shared across the crew and venue apps.
// These mirror the Tailwind theme extension so values stay in sync.

export const colors = {
  brand: {
    50: "#eef6ff",
    100: "#d9eaff",
    500: "#2f6df6",
    600: "#1f57d6",
    700: "#1a46ad",
  },
  surface: {
    base: "#ffffff",
    muted: "#f5f6f8",
    inverted: "#0c1322",
  },
  text: {
    primary: "#0c1322",
    secondary: "#4a5568",
    inverted: "#ffffff",
  },
} as const;

export const spacing = {
  xs: "0.25rem",
  sm: "0.5rem",
  md: "1rem",
  lg: "1.5rem",
  xl: "2.5rem",
} as const;

export const radius = {
  sm: "0.375rem",
  md: "0.5rem",
  lg: "0.75rem",
  full: "9999px",
} as const;

export const fontFamily = {
  sans: ["Inter", "system-ui", "sans-serif"],
} as const;
