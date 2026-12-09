/**
 * Design System — Projet Orion (mobile)
 *
 * Single source of truth for color, typography, spacing, radius and
 * shadow tokens. Every screen/component should consume these instead of
 * hardcoding hex values or ad hoc StyleSheet numbers.
 */

import '@/global.css';

import { Platform } from 'react-native';
import { pick } from './scheme';

// ---------------------------------------------------------------------------
// Color
// ---------------------------------------------------------------------------

/** Bordeaux Orion — couleur du logo, dominante (même valeur que le site web : #8A1538). */
const primaryLight = {
  50: '#FAF0F3',
  100: '#F3E1E7',
  200: '#E9C3D0',
  300: '#D98AA0',
  400: '#B4466A',
  500: '#8A1538',
  600: '#7A1230',
  700: '#68102D',
  800: '#5E0D26',
  900: '#3A0817',
} as const;

/** Or Orion — seconde couleur de la marque (étiquettes de prix, boutons sur bordeaux). */
const secondaryLight = {
  50: '#FDF6E8',
  100: '#FCEFD6',
  200: '#F7DCA6',
  300: '#F1C978',
  400: '#EDB758',
  500: '#E8A93A',
  600: '#C98A1C',
  700: '#9C6A12',
  800: '#6E4A0D',
  900: '#3A2706',
} as const;

/** Fonds rosés (blanc teinté du bordeaux) et gris chauds pour les textes. */
const neutralLight = {
  0: '#FFFFFF',
  50: '#FAF0F3',
  100: '#F3E1E7',
  200: '#ECDDE2',
  300: '#D9D0C6',
  400: '#B5AAA0',
  500: '#8F857E',
  600: '#6B615C',
  700: '#4B4140',
  800: '#302528',
  900: '#1E1719',
} as const;

const semanticLight = {
  success: { base: '#2F7D4A', bg: '#E8F3EC', text: '#22603A' },
  warning: { base: '#E8A93A', bg: '#FBF1DE', text: '#96732E' },
  danger: { base: '#C2343F', bg: '#FBE9EA', text: '#A23B42' },
  info: { base: '#8A6D5B', bg: '#F4EDE7', text: '#6B5244' },
} as const;

// --- Variantes sombres -------------------------------------------------------
// Bordeaux éclairci pour rester lisible sur fond sombre (texte et boutons avec texte blanc).
const primaryDark = {
  50: '#2C1219', 100: '#3A1622', 200: '#5A2236', 300: '#8A3352', 400: '#B23A60',
  500: '#D1416B', 600: '#E0587F', 700: '#EB7E9C', 800: '#F3AFC2', 900: '#FADDE6',
} as const;
const secondaryDark = {
  50: '#2A2316', 100: '#3A301C', 200: '#5A4A28', 300: '#7E6835', 400: '#A88A4A',
  500: '#D9AE63', 600: '#E3C07F', 700: '#EDD2A0', 800: '#F5E4C3', 900: '#FBF3E3',
} as const;
// Échelle de gris inversée : 0 = surface, 50 = fond de page, 900 = texte principal.
const neutralDark = {
  0: '#1E1B1F', 50: '#141215', 100: '#262126', 200: '#352E32', 300: '#4A4146',
  400: '#6E6469', 500: '#9C918B', 600: '#C9BFB8', 700: '#DDD5CF', 800: '#ECE6E1', 900: '#F7F2EE',
} as const;
const semanticDark = {
  success: { base: '#4FBF8A', bg: '#16291F', text: '#7FD8AC' },
  warning: { base: '#E0A84B', bg: '#2E2414', text: '#F0C47A' },
  danger: { base: '#EF5D68', bg: '#341A1D', text: '#F7929A' },
  info: { base: '#C2A38F', bg: '#2A221E', text: '#DCC3B2' },
} as const;

const primary = pick<Record<keyof typeof primaryLight, string>>(primaryLight, primaryDark);
const secondary = pick<Record<keyof typeof secondaryLight, string>>(secondaryLight, secondaryDark);
const neutral = pick<Record<keyof typeof neutralLight, string>>(neutralLight, neutralDark);
const semantic = pick<{ [K in keyof typeof semanticLight]: { base: string; bg: string; text: string } }>(semanticLight, semanticDark);

export const Palette = {
  primary,
  secondary,
  neutral,
  ...semantic,
  background: neutral[50],
  surface: neutral[0],
  border: neutral[200],
  text: neutral[900],
  textSecondary: neutral[600],
  textMuted: neutral[500],
  /** Bandeaux de marque : couleurs fixes, identiques en clair et en sombre. */
  brandGradient: ['#8A1538', '#5E0D26'] as [string, string],
  brandGradientDeep: ['#5E0D26', '#3A0817'] as [string, string],
  /** Texte secondaire posé sur un bandeau de marque. */
  onPrimaryMuted: 'rgba(255, 245, 232, 0.82)',
  /** Texte et icônes posés sur un fond de marque (boutons bordeaux) : toujours blanc. */
  onPrimary: '#FFFFFF',
  overlay: pick('rgba(40, 16, 24, 0.55)', 'rgba(0, 0, 0, 0.6)'),
} as const;

/** @deprecated kept only so `use-theme.ts` keeps compiling; use `Palette` directly. */
export const Colors = {
  light: {
    text: Palette.text,
    background: Palette.background,
    backgroundElement: Palette.neutral[100],
    backgroundSelected: Palette.neutral[200],
    textSecondary: Palette.textSecondary,
  },
  dark: {
    text: Palette.text,
    background: Palette.background,
    backgroundElement: Palette.neutral[100],
    backgroundSelected: Palette.neutral[200],
    textSecondary: Palette.textSecondary,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

// ---------------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------------

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

type TextStyleToken = {
  fontSize: number;
  fontWeight: '400' | '500' | '600' | '700' | '800' | '900';
  lineHeight: number;
  letterSpacing?: number;
};

export const Typography: Record<string, TextStyleToken> = {
  display: { fontSize: 32, fontWeight: '800', lineHeight: 38 },
  h1: { fontSize: 26, fontWeight: '700', lineHeight: 32 },
  h2: { fontSize: 22, fontWeight: '700', lineHeight: 28 },
  h3: { fontSize: 18, fontWeight: '600', lineHeight: 24 },
  subtitle: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  body: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
  bodySmall: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  caption: { fontSize: 12, fontWeight: '500', lineHeight: 16 },
  label: { fontSize: 11, fontWeight: '700', lineHeight: 14, letterSpacing: 0.6 },
};

// ---------------------------------------------------------------------------
// Spacing — 8px grid
// ---------------------------------------------------------------------------

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
  seven: 32,
  eight: 40,
  nine: 48,
  ten: 64,
} as const;

// ---------------------------------------------------------------------------
// Radius
// ---------------------------------------------------------------------------

export const Radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

// ---------------------------------------------------------------------------
// Shadows
// ---------------------------------------------------------------------------

export const Shadows = {
  sm: {
    shadowColor: '#3A0818',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#3A0818',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  lg: {
    shadowColor: '#3A0818',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 10,
  },
} as const;

/** Clearance to reserve at the bottom of scrollable tab screens so content isn't hidden by the floating tab bar. */
export const BottomTabInset = 110;
export const MaxContentWidth = 800;
