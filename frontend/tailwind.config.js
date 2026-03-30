/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        rosePrimary: "#E11D48",    // Elegant Beauty Rose
        slateSecondary: "#1E293B", // Professional Slate
      },
    },
  },
  plugins: [],
}