import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { ui } from '@/constants/scheme';
import { Text } from '@/components/ui/OrionText';

type AuthHeaderProps = {
  /** Conservé pour les écrans existants ; l'en-tête n'affiche plus d'étiquette en capitales. */
  eyebrow?: string;
  title: string;
  subtitle: string;
};

/**
 * En-tête des écrans de compte, direction B : retour rond, marque compacte,
 * grand titre sur le fond rosé (comme la feuille de connexion).
 */
export function AuthHeader({ title, subtitle }: AuthHeaderProps) {
  const router = useRouter();
  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        <Pressable style={styles.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} accessibilityRole="button" accessibilityLabel="Retour" hitSlop={6}>
          <ArrowLeft size={20} color={ui.ink} />
        </Pressable>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>ORO</Text></View>
          <Text style={styles.brand}>ORION</Text>
        </View>
      </View>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 4, paddingBottom: 30 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, alignItems: 'center', justifyContent: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 34, height: 34, borderRadius: 11, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: ui.gold, fontSize: 11, fontWeight: '800' },
  brand: { color: ui.brand, fontSize: 15, fontWeight: '800', letterSpacing: 2 },
  title: { color: ui.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.6, lineHeight: 34, marginTop: 26 },
  subtitle: { color: ui.muted, fontSize: 15, lineHeight: 21, marginTop: 8 },
});
