/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      boxShadow: {
        glow: "0 0 0 1px rgba(148,163,184,0.15), 0 10px 30px rgba(0,0,0,0.45)",
      },
    },
  },
  plugins: [],
};

