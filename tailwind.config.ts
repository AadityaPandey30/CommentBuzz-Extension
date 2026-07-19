import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,html}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f5ff",
          100: "#dfe8ff",
          500: "#3b5bfd",
          600: "#2c46e0",
          700: "#2136b3",
        },
      },
    },
  },
  plugins: [],
};

export default config;
