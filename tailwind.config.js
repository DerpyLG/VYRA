/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vyra: {
          bg: '#0B0B0E',
          card: '#131318',
          elevated: '#1C1C24',
          subtle: '#262633',
          border: '#282836',
          hover: '#323244',
          text: '#F3F4F6',
          muted: '#9CA3AF',
          dim: '#6B7280',
          accent: '#8B5CF6',
          accentHover: '#7C3AED',
          lavender: '#C4B5FD',
          lime: '#84CC16',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

