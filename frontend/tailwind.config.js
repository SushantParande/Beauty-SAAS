/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rosePrimary: '#E11D48', // Premium Beauty Pink
        slateSecondary: '#334155', // Professional Slate
      }
    },
  },
  plugins: [],
}