/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        tune: {
          bg: '#0b0b0f',
          surface: '#12121a',
          elevated: '#191926',
          card: '#161621',
          border: '#262638',
          purple: '#8b5cf6',
          purpleBright: '#a855f7',
          green: '#22c55e',
        },
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        eqBar: {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.8s infinite linear',
        eqBar: 'eqBar 0.9s ease-in-out infinite',
        slideUp: 'slideUp 0.25s ease-out forwards',
      },
    },
  },
  plugins: [],
};
