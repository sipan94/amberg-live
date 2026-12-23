/** Tailwind v3 (pure JavaScript – no native binaries, works under strict Windows app policies). */
module.exports = {
  content: ["./app/templates/**/*.html", "./app/static/js/**/*.js"],
  darkMode: "class", // .dark on <html>, set by theme-init.js
  theme: {
    extend: {
      // The same design as the app (mobile/src/theme.ts) – change both together: petrol green for the
      // header and everything clickable, white blocks on a cool light canvas, and the category
      // colours at full strength on icon tiles and highlight cards (app/utils/color.py).
      colors: {
        gray: {
          50: "#f3f6f5", // canvas
          100: "#eaf0ee",
          200: "#dfe8e6",
          300: "#cbd7d4",
          400: "#93a8a3",
          500: "#566865", // ≥ 4.5:1 on the canvas for small hint text
          600: "#4a5c59",
          700: "#334744",
          800: "#1f2d2a",
          900: "#16211f", // text; blocks in dark mode
          950: "#0c1413", // canvas in dark mode
        },
        brand: {
          50: "#eefaf7",
          100: "#d9f0eb",
          200: "#b5e2d9",
          300: "#6fd6c5", // links on dark
          400: "#2fae9c",
          500: "#0e7c70", // buttons (white text)
          600: "#0c7267",
          700: "#0b6a60", // links on light
          800: "#0b5f56", // page header
          900: "#0d3b36", // page header in dark mode
          950: "#07302c",
        },
      },
      fontFamily: {
        // The device's own typeface for text; headings use a self-hosted font (app/static/vendor/fonts).
        sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        display: ['"Bricolage Grotesque"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
