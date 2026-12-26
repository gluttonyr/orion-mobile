import { BriefcaseBusiness, CheckCircle2, ChevronRight, Clock3, MapPin, MessageCircle, Navigation, ShoppingBag, TrendingUp, Truck, Wallet, XCircle } from 'lucide-react-native';
import { ActivityIndicator, Image, Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useNotifications } from '@/store/notifications-store';
import { buildClientDashboardStats } from '@/features/orders/client-stats';
import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/features/auth/hooks';
import { useMyOrders } from '@/features/orders/hooks';
import { useMyApplications, useOpportunities } from '@/features/opportunities/hooks';
import { formatFcfa } from '@/features/redesign/mappers';
import type { DashboardScreen } from '../shared';
import { colors, radius, spacing } from '../theme';
import { ordersApi } from '@/features/orders/api';
import { Text } from '@/components/ui/OrionText';
import { Woven } from '@/components/orion/Motifs';
import { useMyDeliveries, type CustomerDelivery } from '@/features/livreur/customer';
import { DeadlineTag } from '@/features/livreur/DeadlineTag';
import { CourierTracking } from '@/features/livreur/CourierTracking';

export function ClientDashboardHome({ onNavigate }: { onNavigate: (screen: DashboardScreen) => void }) {
  const { user } = useAuth();
  const { orders, loading: ordersLoading } = useMyOrders();
  const { applications, loading: applicationsLoading } = useMyApplications();
  const { opportunities, loading: opportunitiesLoading } = useOpportunities();
  const stats = useMemo(() => buildClientDashboardStats(orders, applications, opportunities), [orders, applications, opportunities]);
  const maxSpent = Math.max(1, ...stats.monthly.map((month) => month.spent));
  const loading = ordersLoading || applicationsLoading || opportunitiesLoading;
  const firstName = user?.prenom || 'Bienvenue';
  return <View style={styles.container}>
    <Woven style={styles.hero}>
      <Text style={styles.eyebrow}>Votre espace personnel</Text>
      <Text style={styles.heroTitle}>Bonjour, {firstName}</Text>
      <Text style={styles.heroCopy}>Retrouvez vos achats, vos candidatures et vos conversations au même endroit.</Text>
      <View style={styles.heroOrnament}><View /></View>
    </Woven>
    <OngoingDeliveries orders={orders} />
    <View style={styles.metrics}>
      <View style={styles.metricCard}><View style={styles.metricIcon}><Wallet size={19} color={colors.burgundy} /></View><Text style={styles.metricLabel}>Total dépensé</Text><Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>{loading ? '…' : formatFcfa(stats.totalSpent)}</Text><Text style={styles.metricHint}>Achats payés sur Orion</Text></View>
      <Pressable style={styles.metricCard} onPress={() => onNavigate('orders')}><View style={styles.metricIcon}><ShoppingBag size={19} color={colors.burgundy} /></View><Text style={styles.metricLabel}>Commandes payées</Text><Text style={styles.metricValue}>{loading ? '…' : stats.paidOrders}</Text><Text style={styles.metricLink}>Retrouver mes achats <ChevronRight size={13} /></Text></Pressable>
    </View>
    <View style={styles.metrics}>
      <Pressable style={styles.metricCard} onPress={() => onNavigate('applications')}><View style={styles.metricIcon}><BriefcaseBusiness size={19} color={colors.burgundy} /></View><Text style={styles.metricLabel}>Candidatures</Text><Text style={styles.metricValue}>{loading ? '…' : stats.applications}</Text><Text style={styles.metricHint}>{stats.applicationStatuses[1].value} acceptée{stats.applicationStatuses[1].value > 1 ? 's' : ''} · {stats.applicationStatuses[0].value} en attente</Text></Pressable>
      <View style={styles.metricCard}><View style={styles.metricIcon}><TrendingUp size={19} color={colors.burgundy} /></View><Text style={styles.metricLabel}>Opportunités ouvertes</Text><Text style={styles.metricValue}>{loading ? '…' : stats.openOpportunities}</Text><Text style={styles.metricHint}>Moyenne {formatFcfa(stats.averagePay)}</Text></View>
    </View>
    <View style={styles.chartCard}>
      <Text style={styles.chartKicker}>VOS ACHATS · 6 MOIS</Text>
      <Text style={styles.chartTitle}>Dépenses et commandes</Text>
      <View style={styles.barChart}>
        {stats.monthly.map((month) => <View key={month.key} style={styles.barCol}>
          <Text style={styles.barValue}>{month.orders ? `${month.orders} cmd` : ''}</Text>
          <View style={styles.barTrack}><View style={[styles.bar, { height: `${Math.max(4, (month.spent / maxSpent) * 100)}%` }, !month.spent && styles.barEmpty]} /></View>
          <Text style={styles.barLabel}>{month.label}</Text>
        </View>)}
      </View>
    </View>
    <View style={styles.chartCard}>
      <Text style={styles.chartKicker}>Vos projets</Text>
      <Text style={styles.chartTitle}>Candidatures par statut</Text>
      <View style={styles.stackedBar}>{stats.applications ? stats.applicationStatuses.filter((status) => status.value).map((status) => <View key={status.name} style={{ flex: status.value, backgroundColor: status.color }} />) : <View style={[styles.flex, { backgroundColor: colors.burgundySoft }]} />}</View>
      {stats.applicationStatuses.map((status) => <View key={status.name} style={styles.legendRow}><View style={[styles.legendDot, { backgroundColor: status.color }]} /><Text style={styles.legendLabel}>{status.name}</Text><Text style={styles.legendValue}>{status.value}</Text></View>)}
    </View>
    <View style={styles.chartCard}>
      <Text style={styles.chartKicker}>Opportunités</Text>
      <Text style={styles.chartTitle}>Les mieux rémunérées</Text>
      {stats.topOpportunities.length ? stats.topOpportunities.map((mission, index) => <Pressable key={mission.id} style={styles.rankRow} onPress={() => onNavigate('opportunities')}>
        <Text style={styles.rankIndex}>{String(index + 1).padStart(2, '0')}</Text>
        <View style={styles.flex}><Text style={styles.rankTitle} numberOfLines={1}>{mission.title}</Text><View style={styles.rankTrack}><View style={[styles.rankFill, { width: `${Math.max(5, (mission.amount / stats.topOpportunities[0].amount) * 100)}%` }]} /></View></View>
        <Text style={styles.rankAmount}>{formatFcfa(mission.amount)}</Text>
      </Pressable>) : <Text style={styles.chartEmpty}>Les opportunités rémunérées apparaîtront ici.</Text>}
    </View>
    <View style={styles.shortcuts}>
      <Text style={styles.sectionTitle}>Mon espace</Text>
      <Shortcut icon={<BriefcaseBusiness size={18} color={colors.burgundy} />} title="Mes candidatures" subtitle="État et réponses des missions" onPress={() => onNavigate('applications')} />
      <Shortcut icon={<ShoppingBag size={18} color={colors.burgundy} />} title="Mes commandes" subtitle="Historique de mes achats" onPress={() => onNavigate('orders')} />
      <Shortcut icon={<MessageCircle size={18} color={colors.burgundy} />} title="Messages" subtitle="Conversations avec les boutiques" onPress={() => onNavigate('messages')} />
    </View>
    <View style={styles.recentHeader}><Text style={styles.sectionTitle}>Candidatures récentes</Text><Pressable onPress={() => onNavigate('applications')}><Text style={styles.link}>Tout voir</Text></Pressable></View>
    {applicationsLoading ? <ActivityIndicator color={colors.burgundy} style={{ marginVertical: 18 }} /> : applications.length === 0 ? <Text style={styles.empty}>Les missions auxquelles vous postulerez s’afficheront ici.</Text> : applications.slice(0, 3).map((item) => <View key={item.id} style={styles.applicationRow}><View style={styles.applicationIcon}><BriefcaseBusiness size={17} color={colors.burgundy} /></View><View style={styles.flex}><Text style={styles.rowTitle} numberOfLines={1}>{item.titre}</Text><Text style={styles.rowMeta}>{item.type ?? 'Mission'} · {item.localisation ?? 'Afrique'}</Text></View><ApplicationStatus value={item.candidature.statut} /></View>)}
  </View>;
}

