import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/providers/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ff: {
          bg: "var(--ff-bg)",
          surface: "var(--ff-surface)",
          subtle: "var(--ff-surface-subtle)",
          hover: "var(--ff-surface-hover)",
          border: "var(--ff-border)",
          borderSubtle: "var(--ff-border-subtle)",
          accent: "var(--ff-accent)",
          accentHover: "var(--ff-accent-hover)",
          accentSoft: "var(--ff-accent-soft)",
          accentBorder: "var(--ff-accent-border)",
          text: "var(--ff-text-primary)",
          textSecondary: "var(--ff-text-secondary)",
          textMuted: "var(--ff-text-muted)",
          timestamp: "var(--ff-timestamp)",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      boxShadow: {
        "ff-popover": "0 10px 30px -5px rgba(16, 24, 40, 0.12), 0 4px 10px -4px rgba(16, 24, 40, 0.06)",
        "ff-card": "0 1px 2px 0 rgba(16, 24, 40, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
