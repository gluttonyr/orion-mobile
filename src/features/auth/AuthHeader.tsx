import { OrionLogo } from '@/components/OrionLogo';
import { GoldBar, Woven } from '@/components/orion/Motifs';
import { ShieldCheck, Truck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/OrionText';

type AuthHeaderProps = {
  /** Conservé pour les écrans existants ; le bandeau n'affiche plus d'étiquette en capitales. */
  eyebrow?: string;
  title: string;
  subtitle: string;
};

/** Bandeau des écrans de connexion : bordeaux tissé de bogolan, trait or, lisière de pagne (comme le site). */
export function AuthHeader({ title, subtitle }: AuthHeaderProps) {
  return (
    <Woven style={styles.hero}>
      <View style={styles.brandRow}>
        <OrionLogo size={38} />
        <View>
          <Text style={styles.brand}>ORION</Text>
          <Text style={styles.brandCaption}>Commerce · Opportunités</Text>
        </View>
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <GoldBar />
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <View style={styles.trust}>
        <View style={styles.trustItem}><ShieldCheck size={14} color="#E8A93A" /><Text style={styles.trustText}>Argent protégé</Text></View>
        <View style={styles.trustItem}><Truck size={15} color="#E8A93A" /><Text style={styles.trustText}>Remise par code QR</Text></View>
      </View>
    </Woven>
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 250, borderRadius: 24, paddingHorizontal: 22, paddingTop: 22, paddingBottom: 34 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { color: '#FFFFFF', fontSize: 18, fontWeight: '900', letterSpacing: 2.2, lineHeight: 20 },
  brandCaption: { color: '#E8A93A', fontSize: 11, fontWeight: '700', marginTop: 2 },
  copy: { marginTop: 26 },
  title: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', letterSpacing: -0.8, lineHeight: 33 },
  subtitle: { color: '#F6DFE6', fontSize: 14, lineHeight: 20, marginTop: 14 },
  trust: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 18 },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trustText: { color: '#F6DFE6', fontSize: 12, fontWeight: '700' },
});
