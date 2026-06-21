/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "../../packages/shared/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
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
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
