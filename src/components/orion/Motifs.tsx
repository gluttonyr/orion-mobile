import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType, type LayoutChangeEvent, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { ui } from '@/constants/scheme';
import { Text } from '@/components/ui/OrionText';

/**
 * Signature visuelle d'Orion, la même que sur le site web :
 * bogolan (tissu de boue malien) en fond, lisière de pagne, étiquette de prix or, trait or sous les titres.
 * Les motifs sont des tuiles PNG posées côte à côte : la répétition d'image en fond n'est pas
 * fiable sur toutes les plateformes (le web n'en affiche qu'une), le pavage, si.
 */
const tiles = {
  clair: require('../../../assets/images/motifs/bogolan-clair.png'),
  bordeaux: require('../../../assets/images/motifs/bogolan-bordeaux.png'),
  couleur: require('../../../assets/images/motifs/bogolan-couleur.png'),
};
const pagneTile = require('../../../assets/images/motifs/pagne.png');

type BogolanTone = keyof typeof tiles;

/** Pave une zone avec une tuile de taille fixe (en points). */
function Tiled({ source, tileWidth, tileHeight, style }: { source: ImageSourcePropType; tileWidth: number; tileHeight: number; style?: StyleProp<ViewStyle> }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (Math.round(width) !== size.width || Math.round(height) !== size.height) setSize({ width: Math.round(width), height: Math.round(height) });
  };
  const cols = size.width ? Math.ceil(size.width / tileWidth) : 0;
  const rows = size.height ? Math.ceil(size.height / tileHeight) : 0;
  return (
    <View pointerEvents="none" style={[styles.tiled, style]} onLayout={onLayout}>
      {Array.from({ length: rows * cols }, (_, index) => (
        <Image key={index} source={source} style={{ position: 'absolute', left: (index % cols) * tileWidth, top: Math.floor(index / cols) * tileHeight, width: tileWidth, height: tileHeight }} />
      ))}
    </View>
  );
}

/**
 * Carte de marque (direction B, « La vitrine vivante ») : bordeaux plein, coins de 24,
 * et seulement une lisière de bogolan coloré en haut. Le tissage plein écran faisait « site web ».
 * `tone="bordeaux"` donne la variante or ; `edge={false}` retire la lisière.
 */
export function Woven({ tone = 'clair', children, style, edge = true }: { tone?: Exclude<BogolanTone, 'couleur'>; children?: ReactNode; style?: StyleProp<ViewStyle>; edge?: boolean }) {
  const background = tone === 'clair' ? ui.burgundy : ui.gold;
  return (
    <View style={[styles.woven, { backgroundColor: background }, style, edge && styles.wovenWithEdge]}>
      {edge ? <Tiled source={tiles.couleur} tileWidth={96} tileHeight={96} style={styles.wovenEdge} /> : null}
      {children}
    </View>
  );
}

/** Bande de motif coloré pour animer un fond rosé, à poser derrière du contenu opaque. */
export function BogolanBand({ style }: { style?: StyleProp<ViewStyle> }) {
  return <Tiled source={tiles.couleur} tileWidth={160} tileHeight={160} style={[styles.band, style]} />;
}

/**
 * Bande de bogolan coloré d'épaisseur fixe, horizontale ou verticale (tuiles tournées d'un quart de tour).
 * `length` est requis à la verticale : la bande est construite à plat puis pivotée.
 */
export function BogolanStrip({ thickness, vertical = false, length = 0, style }: { thickness: number; vertical?: boolean; length?: number; style?: StyleProp<ViewStyle> }) {
  if (!vertical) return <View style={[{ height: thickness, overflow: 'hidden' }, style]}><Tiled source={tiles.couleur} tileWidth={thickness} tileHeight={thickness} style={StyleSheet.absoluteFill} /></View>;
  return (
    <View style={[{ width: thickness, height: length, overflow: 'hidden' }, style]}>
      <View style={{ position: 'absolute', width: length, height: thickness, left: (thickness - length) / 2, top: (length - thickness) / 2, transform: [{ rotate: '90deg' }] }}>
        <Tiled source={tiles.couleur} tileWidth={thickness} tileHeight={thickness} style={StyleSheet.absoluteFill} />
      </View>
    </View>
  );
}

/** Lisière de pagne : bandes tissées bordeaux, or, noir et blanc. */
export function PagneStrip({ style, height = 8 }: { style?: StyleProp<ViewStyle>; height?: number }) {
  // La tuile fait 106 × 10 : on garde ses proportions à la hauteur demandée.
  return <Tiled source={pagneTile} tileWidth={Math.round(106 * (height / 10))} tileHeight={height} style={[{ height, width: '100%' }, style]} />;
}

/** Prix en pastille (direction B) : or, arrondi, droit. Garde son ancien nom pour tous les écrans. */
export function MarketTag({ children, size = 'md', style, textStyle }: { children: ReactNode; holeColor?: string; size?: 'sm' | 'md' | 'lg'; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle> }) {
  const font = size === 'sm' ? 12 : size === 'lg' ? 16 : 13;
  return (
    <View style={[styles.tag, size === 'lg' && styles.tagLarge, style]}>
      <Text style={[styles.tagText, { fontSize: font }, textStyle]} numberOfLines={1}>{children}</Text>
    </View>
  );
}

/** Ancien trait or sous les titres : retiré dans la direction B, gardé pour la compatibilité. */
export function GoldBar(_: { style?: StyleProp<ViewStyle> }) {
  return null;
}

const styles = StyleSheet.create({
  woven: { overflow: 'hidden', borderRadius: 24 },
  wovenWithEdge: { paddingTop: 30 },
  wovenEdge: { position: 'absolute', left: 0, right: 0, top: 0, height: 12 },
  tiled: { overflow: 'hidden' },
  edge: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  band: { position: 'absolute', left: 0, right: 0, height: 180 },
  tag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', backgroundColor: ui.gold, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  tagLarge: { paddingHorizontal: 16, paddingVertical: 8 },
  tagText: { color: ui.onGold, fontWeight: '800' },
});
