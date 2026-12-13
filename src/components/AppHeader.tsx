import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ui } from '@/constants/scheme';
import { useAuth } from '@/features/auth/hooks';
import { useCart } from '@/store/cart-store';
import { Avatar } from '@/components/ui/Avatar';
import { Text } from '@/components/ui/OrionText';

type AppHeaderProps =
  | { variant: 'public'; showBack?: boolean }
  | { variant: 'authenticated'; title?: string; onNotification?: () => void }
  | {
      variant: 'back';
      title: string;
      subtitle?: string;
      onBack?: () => void;
      rightIcon?: keyof typeof Ionicons.glyphMap;
      onRight?: () => void;
    };

/**
 * En-tête unique de l'app, direction B (« La vitrine vivante ») : posé sur le fond rosé, sans ombre,
 * boutons ronds blancs, et un grand titre bordeaux aligné à gauche comme dans une app native.
 */
export function AppHeader(props: AppHeaderProps) {
  const router = useRouter();

  if (props.variant === 'back') {
    const { title, subtitle, onBack, rightIcon, onRight } = props;
    return (
      <View style={styles.container}>
        <View style={styles.bar}>
          <TouchableOpacity style={styles.roundBtn} onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} hitSlop={6} accessibilityRole="button" accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={20} color={ui.ink} />
          </TouchableOpacity>
          {rightIcon && onRight ? (
            <TouchableOpacity style={styles.roundBtn} onPress={onRight} hitSlop={6} accessibilityRole="button">
              <Ionicons name={rightIcon} size={20} color={ui.ink} />
            </TouchableOpacity>
          ) : null}
        </View>
        {title ? <Text style={styles.title} numberOfLines={2} accessibilityRole="header">{title}</Text> : null}
        {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
    );
  }

  if (props.variant === 'authenticated') {
    const { title, onNotification } = props;
    const { user } = useAuth();
    const initials = (`${(user?.prenom ?? '')[0] ?? ''}${(user?.nom ?? '')[0] ?? ''}`.toUpperCase() || 'U');
    return (
      <View style={styles.container}>
        <View style={styles.bar}>
          <View style={styles.barStart}>
            {router.canGoBack() ? (
              <TouchableOpacity style={styles.roundBtn} onPress={() => router.back()} hitSlop={6} accessibilityRole="button" accessibilityLabel="Retour">
                <Ionicons name="arrow-back" size={20} color={ui.ink} />
              </TouchableOpacity>
            ) : <Text style={styles.wordmark}>Orion</Text>}
          </View>
          <View style={styles.actions}>
            {onNotification ? (
              <TouchableOpacity style={styles.roundBtn} onPress={onNotification} hitSlop={6} accessibilityRole="button" accessibilityLabel="Notifications">
                <Ionicons name="notifications-outline" size={20} color={ui.ink} />
              </TouchableOpacity>
            ) : null}
            <Avatar initials={initials} size={44} ring />
          </View>
        </View>
        {title ? <Text style={styles.title} numberOfLines={2} accessibilityRole="header">{title}</Text> : null}
      </View>
    );
  }

  // Flèche retour automatique dès qu'il y a une page précédente (pages ouvertes depuis l'accueil).
  const showBack = props.showBack ?? router.canGoBack();
  const { isAuthenticated, user } = useAuth();
  const { getTotalItems } = useCart();
  const initials = (`${(user?.prenom ?? '')[0] ?? ''}${(user?.nom ?? '')[0] ?? ''}`.toUpperCase() || 'U');
  const cartCount = getTotalItems();

  return (
    <View style={styles.container}>
      <View style={styles.bar}>
        <View style={styles.barStart}>
          {showBack ? (
            <TouchableOpacity style={styles.roundBtn} onPress={() => router.back()} hitSlop={6} accessibilityRole="button" accessibilityLabel="Retour">
              <Ionicons name="arrow-back" size={20} color={ui.ink} />
            </TouchableOpacity>
          ) : null}
          <Text style={styles.wordmark}>Orion</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.roundBtn} onPress={() => router.push('/cart')} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Panier, ${cartCount} article${cartCount > 1 ? 's' : ''}`}>
            <Ionicons name="bag-outline" size={20} color={ui.ink} />
            {cartCount > 0 ? (
              <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{cartCount > 9 ? '9+' : cartCount}</Text></View>
            ) : null}
          </TouchableOpacity>
          {isAuthenticated ? (
            <TouchableOpacity onPress={() => router.push('/account')} hitSlop={6} accessibilityRole="button" accessibilityLabel="Mon compte">
              <Avatar initials={initials} size={44} ring />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/login')} accessibilityRole="button">
              <Text style={styles.loginText}>Connexion</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: ui.canvas, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 44 },
  barStart: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  wordmark: { color: ui.brand, fontSize: 28, fontWeight: '800', letterSpacing: -1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roundBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, alignItems: 'center', justifyContent: 'center' },
  loginBtn: { height: 44, justifyContent: 'center', backgroundColor: ui.burgundy, paddingHorizontal: 18, borderRadius: 22 },
  loginText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  cartBadge: { position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  cartBadgeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  title: { color: ui.brand, fontSize: 28, fontWeight: '800', letterSpacing: -0.7, lineHeight: 32, marginTop: 14 },
  subtitle: { color: ui.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
});
