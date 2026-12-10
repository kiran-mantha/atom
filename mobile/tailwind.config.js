/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: '#0EA5E9',
        success: '#10B981',
        'on-success': '#042F21',
        warning: '#FFB86E',
        'on-warning': '#492900',
        'dark-primary': '#89CEFF',
        'dark-on-primary': '#00344D',
        'dark-primary-container': '#0EA5E9',
        'dark-on-primary-container': '#003751',
        'dark-secondary': '#4FDBC8',
        'dark-on-secondary': '#003731',
        'dark-secondary-container': '#04B4A2',
        'dark-on-secondary-container': '#003F38',
        'dark-tertiary': '#FFB86E',
        'dark-on-tertiary': '#492900',
        'dark-tertiary-container': '#DE8712',
        'dark-on-tertiary-container': '#4D2B00',
        'dark-error': '#FFB4AB',
        'dark-on-error': '#690005',
        'dark-error-container': '#93000A',
        'dark-on-error-container': '#FFDAD6',
        'dark-background': '#0F131C',
        'dark-on-background': '#DFE2EE',
        'dark-surface': '#0F131C',
        'dark-surface-dim': '#0F131C',
        'dark-surface-bright': '#353942',
        'dark-surface-container-lowest': '#0A0E16',
        'dark-surface-container-low': '#181C24',
        'dark-surface-container': '#1C2028',
        'dark-surface-container-high': '#262A33',
        'dark-surface-container-highest': '#31353E',
        'dark-on-surface': '#DFE2EE',
        'dark-surface-variant': '#3E4850',
        'dark-on-surface-variant': '#BEC8D2',
        'dark-outline': '#88929B',
        'dark-outline-variant': '#3E4850',
        'dark-inverse-surface': '#DFE2EE',
        'dark-inverse-on-surface': '#2C3039',
        'dark-inverse-primary': '#006591',
        'dark-shadow': '#000000',
        'dark-scrim': '#000000'
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '8px',
        md: '12px',
        lg: '16px',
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
        display: ['"Outfit"', 'sans-serif'],
        headline: ['"Outfit"', 'sans-serif'],
        title: ['"Outfit"', 'sans-serif'],
        body: ['"Geist"', 'sans-serif'],
        label: ['"Geist"', 'sans-serif'],
        mono: ['"Geist Mono"', 'monospace']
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
