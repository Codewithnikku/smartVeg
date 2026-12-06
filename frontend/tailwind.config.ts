import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#15803D",
          dark: "#14532D",
          light: "#DCFCE7",
          50: "#F0FDF4",
          100: "#DCFCE7",
          400: "#4ADE80",
          500: "#22C55E",
          600: "#16A34A",
          700: "#15803D",
          800: "#166534",
          900: "#14532D",
        },
        surface: "#F5F7F6",
        surface2: "#F8FAFC",
        ink: "#1F2937",
        muted: "#64748B",
        line: "#E5E7EB",
      },
      borderRadius: {
        xl: "0.9rem",
        "2xl": "1.25rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.06)",
        soft: "0 8px 24px rgba(15, 23, 42, 0.06)",
        glow: "0 10px 40px rgba(21, 128, 61, 0.15)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      backgroundImage: {
        "leaf-pattern":
          "radial-gradient(circle at 20% 20%, rgba(220,252,231,0.6), transparent 40%), radial-gradient(circle at 80% 80%, rgba(220,252,231,0.5), transparent 40%)",
      },
    },
  },
  plugins: [],
};

export default config;
