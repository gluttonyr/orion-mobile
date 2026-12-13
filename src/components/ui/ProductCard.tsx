import { type ReactNode } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ui } from '@/constants/scheme';
import { AnimatedPressable } from './AnimatedPressable';
import { Chip, type ChipTone } from './Chip';
import { Text } from '@/components/ui/OrionText';
import { PricePill } from '@/components/orion/Vitrine';
import { formatCurrency } from '@/lib/format';

interface ProductCardProps {
  imageUri: string;
  title: string;
  category?: string;
  price: number;
  originalPrice?: number | null;
  badge?: { label: string; tone?: ChipTone };
  onPress?: () => void;
  onAddToCart?: () => void;
  addToCartDone?: boolean;
  /** Custom footer, overrides the default price + add-to-cart row (used by seller listings). */
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ProductCard({
  imageUri,
  title,
  category,
  price,
  originalPrice,
  badge,
  onPress,
  onAddToCart,
  addToCartDone,
  footer,
  style,
}: ProductCardProps) {
  const onSale = originalPrice != null && originalPrice > price;
  // Direction B : la photo d'abord, le prix en pastille blanche dessus, le « + » or à portée de pouce.
  return (
    <AnimatedPressable onPress={onPress} scaleTo={0.98} style={[styles.card, style]}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
        {badge ? <Chip label={badge.label} tone={badge.tone ?? 'primary'} size="sm" style={styles.badge} /> : onSale ? <View style={styles.saleBadge}><Text style={styles.saleText}>Promo</Text></View> : null}
        {footer ? null : <PricePill tone="white" style={styles.price}>{formatCurrency(price)}</PricePill>}
      </View>

      <View style={styles.info}>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {onSale && !footer ? <Text style={styles.category} numberOfLines={1}>Au lieu de {formatCurrency(originalPrice!)}</Text> : category ? <Text style={styles.category} numberOfLines={1}>{category}</Text> : null}
        </View>
        {!footer && onAddToCart ? (
          <AnimatedPressable onPress={onAddToCart} scaleTo={0.9} style={styles.addBtn} accessibilityRole="button" accessibilityLabel={`Ajouter ${title} au panier`}>
            <Ionicons name={addToCartDone ? 'checkmark' : 'add'} size={22} color={ui.onGold} />
          </AnimatedPressable>
        ) : null}
      </View>
      {footer}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {},
  imageWrap: { borderRadius: 20, overflow: 'hidden', backgroundColor: ui.soft },
  image: { width: '100%', aspectRatio: 0.92 },
  badge: { position: 'absolute', top: 10, left: 10 },
  saleBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: ui.burgundy, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  saleText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  price: { position: 'absolute', left: 10, bottom: 10 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 },
  texts: { flex: 1 },
  title: { fontSize: 14, fontWeight: '800', color: ui.ink },
  category: { fontSize: 12, color: ui.muted, marginTop: 1 },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: ui.gold, alignItems: 'center', justifyContent: 'center' },
});
