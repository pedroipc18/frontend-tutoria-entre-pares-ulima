/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)',
          dark: 'var(--color-primary-dark)',
          soft: 'var(--color-primary-soft)',
        },
        accent: 'var(--color-accent)',
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        border: 'var(--color-border)',
        ink: {
          DEFAULT: 'var(--color-text)',
          muted: 'var(--color-text-muted)',
        },
        room: {
          bg: 'var(--room-bg)',
          surface: 'var(--room-surface)',
          raised: 'var(--room-raised)',
          hover: 'var(--room-hover)',
          line: 'var(--room-line)',
          text: 'var(--room-text)',
          muted: 'var(--room-muted)',
          accent: 'var(--room-accent)',
          'accent-ink': 'var(--room-accent-ink)',
          presence: 'var(--room-presence)',
          danger: 'var(--room-danger)',
        },
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
        info: 'var(--color-info)',
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 4px rgba(28, 27, 46, 0.08)',
        'card-hover': '0 4px 12px rgba(28, 27, 46, 0.12)',
      },
      borderRadius: {
        card: '8px',
      },
    },
  },
  plugins: [],
};
