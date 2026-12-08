import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#22A06B", soft: "#E9F7EF", dark: "#14532D", deep: "#17251D" },
        cream: { DEFAULT: "#FAF8F1", dark: "#EFEAD9" },
        promo: { DEFAULT: "#F59E0B", dark: "#D97706" }
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};
export default config;
