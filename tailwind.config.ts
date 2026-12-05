import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        amc: {
          green: "#087F5B",
          bright: "#18B66A",
          dark: "#066347",
          navy: "#15324B",
          ink: "#263238",
          light: "#E8F5EF",
          surface: "#F6F8FA",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 12px 32px -12px rgba(21, 50, 75, 0.12)",
        card: "0 4px 18px -6px rgba(21, 50, 75, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
