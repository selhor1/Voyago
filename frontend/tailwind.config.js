/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        sand: "#f3eee6",
        paper: "#fffcf8",
        ink: "#1c1612",
        mist: "#6d645c",
        line: "#e6ddd1",
        tide: "#0f5f5c",
        "tide-dark": "#0b4745",
        clay: "#b85a2a",
      },
      fontFamily: {
        sans: ["Outfit", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Fraunces", "ui-serif", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 18px 50px -28px rgba(28, 22, 18, 0.45)",
      },
    },
  },
  plugins: [],
};
