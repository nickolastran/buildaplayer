import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        diamond: {
          950: "#0a0f1a",
          900: "#0f1626",
          800: "#161f33",
          700: "#202c45",
          600: "#2c3a5a",
        },
        turf: {
          400: "#4ade80",
          500: "#22c55e",
          600: "#16a34a",
        },
        clay: {
          400: "#fb923c",
          500: "#f97316",
        },
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
