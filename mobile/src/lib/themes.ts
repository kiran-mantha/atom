import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';

export type ThemeId =
  | 'orbital'
  | 'niagara'
  | 'utility'
  | 'nothing'
  | 'eink'
  | 'material'
  | 'brutalist'
  | 'spatial'
  | 'terminal'
  | 'editorial'
  | 'cockpit'
  | 'synth'
  | 'botanical'
  | 'cyberpunk'
  | 'swiss'
  | 'kyoto';

export type NavStyle = 'floating-pill' | 'docked-grid' | 'floating-box' | 'minimal-rail';
export type NavItemStyle = 'circle-fill' | 'm3-pill' | 'top-bar' | 'block-fill' | 'tactile-key' | 'text-accent';
export type HeaderStyle = 'floating-card' | 'floating-pill' | 'flat-bordered' | 'minimal-rule';
export type BackdropStyle = 'starfield' | 'gradient-bloom' | 'solid' | 'grid' | 'scanlines';

export interface ThemeDefinition {
  id: ThemeId;
  code: string;
  name: string;
  subtitle: string;
  scheme: 'dark' | 'light';
  navStyle: NavStyle;
  navItemStyle: NavItemStyle;
  headerStyle: HeaderStyle;
  showNavLabels: boolean;
  backdrop: BackdropStyle;
  bgSolid: string;
  bgCss: string;
  swatches: [string, string, string, string];
  fireflyPalette: Array<[number, number, number]>;
  fonts: {
    headline: string;
    body: string;
    mono: string;
  };
  radii: {
    sm: string;
    default: string;
    md: string;
    lg: string;
  };
  surfaces: {
    panelBg: string;
    panelBorder: string;
    panelShadow: string;
    panelBlur: string;
    subcardBg: string;
    subcardBorder: string;
    inputBg: string;
    inputBorder: string;
    inputShadow: string;
    navBg: string;
    navBorder: string;
    navShadow: string;
    btnBg: string;
    btnBorder: string;
    btnHoverBg: string;
  };
  colors: {
    primary: string;
    onPrimary: string;
    primaryContainer: string;
    onPrimaryContainer: string;
    secondary: string;
    onSecondary: string;
    secondaryContainer: string;
    onSecondaryContainer: string;
    tertiary: string;
    onTertiary: string;
    tertiaryContainer: string;
    onTertiaryContainer: string;
    error: string;
    onError: string;
    errorContainer: string;
    onErrorContainer: string;
    success: string;
    onSuccess: string;
    warning: string;
    onWarning: string;
    background: string;
    onBackground: string;
    surface: string;
    surfaceDim: string;
    surfaceBright: string;
    surfaceLowest: string;
    surfaceLow: string;
    surfaceContainer: string;
    surfaceHigh: string;
    surfaceHighest: string;
    onSurface: string;
    surfaceVariant: string;
    onSurfaceVariant: string;
    outline: string;
    outlineVariant: string;
    inverseSurface: string;
    inverseOnSurface: string;
    inversePrimary: string;
  };
}

