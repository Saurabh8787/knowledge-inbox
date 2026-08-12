/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F3F4F0",
        surface: "#FFFFFF",
        ink: "#1B1F23",
        muted: "#68706B",
        line: "#DEDFD7",
        navy: {
          DEFAULT: "#1E3A5F",
          dark: "#132A45",
        },
        stamp: "#A8791F",
      },
      fontFamily: {
        display: ["Newsreader", "Georgia", "serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
}
