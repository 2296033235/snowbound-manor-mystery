/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        manor: {
          bg: '#0F1115',
          walnut: '#1B1817',
        },
        parchment: {
          DEFAULT: '#E8DCC4',
          dark: '#D4C3A3',
        },
        ink: {
          DEFAULT: '#1E1915',
          muted: '#5A4D3E',
        },
        candle: {
          DEFAULT: '#D99B43',
          soft: '#F2C97D',
        },
        crimson: {
          DEFAULT: '#9E2A2B',
        },
      },
      fontFamily: {
        serif: ["'Noto Serif SC'", "'Songti SC'", "'STSong'", 'Georgia', 'serif'],
        sans: ["'Noto Sans SC'", "'PingFang SC'", "'Microsoft YaHei'", 'system-ui', 'sans-serif'],
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '15%': { transform: 'translateX(-6px) rotate(-0.5deg)' },
          '30%': { transform: 'translateX(6px) rotate(0.5deg)' },
          '45%': { transform: 'translateX(-5px) rotate(-0.3deg)' },
          '60%': { transform: 'translateX(4px) rotate(0.3deg)' },
          '75%': { transform: 'translateX(-2px)' },
        },
      },
      animation: {
        shake: 'shake 0.35s cubic-bezier(.36,.07,.19,.97) both',
      },
    },
  },
  plugins: [],
};
