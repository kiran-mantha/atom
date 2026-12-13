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
