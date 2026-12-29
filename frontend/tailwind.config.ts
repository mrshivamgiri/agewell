import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
      colors: {
        canvas: "rgb(var(--color-bg) / <alpha-value>)",
        surface: "rgb(var(--color-card) / <alpha-value>)",
        "surface-subtle": "rgb(var(--color-card-subtle) / <alpha-value>)",
        ink: "rgb(var(--color-text-primary) / <alpha-value>)",
        muted: "rgb(var(--color-text-secondary) / <alpha-value>)",
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        "accent-hover": "rgb(var(--color-accent-hover) / <alpha-value>)",
        mint: "rgb(var(--color-mint) / <alpha-value>)",
        "mint-soft": "rgb(var(--color-mint-soft) / <alpha-value>)",
        pine: "rgb(var(--color-pine) / <alpha-value>)",
        "pine-ink": "rgb(var(--color-pine-ink) / <alpha-value>)",
        hairline: "rgb(var(--color-border) / <alpha-value>)",
        "status-ok": "rgb(var(--color-status-ok) / <alpha-value>)",
        "status-warn": "rgb(var(--color-status-warn) / <alpha-value>)",
        "status-err": "rgb(var(--color-status-err) / <alpha-value>)",
      },
      borderRadius: {
        "2xl": "1.25rem",
        "3xl": "1.75rem",
        "4xl": "2rem",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(11, 31, 27, 0.04), 0 10px 28px rgba(11, 31, 27, 0.04)",
        "soft-lg": "0 4px 12px rgba(11, 31, 27, 0.05), 0 24px 48px rgba(11, 31, 27, 0.08)",
        "dark-soft": "0 1px 2px rgba(0, 0, 0, 0.35), 0 12px 32px rgba(0, 0, 0, 0.3)",
      },
    },
  },
  plugins: [],
};

export default config;