export const DEFAULT_THEME_ID: ThemeId = 'orbital';
const THEME_CACHE_KEY = 'atom.mobile.theme';

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'orbital',
    code: '00',
    name: 'Orbital Glass',
    subtitle: 'Default · deep space frosted glass',
    scheme: 'dark',
    navStyle: 'floating-pill',
    navItemStyle: 'circle-fill',
    headerStyle: 'floating-card',
    showNavLabels: false,
    backdrop: 'starfield',
    bgSolid: '#090D16',
    bgCss: '#090D16',
    swatches: ['#090D16', '#1C2028', '#89CEFF', '#4FDBC8'],
    fireflyPalette: [
      [245, 158, 11],
      [255, 184, 110],
      [137, 206, 255],
      [79, 219, 200]
    ],
    fonts: {
      headline: '"Outfit", sans-serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '6px', default: '8px', md: '12px', lg: '16px' },
    surfaces: {
      panelBg: 'rgba(16, 24, 38, 0.52)',
      panelBorder: '1px solid rgba(255, 255, 255, 0.14)',
      panelShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 8px 24px rgba(0, 0, 0, 0.45)',
      panelBlur: '20px',
      subcardBg: 'rgba(255, 255, 255, 0.045)',
      subcardBorder: '1px solid rgba(255, 255, 255, 0.09)',
      inputBg: 'rgba(7, 11, 18, 0.65)',
      inputBorder: '1px solid rgba(255, 255, 255, 0.1)',
      inputShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.55)',
      navBg: 'rgba(16, 24, 38, 0.68)',
      navBorder: '1px solid rgba(255, 255, 255, 0.15)',
      navShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
      btnBg: 'rgba(24, 36, 56, 0.52)',
      btnBorder: '1px solid rgba(137, 206, 255, 0.24)',
      btnHoverBg: 'rgba(34, 52, 80, 0.64)'
    },
    colors: {
      primary: '#89CEFF',
      onPrimary: '#00344D',
      primaryContainer: '#0EA5E9',
      onPrimaryContainer: '#003751',
      secondary: '#4FDBC8',
      onSecondary: '#003731',
      secondaryContainer: '#04B4A2',
      onSecondaryContainer: '#003F38',
      tertiary: '#FFB86E',
      onTertiary: '#492900',
      tertiaryContainer: '#DE8712',
      onTertiaryContainer: '#4D2B00',
      error: '#FFB4AB',
      onError: '#690005',
      errorContainer: '#93000A',
      onErrorContainer: '#FFDAD6',
      success: '#10B981',
      onSuccess: '#042F21',
      warning: '#FFB86E',
      onWarning: '#492900',
      background: '#0F131C',
      onBackground: '#DFE2EE',
      surface: '#0F131C',
      surfaceDim: '#0F131C',
      surfaceBright: '#353942',
      surfaceLowest: '#0A0E16',
      surfaceLow: '#181C24',
      surfaceContainer: '#1C2028',
      surfaceHigh: '#262A33',
      surfaceHighest: '#31353E',
      onSurface: '#DFE2EE',
      surfaceVariant: '#3E4850',
      onSurfaceVariant: '#BEC8D2',
      outline: '#88929B',
      outlineVariant: '#3E4850',
      inverseSurface: '#DFE2EE',
      inverseOnSurface: '#2C3039',
      inversePrimary: '#006591'
    }
  },
  {
    id: 'niagara',
    code: '01',
    name: 'Niagara Minimal',
    subtitle: 'One-handed minimal · dark',
    scheme: 'dark',
    navStyle: 'minimal-rail',
    navItemStyle: 'text-accent',
    headerStyle: 'minimal-rule',
    showNavLabels: true,
    backdrop: 'solid',
    bgSolid: '#000000',
    bgCss: '#000000',
    swatches: ['#000000', '#0A0A0A', '#86EFAC', '#FB923C'],
    fireflyPalette: [
      [134, 239, 172],
      [251, 146, 60],
      [248, 250, 252],
      [148, 163, 184]
    ],
    fonts: {
      headline: '"Outfit", sans-serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '12px', default: '12px', md: '16px', lg: '16px' },
    surfaces: {
      panelBg: '#0B0F13',
      panelBorder: '1px solid rgba(134, 239, 172, 0.16)',
      panelShadow: 'none',
      panelBlur: '0px',
      subcardBg: '#070A0D',
      subcardBorder: '1px solid rgba(134, 239, 172, 0.16)',
      inputBg: '#070A0D',
      inputBorder: '1px solid rgba(134, 239, 172, 0.16)',
      inputShadow: 'none',
      navBg: '#000000',
      navBorder: '1px solid rgba(255, 255, 255, 0.08)',
      navShadow: 'none',
      btnBg: '#070A0D',
      btnBorder: '1px solid rgba(134, 239, 172, 0.16)',
      btnHoverBg: '#0F1E16'
    },
    colors: {
      primary: '#86EFAC',
      onPrimary: '#052E16',
      primaryContainer: '#86EFAC',
      onPrimaryContainer: '#052E16',
      secondary: '#FB923C',
      onSecondary: '#431407',
      secondaryContainer: '#EA580C',
      onSecondaryContainer: '#FFEDD5',
      tertiary: '#FB923C',
      onTertiary: '#431407',
      tertiaryContainer: '#C2410C',
      onTertiaryContainer: '#FFEDD5',
      error: '#FCA5A5',
      onError: '#450A0A',
      errorContainer: '#7F1D1D',
      onErrorContainer: '#FEE2E2',
      success: '#34D399',
      onSuccess: '#022C22',
      warning: '#FBBF24',
      onWarning: '#451A03',
      background: '#000000',
      onBackground: '#ECEFF4',
      surface: '#000000',
      surfaceDim: '#080B10',
      surfaceBright: '#232936',
      surfaceLowest: '#07090E',
      surfaceLow: '#11151E',
      surfaceContainer: '#161B26',
      surfaceHigh: '#1E2533',
      surfaceHighest: '#262E3F',
      onSurface: '#ECEFF4',
      surfaceVariant: '#2A3242',
      onSurfaceVariant: '#94A3B8',
      outline: '#64748B',
      outlineVariant: '#273042',
      inverseSurface: '#ECEFF4',
      inverseOnSurface: '#0B0E14',
      inversePrimary: '#0284C7'
    }
  },
  {
    id: 'utility',
    code: '02',
    name: 'Classic Utility',
    subtitle: 'Tactical olive-slate · dark',
    scheme: 'dark',
    navStyle: 'docked-grid',
    navItemStyle: 'block-fill',
    headerStyle: 'flat-bordered',
    showNavLabels: true,
    backdrop: 'solid',
    bgSolid: '#000000',
    bgCss: '#000000',
    swatches: ['#000000', '#1E221D', '#84CC16', '#333A31'],
    fireflyPalette: [
      [132, 204, 22],
      [163, 230, 53],
      [56, 189, 248],
      [250, 204, 21]
    ],
    fonts: {
      headline: '"Outfit", sans-serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '2px', default: '2px', md: '2px', lg: '2px' },
    surfaces: {
      panelBg: '#181B17',
      panelBorder: '1px solid #333A31',
      panelShadow: 'none',
      panelBlur: '0px',
      subcardBg: '#0D0F0C',
      subcardBorder: '1px solid #333A31',
      inputBg: '#0D0F0C',
      inputBorder: '1px solid #333A31',
      inputShadow: 'none',
      navBg: '#1E221D',
      navBorder: '1px solid #333A31',
      navShadow: 'none',
      btnBg: '#252D20',
      btnBorder: '1px solid #84CC16',
      btnHoverBg: '#2E3927'
    },
    colors: {
      primary: '#84CC16',
      onPrimary: '#142202',
      primaryContainer: '#4D7C0F',
      onPrimaryContainer: '#ECFCCB',
      secondary: '#38BDF8',
      onSecondary: '#082F49',
      secondaryContainer: '#0369A1',
      onSecondaryContainer: '#E0F2FE',
      tertiary: '#FACC15',
      onTertiary: '#422006',
      tertiaryContainer: '#A16207',
      onTertiaryContainer: '#FEF9C3',
      error: '#F87171',
      onError: '#450A0A',
      errorContainer: '#7F1D1D',
      onErrorContainer: '#FEE2E2',
      success: '#84CC16',
      onSuccess: '#142202',
      warning: '#FACC15',
      onWarning: '#422006',
      background: '#000000',
      onBackground: '#E2E6ED',
      surface: '#000000',
      surfaceDim: '#0D0F0C',
      surfaceBright: '#2D342B',
      surfaceLowest: '#0D0F0C',
      surfaceLow: '#181B17',
      surfaceContainer: '#1E221D',
      surfaceHigh: '#282E26',
      surfaceHighest: '#333A31',
      onSurface: '#E2E6ED',
      surfaceVariant: '#2B3129',
      onSurfaceVariant: '#A1AA9E',
      outline: '#5B6458',
      outlineVariant: '#333A31',
      inverseSurface: '#E2E6ED',
      inverseOnSurface: '#181B17',
      inversePrimary: '#4D7C0F'
    }
  },
  {
    id: 'nothing',
    code: '03',
    name: 'Nothing OS',
    subtitle: 'Dot-matrix hardware · dark',
    scheme: 'dark',
    navStyle: 'floating-pill',
    navItemStyle: 'circle-fill',
    headerStyle: 'floating-pill',
    showNavLabels: false,
    backdrop: 'solid',
    bgSolid: '#000000',
    bgCss: '#000000',
    swatches: ['#000000', '#18181B', '#F4F4F0', '#DC2626'],
    fireflyPalette: [
      [244, 244, 240],
      [220, 38, 38],
      [161, 161, 170],
      [255, 255, 255]
    ],
    fonts: {
      headline: '"DotGothic16", monospace',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '8px', default: '12px', md: '14px', lg: '20px' },
    surfaces: {
      panelBg: '#151518',
      panelBorder: '1px dashed rgba(255, 255, 255, 0.18)',
      panelShadow: 'none',
      panelBlur: '0px',
      subcardBg: '#0E0E11',
      subcardBorder: '1px solid rgba(255, 255, 255, 0.18)',
      inputBg: '#0E0E11',
      inputBorder: '1px solid rgba(255, 255, 255, 0.18)',
      inputShadow: 'none',
      navBg: '#18181B',
      navBorder: '1px solid rgba(255, 255, 255, 0.16)',
      navShadow: 'none',
      btnBg: '#0E0E11',
      btnBorder: '1px solid rgba(255, 255, 255, 0.18)',
      btnHoverBg: '#18181B'
    },
    colors: {
      primary: '#F4F4F0',
      onPrimary: '#0D0D0F',
      primaryContainer: '#F4F4F0',
      onPrimaryContainer: '#0D0D0F',
      secondary: '#D71921',
      onSecondary: '#FFFFFF',
      secondaryContainer: '#991B1B',
      onSecondaryContainer: '#FEE2E2',
      tertiary: '#A1A1AA',
      onTertiary: '#0D0D0F',
      tertiaryContainer: '#3F3F46',
      onTertiaryContainer: '#F4F4F5',
      error: '#EF4444',
      onError: '#FFFFFF',
      errorContainer: '#7F1D1D',
      onErrorContainer: '#FEE2E2',
      success: '#22C55E',
      onSuccess: '#052E16',
      warning: '#F59E0B',
      onWarning: '#451A03',
      background: '#000000',
      onBackground: '#F4F4F0',
      surface: '#000000',
      surfaceDim: '#09090B',
      surfaceBright: '#27272A',
      surfaceLowest: '#09090B',
      surfaceLow: '#141416',
      surfaceContainer: '#18181B',
      surfaceHigh: '#222226',
      surfaceHighest: '#2E2E34',
      onSurface: '#F4F4F0',
      surfaceVariant: '#27272A',
      onSurfaceVariant: '#A1A1AA',
      outline: '#71717A',
      outlineVariant: '#3F3F46',
      inverseSurface: '#F4F4F0',
      inverseOnSurface: '#0D0D0F',
      inversePrimary: '#D71921'
    }
  },
  {
    id: 'eink',
    code: '04',
    name: 'E-Ink Paper',
    subtitle: 'Warm paper & ink · light',
    scheme: 'light',
    navStyle: 'docked-grid',
    navItemStyle: 'm3-pill',
    headerStyle: 'minimal-rule',
    showNavLabels: true,
    backdrop: 'solid',
    bgSolid: '#F5F1E8',
    bgCss: '#F5F1E8',
    swatches: ['#F5F1E8', '#EFE9DC', '#1C1917', '#D6CFC2'],
    fireflyPalette: [
      [28, 25, 23],
      [120, 113, 108],
      [168, 162, 158],
      [87, 83, 78]
    ],
    fonts: {
      headline: '"Newsreader", serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '4px', default: '6px', md: '8px', lg: '10px' },
    surfaces: {
      panelBg: '#EFE9DC',
      panelBorder: '1px solid #D6CFC2',
      panelShadow: 'none',
      panelBlur: '0px',
      subcardBg: '#F8F5EE',
      subcardBorder: '1px solid #D6CFC2',
      inputBg: '#FAF8F3',
      inputBorder: '1px solid #C7BEB0',
      inputShadow: 'none',
      navBg: '#EFE9DC',
      navBorder: '1px solid #D6CFC2',
      navShadow: 'none',
      btnBg: '#E6DFCF',
      btnBorder: '1px solid #C7BEB0',
      btnHoverBg: '#DCD3C0'
    },
    colors: {
      primary: '#1C1917',
      onPrimary: '#F5F1E8',
      primaryContainer: '#1C1917',
      onPrimaryContainer: '#F5F1E8',
      secondary: '#57534E',
      onSecondary: '#FAF8F3',
      secondaryContainer: '#E7E0D3',
      onSecondaryContainer: '#1C1917',
      tertiary: '#78716C',
      onTertiary: '#FAF8F3',
      tertiaryContainer: '#DED6C6',
      onTertiaryContainer: '#292524',
      error: '#991B1B',
      onError: '#FEF2F2',
      errorContainer: '#FEE2E2',
      onErrorContainer: '#7F1D1D',
      success: '#166534',
      onSuccess: '#F0FDF4',
      warning: '#9A3412',
      onWarning: '#FFF7ED',
      background: '#F5F1E8',
      onBackground: '#1C1917',
      surface: '#F5F1E8',
      surfaceDim: '#EAE3D5',
      surfaceBright: '#FAF8F3',
      surfaceLowest: '#FAF8F3',
      surfaceLow: '#F5F1E8',
      surfaceContainer: '#EFE9DC',
      surfaceHigh: '#E6DFCF',
      surfaceHighest: '#DDD4C2',
      onSurface: '#1C1917',
      surfaceVariant: '#E2DACB',
      onSurfaceVariant: '#57534E',
      outline: '#78716C',
      outlineVariant: '#D6CFC2',
      inverseSurface: '#1C1917',
      inverseOnSurface: '#F5F1E8',
      inversePrimary: '#E7E0D3'
    }
  },
  {
    id: 'material',
    code: '05',
    name: 'Material You',
    subtitle: 'Expressive M3 tonal · dark',
    scheme: 'dark',
    navStyle: 'docked-grid',
    navItemStyle: 'm3-pill',
    headerStyle: 'minimal-rule',
    showNavLabels: true,
    backdrop: 'solid',
    bgSolid: '#141218',
    bgCss: '#141218',
    swatches: ['#141218', '#211F26', '#D0BCFF', '#4F378B'],
    fireflyPalette: [
      [208, 188, 255],
      [239, 184, 200],
      [204, 194, 220],
      [168, 139, 250]
    ],
    fonts: {
      headline: '"Plus Jakarta Sans", sans-serif',
      body: '"Plus Jakarta Sans", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '12px', default: '16px', md: '22px', lg: '28px' },
    surfaces: {
      panelBg: '#211F26',
      panelBorder: '1px solid rgba(208, 188, 255, 0.12)',
      panelShadow: '0 4px 16px rgba(0, 0, 0, 0.28)',
      panelBlur: '0px',
      subcardBg: '#2B2930',
      subcardBorder: '1px solid rgba(255, 255, 255, 0.06)',
      inputBg: '#1D1B20',
      inputBorder: '1px solid #49454F',
      inputShadow: 'none',
      navBg: '#211F26',
      navBorder: '1px solid #332F3B',
      navShadow: 'none',
      btnBg: '#332D41',
      btnBorder: '1px solid rgba(208, 188, 255, 0.22)',
      btnHoverBg: '#4A4458'
    },
    colors: {
      primary: '#D0BCFF',
      onPrimary: '#381E72',
      primaryContainer: '#4F378B',
      onPrimaryContainer: '#EADDFF',
      secondary: '#CCC2DC',
      onSecondary: '#332D41',
      secondaryContainer: '#4A4458',
      onSecondaryContainer: '#E8DEF8',
      tertiary: '#EFB8C8',
      onTertiary: '#492532',
      tertiaryContainer: '#633B48',
      onTertiaryContainer: '#FFD8E4',
      error: '#F2B8B5',
      onError: '#601410',
      errorContainer: '#8C1D18',
      onErrorContainer: '#F9DEDC',
      success: '#86EFAC',
      onSuccess: '#052E16',
      warning: '#FCD34D',
      onWarning: '#451A03',
      background: '#141218',
      onBackground: '#E6E0E9',
      surface: '#141218',
      surfaceDim: '#141218',
      surfaceBright: '#3B383E',
      surfaceLowest: '#0F0D13',
      surfaceLow: '#1D1B20',
      surfaceContainer: '#211F26',
      surfaceHigh: '#2B2930',
      surfaceHighest: '#36343B',
      onSurface: '#E6E0E9',
      surfaceVariant: '#49454F',
      onSurfaceVariant: '#CAC4D0',
      outline: '#938F99',
      outlineVariant: '#49454F',
      inverseSurface: '#E6E0E9',
      inverseOnSurface: '#322F35',
      inversePrimary: '#6750A4'
    }
  },
  {
    id: 'brutalist',
    code: '06',
    name: 'Neo-Brutalist',
    subtitle: 'Tactile ink & lime · light',
    scheme: 'light',
    navStyle: 'floating-box',
    navItemStyle: 'tactile-key',
    headerStyle: 'floating-card',
    showNavLabels: false,
    backdrop: 'solid',
    bgSolid: '#FFF8EE',
    bgCss: '#FFF8EE',
    swatches: ['#FFF8EE', '#FFFFFF', '#D9F99D', '#111111'],
    fireflyPalette: [
      [17, 17, 17],
      [132, 204, 22],
      [244, 114, 182],
      [250, 204, 21]
    ],
    fonts: {
      headline: '"Space Grotesk", sans-serif',
      body: '"Space Grotesk", sans-serif',
      mono: '"Space Mono", monospace'
    },
    radii: { sm: '6px', default: '6px', md: '6px', lg: '6px' },
    surfaces: {
      panelBg: '#FFFFFF',
      panelBorder: '2px solid #111111',
      panelShadow: '4px 4px 0 #111111',
      panelBlur: '0px',
      subcardBg: '#FFF8EE',
      subcardBorder: '2px solid #111111',
      inputBg: '#FFFFFF',
      inputBorder: '2px solid #111111',
      inputShadow: '2px 2px 0 #111111',
      navBg: '#FFFFFF',
      navBorder: '2px solid #111111',
      navShadow: '4px 4px 0 #111111',
      btnBg: '#D9F99D',
      btnBorder: '2px solid #111111',
      btnHoverBg: '#BEF264'
    },
    colors: {
      primary: '#111111',
      onPrimary: '#D9F99D',
      primaryContainer: '#D9F99D',
      onPrimaryContainer: '#111111',
      secondary: '#DB2777',
      onSecondary: '#FFFFFF',
      secondaryContainer: '#FBCFE8',
      onSecondaryContainer: '#111111',
      tertiary: '#D97706',
      onTertiary: '#FFFFFF',
      tertiaryContainer: '#FDE68A',
      onTertiaryContainer: '#111111',
      error: '#DC2626',
      onError: '#FFFFFF',
      errorContainer: '#FEE2E2',
      onErrorContainer: '#991B1B',
      success: '#15803D',
      onSuccess: '#FFFFFF',
      warning: '#B45309',
      onWarning: '#FFFFFF',
      background: '#FFF8EE',
      onBackground: '#111111',
      surface: '#FFF8EE',
      surfaceDim: '#F3EAD9',
      surfaceBright: '#FFFFFF',
      surfaceLowest: '#FFFFFF',
      surfaceLow: '#FFF8EE',
      surfaceContainer: '#FFFFFF',
      surfaceHigh: '#F5EFE2',
      surfaceHighest: '#EAE1CE',
      onSurface: '#111111',
      surfaceVariant: '#EAE1CE',
      onSurfaceVariant: '#3F3F46',
      outline: '#111111',
      outlineVariant: '#111111',
      inverseSurface: '#111111',
      inverseOnSurface: '#FFF8EE',
      inversePrimary: '#D9F99D'
    }
  },
  {
    id: 'spatial',
    code: '07',
    name: 'Liquid Spatial',
    subtitle: 'Aurora glass · dark',
    scheme: 'dark',
    navStyle: 'floating-pill',
    navItemStyle: 'circle-fill',
    headerStyle: 'floating-pill',
    showNavLabels: false,
    backdrop: 'gradient-bloom',
    bgSolid: '#0C0A14',
    bgCss:
      'radial-gradient(circle at 20% 10%, rgba(168, 85, 247, 0.28), transparent 45%), radial-gradient(circle at 80% 45%, rgba(236, 72, 153, 0.22), transparent 50%), radial-gradient(circle at 35% 88%, rgba(245, 158, 11, 0.20), transparent 45%), #0C0A14',
    swatches: ['#0C0A14', '#181224', '#C084FC', '#F472B6'],
    fireflyPalette: [
      [192, 132, 252],
      [244, 114, 182],
      [245, 158, 11],
      [216, 180, 254]
    ],
    fonts: {
      headline: '"Outfit", sans-serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '10px', default: '14px', md: '18px', lg: '24px' },
    surfaces: {
      panelBg: 'rgba(24, 18, 36, 0.48)',
      panelBorder: '1px solid rgba(216, 180, 254, 0.2)',
      panelShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 18px 42px rgba(8, 4, 16, 0.6)',
      panelBlur: '22px',
      subcardBg: 'rgba(255, 255, 255, 0.045)',
      subcardBorder: '1px solid rgba(255, 255, 255, 0.1)',
      inputBg: 'rgba(12, 10, 20, 0.6)',
      inputBorder: '1px solid rgba(216, 180, 254, 0.18)',
      inputShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.5)',
      navBg: 'rgba(24, 18, 36, 0.62)',
      navBorder: '1px solid rgba(216, 180, 254, 0.22)',
      navShadow: '0 14px 36px rgba(8, 4, 16, 0.65)',
      btnBg: 'rgba(192, 132, 252, 0.16)',
      btnBorder: '1px solid rgba(192, 132, 252, 0.34)',
      btnHoverBg: 'rgba(192, 132, 252, 0.26)'
    },
    colors: {
      primary: '#C084FC',
      onPrimary: '#2E0A54',
      primaryContainer: '#9333EA',
      onPrimaryContainer: '#F3E8FF',
      secondary: '#F472B6',
      onSecondary: '#4A0729',
      secondaryContainer: '#DB2777',
      onSecondaryContainer: '#FCE7F3',
      tertiary: '#FBBF24',
      onTertiary: '#451A03',
      tertiaryContainer: '#D97706',
      onTertiaryContainer: '#FEF3C7',
      error: '#FDA4AF',
      onError: '#4C0519',
      errorContainer: '#9F1239',
      onErrorContainer: '#FFE4E6',
      success: '#34D399',
      onSuccess: '#022C22',
      warning: '#FBBF24',
      onWarning: '#451A03',
      background: '#0C0A14',
      onBackground: '#F3EFFA',
      surface: '#0C0A14',
      surfaceDim: '#08060E',
      surfaceBright: '#2E2542',
      surfaceLowest: '#08060E',
      surfaceLow: '#141020',
      surfaceContainer: '#181224',
      surfaceHigh: '#231B34',
      surfaceHighest: '#2E2542',
      onSurface: '#F3EFFA',
      surfaceVariant: '#332948',
      onSurfaceVariant: '#C4B5D9',
      outline: '#8B7BA5',
      outlineVariant: '#3B2F52',
      inverseSurface: '#F3EFFA',
      inverseOnSurface: '#181224',
      inversePrimary: '#7E22CE'
    }
  },
  {
    id: 'terminal',
    code: '08',
    name: 'Phosphor Terminal',
    subtitle: 'CRT emerald matrix · dark',
    scheme: 'dark',
    navStyle: 'docked-grid',
    navItemStyle: 'block-fill',
    headerStyle: 'flat-bordered',
    showNavLabels: true,
    backdrop: 'scanlines',
    bgSolid: '#000000',
    bgCss: '#000000',
    swatches: ['#000000', '#08120B', '#10B981', '#A7F3D0'],
    fireflyPalette: [
      [16, 185, 129],
      [52, 211, 153],
      [167, 243, 208],
      [5, 150, 105]
    ],
    fonts: {
      headline: '"JetBrains Mono", monospace',
      body: '"JetBrains Mono", monospace',
      mono: '"JetBrains Mono", monospace'
    },
    radii: { sm: '0px', default: '0px', md: '0px', lg: '0px' },
    surfaces: {
      panelBg: '#08120B',
      panelBorder: '1px solid rgba(16, 185, 129, 0.42)',
      panelShadow: '0 0 18px rgba(16, 185, 129, 0.08)',
      panelBlur: '0px',
      subcardBg: '#0B190F',
      subcardBorder: '1px solid rgba(16, 185, 129, 0.25)',
      inputBg: '#040906',
      inputBorder: '1px solid rgba(16, 185, 129, 0.4)',
      inputShadow: 'none',
      navBg: '#08120B',
      navBorder: '1px solid rgba(16, 185, 129, 0.42)',
      navShadow: 'none',
      btnBg: 'rgba(16, 185, 129, 0.14)',
      btnBorder: '1px solid rgba(16, 185, 129, 0.5)',
      btnHoverBg: 'rgba(16, 185, 129, 0.24)'
    },
    colors: {
      primary: '#10B981',
      onPrimary: '#021A0F',
      primaryContainer: '#059669',
      onPrimaryContainer: '#ECFDF5',
      secondary: '#34D399',
      onSecondary: '#022C22',
      secondaryContainer: '#047857',
      onSecondaryContainer: '#D1FAE5',
      tertiary: '#FBBF24',
      onTertiary: '#451A03',
      tertiaryContainer: '#B45309',
      onTertiaryContainer: '#FEF3C7',
      error: '#F87171',
      onError: '#450A0A',
      errorContainer: '#7F1D1D',
      onErrorContainer: '#FEE2E2',
      success: '#10B981',
      onSuccess: '#021A0F',
      warning: '#FBBF24',
      onWarning: '#451A03',
      background: '#000000',
      onBackground: '#A7F3D0',
      surface: '#000000',
      surfaceDim: '#030503',
      surfaceBright: '#13261A',
      surfaceLowest: '#030503',
      surfaceLow: '#08120B',
      surfaceContainer: '#0A170E',
      surfaceHigh: '#0F2215',
      surfaceHighest: '#152E1D',
      onSurface: '#A7F3D0',
      surfaceVariant: '#13261A',
      onSurfaceVariant: '#6EE7B7',
      outline: '#10B981',
      outlineVariant: '#14532D',
      inverseSurface: '#A7F3D0',
      inverseOnSurface: '#050805',
      inversePrimary: '#065F46'
    }
  },
  {
    id: 'editorial',
    code: '09',
    name: 'Warm Editorial',
    subtitle: 'Espresso serif bento · dark',
    scheme: 'dark',
    navStyle: 'floating-pill',
    navItemStyle: 'circle-fill',
    headerStyle: 'minimal-rule',
    showNavLabels: false,
    backdrop: 'solid',
    bgSolid: '#161311',
    bgCss: '#161311',
    swatches: ['#161311', '#1E1916', '#D4A373', '#EFE7DE'],
    fireflyPalette: [
      [212, 163, 115],
      [233, 196, 106],
      [239, 231, 222],
      [184, 171, 160]
    ],
    fonts: {
      headline: '"Fraunces", serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '6px', default: '10px', md: '14px', lg: '16px' },
    surfaces: {
      panelBg: '#1E1916',
      panelBorder: '1px solid #382F29',
      panelShadow: '0 8px 24px rgba(0, 0, 0, 0.32)',
      panelBlur: '0px',
      subcardBg: '#25201C',
      subcardBorder: '1px solid #382F29',
      inputBg: '#14100E',
      inputBorder: '1px solid #443931',
      inputShadow: 'none',
      navBg: '#221D1A',
      navBorder: '1px solid #382F29',
      navShadow: '0 10px 26px rgba(0, 0, 0, 0.45)',
      btnBg: '#2E2722',
      btnBorder: '1px solid rgba(212, 163, 115, 0.35)',
      btnHoverBg: '#3A312B'
    },
    colors: {
      primary: '#D4A373',
      onPrimary: '#2B1B0E',
      primaryContainer: '#D4A373',
      onPrimaryContainer: '#161311',
      secondary: '#E9C46A',
      onSecondary: '#2C2106',
      secondaryContainer: '#7C5D18',
      onSecondaryContainer: '#FEF3C7',
      tertiary: '#E76F51',
      onTertiary: '#38130A',
      tertiaryContainer: '#8C331E',
      onTertiaryContainer: '#FFE4DE',
      error: '#F87171',
      onError: '#450A0A',
      errorContainer: '#7F1D1D',
      onErrorContainer: '#FEE2E2',
      success: '#84CC16',
      onSuccess: '#1A2E05',
      warning: '#E9C46A',
      onWarning: '#2C2106',
      background: '#161311',
      onBackground: '#EFE7DE',
      surface: '#161311',
      surfaceDim: '#120F0D',
      surfaceBright: '#332B25',
      surfaceLowest: '#110E0C',
      surfaceLow: '#1A1613',
      surfaceContainer: '#1E1916',
      surfaceHigh: '#27211D',
      surfaceHighest: '#322A25',
      onSurface: '#EFE7DE',
      surfaceVariant: '#382F29',
      onSurfaceVariant: '#B8ABA0',
      outline: '#7A6C61',
      outlineVariant: '#382F29',
      inverseSurface: '#EFE7DE',
      inverseOnSurface: '#1E1916',
      inversePrimary: '#9C6644'
    }
  },
  {
    id: 'cockpit',
    code: '10',
    name: 'Cockpit HUD',
    subtitle: 'Automotive telemetry · dark',
    scheme: 'dark',
    navStyle: 'docked-grid',
    navItemStyle: 'top-bar',
    headerStyle: 'flat-bordered',
    showNavLabels: false,
    backdrop: 'solid',
    bgSolid: '#000000',
    bgCss: '#000000',
    swatches: ['#000000', '#101513', '#F59E0B', '#10B981'],
    fireflyPalette: [
      [245, 158, 11],
      [16, 185, 129],
      [229, 231, 235],
      [217, 119, 6]
    ],
    fonts: {
      headline: '"Outfit", sans-serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '2px', default: '2px', md: '4px', lg: '4px' },
    surfaces: {
      panelBg: '#101513',
      panelBorder: '1px solid #232A27',
      panelShadow: '0 4px 16px rgba(0, 0, 0, 0.45)',
      panelBlur: '0px',
      subcardBg: '#161D1A',
      subcardBorder: '1px solid #232A27',
      inputBg: '#0B0E0D',
      inputBorder: '1px solid #2D3632',
      inputShadow: 'none',
      navBg: '#101513',
      navBorder: '1px solid #232A27',
      navShadow: 'none',
      btnBg: '#19211E',
      btnBorder: '1px solid rgba(245, 158, 11, 0.35)',
      btnHoverBg: '#222C28'
    },
    colors: {
      primary: '#F59E0B',
      onPrimary: '#1F1300',
      primaryContainer: '#D97706',
      onPrimaryContainer: '#FFFBEB',
      secondary: '#10B981',
      onSecondary: '#022C22',
      secondaryContainer: '#059669',
      onSecondaryContainer: '#ECFDF5',
      tertiary: '#38BDF8',
      onTertiary: '#082F49',
      tertiaryContainer: '#0284C7',
      onTertiaryContainer: '#E0F2FE',
      error: '#EF4444',
      onError: '#FFFFFF',
      errorContainer: '#7F1D1D',
      onErrorContainer: '#FEE2E2',
      success: '#10B981',
      onSuccess: '#022C22',
      warning: '#F59E0B',
      onWarning: '#1F1300',
      background: '#000000',
      onBackground: '#E5E7EB',
      surface: '#000000',
      surfaceDim: '#000000',
      surfaceBright: '#242D29',
      surfaceLowest: '#070908',
      surfaceLow: '#101513',
      surfaceContainer: '#141B18',
      surfaceHigh: '#1B2420',
      surfaceHighest: '#232E29',
      onSurface: '#E5E7EB',
      surfaceVariant: '#232A27',
      onSurfaceVariant: '#9CA3AF',
      outline: '#6B7280',
      outlineVariant: '#232A27',
      inverseSurface: '#E5E7EB',
      inverseOnSurface: '#101513',
      inversePrimary: '#B45309'
    }
  },
  {
    id: 'synth',
    code: '11',
    name: 'TE Synth',
    subtitle: 'Tactile hardware chassis · light',
    scheme: 'light',
    navStyle: 'floating-box',
    navItemStyle: 'tactile-key',
    headerStyle: 'floating-card',
    showNavLabels: false,
    backdrop: 'solid',
    bgSolid: '#E8E6E1',
    bgCss: '#E8E6E1',
    swatches: ['#E8E6E1', '#DCD9D2', '#FF5500', '#1D1D1B'],
    fireflyPalette: [
      [255, 85, 0],
      [28, 28, 26],
      [140, 136, 128],
      [234, 88, 12]
    ],
    fonts: {
      headline: '"IBM Plex Sans", sans-serif',
      body: '"IBM Plex Sans", sans-serif',
      mono: '"IBM Plex Mono", monospace'
    },
    radii: { sm: '6px', default: '8px', md: '12px', lg: '16px' },
    surfaces: {
      panelBg: '#DCD9D2',
      panelBorder: '1px solid #C5C1B8',
      panelShadow: '0 3px 0 #BDBAB2, inset 0 1px 0 rgba(255, 255, 255, 0.75)',
      panelBlur: '0px',
      subcardBg: '#F2F0EC',
      subcardBorder: '1px solid #C5C1B8',
      inputBg: '#F7F6F3',
      inputBorder: '1px solid #B5B1A7',
      inputShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.08)',
      navBg: '#DCD9D2',
      navBorder: '1px solid #C5C1B8',
      navShadow: '0 3px 0 #BDBAB2, inset 0 1px 0 rgba(255, 255, 255, 0.8)',
      btnBg: '#ECEAE4',
      btnBorder: '1px solid #B5B1A7',
      btnHoverBg: '#E2DFD7'
    },
    colors: {
      primary: '#FF5500',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FF5500',
      onPrimaryContainer: '#FFFFFF',
      secondary: '#1D1D1B',
      onSecondary: '#F2F0EC',
      secondaryContainer: '#2C2C28',
      onSecondaryContainer: '#F2F0EC',
      tertiary: '#0284C7',
      onTertiary: '#FFFFFF',
      tertiaryContainer: '#E0F2FE',
      onTertiaryContainer: '#0C4A6E',
      error: '#DC2626',
      onError: '#FFFFFF',
      errorContainer: '#FEE2E2',
      onErrorContainer: '#991B1B',
      success: '#16A34A',
      onSuccess: '#FFFFFF',
      warning: '#D97706',
      onWarning: '#FFFFFF',
      background: '#E8E6E1',
      onBackground: '#1C1C1A',
      surface: '#E8E6E1',
      surfaceDim: '#DCD9D2',
      surfaceBright: '#F5F4F0',
      surfaceLowest: '#F7F6F3',
      surfaceLow: '#EFECE6',
      surfaceContainer: '#DCD9D2',
      surfaceHigh: '#D1CEC6',
      surfaceHighest: '#C5C1B8',
      onSurface: '#1C1C1A',
      surfaceVariant: '#CFCBC2',
      onSurfaceVariant: '#575652',
      outline: '#7A7872',
      outlineVariant: '#C5C1B8',
      inverseSurface: '#1D1D1B',
      inverseOnSurface: '#F2F0EC',
      inversePrimary: '#FF7A33'
    }
  },
  {
    id: 'botanical',
    code: '12',
    name: 'Botanical Sage',
    subtitle: 'Linen & forest · light',
    scheme: 'light',
    navStyle: 'floating-pill',
    navItemStyle: 'circle-fill',
    headerStyle: 'minimal-rule',
    showNavLabels: false,
    backdrop: 'solid',
    bgSolid: '#F3F4EE',
    bgCss: '#F3F4EE',
    swatches: ['#F3F4EE', '#FAFBF7', '#2F4F3E', '#6B8F71'],
    fireflyPalette: [
      [107, 143, 113],
      [47, 79, 62],
      [132, 169, 140],
      [180, 160, 120]
    ],
    fonts: {
      headline: '"Cormorant Garamond", serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '10px', default: '14px', md: '18px', lg: '24px' },
    surfaces: {
      panelBg: '#FAFBF7',
      panelBorder: '1px solid #DCE2D6',
      panelShadow: '0 6px 20px rgba(30, 45, 36, 0.06)',
      panelBlur: '0px',
      subcardBg: '#F1F4EC',
      subcardBorder: '1px solid #DCE2D6',
      inputBg: '#FFFFFF',
      inputBorder: '1px solid #CAD3C2',
      inputShadow: 'none',
      navBg: '#1E2D24',
      navBorder: '1px solid #2F4F3E',
      navShadow: '0 10px 28px rgba(30, 45, 36, 0.25)',
      btnBg: '#E6ECE0',
      btnBorder: '1px solid #C2CEB8',
      btnHoverBg: '#DAE3D2'
    },
    colors: {
      primary: '#2F4F3E',
      onPrimary: '#FAFBF7',
      primaryContainer: '#6B8F71',
      onPrimaryContainer: '#FFFFFF',
      secondary: '#4A7C59',
      onSecondary: '#FFFFFF',
      secondaryContainer: '#DCE7DD',
      onSecondaryContainer: '#1E2D24',
      tertiary: '#8C6D46',
      onTertiary: '#FFFFFF',
      tertiaryContainer: '#F0E6D8',
      onTertiaryContainer: '#3F2E1A',
      error: '#B91C1C',
      onError: '#FFFFFF',
      errorContainer: '#FEE2E2',
      onErrorContainer: '#7F1D1D',
      success: '#2F6F4E',
      onSuccess: '#FFFFFF',
      warning: '#A16207',
      onWarning: '#FFFFFF',
      background: '#F3F4EE',
      onBackground: '#1E2D24',
      surface: '#F3F4EE',
      surfaceDim: '#E7EAE0',
      surfaceBright: '#FAFBF7',
      surfaceLowest: '#FFFFFF',
      surfaceLow: '#F7F8F3',
      surfaceContainer: '#FAFBF7',
      surfaceHigh: '#EAEFE4',
      surfaceHighest: '#DCE2D6',
      onSurface: '#1E2D24',
      surfaceVariant: '#DCE2D6',
      onSurfaceVariant: '#536459',
      outline: '#74857A',
      outlineVariant: '#DCE2D6',
      inverseSurface: '#1E2D24',
      inverseOnSurface: '#F3F4EE',
      inversePrimary: '#84A98C'
    }
  },
  {
    id: 'cyberpunk',
    code: '13',
    name: 'Cyberpunk',
    subtitle: 'Crimson-gold chamfer · dark',
    scheme: 'dark',
    navStyle: 'docked-grid',
    navItemStyle: 'block-fill',
    headerStyle: 'flat-bordered',
    showNavLabels: true,
    backdrop: 'scanlines',
    bgSolid: '#000000',
    bgCss: '#000000',
    swatches: ['#09060A', '#160B14', '#FF1E56', '#FFAC41'],
    fireflyPalette: [
      [255, 30, 86],
      [255, 172, 65],
      [252, 231, 243],
      [244, 63, 94]
    ],
    fonts: {
      headline: '"Rajdhani", sans-serif',
      body: '"Rajdhani", sans-serif',
      mono: '"Share Tech Mono", monospace'
    },
    radii: { sm: '2px', default: '2px', md: '4px', lg: '4px' },
    surfaces: {
      panelBg: '#120911',
      panelBorder: '1px solid rgba(255, 30, 86, 0.45)',
      panelShadow: '0 0 22px rgba(255, 30, 86, 0.14)',
      panelBlur: '0px',
      subcardBg: '#1A0D18',
      subcardBorder: '1px solid rgba(255, 30, 86, 0.28)',
      inputBg: '#09060A',
      inputBorder: '1px solid rgba(255, 30, 86, 0.45)',
      inputShadow: 'none',
      navBg: '#120911',
      navBorder: '2px solid #FF1E56',
      navShadow: 'none',
      btnBg: 'rgba(255, 30, 86, 0.18)',
      btnBorder: '1px solid rgba(255, 30, 86, 0.55)',
      btnHoverBg: 'rgba(255, 30, 86, 0.3)'
    },
    colors: {
      primary: '#FF1E56',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FF1E56',
      onPrimaryContainer: '#FFFFFF',
      secondary: '#FFAC41',
      onSecondary: '#241200',
      secondaryContainer: '#9A5B00',
      onSecondaryContainer: '#FFF3D6',
      tertiary: '#38BDF8',
      onTertiary: '#082F49',
      tertiaryContainer: '#0369A1',
      onTertiaryContainer: '#E0F2FE',
      error: '#FF4D6D',
      onError: '#FFFFFF',
      errorContainer: '#800F2F',
      onErrorContainer: '#FFE5EC',
      success: '#10B981',
      onSuccess: '#022C22',
      warning: '#FFAC41',
      onWarning: '#241200',
      background: '#09060A',
      onBackground: '#FCE7F3',
      surface: '#09060A',
      surfaceDim: '#050306',
      surfaceBright: '#2A1426',
      surfaceLowest: '#050306',
      surfaceLow: '#120911',
      surfaceContainer: '#160B14',
      surfaceHigh: '#21101E',
      surfaceHighest: '#2C1528',
      onSurface: '#FCE7F3',
      surfaceVariant: '#2A1426',
      onSurfaceVariant: '#F9A8D4',
      outline: '#FF1E56',
      outlineVariant: '#5E1938',
      inverseSurface: '#FCE7F3',
      inverseOnSurface: '#120911',
      inversePrimary: '#BE123C'
    }
  },
  {
    id: 'swiss',
    code: '14',
    name: 'Swiss Grid',
    subtitle: 'International stark grid · light',
    scheme: 'light',
    navStyle: 'docked-grid',
    navItemStyle: 'block-fill',
    headerStyle: 'flat-bordered',
    showNavLabels: true,
    backdrop: 'grid',
    bgSolid: '#FFFFFF',
    bgCss: '#FFFFFF',
    swatches: ['#FFFFFF', '#F4F4F5', '#DC2626', '#0A0A0A'],
    fireflyPalette: [
      [220, 38, 38],
      [10, 10, 10],
      [113, 113, 122],
      [239, 68, 68]
    ],
    fonts: {
      headline: '"DM Sans", sans-serif',
      body: '"DM Sans", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '0px', default: '0px', md: '0px', lg: '0px' },
    surfaces: {
      panelBg: '#FFFFFF',
      panelBorder: '2px solid #0A0A0A',
      panelShadow: 'none',
      panelBlur: '0px',
      subcardBg: '#F8F8F8',
      subcardBorder: '1px solid #0A0A0A',
      inputBg: '#FFFFFF',
      inputBorder: '2px solid #0A0A0A',
      inputShadow: 'none',
      navBg: '#FFFFFF',
      navBorder: '2px solid #0A0A0A',
      navShadow: 'none',
      btnBg: '#FFFFFF',
      btnBorder: '2px solid #0A0A0A',
      btnHoverBg: '#F4F4F5'
    },
    colors: {
      primary: '#DC2626',
      onPrimary: '#FFFFFF',
      primaryContainer: '#DC2626',
      onPrimaryContainer: '#FFFFFF',
      secondary: '#0A0A0A',
      onSecondary: '#FFFFFF',
      secondaryContainer: '#E4E4E7',
      onSecondaryContainer: '#0A0A0A',
      tertiary: '#2563EB',
      onTertiary: '#FFFFFF',
      tertiaryContainer: '#DBEAFE',
      onTertiaryContainer: '#1E3A8A',
      error: '#DC2626',
      onError: '#FFFFFF',
      errorContainer: '#FEE2E2',
      onErrorContainer: '#991B1B',
      success: '#16A34A',
      onSuccess: '#FFFFFF',
      warning: '#D97706',
      onWarning: '#FFFFFF',
      background: '#FFFFFF',
      onBackground: '#0A0A0A',
      surface: '#FFFFFF',
      surfaceDim: '#F4F4F5',
      surfaceBright: '#FFFFFF',
      surfaceLowest: '#FFFFFF',
      surfaceLow: '#FAFAFA',
      surfaceContainer: '#F4F4F5',
      surfaceHigh: '#E4E4E7',
      surfaceHighest: '#D4D4D8',
      onSurface: '#0A0A0A',
      surfaceVariant: '#E4E4E7',
      onSurfaceVariant: '#52525B',
      outline: '#0A0A0A',
      outlineVariant: '#0A0A0A',
      inverseSurface: '#0A0A0A',
      inverseOnSurface: '#FFFFFF',
      inversePrimary: '#EF4444'
    }
  },
  {
    id: 'kyoto',
    code: '15',
    name: 'Kyoto Matcha',
    subtitle: 'Sumi charcoal & matcha · dark',
    scheme: 'dark',
    navStyle: 'floating-pill',
    navItemStyle: 'circle-fill',
    headerStyle: 'minimal-rule',
    showNavLabels: false,
    backdrop: 'solid',
    bgSolid: '#141613',
    bgCss: '#141613',
    swatches: ['#141613', '#1B1E1A', '#84A96C', '#EAE6DF'],
    fireflyPalette: [
      [132, 169, 108],
      [212, 163, 115],
      [234, 230, 223],
      [163, 168, 158]
    ],
    fonts: {
      headline: '"Shippori Mincho", serif',
      body: '"Geist", sans-serif',
      mono: '"Geist Mono", monospace'
    },
    radii: { sm: '4px', default: '6px', md: '8px', lg: '10px' },
    surfaces: {
      panelBg: '#1B1E1A',
      panelBorder: '1px solid #2D332B',
      panelShadow: '0 6px 20px rgba(0, 0, 0, 0.35)',
      panelBlur: '0px',
      subcardBg: '#212520',
      subcardBorder: '1px solid #2F352C',
      inputBg: '#121411',
      inputBorder: '1px solid #353C32',
      inputShadow: 'none',
      navBg: '#1B1E1A',
      navBorder: '1px solid #2F352C',
      navShadow: '0 10px 26px rgba(0, 0, 0, 0.45)',
      btnBg: '#252A23',
      btnBorder: '1px solid rgba(132, 169, 108, 0.35)',
      btnHoverBg: '#2F352C'
    },
    colors: {
      primary: '#84A96C',
      onPrimary: '#141613',
      primaryContainer: '#84A96C',
      onPrimaryContainer: '#141613',
      secondary: '#D4A373',
      onSecondary: '#1F160C',
      secondaryContainer: '#6B4E2E',
      onSecondaryContainer: '#F5E6D3',
      tertiary: '#A3B18A',
      onTertiary: '#141613',
      tertiaryContainer: '#3A4A33',
      onTertiaryContainer: '#E9F0E3',
      error: '#F87171',
      onError: '#450A0A',
      errorContainer: '#7F1D1D',
      onErrorContainer: '#FEE2E2',
      success: '#84A96C',
      onSuccess: '#141613',
      warning: '#D4A373',
      onWarning: '#1F160C',
      background: '#141613',
      onBackground: '#EAE6DF',
      surface: '#141613',
      surfaceDim: '#0F110E',
      surfaceBright: '#2C322A',
      surfaceLowest: '#0F110E',
      surfaceLow: '#181B17',
      surfaceContainer: '#1B1E1A',
      surfaceHigh: '#212520',
      surfaceHighest: '#2C322A',
      onSurface: '#EAE6DF',
      surfaceVariant: '#2D332B',
      onSurfaceVariant: '#A3A89E',
      outline: '#6F756B',
      outlineVariant: '#2D332B',
      inverseSurface: '#EAE6DF',
      inverseOnSurface: '#1B1E1A',
      inversePrimary: '#4F6F3D'
    }
  }
];

export const THEME_MAP: Record<ThemeId, ThemeDefinition> = THEMES.reduce(
  (acc, theme) => {
    acc[theme.id] = theme;
    return acc;
  },
  {} as Record<ThemeId, ThemeDefinition>
);

export function normalizeThemeId(value: unknown): ThemeId {
  if (typeof value === 'string' && value in THEME_MAP) {
    return value as ThemeId;
  }
  return DEFAULT_THEME_ID;
}

export function getTheme(themeId: ThemeId | string | undefined): ThemeDefinition {
  return THEME_MAP[normalizeThemeId(themeId)];
}

export function getCachedThemeId(): ThemeId {
  try {
    return normalizeThemeId(window.localStorage.getItem(THEME_CACHE_KEY));
  } catch {
    return DEFAULT_THEME_ID;
  }
}

/**
 * Applies a theme synchronously to `:root` (CSS variables, color-scheme,
 * font families, radii, surface styles, and `<meta name="theme-color">`).
 */
export function applyTheme(themeId: ThemeId): ThemeDefinition {
  const theme = getTheme(themeId);
  const root = document.documentElement;

  root.dataset.theme = theme.id;
  root.dataset.nav = theme.navStyle;
  root.dataset.navItem = theme.navItemStyle;
  root.dataset.header = theme.headerStyle;
  root.dataset.scheme = theme.scheme;
  root.classList.toggle('dark', theme.scheme === 'dark');
  root.style.colorScheme = theme.scheme;

  const s = root.style;
  s.setProperty('--atom-bg', theme.bgCss);
  s.setProperty('--atom-bg-solid', theme.bgSolid);
  s.setProperty('--font-headline', theme.fonts.headline);
  s.setProperty('--font-body', theme.fonts.body);
  s.setProperty('--font-mono', theme.fonts.mono);

  s.setProperty('--atom-radius-sm', theme.radii.sm);
  s.setProperty('--atom-radius-default', theme.radii.default);
  s.setProperty('--atom-radius-md', theme.radii.md);
  s.setProperty('--atom-radius-lg', theme.radii.lg);

  s.setProperty('--atom-panel-bg', theme.surfaces.panelBg);
  s.setProperty('--atom-panel-border', theme.surfaces.panelBorder);
  s.setProperty('--atom-panel-shadow', theme.surfaces.panelShadow);
  s.setProperty('--atom-panel-blur', theme.surfaces.panelBlur);
  s.setProperty('--atom-subcard-bg', theme.surfaces.subcardBg);
  s.setProperty('--atom-subcard-border', theme.surfaces.subcardBorder);
  s.setProperty('--atom-input-bg', theme.surfaces.inputBg);
  s.setProperty('--atom-input-border', theme.surfaces.inputBorder);
  s.setProperty('--atom-input-shadow', theme.surfaces.inputShadow);
  s.setProperty('--atom-nav-bg', theme.surfaces.navBg);
  s.setProperty('--atom-nav-border', theme.surfaces.navBorder);
  s.setProperty('--atom-nav-shadow', theme.surfaces.navShadow);
  s.setProperty('--atom-btn-bg', theme.surfaces.btnBg);
  s.setProperty('--atom-btn-border', theme.surfaces.btnBorder);
  s.setProperty('--atom-btn-hover-bg', theme.surfaces.btnHoverBg);

  const c = theme.colors;
  s.setProperty('--c-primary', hexToRgb(c.primary));
  s.setProperty('--c-on-primary', hexToRgb(c.onPrimary));
  s.setProperty('--c-primary-container', hexToRgb(c.primaryContainer));
  s.setProperty('--c-on-primary-container', hexToRgb(c.onPrimaryContainer));
  s.setProperty('--c-secondary', hexToRgb(c.secondary));
  s.setProperty('--c-on-secondary', hexToRgb(c.onSecondary));
  s.setProperty('--c-secondary-container', hexToRgb(c.secondaryContainer));
  s.setProperty('--c-on-secondary-container', hexToRgb(c.onSecondaryContainer));
  s.setProperty('--c-tertiary', hexToRgb(c.tertiary));
  s.setProperty('--c-on-tertiary', hexToRgb(c.onTertiary));
  s.setProperty('--c-tertiary-container', hexToRgb(c.tertiaryContainer));
  s.setProperty('--c-on-tertiary-container', hexToRgb(c.onTertiaryContainer));
  s.setProperty('--c-error', hexToRgb(c.error));
  s.setProperty('--c-on-error', hexToRgb(c.onError));
  s.setProperty('--c-error-container', hexToRgb(c.errorContainer));
  s.setProperty('--c-on-error-container', hexToRgb(c.onErrorContainer));
  s.setProperty('--c-success', hexToRgb(c.success));
  s.setProperty('--c-on-success', hexToRgb(c.onSuccess));
  s.setProperty('--c-warning', hexToRgb(c.warning));
  s.setProperty('--c-on-warning', hexToRgb(c.onWarning));
  s.setProperty('--c-background', hexToRgb(c.background));
  s.setProperty('--c-on-background', hexToRgb(c.onBackground));
  s.setProperty('--c-surface', hexToRgb(c.surface));
  s.setProperty('--c-surface-dim', hexToRgb(c.surfaceDim));
  s.setProperty('--c-surface-bright', hexToRgb(c.surfaceBright));
  s.setProperty('--c-surface-lowest', hexToRgb(c.surfaceLowest));
  s.setProperty('--c-surface-low', hexToRgb(c.surfaceLow));
  s.setProperty('--c-surface-container', hexToRgb(c.surfaceContainer));
  s.setProperty('--c-surface-high', hexToRgb(c.surfaceHigh));
  s.setProperty('--c-surface-highest', hexToRgb(c.surfaceHighest));
  s.setProperty('--c-on-surface', hexToRgb(c.onSurface));
  s.setProperty('--c-surface-variant', hexToRgb(c.surfaceVariant));
  s.setProperty('--c-on-surface-variant', hexToRgb(c.onSurfaceVariant));
  s.setProperty('--c-outline', hexToRgb(c.outline));
  s.setProperty('--c-outline-variant', hexToRgb(c.outlineVariant));
  s.setProperty('--c-inverse-surface', hexToRgb(c.inverseSurface));
  s.setProperty('--c-inverse-on-surface', hexToRgb(c.inverseOnSurface));
  s.setProperty('--c-inverse-primary', hexToRgb(c.inversePrimary));

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme.bgSolid);
  }

  try {
    window.localStorage.setItem(THEME_CACHE_KEY, theme.id);
  } catch {
    // Non-fatal if storage is restricted.
  }

  if (Capacitor.isNativePlatform()) {
    void SystemBars.setStyle({
      style: theme.scheme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light
    }).catch(() => {
      // Non-fatal if native plugin is unavailable.
    });
  }

  return theme;
}
