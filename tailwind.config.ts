import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#070707',
          900: '#0D0D0D',
          800: '#141414',
          700: '#1D1D1D',
          600: '#2A2A2A',
        },
        gold: {
          50: '#FDF9EC',
          100: '#F9EFC8',
          200: '#F3DF8E',
          300: '#EBC957',
          400: '#E2B634',
          500: '#D4AF37',
          600: '#B58E22',
          700: '#8F6C18',
          800: '#6D5114',
          900: '#4F3A0F',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 0 1px rgba(212, 175, 55, 0.35), 0 12px 32px -12px rgba(212, 175, 55, 0.25)',
        card: '0 10px 30px -15px rgba(0, 0, 0, 0.85)',
      },
    },
  },
  plugins: [],
};

export default config;
