/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      // Design tokens. PDF uses Tailwind's indigo, audio & video uses `media` (violet).
      colors: {
        media: { 50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd', 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6', 900: '#4c1d95', 950: '#2e1065' },
        ink: '#0f172a',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: { lift: '0 18px 40px -22px rgb(16 22 53 / 0.35)' },
    },
  },
  plugins: [],
};
