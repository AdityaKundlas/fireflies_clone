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
    },
  },
  plugins: [],
};

export default config;
