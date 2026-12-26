import {
  Briefcase,
  ChevronRight,
  Package,
  Plus,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import { type DashboardScreen } from '../shared';
import { SectionHeader } from '../ui';
import { useAuth } from '@/features/auth/hooks';
import { useProducts } from '@/features/products/hooks';
import { mission } from '@/service/mission.service';
import type { Mission } from '@/model/model';
import { toDesignOpportunity, toDesignProduct } from '@/features/redesign/mappers';
import { useStore } from '@/features/seller/boutique-context';
import { useState, useEffect } from 'react';
import { useThemeMode } from '@/store/theme-mode';
import { ui } from '@/constants/scheme';
import { MyOngoingDeliveries } from '@/components/dashboard/screens/client';
import { Woven } from '@/components/orion/Motifs';
import { Text } from '@/components/ui/OrionText';

export function DashboardHome({ onNavigate }: { onNavigate: (s: DashboardScreen) => void }) {
  const { mode } = useThemeMode();
  const dark = mode === 'dark';
  const { user } = useAuth();
  const { stores, activeStore } = useStore();
  const { products: backendProducts, loading: productsLoading } = useProducts();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [missionsLoading, setMissionsLoading] = useState(true);
  useEffect(() => { mission.getMine().then(setMissions).catch(() => setMissions([])).finally(() => setMissionsLoading(false)); }, []);
  const firstName = user?.prenom || user?.nom || 'Commerçant';
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toLocaleUpperCase('fr-FR');
  const displayProducts = backendProducts.map(toDesignProduct);
  const displayOpportunities = missions.map(toDesignOpportunity);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.eyebrow, dark && darkStyles.muted]}>{today}</Text>
          <Text style={[styles.title, dark && darkStyles.text]}>Bonjour, {firstName}</Text>
          <Text style={[styles.subtitle, dark && darkStyles.muted]}>{activeStore ? `Voici l'activité de ${activeStore.nom} aujourd'hui.` : 'Ajoutez une boutique pour commencer à vendre.'}</Text>
        </View>
        <Pressable style={styles.createBtn} onPress={() => onNavigate('products')}>
          <Plus size={20} color="white" strokeWidth={2.4} />
        </Pressable>
      </View>

      <MyOngoingDeliveries />
      <View style={styles.kpiGrid}>
        {[
          { label: 'Boutiques', value: String(stores.length) },
          { label: 'Produits', value: productsLoading ? '…' : String(backendProducts.length) },
          { label: 'Opportunités', value: missionsLoading ? '…' : String(missions.length) },
          { label: 'Ventes', value: 'Indisponible' },
        ].map((kpi) => (
          <View key={kpi.label} style={[styles.kpiCard, dark && darkStyles.card]}>
            <Text style={[styles.kpiLabel, dark && darkStyles.muted]}>{kpi.label}</Text>
            <Text style={[styles.kpiValue, dark && darkStyles.text]}>{kpi.value}</Text>
            <Text style={[styles.kpiDelta, dark && darkStyles.muted]}>Données du compte</Text>
          </View>
        ))}
      </View>

      <Woven style={styles.walletCard}>
        <View style={styles.walletTop}>
          <Text style={styles.walletLabel}>Solde du portefeuille</Text>
          <Wallet size={18} color={ui.gold} />
        </View>
        <Text style={styles.walletAmount}>Solde non disponible</Text>
        <Pressable style={styles.walletFooter} onPress={() => onNavigate('wallet')}>
          <Text style={styles.walletLink}>Voir mon portefeuille</Text>
          <ChevronRight size={18} color="white" />
        </Pressable>
      </Woven>

      <SectionHeader title="Actions rapides" />
      <View style={styles.quickGrid}>
        {[
          { label: 'Ajouter produit', icon: Package, screen: 'products' as DashboardScreen },
          { label: 'Mes boutiques', icon: Store, screen: 'stores' as DashboardScreen },
          { label: 'Opportunités', icon: Briefcase, screen: 'opportunities' as DashboardScreen },
          { label: 'Analyses', icon: TrendingUp, screen: 'analytics' as DashboardScreen },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Pressable key={item.label} style={styles.quickItem} onPress={() => onNavigate(item.screen)}>
              <View style={styles.quickIcon}>
                <Icon size={20} color={colors.burgundy} strokeWidth={1.8} />
              </View>
              <Text style={[styles.quickLabel, dark && darkStyles.text]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title="Produits récents" action="Voir tout" onAction={() => onNavigate('products')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
        {displayProducts.slice(0, 4).map((product) => (
          <Pressable key={product.id} style={styles.productMini} onPress={() => onNavigate('products')}>
            <View style={styles.productMiniImage}>
            <Text style={[styles.productMiniPrice, dark && darkStyles.text]}>{product.price}</Text>
            </View>
            <Text style={[styles.productMiniName, dark && darkStyles.text]} numberOfLines={1}>{product.name}</Text>
            <Text style={[styles.productMiniStock, dark && darkStyles.muted]}>Stock : {product.stock}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <SectionHeader title="Ventes du mois" action="Analyses" onAction={() => onNavigate('analytics')} />
      <View style={[styles.salesCard, dark && darkStyles.card]}>
        <View>
          <Text style={[styles.mutedLabel, dark && darkStyles.muted]}>Ventes totales</Text>
          <Text style={[styles.salesAmount, dark && darkStyles.text]}>Données indisponibles</Text>
          <Text style={styles.positive}>Le service de ventes n'est pas connecté.</Text>
        </View>
      </View>

      <SectionHeader title="Opportunités récentes" action="Voir tout" onAction={() => onNavigate('opportunities')} />
      <View style={styles.oppList}>
        {displayOpportunities.slice(0, 2).map((opp) => (
          <Pressable key={opp.id} style={[styles.oppCard, dark && darkStyles.row]} onPress={() => onNavigate('opportunities')}>
            <View style={styles.oppIcon}>
              <Briefcase size={18} color={colors.burgundy} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.oppTitle, dark && darkStyles.text]}>{opp.title}</Text>
              <Text style={[styles.oppMeta, dark && darkStyles.muted]}>{opp.type} · {opp.location}</Text>
            </View>
            <View style={styles.alignEnd}>
              <Text style={[styles.oppBudget, dark && darkStyles.text]}>{opp.budget}</Text>
              <Text style={[styles.oppCandidates, dark && darkStyles.muted]}>{opp.candidates} candidats</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Commandes récentes" />
      <Text style={styles.positive}>Les commandes ne sont pas encore reliées à cet écran.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  eyebrow: { color: colors.muted, fontSize: 10, fontWeight: '600', marginBottom: 6 },
  title: { color: colors.burgundy, fontSize: 26, fontWeight: '800', letterSpacing: -0.4, borderLeftWidth: 5, borderLeftColor: colors.gold, paddingLeft: 12 },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 4, paddingLeft: 17 },
  createBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.burgundy,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.burgundy,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: spacing.sm },
  kpiCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 16,
  },
  kpiLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  kpiValue: { color: colors.ink, fontSize: 18, fontWeight: '800', marginTop: 8 },
  kpiDeltaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  kpiDelta: { fontSize: 11, fontWeight: '700' },
  walletCard: { borderRadius: 22, padding: 20, paddingBottom: 26, marginBottom: spacing.lg },
  walletTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  walletLabel: { color: '#F6DFE6', fontSize: 13, fontWeight: '700' },
  walletAmount: { color: 'white', fontWeight: '800', fontSize: 24, marginTop: 14 },
  walletFooter: { borderTopColor: 'rgba(255,255,255,0.25)', borderTopWidth: 1, marginTop: 18, paddingTop: 13, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  walletLink: { color: 'white', fontSize: 12, fontWeight: '600' },
  quickGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.lg },
  quickItem: { alignItems: 'center', width: '24%' },
  quickIcon: { width: 44, height: 44, backgroundColor: colors.burgundySoft, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  quickLabel: { color: colors.ink, fontSize: 10, textAlign: 'center', fontWeight: '600' },
  hList: { gap: 12, paddingBottom: 8 },
  productMini: { width: 130 },
  productMiniImage: {
    width: 130,
    height: 100,
    borderRadius: radius.md,
    backgroundColor: colors.burgundySoft,
    marginBottom: 8,
    justifyContent: 'flex-end',
    padding: 8,
  },
  productMiniPrice: { color: colors.ink, fontSize: 11, fontWeight: '800' },
  productMiniName: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  productMiniStock: { color: colors.muted, fontSize: 10, marginTop: 2 },
  salesCard: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 16, flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.lg },
  mutedLabel: { color: colors.muted, fontSize: 11 },
  salesAmount: { color: colors.ink, fontSize: 19, fontWeight: '800', marginTop: 7 },
  positive: { color: colors.green, fontSize: 11, fontWeight: '700', marginTop: 8 },
  chart: { width: 130, height: 76, justifyContent: 'flex-end' },
  chartBars: { flexDirection: 'row', gap: 7, alignItems: 'flex-end', height: 65 },
  bar: { width: 10, backgroundColor: colors.burgundySoft, borderRadius: 4 },
  oppList: { marginBottom: spacing.lg },
  oppCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  oppIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  flex: { flex: 1 },
  oppTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  oppMeta: { color: colors.muted, fontSize: 11, marginTop: 3 },
  alignEnd: { alignItems: 'flex-end' },
  oppBudget: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  oppCandidates: { color: colors.muted, fontSize: 10, marginTop: 3 },
  orderList: { marginBottom: spacing.sm },
  orderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  orderIcon: { width: 37, height: 37, borderRadius: 11, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  orderId: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  orderLabel: { color: colors.muted, fontSize: 10, marginTop: 3 },
  orderAmount: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  confirmed: { color: colors.green, fontSize: 9, marginTop: 4, fontWeight: '700' },
});

const darkStyles = StyleSheet.create({
  card: { backgroundColor: '#1D1F26', borderColor: '#343640' },
  row: { borderBottomColor: '#343640' },
  text: { color: '#F0EDF0' },
  muted: { color: '#B6B3BC' },
});
