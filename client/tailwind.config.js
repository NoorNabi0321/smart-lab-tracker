/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#1D9E75',
          dark:    '#0F6E56',
          light:   '#D1FAE5',
        },
      },
    },
  },
  plugins: [],
};