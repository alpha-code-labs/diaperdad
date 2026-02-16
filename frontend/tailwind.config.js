/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      /* ── Dad-themed colour palette ─────────────────────────── */
      colors: {
        // Primary – warm navy (trust, reliability)
        dad: {
          50:  "#eef4fb",
          100: "#d5e3f5",
          200: "#adc8eb",
          300: "#7ca5de",
          400: "#5283cf",
          500: "#3466b8",
          600: "#274f96",
          700: "#1f3f79",
          800: "#1a3465",
          900: "#162c54",
          950: "#0e1c37",
        },
        // Accent – warm amber/gold (energy, approachability)
        gold: {
          50:  "#fefbe8",
          100: "#fef6c3",
          200: "#feea8a",
          300: "#fdd846",
          400: "#fbc615",
          500: "#ebad08",
          600: "#cb8604",
          700: "#a25f07",
          800: "#864b0e",
          900: "#723d12",
          950: "#431f06",
        },
        // Success – sage green (growth, calm)
        sage: {
          50:  "#f4f9f4",
          100: "#e5f2e6",
          200: "#cce5ce",
          300: "#a3cfa7",
          400: "#73b179",
          500: "#509557",
          600: "#3d7943",
          700: "#336137",
          800: "#2c4d2f",
          900: "#254028",
          950: "#112314",
        },
        // Warm neutral – for backgrounds & cards
        warm: {
          50:  "#faf8f5",
          100: "#f3efe8",
          200: "#e6ddd0",
          300: "#d5c6b1",
          400: "#c2aa8e",
          500: "#b49575",
          600: "#a78265",
          700: "#8b6b54",
          800: "#725849",
          900: "#5e4a3e",
          950: "#322520",
        },
        // Dark mode surfaces – charcoal with blue undertone
        night: {
          950: '#0d0d1a',
          900: '#1a1a2e',
          850: '#141428',
          800: '#16213e',
          700: '#1e2a4a',
          600: '#2a3d63',
          500: '#344878',
        },
        // Danger / alert – muted red
        alert: {
          50:  "#fef2f2",
          100: "#fee2e2",
          200: "#fecaca",
          300: "#fca5a5",
          400: "#f87171",
          500: "#ef4444",
          600: "#dc2626",
          700: "#b91c1c",
          800: "#991b1b",
          900: "#7f1d1d",
          950: "#450a0a",
        },
      },

      /* ── Typography ───────────────────────────────────────── */
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        heading: [
          "var(--font-poppins)",
          "Poppins",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "monospace",
        ],
      },

      /* ── Spacing & sizing ─────────────────────────────────── */
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        card: "0 2px 8px 0 rgba(0, 0, 0, 0.06), 0 1px 2px 0 rgba(0, 0, 0, 0.04)",
        "card-hover":
          "0 8px 24px 0 rgba(0, 0, 0, 0.10), 0 2px 6px 0 rgba(0, 0, 0, 0.06)",
        nav: "0 1px 3px 0 rgba(0, 0, 0, 0.08)",
      },

      /* ── Animations ───────────────────────────────────────── */
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          "0%": { opacity: "0", transform: "translateX(16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.3s ease-out",
        "slide-in-right": "slide-in-right 0.3s ease-out",
        "scale-in": "scale-in 0.2s ease-out",
      },
    },
  },
  plugins: [],
};