/** Raccourci de l'accueil (client, ou commerçant pour ses propres achats) : chaque livraison commencée, avec la carte à un geste. */
export function OngoingDeliveries({ orders }: { orders: ReturnType<typeof useMyOrders>['orders'] }) {
  const router = useRouter();
  const { deliveries, refresh } = useMyDeliveries();
  const { items } = useNotifications();
  const newest = items[0]?.id;
  // Une étape vient d'être annoncée : la carte change en même temps que la cloche.
  useEffect(() => { if (newest) refresh(); }, [newest, refresh]);
  const orderOf = (delivery: CustomerDelivery) => orders.find((order) => Number(order.id) === delivery.venteId);
  const started = deliveries.filter((delivery) => (delivery.statut === 'recuperee' || delivery.statut === 'en_route') && orderOf(delivery)?.statut !== 'remboursee');
  return <>{started.map((delivery) => <View key={delivery.id} style={styles.ongoing}>
    <View style={styles.ongoingHead}>
      <View style={styles.ongoingIcon}><Truck size={24} color="#2B1400" /></View>
      <View style={styles.flex}>
        <Text style={styles.ongoingTitle}>{delivery.statut === 'en_route' ? 'Votre commande est en route' : 'Le livreur a votre colis'}</Text>
        <Text style={styles.ongoingCopy}>{orderOf(delivery)?.produits?.map((product) => product.nom).join(', ') || `Commande ${delivery.reference}`}{delivery.livreur ? `, avec ${delivery.livreur.nom}` : ''}</Text>
      </View>
    </View>
    {delivery.livraisonSouhaitee ? <DeadlineTag delivery={delivery} /> : null}
    <Pressable onPress={() => router.push({ pathname: '/(client)/orders', params: { livraison: String(delivery.id) } } as any)} accessibilityRole="button" style={styles.ongoingButton}><Navigation size={18} color="#8A1538" /><Text style={styles.ongoingButtonText}>Suivre la livraison</Text></Pressable>
  </View>)}</>;
}

