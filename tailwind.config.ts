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
          light: "#EAF6F1",
        },
      },
    },
  },
  plugins: [],
};
export default config;
