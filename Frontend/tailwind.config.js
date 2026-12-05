/** @type {import("tailwindcss").Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b0d12",
        panel: "#12151d",
        accent: "#7c5cff",
        accent2: "#22d3ee",
      },
      boxShadow: {
        glow: "0 0 40px rgba(124,92,255,0.35)",
      },
    },
  },
  plugins: [],
};