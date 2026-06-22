/** @type {import('tailwindcss').Config} */
// Golden Hour theme. Keep in sync with packages/shared/src/design/tokens.ts.
export default {
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "../../packages/shared/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#FBF6EE",
        card: "#FFFFFF",
        primary: {
          DEFAULT: "#E2693E",
          dark: "#C9572F",
        },
        secondary: "#2D6A4F",
        success: "#3D8060",
        ink: "#2A2521",
        muted: {
          DEFAULT: "#7A6E68",
          dark: "#5C534D",
        },
        divider: "#ECE4D8",
        error: "#8C3A1B",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["Satoshi", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
