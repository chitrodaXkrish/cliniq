import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#15171a",
        ink: "#15171a",
        muted: "#59616e",
        line: "#e2e6ee",
        canvas: "#f3f5f9",
        mist: "#e8ecf3",
        lime: { DEFAULT: "#d8f24b", deep: "#c4de33" },
        charcoal: { DEFAULT: "#2b2f33", soft: "#35393e", deep: "#1f2226" },
        steel: { DEFAULT: "#93a9c2", deep: "#7d94ae", light: "#a8bcd0" },
        periwinkle: "#b3c3da",
        teal: { DEFAULT: "#5aa38c", ink: "#22614f", soft: "#e3f1ea" },
        sage: "#8dbdad",
        pine: { DEFAULT: "#2c3b34", deep: "#17211d" },
        lilac: "#b3a3dd",
        amber: "#e8b878",
        rose: "#cf8f9d",
      },
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.375rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(21,23,26,0.04), 0 18px 40px -32px rgba(21,23,26,0.45)",
        pill: "0 3px 10px rgba(21,23,26,0.22)",
        tile: "0 1px 2px rgba(21,23,26,0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
