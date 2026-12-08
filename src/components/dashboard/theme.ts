import { pick } from '@/constants/scheme';

/** Couleurs du tableau de bord ; variantes sombres choisies au démarrage (voir constants/scheme.ts). */
export const colors = {
  ink: pick('#1E1719', '#F4EEE9'),
  muted: pick('#6B5A60', '#B3A8A1'),
  soft: pick('#FAF0F3', '#262126'),
  line: pick('#ECDDE2', '#352E32'),
  burgundy: pick('#8A1538', '#D1416B'),
  burgundyDark: pick('#5E0D26', '#A82B52'),
  burgundySoft: pick('#F3E1E7', '#3A1622'),
  green: pick('#147A57', '#4FBF8A'),
  greenSoft: pick('#E6F4EF', '#16291F'),
  gold: pick('#E8A93A', '#E0A84B'),
  goldSoft: pick('#FCEFD6', '#2E2414'),
  navy: '#07121E',
  error: pick('#D93458', '#EF5D68'),
  /** Blanc littéral : texte et icônes sur fond bordeaux. */
  white: '#FFFFFF',
  /** Fond des cartes et feuilles. */
  surface: pick('#FFFFFF', '#1E1B1F'),
  overlay: pick('rgba(7,18,30,0.45)', 'rgba(0,0,0,0.6)'),
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
};
