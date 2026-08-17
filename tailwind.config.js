/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fraunces", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#1B2436",
        navy: "#243356",
        navydark: "#182238",
        parchment: "#F7F4EC",
        gold: "#C6972E",
        goldlight: "#E7C878",
        sage: "#5C7A6E",
        rose: "#B65C4B",
      },
    },
  },
  plugins: [],
};