/** Même raccourci là où les achats ne sont pas déjà chargés. */
export function MyOngoingDeliveries() {
  const { orders } = useMyOrders();
  return <OngoingDeliveries orders={orders} />;
}

/** « livraisonId » : n'afficher que la commande de cette livraison, ouverte depuis une notification ou l'accueil. */
export function ClientOrdersScreen({ livraisonId, onShowAll }: { livraisonId?: number; onShowAll?: () => void } = {}) {
  const { orders: allOrders, loading, error, refresh: refreshOrders } = useMyOrders();
  const { deliveries, refresh: refreshDeliveries } = useMyDeliveries();
  const saleId = livraisonId ? deliveries.find((delivery) => delivery.id === livraisonId)?.venteId : undefined;
  const focused = saleId ? allOrders.filter((order) => Number(order.id) === saleId) : [];
  const orders = focused.length ? focused : allOrders;
  const refresh = () => { refreshOrders(); refreshDeliveries(); };
  return <View style={styles.container}>
    <View style={styles.pageHeading}>{focused.length ? <><Text style={styles.sectionTitle}>Votre livraison</Text><Pressable onPress={onShowAll} accessibilityRole="button" style={styles.showAll}><Text style={styles.link}>Voir toutes mes commandes</Text></Pressable></> : <><Text style={styles.sectionTitle}>Mes commandes</Text><Text style={styles.pageCopy}>Les achats liés à votre compte Orion.</Text></>}</View>
    {loading ? <ActivityIndicator color={colors.burgundy} style={{ marginVertical: 24 }} /> : error ? <Text style={styles.error}>{error}</Text> : orders.length === 0 ? <Text style={styles.empty}>Aucune commande pour le moment. Vos achats confirmés apparaîtront ici.</Text> : orders.map((order, index) => <View key={order.id ?? index} style={styles.orderCard}>
      <View style={styles.orderHeader}><View style={styles.orderIcon}><ShoppingBag size={18} color={colors.burgundy} /></View><View style={styles.flex}><Text style={styles.rowTitle}>{order.reference || `Commande #${order.id ?? index + 1}`}</Text><Text style={styles.rowMeta}>{order.date_achat ? new Date(order.date_achat).toLocaleDateString('fr-FR') : 'Date non renseignée'}</Text></View><Text style={styles.orderTotal}>{formatFcfa(Number(order.prix_total ?? 0))}</Text></View>
      <View style={styles.orderProducts}>{(order.produits ?? []).map((product) => <Text key={product.id} style={styles.rowMeta}>• {product.nom}</Text>)}</View>
      <Text style={styles.orderStatus}>{orderStatusLabel(order.statut)}</Text>
      {deliveries.some((delivery) => delivery.venteId === Number(order.id))
        ? <DeliveryBox delivery={deliveries.find((delivery) => delivery.venteId === Number(order.id))!} onRefresh={refresh} />
        : (order.remises ?? []).map((remise) => <View key={remise.id} style={styles.handoverBox}><Text style={styles.rowTitle}>{remise.articles.map((item) => `${item.nom} × ${item.quantite}`).join(', ')}</Text><Text style={styles.rowMeta}>{formatFcfa(remise.montant)} · {remise.statut === 'bloquee' ? 'Fonds bloqués' : remise.statut === 'liberee' ? 'Remise confirmée' : 'Remboursée'}</Text>{remise.statut === 'bloquee' && remise.boutique ? <PickupPlace shop={remise.boutique} /> : null}{remise.statut === 'bloquee' ? <ClientHandoverScan venteId={Number(order.id)} onConfirmed={refresh} /> : null}</View>)}
    </View>)}
  </View>;
}

