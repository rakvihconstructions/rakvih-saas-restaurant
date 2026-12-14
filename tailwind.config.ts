import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-manrope)", "Manrope", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#F2FAE6",
          100: "#E4F5CC",
          200: "#C8EA9E",
          300: "#9BD966",
          400: "#63C24B",
          500: "#39A94B",
          600: "#2E9240",
          700: "#247634",
          800: "#1D5E2B",
          900: "#174C23",
        },
        lavender: {
          50: "#F5F3FF",
          100: "#ECE8FF",
          200: "#DDD6FF",
          300: "#C5B9FF",
          400: "#A592FF",
          500: "#7E63F9",
          600: "#6346E8",
        },
        ink: {
          950: "#16212E",
          900: "#1F2D3D",
          800: "#334155",
          700: "#475569",
          600: "#64748B",
          500: "#94A3B8",
        },
      },
      boxShadow: {
        soft: "0 4px 18px -4px rgba(34, 84, 48, 0.07), 0 1px 4px -1px rgba(15, 23, 42, 0.04)",
        elevated: "0 20px 48px -14px rgba(34, 84, 48, 0.14), 0 6px 16px -4px rgba(15, 23, 42, 0.05)",
        brand: "0 10px 26px -6px rgba(46, 146, 64, 0.34)",
      },
    },
  },
  plugins: [],
};

export default config;
