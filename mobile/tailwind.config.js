/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: 'rgb(var(--c-primary-container) / <alpha-value>)',
        success: 'rgb(var(--c-success) / <alpha-value>)',
        'on-success': 'rgb(var(--c-on-success) / <alpha-value>)',
        warning: 'rgb(var(--c-warning) / <alpha-value>)',
        'on-warning': 'rgb(var(--c-on-warning) / <alpha-value>)',
        'dark-primary': 'rgb(var(--c-primary) / <alpha-value>)',
        'dark-on-primary': 'rgb(var(--c-on-primary) / <alpha-value>)',
        'dark-primary-container': 'rgb(var(--c-primary-container) / <alpha-value>)',
        'dark-on-primary-container': 'rgb(var(--c-on-primary-container) / <alpha-value>)',
        'dark-secondary': 'rgb(var(--c-secondary) / <alpha-value>)',
        'dark-on-secondary': 'rgb(var(--c-on-secondary) / <alpha-value>)',
        'dark-secondary-container': 'rgb(var(--c-secondary-container) / <alpha-value>)',
        'dark-on-secondary-container': 'rgb(var(--c-on-secondary-container) / <alpha-value>)',
        'dark-tertiary': 'rgb(var(--c-tertiary) / <alpha-value>)',
        'dark-on-tertiary': 'rgb(var(--c-on-tertiary) / <alpha-value>)',
        'dark-tertiary-container': 'rgb(var(--c-tertiary-container) / <alpha-value>)',
        'dark-on-tertiary-container': 'rgb(var(--c-on-tertiary-container) / <alpha-value>)',
        'dark-error': 'rgb(var(--c-error) / <alpha-value>)',
        'dark-on-error': 'rgb(var(--c-on-error) / <alpha-value>)',
        'dark-error-container': 'rgb(var(--c-error-container) / <alpha-value>)',
        'dark-on-error-container': 'rgb(var(--c-on-error-container) / <alpha-value>)',
        'dark-background': 'rgb(var(--c-background) / <alpha-value>)',
        'dark-on-background': 'rgb(var(--c-on-background) / <alpha-value>)',
        'dark-surface': 'rgb(var(--c-surface) / <alpha-value>)',
        'dark-surface-dim': 'rgb(var(--c-surface-dim) / <alpha-value>)',
        'dark-surface-bright': 'rgb(var(--c-surface-bright) / <alpha-value>)',
        'dark-surface-container-lowest': 'rgb(var(--c-surface-lowest) / <alpha-value>)',
        'dark-surface-container-low': 'rgb(var(--c-surface-low) / <alpha-value>)',
        'dark-surface-container': 'rgb(var(--c-surface-container) / <alpha-value>)',
        'dark-surface-container-high': 'rgb(var(--c-surface-high) / <alpha-value>)',
        'dark-surface-container-highest': 'rgb(var(--c-surface-highest) / <alpha-value>)',
        'dark-on-surface': 'rgb(var(--c-on-surface) / <alpha-value>)',
        'dark-surface-variant': 'rgb(var(--c-surface-variant) / <alpha-value>)',
        'dark-on-surface-variant': 'rgb(var(--c-on-surface-variant) / <alpha-value>)',
        'dark-outline': 'rgb(var(--c-outline) / <alpha-value>)',
        'dark-outline-variant': 'rgb(var(--c-outline-variant) / <alpha-value>)',
        'dark-inverse-surface': 'rgb(var(--c-inverse-surface) / <alpha-value>)',
        'dark-inverse-on-surface': 'rgb(var(--c-inverse-on-surface) / <alpha-value>)',
        'dark-inverse-primary': 'rgb(var(--c-inverse-primary) / <alpha-value>)',
        'dark-shadow': '#000000',
        'dark-scrim': '#000000'
      },
      borderRadius: {
        sm: 'var(--atom-radius-sm, 6px)',
        DEFAULT: 'var(--atom-radius-default, 8px)',
        md: 'var(--atom-radius-md, 12px)',
        lg: 'var(--atom-radius-lg, 16px)',
        full: '9999px'
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        section: '40px',
        'page-margin': '24px'
      },
      fontFamily: {
        display: ['var(--font-headline)', 'sans-serif'],
        headline: ['var(--font-headline)', 'sans-serif'],
        title: ['var(--font-headline)', 'sans-serif'],
        body: ['var(--font-body)', 'sans-serif'],
        label: ['var(--font-body)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace']
      },
      fontSize: {
        'display-lg': ['40px', { lineHeight: '46px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'display-lg-mobile': ['28px', { lineHeight: '34px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'headline-lg': ['24px', { lineHeight: '30px', letterSpacing: '-0.015em', fontWeight: '600' }],
        'headline-md': ['18px', { lineHeight: '24px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'title-sm': ['15px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '21px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '19px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['13px', { lineHeight: '18px', letterSpacing: '0.01em', fontWeight: '500' }],
        'label-sm': ['11px', { lineHeight: '15px', letterSpacing: '0.04em', fontWeight: '500' }],
        'mono-xs': ['11px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '400' }]
      },
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': '260ms',
        'surface-exit': '180ms'
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'surface-exit': 'cubic-bezier(0.4, 0, 1, 1)'
      }
    }
  }
};
