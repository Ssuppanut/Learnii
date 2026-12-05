import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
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
        gold: "var(--gold)",
        "gold-tint": "var(--gold-tint)",
        jade: "var(--jade)",
        "jade-tint": "var(--jade-tint)",
        sky: "var(--sky)",
        "sky-tint": "var(--sky-tint)",
        bad: "var(--bad)",
        "bad-tint": "var(--bad-tint)",
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Thai"', '"Noto Sans SC"', "system-ui", "sans-serif"],
        han: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', "sans-serif"],
        hanserif: ['"Noto Serif SC"', '"Songti SC"', "serif"],
      },
      keyframes: {
        pop: { "0%": { transform: "scale(.9)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
        shake: {
          "0%,100%": { transform: "translateX(0)" },
          "20%,60%": { transform: "translateX(-6px)" },
          "40%,80%": { transform: "translateX(6px)" },
        },
        rise: { "0%": { transform: "translateY(12px)", opacity: "0" }, "100%": { transform: "translateY(0)", opacity: "1" } },
      },
      animation: {
        pop: "pop .18s ease-out",
        shake: "shake .35s ease-in-out",
        rise: "rise .25s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
