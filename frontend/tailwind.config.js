/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Sora', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        primary: {
          50:  '#eefbf3',
          100: '#d6f5e3',
          200: '#b0eaca',
          300: '#7dd8ac',
          400: '#48be87',
          500: '#25a26b',
          600: '#188457',
          700: '#156a47',
          800: '#145439',
          900: '#124530',
          950: '#092719',
        },
        surface: {
          900: '#0a0f0d',
          800: '#111a15',
          700: '#172110',
          600: '#1e2d1f',
          500: '#243324',
        },
      },
      animation: {
        'fade-in':    'fadeIn 0.4s ease forwards',
        'slide-up':   'slideUp 0.4s ease forwards',
        'pulse-dot':  'pulseDot 1.5s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:   { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp:  { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pulseDot: { '0%,100%': { transform: 'scale(1)', opacity: 1 }, '50%': { transform: 'scale(1.4)', opacity: 0.6 } },
      },
    },
  },
  plugins: [],
}
