import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Claude-style warm neutral palette
        sand: {
          50:  "#faf9f7",
          100: "#f5f3ef",
          200: "#ede9e2",
          300: "#ddd7ce",
          400: "#c5bdb3",
          500: "#a89e92",
          600: "#8a7f73",
          700: "#6e6358",
          800: "#534940",
          900: "#3a3028",
        },
        // Warm accent (Claude orange-coral)
        accent: {
          DEFAULT: "#d97757",
          50:  "#fff4ef",
          100: "#ffe4d5",
          200: "#ffc4a3",
          300: "#ff9d6f",
          400: "#f47b47",
          500: "#d97757",
          600: "#c4603e",
          700: "#a34d30",
          800: "#843e27",
          900: "#6b3320",
        },
        // Surface neutrals
        surface: {
          DEFAULT: "#ffffff",
          50:  "#fafafa",
          100: "#f4f4f5",
          200: "#e4e4e7",
          300: "#d4d4d8",
        },
        // Dark mode surfaces
        dark: {
          DEFAULT: "#1a1a1a",
          50:  "#2a2a2a",
          100: "#232323",
          200: "#1c1c1c",
          300: "#161616",
          400: "#111111",
          500: "#0a0a0a",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "Cascadia Code", "Consolas", "monospace"],
      },
      spacing: {
        sidebar: "260px",
      },
      borderRadius: {
        "2.5xl": "1.25rem",
        "4xl":   "2rem",
      },
      boxShadow: {
        "sm-warm":  "0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.04)",
        "md-warm":  "0 4px 12px 0 rgb(0 0 0 / 0.08), 0 2px 4px -1px rgb(0 0 0 / 0.04)",
        "lg-warm":  "0 8px 32px 0 rgb(0 0 0 / 0.10), 0 4px 8px -2px rgb(0 0 0 / 0.06)",
        "xl-warm":  "0 20px 60px 0 rgb(0 0 0 / 0.14), 0 8px 24px -4px rgb(0 0 0 / 0.08)",
        "ring-accent": "0 0 0 3px rgb(217 119 87 / 0.20)",
        "ring-dark":   "0 0 0 3px rgb(217 119 87 / 0.30)",
      },
      animation: {
        "fade-in":   "fadeIn 0.18s ease-out",
        "fade-up":   "fadeUp 0.24s ease-out",
        "slide-in":  "slideIn 0.22s ease-out",
        "blink":     "blink 1.2s step-end infinite",
        "spin-slow": "spin 1.8s linear infinite",
        "shimmer":   "shimmer 1.6s infinite",
        "bounce-sm": "bounceSm 0.6s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeUp: {
          "0%":   { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideIn: {
          "0%":   { opacity: "0", transform: "translateX(-8px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%":      { opacity: "0" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        bounceSm: {
          "0%":   { transform: "translateY(0)" },
          "40%":  { transform: "translateY(-4px)" },
          "100%": { transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
