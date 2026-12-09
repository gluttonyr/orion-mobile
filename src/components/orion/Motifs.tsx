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

/** Surface tissée : bordeaux + bogolan clair (défaut), ou or + bogolan bordeaux. */
export function Woven({ tone = 'clair', children, style, edge = true }: { tone?: Exclude<BogolanTone, 'couleur'>; children?: ReactNode; style?: StyleProp<ViewStyle>; edge?: boolean }) {
  const background = tone === 'clair' ? ui.burgundy : ui.gold;
  return (
    <View style={[styles.woven, { backgroundColor: background }, style]}>
      <Tiled source={tiles[tone]} tileWidth={160} tileHeight={160} style={StyleSheet.absoluteFill} />
      {children}
      {edge ? <PagneStrip style={styles.edge} /> : null}
    </View>
  );
}

/** Bande de motif coloré pour animer un fond rosé, à poser derrière du contenu opaque. */
export function BogolanBand({ style }: { style?: StyleProp<ViewStyle> }) {
  return <Tiled source={tiles.couleur} tileWidth={160} tileHeight={160} style={[styles.band, style]} />;
}

/** Lisière de pagne : bandes tissées bordeaux, or, noir et blanc. */
export function PagneStrip({ style, height = 8 }: { style?: StyleProp<ViewStyle>; height?: number }) {
  // La tuile fait 106 × 10 : on garde ses proportions à la hauteur demandée.
  return <Tiled source={pagneTile} tileWidth={Math.round(106 * (height / 10))} tileHeight={height} style={[{ height, width: '100%' }, style]} />;
}

/** Étiquette de prix du marché : carton or, œillet, légèrement penchée. */
export function MarketTag({ children, holeColor = ui.surface, size = 'md', style, textStyle }: { children: ReactNode; holeColor?: string; size?: 'sm' | 'md' | 'lg'; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle> }) {
  const font = size === 'sm' ? 11 : size === 'lg' ? 17 : 13;
  return (
    <View style={[styles.tag, size === 'lg' && styles.tagLarge, style]}>
      <View style={[styles.tagHole, { backgroundColor: holeColor }]} />
      <Text style={[styles.tagText, { fontSize: font }, textStyle]} numberOfLines={1}>{children}</Text>
    </View>
  );
}

/** Trait or sous un grand titre. */
export function GoldBar({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.goldBar, style]} />;
}

const styles = StyleSheet.create({
  woven: { overflow: 'hidden' },
  tiled: { overflow: 'hidden' },
  edge: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  band: { position: 'absolute', left: 0, right: 0, height: 180 },
  tag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', backgroundColor: ui.gold, borderRadius: 4, paddingLeft: 17, paddingRight: 9, paddingVertical: 4, transform: [{ rotate: '-3deg' }] },
  tagLarge: { paddingLeft: 22, paddingRight: 14, paddingVertical: 7 },
  tagHole: { position: 'absolute', left: 6, width: 6, height: 6, borderRadius: 3 },
  tagText: { color: ui.onGold, fontWeight: '800' },
  goldBar: { width: 56, height: 5, borderRadius: 999, backgroundColor: ui.gold, marginTop: 14 },
});
