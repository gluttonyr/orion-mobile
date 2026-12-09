import { Appearance } from 'react-native';

/**
 * Mode de couleur figé au démarrage de l'app.
 *
 * Les styles React Native (StyleSheet.create) sont calculés une seule fois, au chargement des fichiers.
 * Pour que TOUS les écrans passent en sombre, les palettes sont donc choisies ici, au démarrage,
 * et un changement de thème recharge l'app (voir store/theme-mode.tsx).
 * Appearance reflète le thème forcé par l'app (Appearance.setColorScheme) ou, à défaut, celui du téléphone.
 */
export const isDark = Appearance.getColorScheme() === 'dark';

/** Choisit la valeur claire ou sombre selon le mode du démarrage. */
export const pick = <T,>(light: T, dark: T): T => (isDark ? dark : light);

/** Couleurs d'interface partagées pour les styles écrits directement dans les écrans. */
export const ui = {
  /** Fond des cartes, feuilles et champs (blanc en clair). */
  surface: pick('#FFFFFF', '#1E1B1F'),
  /** Variante crème des surfaces (formulaires d'authentification, champs). */
  surfaceWarm: pick('#FFFFFF', '#1E1B1F'),
  field: pick('#FFFFFF', '#262126'),
  /** Fond général des pages. */
  canvas: pick('#FAF0F3', '#141215'),
  soft: pick('#F3E1E7', '#262126'),
  /** Texte principal, secondaire et discret. */
  ink: pick('#1E1719', '#F4EEE9'),
  muted: pick('#6B5A60', '#B3A8A1'),
  /** Bordures et séparateurs. */
  line: pick('#ECDDE2', '#352E32'),
  /** Bordeaux lisible : couleur de marque en clair, version éclaircie en sombre (texte et boutons). */
  brand: pick('#8A1538', '#D1416B'),
  brandDark: pick('#5E0D26', '#A82B52'),
  brandSoft: pick('#F3E1E7', '#3A1622'),
  /** Texte posé sur un fond de marque (toujours clair). */
  onBrand: '#FFFFFF',
  /** Or Orion : seconde couleur de la marque (étiquettes de prix, boutons sur bordeaux). */
  gold: '#E8A93A',
  goldDeep: '#C98A1C',
  goldSoft: pick('#FCEFD6', '#2E2414'),
  /** Texte posé sur l'or. */
  onGold: '#3A0817',
  /** Bordeaux fixe des bandeaux tissés (identique en clair et en sombre). */
  burgundy: '#8A1538',
  burgundyDeep: '#5E0D26',
};
