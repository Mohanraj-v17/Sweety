/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        lavender: {
          50: '#F4F3FD',
          100: '#EAE7FB',
          200: '#D4CEF7',
          400: '#9F96EC',
          500: '#8175E5',
          600: '#6C5FD6',
          700: '#584BBD',
        },
        mint: {
          50: '#F2FCF7',
          100: '#D8F5E8',
          200: '#B5EAD3',
          600: '#1D8F5E',
          700: '#16704A',
        },
        coral: {
          50: '#FFF4F3',
          100: '#FFE4E1',
          400: '#FF8F87',
          500: '#F56E65',
          600: '#D94D44',
        },
        ink: {
          DEFAULT: '#24243A',
          muted: '#646482',
          subtle: '#9393AE',
        },
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(36, 36, 58, 0.04), 0 1px 3px 0 rgba(36, 36, 58, 0.02)',
        'card-hover': '0 10px 24px -6px rgba(129, 117, 229, 0.12), 0 4px 10px -2px rgba(36, 36, 58, 0.04)',
        modal: '0 20px 45px -12px rgba(36, 36, 58, 0.18)',
      },
      borderRadius: {
        card: '18px',
      },
      keyframes: {
        fadeSlideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'page-enter': 'fadeSlideUp 0.24s ease-out forwards',
      },
    },
  },
  plugins: [],
};
