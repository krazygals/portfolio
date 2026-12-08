/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,tsx,jsx,md,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0a0a0b",
          900: "#0f1115",
          800: "#131620",
          700: "#171a24",
        },
        neon: {
          500: "#d4d4d4", // light gray
          600: "#a3a3a3",
          700: "#737373",
          900: "#404040",
        },
        accent: {
          400: "#e5e5e5",
          500: "#a3a3a3",
        },
      },
      fontFamily: {
        display: ["HeaderFont", "ui-sans-serif", "system-ui"],
        "header-one": ["HeaderFont", "ui-sans-serif", "system-ui"],
        subtitle: ["SubheadFont", "ui-sans-serif", "system-ui"],
        sans: ["BodyFont", "ui-sans-serif", "system-ui"],
        "body-copy": ["Manifont Grotesk", "ui-sans-serif", "system-ui"],
      },
      boxShadow: {
        glow: "0 0 40px rgba(255, 255, 255, 0.18)",
      },
      animation: {
        "float-slow": "float 10s ease-in-out infinite",
        "pulse-soft": "pulse-soft 3s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: 0.35 },
          "50%": { opacity: 0.65 },
        },
      },
    },
  },
  plugins: [],
};
