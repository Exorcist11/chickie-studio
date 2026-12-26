import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border) / <alpha-value>)",
        input: "hsl(var(--input) / <alpha-value>)",
        ring: "hsl(var(--ring) / <alpha-value>)",
        background: "hsl(var(--background) / <alpha-value>)",
        foreground: "hsl(var(--foreground) / <alpha-value>)",
        primary: {
          DEFAULT: "hsl(var(--primary) / <alpha-value>)",
          foreground: "hsl(var(--primary-foreground) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary) / <alpha-value>)",
          foreground: "hsl(var(--secondary-foreground) / <alpha-value>)",
        },
        destructive: {
          DEFAULT: "rgb(var(--color-danger-rgb, 217 56 58) / <alpha-value>)",
          foreground: "#FFFFFF",
        },
        muted: {
          DEFAULT: "hsl(var(--muted) / <alpha-value>)",
          foreground: "hsl(var(--muted-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "hsl(var(--accent) / <alpha-value>)",
          foreground: "hsl(var(--accent-foreground) / <alpha-value>)",
        },
        popover: {
          DEFAULT: "hsl(var(--popover) / <alpha-value>)",
          foreground: "hsl(var(--popover-foreground) / <alpha-value>)",
        },
        card: {
          DEFAULT: "hsl(var(--card) / <alpha-value>)",
          foreground: "hsl(var(--card-foreground) / <alpha-value>)",
        },
        burgundy: {
          DEFAULT: "rgb(var(--color-burgundy-rgb, 100 29 43) / <alpha-value>)",
          light: "var(--color-burgundy-light)",
          dark: "var(--color-burgundy-dark)",
          50: "#FDF8F8",
          100: "#F8ECEE",
          200: "#F0D5D9",
          300: "#E3B3BB",
        },
        gold: "rgb(var(--color-gold-rgb, 184 145 79) / <alpha-value>)",
        rose: "rgb(var(--color-rose-rgb, 220 200 189) / <alpha-value>)",
        ivory: "rgb(var(--color-ivory-rgb, 248 241 232) / <alpha-value>)",
        "warm-white": "rgb(var(--color-warm-white-rgb, 255 252 248) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--color-ink-rgb, 48 37 40) / <alpha-value>)",
          muted: "rgb(var(--color-ink-muted-rgb, 107 93 96) / <alpha-value>)",
        },
        line: "rgb(var(--color-line-rgb, 234 223 214) / <alpha-value>)",
        success: "rgb(var(--color-success-rgb, 27 135 85) / <alpha-value>)",
        warning: "rgb(var(--color-warning-rgb, 184 121 31) / <alpha-value>)",
        danger: {
          DEFAULT: "rgb(var(--color-danger-rgb, 217 56 58) / <alpha-value>)",
          foreground: "#FFFFFF",
        },
        info: "rgb(var(--color-info-rgb, 74 106 138) / <alpha-value>)",
      },
      fontFamily: {
        serif: ["var(--font-serif)"],
        sans: ["var(--font-sans)"],
        lora: ["var(--font-serif)"],
        "be-vietnam": ["var(--font-sans)"],
        playfair: ["var(--font-serif)"],
        inter: ["var(--font-sans)"],
      },
      borderRadius: {
        tag: "var(--radius-tag)",
        btn: "var(--radius-btn)",
        card: "var(--radius-card)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        raised: "var(--shadow-raised)",
      },
      maxWidth: {
        container: "1200px",
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
