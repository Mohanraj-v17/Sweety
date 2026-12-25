/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          500: '#0D9488',
          600: '#0F766E',
          700: '#115E59',
        },
        lavender: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          400: '#2DD4BF',
          500: '#0D9488',
          600: '#0F766E',
          700: '#115E59',
        },
        mint: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          600: '#059669',
          700: '#047857',
        },
        coral: {
          50: '#FFF1F2',
          100: '#FFE4E6',
          400: '#FB7185',
          500: '#F43F5E',
          600: '#E11D48',
        },
        ink: {
          DEFAULT: '#0F172A',
          muted: '#475569',
          subtle: '#94A3B8',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 6px 20px -6px rgba(15, 23, 42, 0.05)',
        'card-hover': '0 12px 28px -8px rgba(13, 148, 136, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.05)',
        modal: '0 24px 48px -12px rgba(15, 23, 42, 0.22)',
      },
      keyframes: {
        fadeSlideUp: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'page-enter': 'fadeSlideUp 0.24s ease-out forwards',
      },
    },
  },
  plugins: [],
};
