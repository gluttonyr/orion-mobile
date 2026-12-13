import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/components/ui/OrionText';
import { ui } from '@/constants/scheme';

/**
 * Direction B, « La vitrine vivante » : le langage commun de tous les écrans de l'app.
 * Grand titre simple, pastilles, étals en cercles (comme des stories), photos en avant,
 * prix en pastille. Le bogolan n'apparaît plus qu'en accents (lisière, bandes).
 */

/** Titre d'écran : grand, en bordeaux, aligné à gauche, avec ses actions à droite. */
export function ScreenTitle({ title, subtitle, right, style }: { title: string; subtitle?: string; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.titleRow, style]}>
      <View style={styles.titleText}>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.titleActions}>{right}</View> : null}
    </View>
  );
}

/** Bouton rond d'en-tête (recherche, panier, retour…), avec pastille de nombre. */
export function RoundButton({ children, onPress, label, badge, dark = false }: { children: ReactNode; onPress?: () => void; label: string; badge?: number; dark?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[styles.round, dark && styles.roundDark]} hitSlop={4}>
      {children}
      {badge ? <View style={styles.badge}><Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text></View> : null}
    </Pressable>
  );
}

/** Rangée de pastilles de filtre, défilant à l'horizontale. */
export function Pills<T extends string>({ items, value, onChange, style }: { items: { key: T; label: string }[]; value: T; onChange: (key: T) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.pills, style]}>
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable key={item.key} onPress={() => onChange(item.key)} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.pill, active && styles.pillActive]}>
            <Text style={[styles.pillText, active && styles.pillTextActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Prix en pastille : bordeaux (par défaut) ou blanche sur une photo. */
export function PricePill({ children, tone = 'burgundy', style }: { children: ReactNode; tone?: 'burgundy' | 'white' | 'gold'; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.price, tone === 'white' && styles.priceWhite, tone === 'gold' && styles.priceGold, style]}>
      <Text style={[styles.priceText, tone === 'white' && styles.priceTextWhite, tone === 'gold' && styles.priceTextGold]} numberOfLines={1}>{children}</Text>
    </View>
  );
}

/** Un étal en cercle : anneau or et bordeaux, photo ou initiale, nom dessous. */
export function StoryRing({ uri, label, initial, badge, onPress, muted = false, icon }: { uri?: string; label: string; initial?: string; badge?: string; onPress?: () => void; muted?: boolean; icon?: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.story}>
      <View style={[styles.storyRing, muted && styles.storyRingMuted]}>
        <View style={styles.storyInner}>
          {uri ? <Image source={{ uri }} style={styles.storyImage} /> : icon ? icon : <Text style={styles.storyInitial}>{(initial || label).slice(0, 1).toUpperCase()}</Text>}
        </View>
        {badge ? <View style={styles.storyBadge}><Text style={styles.storyBadgeText}>{badge}</Text></View> : null}
      </View>
      <Text style={styles.storyLabel} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

/** Carte blanche arrondie, l'unité de base des écrans B. */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
  titleText: { flex: 1 },
  title: { color: ui.brand, fontSize: 30, fontWeight: '800', letterSpacing: -0.8, lineHeight: 34 },
  subtitle: { color: ui.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
  titleActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, alignItems: 'center', justifyContent: 'center' },
  roundDark: { backgroundColor: 'rgba(30, 23, 25, 0.55)', borderColor: 'transparent' },
  badge: { position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  pills: { gap: 8, paddingHorizontal: 20 },
  pill: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface },
  pillActive: { backgroundColor: ui.burgundy, borderColor: ui.burgundy },
  pillText: { color: ui.ink, fontSize: 13, fontWeight: '700' },
  pillTextActive: { color: '#FFFFFF', fontWeight: '800' },
  price: { alignSelf: 'flex-start', backgroundColor: ui.burgundy, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  priceWhite: { backgroundColor: '#FFFFFF' },
  priceGold: { backgroundColor: ui.gold },
  priceText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  priceTextWhite: { color: ui.burgundy },
  priceTextGold: { color: ui.onGold },
  story: { width: 72, alignItems: 'center', gap: 6 },
  storyRing: { width: 68, height: 68, borderRadius: 34, padding: 3, backgroundColor: ui.gold, borderWidth: 2, borderColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  storyRingMuted: { backgroundColor: ui.line, borderColor: ui.line },
  storyInner: { width: '100%', height: '100%', borderRadius: 31, borderWidth: 3, borderColor: ui.canvas, backgroundColor: ui.burgundy, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  storyImage: { width: '100%', height: '100%' },
  storyInitial: { color: ui.gold, fontSize: 22, fontWeight: '800' },
  storyBadge: { position: 'absolute', bottom: -6, alignSelf: 'center', backgroundColor: ui.burgundy, borderRadius: 6, borderWidth: 2, borderColor: ui.canvas, paddingHorizontal: 6, paddingVertical: 1 },
  storyBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  storyLabel: { color: ui.ink, fontSize: 12, fontWeight: '700', maxWidth: 72 },
  panel: { backgroundColor: ui.surface, borderRadius: 20, borderWidth: 1, borderColor: ui.line, padding: 16 },
});
