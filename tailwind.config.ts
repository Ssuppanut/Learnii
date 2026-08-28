import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "var(--ink)",
        "ink-soft": "var(--ink-soft)",
        "ink-faint": "var(--ink-faint)",
        paper: "var(--paper)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        line: "var(--line)",
        brand: "var(--brand)",
        "brand-deep": "var(--brand-deep)",
        "brand-tint": "var(--brand-tint)",
        amber: "var(--amber)",
        "amber-tint": "var(--amber-tint)",
        coral: "var(--coral)",
        "coral-tint": "var(--coral-tint)",
        success: "var(--success)",
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Thai"', '"IBM Plex Sans"', "system-ui", "sans-serif"],
        eng: ['"Sora"', '"IBM Plex Sans"', "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
