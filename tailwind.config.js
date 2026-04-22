/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        mono: ['"SF Mono"', '"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      colors: {
        ap: {
          blue: '#0071e3',
          'blue-h': '#0077ed',
          'blue-lt': '#e8f0fe',
          g50:  '#f5f5f7',
          g100: '#e8e8ed',
          g200: '#d2d2d7',
          g300: '#b0b0b8',
          g400: '#86868b',
          g500: '#6e6e73',
          g600: '#515154',
          g700: '#3a3a3c',
          g800: '#1d1d1f',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.06),0 4px 16px rgba(0,0,0,0.08)',
        sm:   '0 2px 8px rgba(0,0,0,0.08)',
        lg:   '0 8px 32px rgba(0,0,0,0.14)',
      },
      borderRadius: { apple: '12px', 'apple-lg': '18px' },
    },
  },
  plugins: [],
}
