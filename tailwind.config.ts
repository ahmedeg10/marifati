import type { Config } from 'tailwindcss';

/**
 * كل الألوان تُقرأ من متغيّرات CSS (RGB triplets) المعرَّفة في globals.css
 * لكل سمة (light / sepia / dark)، وبالتالي تعمل معها كل تعديلات الشفافية
 * مثل bg-brand/10 و border-line/60.
 */
const token = (name: string) => `rgb(var(${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        canvas: token('--canvas'),
        card: token('--card'),
        muted: token('--muted'),
        line: token('--line'),
        ink: {
          DEFAULT: token('--ink'),
          soft: token('--ink-soft'),
          faint: token('--ink-faint'),
        },
        brand: {
          DEFAULT: token('--brand'),
          fg: token('--brand-fg'),
          soft: token('--brand-soft'),
        },
        danger: {
          DEFAULT: token('--danger'),
          soft: token('--danger-soft'),
        },
        code: {
          bg: token('--code-bg'),
          fg: token('--code-fg'),
          line: token('--code-line'),
        },
      },
      fontFamily: {
        sans: [
          'var(--font-plex-arabic)',
          'IBM Plex Sans Arabic',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Tahoma',
          'sans-serif',
        ],
        mono: [
          'var(--font-jetbrains)',
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      spacing: {
        'safe-top': 'env(safe-area-inset-top, 0px)',
        'safe-bottom': 'env(safe-area-inset-bottom, 0px)',
        'safe-left': 'env(safe-area-inset-left, 0px)',
        'safe-right': 'env(safe-area-inset-right, 0px)',
      },
      minHeight: { touch: '44px' },
      minWidth: { touch: '44px' },
      maxWidth: {
        reader: '46rem',
        content: '72rem',
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--shadow) / 0.05), 0 6px 20px -8px rgb(var(--shadow) / 0.14)',
        lift: '0 2px 4px rgb(var(--shadow) / 0.06), 0 14px 34px -12px rgb(var(--shadow) / 0.24)',
        sheet: '0 -8px 40px -12px rgb(var(--shadow) / 0.35)',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(18px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        // القائمة الجانبية في RTL تنزلق من اليمين
        drawerIn: {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.18s ease-out both',
        'slide-up': 'slideUp 0.26s cubic-bezier(0.2, 0.8, 0.2, 1) both',
        'scale-in': 'scaleIn 0.18s ease-out both',
        'drawer-in': 'drawerIn 0.26s cubic-bezier(0.2, 0.8, 0.2, 1) both',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