const DELIVERY_STEPS: { statut: CustomerDelivery['statut']; label: string }[] = [
  { statut: 'a_attribuer', label: 'Commande reçue' },
  { statut: 'attribuee', label: 'Livreur choisi' },
  { statut: 'recuperee', label: 'Colis récupéré' },
  { statut: 'en_route', label: 'En route' },
  { statut: 'livree', label: 'Livrée' },
];

const ORDER_STATUS_LABELS: Record<string, string> = { payee: 'Payée', en_cours: 'En cours', terminee: 'Terminée', remboursee: 'Remboursée', echouee: 'Échouée', annulee: 'Annulée', en_attente: 'En attente' };
const orderStatusLabel = (status?: string | null) => (status ? ORDER_STATUS_LABELS[status] ?? status : 'En traitement');

type PickupShop = { nom: string; address?: string | null; latitude?: number | null; longitude?: number | null };

/** Commande à récupérer soi-même : où se trouve la boutique, avec l'itinéraire dans l'application de cartes du téléphone. */
function PickupPlace({ shop }: { shop: PickupShop }) {
  const placed = shop.latitude != null && shop.longitude != null;
  const destination = placed ? `${shop.latitude},${shop.longitude}` : shop.address ?? shop.nom;
  const openRoute = () => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`).catch(() => undefined);
  return <View style={styles.pickup}>
    <View style={styles.pickupIcon}><MapPin size={16} color={colors.burgundy} /></View>
    <View style={styles.pickupText}>
      <Text style={styles.pickupKicker}>À récupérer chez</Text>
      <Text style={styles.rowTitle}>{shop.nom}</Text>
      {shop.address ? <Text style={styles.rowMeta}>{shop.address}</Text> : null}
    </View>
    <Pressable onPress={openRoute} accessibilityRole="button" accessibilityLabel={`Itinéraire vers ${shop.nom}`} style={styles.pickupButton}>
      <Navigation size={14} color="#fff" />
      <Text style={styles.pickupButtonText}>Itinéraire</Text>
    </Pressable>
  </View>;
}

/** Suivi de la livraison et code de remise : le client le montre, le livreur le scanne. */
function DeliveryBox({ delivery, onRefresh }: { delivery: CustomerDelivery; onRefresh: () => void }) {
  const reached = DELIVERY_STEPS.findIndex((step) => step.statut === delivery.statut);
  const current = DELIVERY_STEPS[reached]?.label ?? 'En préparation';
  return <View style={styles.handoverBox}>
    <View style={styles.deliveryHead}>
      <Text style={styles.rowTitle}>Livraison · {current}</Text>
      {delivery.statut !== 'livree' ? <Pressable onPress={onRefresh} hitSlop={8} accessibilityRole="button"><Text style={styles.deliveryLink}>Actualiser</Text></Pressable> : null}
    </View>
    <View style={styles.deliverySteps}>{DELIVERY_STEPS.map((step, index) => <View key={step.statut} style={[styles.deliveryStep, index <= reached && styles.deliveryStepOn]} />)}</View>
    {delivery.livraisonSouhaitee ? <DeadlineTag delivery={delivery} /> : null}
    {delivery.livreur ? <Text style={styles.rowMeta}>Livreur : {delivery.livreur.nom}{delivery.service ? ` · ${delivery.service.nom}` : ''}</Text>
      : <Text style={styles.rowMeta}>Un service de livraison va prendre votre commande en charge.</Text>}
    {delivery.livreur?.telephone && delivery.statut !== 'livree' ? <Pressable onPress={() => void Linking.openURL(`tel:${delivery.livreur!.telephone!.replace(/\s/g, '')}`).catch(() => undefined)} accessibilityRole="button"><Text style={styles.deliveryLink}>Appeler le livreur · {delivery.livreur.telephone}</Text></Pressable> : null}
    {delivery.statut === 'recuperee' || delivery.statut === 'en_route' ? <CourierTracking delivery={delivery} onChange={onRefresh} /> : null}
    {delivery.codeRemise ? <View style={styles.codeCard}>
      <Text style={styles.codeTitle}>Votre code de remise</Text>
      <Text style={styles.codeHelp}>À l’arrivée du livreur, montrez-lui ce QR. Ne le donnez qu’une fois le colis entre vos mains.</Text>
      {delivery.qrDataUrl ? <Image source={{ uri: delivery.qrDataUrl }} style={styles.codeQr} accessibilityLabel="QR de remise de la commande" /> : null}
      <Text style={styles.codeDigits} accessibilityLabel={`Code ${delivery.codeRemise.split('').join(' ')}`}>{delivery.codeRemise.slice(0, 3)} {delivery.codeRemise.slice(3)}</Text>
    </View> : null}
    {delivery.statut === 'livree' ? <View style={styles.deliveredRow}><CheckCircle2 size={16} color="#1F7041" /><Text style={styles.deliveredText}>Livrée{delivery.dates.livree ? ` le ${new Date(delivery.dates.livree).toLocaleDateString('fr-FR')}` : ''}</Text></View> : null}
  </View>;
}

function ClientHandoverScan({ venteId, onConfirmed }: { venteId: number; onConfirmed: () => void }) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const openScanner = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) { setError('Autorise l’accès à la caméra pour scanner le QR.'); return; }
    }
    setError(''); setVisible(true);
  };
  const process = async (content: string) => {
    if (!content.startsWith('ORION-HANDOVER:')) { setError('Ce QR ne correspond pas à une remise Orion.'); return; }
    setBusy(true); setError('');
    try { await ordersApi.confirmHandover(content, venteId); setDone(true); setVisible(false); onConfirmed(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Impossible de confirmer la remise.'); }
    finally { setBusy(false); }
  };
  const importImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { setError('Autorise l’accès aux photos pour importer le QR.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
    if (result.canceled || !result.assets[0]) return;
    try {
      const decoded = await scanFromURLAsync(result.assets[0].uri, ['qr']);
      if (!decoded.length) { setError('Aucun QR lisible dans cette image.'); return; }
      await process(decoded[0].data);
    } catch { setError('Impossible de lire ce QR. Essaie avec une image plus nette.'); }
  };
  return <View style={styles.scanActions}><Pressable style={styles.scanButton} onPress={() => void openScanner()}><Text style={styles.scanButtonText}>{done ? 'Remise confirmée' : 'Scanner le QR du vendeur'}</Text></Pressable><Pressable style={styles.scanButtonSecondary} onPress={() => void importImage()}><Text style={styles.scanButtonSecondaryText}>Importer une photo du QR</Text></Pressable>{error ? <Text style={styles.error}>{error}</Text> : null}<Modal visible={visible} animationType="slide" onRequestClose={() => setVisible(false)}><View style={styles.scannerModal}><Text style={styles.sectionTitle}>Scanner la remise</Text><Text style={styles.rowMeta}>Scanne le QR fourni par le vendeur pour la commande #{venteId}.</Text><CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={busy ? undefined : (result) => void process(result.data)} />{error ? <Text style={styles.error}>{error}</Text> : null}<Pressable style={styles.scanButtonSecondary} onPress={() => setVisible(false)}><Text style={styles.scanButtonSecondaryText}>Fermer</Text></Pressable></View></Modal></View>;
}

export function ClientApplicationsScreen() {
  const { applications, loading, error } = useMyApplications();
  return <View style={styles.container}>
    <View style={styles.pageHeading}><Text style={styles.sectionTitle}>Mes candidatures</Text><Text style={styles.pageCopy}>Suivez les missions auxquelles vous avez postulé et les réponses reçues.</Text></View>
    {loading ? <ActivityIndicator color={colors.burgundy} style={{ marginVertical: 24 }} /> : error ? <Text style={styles.error}>{error}</Text> : applications.length === 0 ? <Text style={styles.empty}>Vous n’avez pas encore postulé à une mission. Vos candidatures apparaîtront ici.</Text> : applications.map((item) => <View key={item.id} style={styles.orderCard}>
      <View style={styles.orderHeader}><View style={styles.applicationIcon}><BriefcaseBusiness size={18} color={colors.burgundy} /></View><View style={styles.flex}><Text style={styles.rowTitle}>{item.titre}</Text><Text style={styles.rowMeta}>{item.type ?? 'Mission'} · {item.localisation ?? 'Afrique'}</Text></View><ApplicationStatus value={item.candidature.statut} /></View>
      <View style={styles.applicationDetails}><Text style={styles.orderTotal}>{formatFcfa(Number(item.montant ?? 0))}</Text><Text style={styles.rowMeta}>Postulé le {new Date(item.candidature.dateCandidature).toLocaleDateString('fr-FR')}</Text></View>
      {item.commercant ? <Text style={styles.rowMeta}>Organisation : {[item.commercant.prenom, item.commercant.nom].filter(Boolean).join(' ') || item.commercant.email}</Text> : null}
    </View>)}
  </View>;
}

function Shortcut({ icon, title, subtitle, onPress }: { icon: React.ReactNode; title: string; subtitle: string; onPress: () => void }) {
  return <Pressable style={styles.shortcut} onPress={onPress}><View style={styles.shortcutIcon}>{icon}</View><View style={styles.flex}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.rowMeta}>{subtitle}</Text></View><ChevronRight size={18} color={colors.muted} /></Pressable>;
}

function ApplicationStatus({ value }: { value: string }) {
  const status = String(value).toLowerCase();
  const accepted = status.includes('accept');
  const rejected = status.includes('refus');
  const label = accepted ? 'Acceptée' : rejected ? 'Refusée' : 'En attente';
  const Icon = accepted ? CheckCircle2 : rejected ? XCircle : Clock3;
  return <View style={[styles.status, accepted && styles.statusAccepted, rejected && styles.statusRejected]}><Icon size={13} color={accepted ? '#23714F' : rejected ? '#A23B42' : '#986C20'} /><Text style={[styles.statusText, accepted && styles.statusAcceptedText, rejected && styles.statusRejectedText]}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  ongoing: { gap: 14, borderRadius: 20, backgroundColor: '#8A1538', padding: 18 },
  ongoingHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ongoingIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#E9A93A', alignItems: 'center', justifyContent: 'center' },
  ongoingTitle: { color: '#FFFFFF', fontSize: 18, lineHeight: 23, fontWeight: '800' },
  ongoingCopy: { color: '#FBE9EE', fontSize: 14, lineHeight: 20 },
  ongoingButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, borderRadius: 999, backgroundColor: '#FFFFFF' },
  ongoingButtonText: { color: '#8A1538', fontSize: 15.5, fontWeight: '800' },
  showAll: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  container: { gap: spacing.md, paddingBottom: spacing.xl },
  hero: { minHeight: 170, overflow: 'hidden', borderRadius: radius.lg, padding: 18, justifyContent: 'center' },
  eyebrow: { color: '#E8A93A', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#FFFAF3', fontSize: 25, fontWeight: '900', marginTop: 11 },
  heroCopy: { color: '#F2DDE0', fontSize: 12, lineHeight: 18, maxWidth: '82%', marginTop: 7 },
  heroOrnament: { position: 'absolute', width: 106, height: 106, borderWidth: 1, borderColor: 'rgba(240,211,159,0.45)', right: -15, top: 35, transform: [{ rotate: '45deg' }], alignItems: 'center', justifyContent: 'center' },
  metrics: { flexDirection: 'row', gap: 10 },
  metricCard: { flex: 1, minHeight: 145, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, padding: 13 },
  metricIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center' },
  metricLabel: { color: colors.muted, fontSize: 10, fontWeight: '700', marginTop: 9 },
  metricValue: { color: colors.ink, fontSize: 23, fontWeight: '900', marginTop: 2 },
  metricLink: { color: colors.burgundy, fontSize: 9, fontWeight: '700', flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  metricHint: { color: colors.muted, fontSize: 9, marginTop: 4 },
  chartCard: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, padding: 15 },
  chartKicker: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  chartTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', marginTop: 4, marginBottom: 12 },
  barChart: { height: 170, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  barCol: { flex: 1, height: '100%', alignItems: 'center' },
  barValue: { height: 14, color: colors.burgundy, fontSize: 8, fontWeight: '800' },
  barTrack: { flex: 1, width: '100%', maxWidth: 30, justifyContent: 'flex-end', marginTop: 4 },
  bar: { width: '100%', borderTopLeftRadius: 7, borderTopRightRadius: 7, backgroundColor: colors.burgundy },
  barEmpty: { backgroundColor: colors.burgundySoft },
  barLabel: { color: colors.muted, fontSize: 10, fontWeight: '600', marginTop: 7 },
  stackedBar: { height: 14, flexDirection: 'row', gap: 3, overflow: 'hidden', borderRadius: 7, marginBottom: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendLabel: { flex: 1, color: colors.muted, fontSize: 12 },
  legendValue: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  rankIndex: { width: 20, color: colors.muted, fontSize: 10, fontWeight: '700' },
  rankTitle: { color: colors.ink, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  rankTrack: { height: 7, overflow: 'hidden', borderRadius: 4, backgroundColor: colors.burgundySoft },
  rankFill: { height: '100%', borderRadius: 4, backgroundColor: colors.burgundy },
  rankAmount: { color: colors.burgundy, fontSize: 11, fontWeight: '800' },
  chartEmpty: { color: colors.muted, fontSize: 12, lineHeight: 18, paddingVertical: 12, textAlign: 'center' },
  shortcuts: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: 13, paddingTop: 14 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  shortcut: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 11, borderTopWidth: 1, borderTopColor: colors.line, marginTop: 10, paddingVertical: 9 },
  shortcutIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  rowTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  rowMeta: { color: colors.muted, fontSize: 10, marginTop: 4 },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { color: colors.burgundy, fontSize: 11, fontWeight: '800' },
  empty: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, padding: 16, color: colors.muted, fontSize: 12, lineHeight: 18 },
  applicationRow: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  applicationIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F6EBD3', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 6 },
  statusText: { color: '#986C20', fontSize: 9, fontWeight: '800' },
  statusAccepted: { backgroundColor: '#E5F2E9' },
  statusAcceptedText: { color: '#23714F' },
  statusRejected: { backgroundColor: '#F3E1E7' },
  statusRejectedText: { color: '#A23B42' },
  pageHeading: { marginBottom: spacing.sm },
  pageCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  orderCard: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, padding: 14, gap: 10 },
  orderHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orderIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.burgundySoft, alignItems: 'center', justifyContent: 'center' },
  orderTotal: { color: colors.burgundy, fontSize: 12, fontWeight: '900' },
  orderProducts: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8, gap: 3 },
  orderStatus: { color: colors.burgundy, backgroundColor: colors.burgundySoft, alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, fontSize: 9, fontWeight: '800' },
  applicationDetails: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 9 },
  error: { color: '#A23B42', backgroundColor: '#F3E1E7', padding: 12, borderRadius: 10, fontSize: 12 },
  deliveryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  deliveryLink: { color: colors.burgundy, fontSize: 13, fontWeight: '800' },
  deliverySteps: { flexDirection: 'row', gap: 4 },
  deliveryStep: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.line },
  deliveryStepOn: { backgroundColor: colors.burgundy },
  codeCard: { alignItems: 'center', gap: 8, borderRadius: 16, borderWidth: 2, borderColor: colors.gold, backgroundColor: '#FFFFFF', padding: 14, marginTop: 4 },
  codeTitle: { color: colors.burgundy, fontSize: 15, fontWeight: '800' },
  codeHelp: { color: '#5B4A50', fontSize: 12.5, lineHeight: 17, textAlign: 'center' },
  codeQr: { width: 200, height: 200 },
  codeDigits: { color: '#1E1418', fontSize: 30, fontWeight: '800', letterSpacing: 6 },
  deliveredRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  deliveredText: { color: '#1F7041', fontSize: 13, fontWeight: '800' },
  pickup: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, backgroundColor: '#f8eef1', padding: 10 },
  pickupIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  pickupText: { flex: 1, gap: 1 },
  pickupKicker: { color: colors.muted, fontSize: 11 },
  pickupButton: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, backgroundColor: colors.burgundy, paddingHorizontal: 12, paddingVertical: 8 },
  pickupButtonText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  handoverBox: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, marginTop: 10, gap: 8 },
  scanActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  scanButton: { backgroundColor: colors.burgundy, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 11 },
  scanButtonText: { color: 'white', fontSize: 12, fontWeight: '800' },
  scanButtonSecondary: { backgroundColor: colors.soft, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 11 },
  scanButtonSecondaryText: { color: colors.burgundy, fontSize: 12, fontWeight: '800' },
  scannerModal: { flex: 1, backgroundColor: colors.surface, padding: 20, justifyContent: 'center', gap: 16 },
  camera: { width: '100%', height: 360, borderRadius: radius.lg, overflow: 'hidden' },
});
