import { Linking, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bike, KeyRound, LogOut, MonitorSmartphone } from 'lucide-react-native';
import { Palette } from '@/constants/theme';
import { NotificationBell } from '@/components/NotificationBell';
import { Button } from '@/components/ui';
import { Text } from '@/components/ui/OrionText';

const webUrl = (process.env.EXPO_PUBLIC_WEB_URL ?? '').replace(/\/$/, '');

/**
 * Un gestionnaire de livraison gère son service depuis le site Orion : c'est là qu'il choisit son mot de passe
 * à la première connexion, reçoit les commandes, crée ses livreurs et leur attribue les courses.
 */
export function ManagerOnWebScreen({ name, onLogout }: { name?: string; onLogout: () => void }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <View style={styles.top}><View style={styles.badge}><MonitorSmartphone size={30} color={Palette.primary[500]} /></View><NotificationBell /></View>
        <Text style={styles.title}>{name ? `Bonjour ${name},` : 'Bonjour,'}{'\n'}votre espace est sur le site.</Text>
        <Text style={styles.text}>Les gestionnaires de livraison travaillent depuis le site Orion, sur ordinateur ou navigateur.</Text>
        <View style={styles.list}>
          <View style={styles.item}><KeyRound size={18} color={Palette.primary[500]} /><Text style={styles.itemText}>À la première connexion, vous y choisissez votre propre mot de passe.</Text></View>
          <View style={styles.item}><Bike size={18} color={Palette.primary[500]} /><Text style={styles.itemText}>Vous y recevez les commandes, créez vos livreurs et leur attribuez les courses.</Text></View>
        </View>
        {webUrl ? <Button title="Ouvrir le site Orion" icon="open-outline" onPress={() => void Linking.openURL(`${webUrl}/login`)} /> : null}
        <Button title="Se déconnecter" variant="outline" onPress={onLogout} />
        <View style={styles.footer}><LogOut size={14} color={Palette.textSecondary} /><Text style={styles.footerText}>Vos livreurs, eux, utilisent cette application.</Text></View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.background },
  body: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3e1e7' },
  title: { color: Palette.text, fontSize: 26, fontWeight: '700', lineHeight: 32 },
  text: { color: Palette.textSecondary, fontSize: 15, lineHeight: 22 },
  list: { gap: 12, borderRadius: 18, backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border, padding: 16 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  itemText: { flex: 1, color: Palette.text, fontSize: 14, lineHeight: 20 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  footerText: { color: Palette.textSecondary, fontSize: 12 },
});
