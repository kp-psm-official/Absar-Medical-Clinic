import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        amc: {
          green: "#18B66A",
          dark: "#087B59",
          navy: "#123B57",
          ink: "#0D2B42",
          light: "#EAF6F1",
          surface: "#F6FAF8",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 10px 30px -12px rgba(18, 59, 87, 0.12)",
        card: "0 4px 20px -6px rgba(18, 59, 87, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
