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
        background: "#0A0A0B", // Deep dark base
        surface: "#121214",    // Cards & Modals
        surfaceHover: "#1A1A1D",
        primary: "#6366F1",    // Electric Blue Accent
        primaryHover: "#4F46E5",
        success: "#10B981",
        error: "#EF4444",
        textMain: "#F3F4F6",   // primary text
        textMuted: "#9CA3AF",  // secondary text
      },
      borderRadius: {
        xl: "12px", // Consistent card radius
      },
      keyframes: {
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in-up": "fade-in-up 0.4s ease-out forwards",
      },
    },
  },
  plugins: [],
};
export default config;