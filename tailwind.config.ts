import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          gold:       '#E8B931',
          'gold-dim': '#BA7517',
          'gold-bg':  'rgba(232,185,49,0.08)',
          dark:       '#0F0F0F',
          surface:    '#1A1A1A',
          card:       '#222222',
          border:     '#2D2D2D',
          'text-primary':   '#F5F5F5',
          'text-secondary': '#A0A0A0',
          'text-muted':     '#8A8A8A',  // was #666666 (3.3:1); now at least 4.6:1 on every background
          blue:   '#378ADD',
          teal:   '#1D9E75',
          coral:  '#D85A30',
          purple: '#7F77DD',
          pink:   '#D4537E',
          red:    '#E24B4A',
        },
      },
      fontFamily: {
        mono: ['var(--font-mono)', 'monospace'],
        sans: ['var(--font-inter)', 'sans-serif'],
      },
      // Motion tokens. Strong ease-out for anything entering or responding,
      // strong ease-in-out for things moving across the screen. The browser
      // defaults are too soft to feel intentional.
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.23, 1, 0.32, 1)',
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
        'in-out': 'cubic-bezier(0.77, 0, 0.175, 1)',
      },
      transitionDuration: {
        DEFAULT: '160ms',
      },
      // What UI elements actually change: never width, height or padding.
      transitionProperty: {
        ui: 'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform',
      },
      keyframes: {
        // Small, opacity-led entrances. Reduced-motion versions live in globals.css.
        'pop-in': { from: { opacity: '0', transform: 'scale(0.96)' }, to: { opacity: '1', transform: 'scale(1)' } },
        'rise-in': { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'blur-in': { from: { opacity: '0', filter: 'blur(2px)' }, to: { opacity: '1', filter: 'blur(0)' } },
        'bar-grow': { from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(var(--to, 1))' } },
        settle: { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(0.97)' }, '100%': { transform: 'scale(1)' } },
      },
      animation: {
        'pop-in': 'pop-in 180ms cubic-bezier(0.23, 1, 0.32, 1) both',
        'rise-in': 'rise-in 260ms cubic-bezier(0.23, 1, 0.32, 1) both',
        'blur-in': 'blur-in 220ms cubic-bezier(0.23, 1, 0.32, 1) both',
        'bar-grow': 'bar-grow 500ms cubic-bezier(0.23, 1, 0.32, 1) both',
        settle: 'settle 260ms cubic-bezier(0.23, 1, 0.32, 1)',
      },
    },
  },
  // Hover styles only on devices with a real pointer, so a tap on a phone
  // never leaves a card stuck in its hover state.
  future: {
    hoverOnlyWhenSupported: true,
  },
  plugins: [],
};

export default config;
