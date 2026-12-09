import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/OrionText';
import { ui } from '@/constants/scheme';
import { BogolanBand, GoldBar } from '@/components/orion/Motifs';

/** Page introuvable : fond rosé, bandes de bogolan coloré, comme la page 404 du site. */
export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Page introuvable' }} />
      <View style={styles.container}>
        <BogolanBand style={styles.bandTop} />
        <BogolanBand style={styles.bandBottom} />
        <Text style={styles.code}>404</Text>
        <Text style={styles.title}>Page introuvable</Text>
        <GoldBar style={styles.bar} />
        <Text style={styles.copy}>Cette page n’existe pas ou a été déplacée.</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Retour à l’accueil</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: ui.canvas, overflow: 'hidden' },
  bandTop: { top: 0, height: 150, opacity: 0.6 },
  bandBottom: { top: undefined, bottom: 0, height: 150, opacity: 0.6 },
  code: { color: ui.burgundy, fontSize: 72, fontWeight: '800', letterSpacing: -2 },
  title: { color: ui.ink, fontSize: 24, fontWeight: '800' },
  bar: { alignSelf: 'center' },
  copy: { color: ui.muted, fontSize: 15, textAlign: 'center', marginTop: 14 },
  link: { marginTop: 22, borderRadius: 999, backgroundColor: ui.burgundy, paddingHorizontal: 22, paddingVertical: 13 },
  linkText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
