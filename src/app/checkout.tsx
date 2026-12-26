import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, BackHandler, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ArrowRight, Navigation, Store, Truck } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/AppHeader';
import { Button, Card } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks';
import { Palette, Spacing } from '@/constants/theme';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/store/cart-store';
import { checkFedaPayPayment, initFedaPayPayment } from '@/service/paiement.service';
import { Text } from '@/components/ui/OrionText';
import { MapPointPicker } from '@/components/map/MapPointPicker';
import { RouteMap } from '@/components/map/RouteMap';
import type { RouteShop } from '@/components/map/routeHtml';
import type { MapPoint } from '@/components/map/types';
import { getDeliveryQuote, getPickupShops, type DeliveryQuote, type PickupShop } from '@/features/livreur/customer';
import { errorMessage } from '@/features/livreur/api';
import { delayChoices } from '@/features/livreur/delivery-date';
import { ordersApi } from '@/features/orders/api';

/** choix → (carte → trajet) pour une livraison, ou choix → retrait. Le paiement se fait depuis « trajet » ou « retrait ». */
type Step = 'choix' | 'carte' | 'trajet' | 'retrait';
type PaymentResult = 'SUCCESS' | 'FAILED' | 'PENDING' | null;

const placedShops = (shops: PickupShop[]): RouteShop[] =>
  shops.flatMap((shop) => (shop.latitude != null && shop.longitude != null ? [{ nom: shop.nom, latitude: shop.latitude, longitude: shop.longitude }] : []));

const openDirections = (shop: PickupShop) => {
  const destination = shop.latitude != null && shop.longitude != null ? `${shop.latitude},${shop.longitude}` : shop.address ?? shop.nom;
  void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`).catch(() => undefined);
};

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ fedapay_reference?: string; purpose?: string }>();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const { items, getTotalPrice, clearCart } = useCart();
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [result, setResult] = useState<PaymentResult>(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState<Step>('choix');
  const mode = step === 'carte' || step === 'trajet' ? 'livraison' : 'retrait';
  /** Dans combien de jours au plus tard ; rien n'est choisi d'avance, le client doit répondre. */
  const [delay, setDelay] = useState<number | null>(null);
  const [placeName, setPlaceName] = useState('');
  const [shops, setShops] = useState<PickupShop[]>([]);
  /** Commande payée à récupérer : boutiques à montrer sur la carte. */
  const [pickup, setPickup] = useState<PickupShop[]>([]);
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [quote, setQuote] = useState<{ data: DeliveryQuote | null; error: string }>({ data: null, error: '' });
  const productIds = items.map((item) => Number(item.id)).join(',');

  // Prix de la livraison recalculé quand l'épingle ou le panier change.
  useEffect(() => {
    if (mode !== 'livraison' || !point || !productIds) { setQuote({ data: null, error: '' }); return; }
    let active = true;
    setQuote({ data: null, error: '' });
    const timer = setTimeout(() => {
      getDeliveryQuote(productIds.split(',').map(Number), point)
        .then((data) => { if (active) setQuote({ data, error: '' }); })
        .catch((reason) => { if (active) setQuote({ data: null, error: errorMessage(reason, 'Prix de livraison indisponible.') }); });
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [mode, point, productIds]);
  const deliveryFee = mode === 'livraison' ? quote.data?.total ?? 0 : 0;

  useEffect(() => {
    if (step !== 'retrait' || !productIds) return;
    let active = true;
    getPickupShops(productIds.split(',').map(Number)).then((data) => { if (active) setShops(data); }).catch(() => { if (active) setShops([]); });
    return () => { active = false; };
  }, [step, productIds]);

  const goBack = useCallback(() => {
    if (step === 'choix' || result) return false;
    setError('');
    setStep(step === 'trajet' ? 'carte' : 'choix');
    return true;
  }, [step, result]);
  // Bouton retour du téléphone : il revient à l'étape d'avant au lieu de quitter le paiement.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => subscription.remove();
  }, [goBack]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace({ pathname: '/login', params: { returnTo: 'checkout' } } as any);
  }, [authLoading, isAuthenticated, router]);

  const verifyPayment = useCallback(async (paymentReference: string) => {
    setBusy(true);
    setError('');
    try {
      for (let attempt = 0; attempt < 12; attempt++) {
        const payment = await checkFedaPayPayment(paymentReference);
        if (payment.purpose === 'MISSION_PUBLICATION') {
          if (payment.status === 'SUCCESS' && payment.mission?.publicationPayee) {
            setResult('SUCCESS');
            return;
          }
          if (payment.status === 'FAILED' || payment.status === 'REFUNDED') {
            setResult('FAILED');
            return;
          }
        }
        if (payment.status === 'SUCCESS' || payment.vente?.statut === 'payee') {
          clearCart();
          const saleId = payment.vente?.id;
          if (saleId) {
            // Retrait : on montre où aller. En cas d'échec, la boutique reste visible dans « Mes achats ».
            try {
              const order = (await ordersApi.getAll()).find((item) => item.id === saleId);
              if (order?.modeLivraison === 'retrait' && order.produits?.length) setPickup(await getPickupShops(order.produits.map((product) => product.id)));
            } catch { /* rien à afficher de plus */ }
          }
          setResult('SUCCESS');
          return;
        }
        if (
          payment.status === 'FAILED' || payment.status === 'REFUNDED' ||
          payment.vente?.statut === 'echouee' || payment.vente?.statut === 'remboursee'
        ) {
          setResult('FAILED');
          return;
        }
        if (attempt < 11) await new Promise((resolve) => setTimeout(resolve, 2000));
      }
      setResult('PENDING');
    } catch (verificationError) {
      setError(verificationError instanceof Error ? verificationError.message : 'Vérification temporairement indisponible.');
      setResult('PENDING');
    } finally {
      setBusy(false);
    }
  }, [clearCart]);

  useEffect(() => {
    const returnedReference = params.fedapay_reference;
    if (authLoading || !isAuthenticated || typeof returnedReference !== 'string' || !returnedReference) return;
    setReference(returnedReference);
    void verifyPayment(returnedReference);
  }, [authLoading, isAuthenticated, params.fedapay_reference, verifyPayment]);

  const reopenPayment = async () => {
    if (!paymentUrl || !reference) return;
    setBusy(true);
    setError('');
    try {
      await WebBrowser.openAuthSessionAsync(paymentUrl, 'orionmobile://checkout');
      await verifyPayment(reference);
    } catch (browserError) {
      setError(browserError instanceof Error ? browserError.message : 'Impossible d’ouvrir FedaPay.');
      setBusy(false);
    }
  };

  const startPayment = async () => {
    if (!user?.prenom?.trim() || !user?.nom?.trim() || !user?.email?.trim()) {
      setError('Complète ton prénom, ton nom et ton e-mail dans ton profil avant de commander.');
      return;
    }
    if (mode === 'livraison' && (!point || !quote.data)) {
      setError(quote.error || 'Place l’épingle sur ton lieu de livraison.');
      return;
    }
    if (mode === 'livraison' && delay === null) {
      setError('Choisis pour quand tu veux recevoir ta commande.');
      return;
    }
    if (!items.length) {
      setError('Ton panier est vide.');
      return;
    }

    setBusy(true);
    setError('');
    let createdPayment: { reference: string; payment_url: string } | null = null;
    try {
      const payment = await initFedaPayPayment({
        produitIds: items.map((item) => Number(item.id)),
        quantites: items.map((item) => item.quantity),
        platform: 'mobile',
        modeLivraison: mode,
        ...(mode === 'livraison' && point ? { latitude: point.latitude, longitude: point.longitude, delaiJours: delay ?? undefined } : {}),
      });
      createdPayment = payment;
      setReference(payment.reference);
      setPaymentUrl(payment.payment_url);
      const browserResult = await WebBrowser.openAuthSessionAsync(payment.payment_url, 'orionmobile://checkout');
      if (browserResult.type === 'success' || browserResult.type === 'cancel' || browserResult.type === 'dismiss') {
        void verifyPayment(payment.reference);
      }
    } catch (paymentError) {
      const errorRecord = paymentError as { response?: { data?: { message?: string | string[] } } };
      const responseMessage = errorRecord.response?.data?.message;
      const errorMessage = Array.isArray(responseMessage) ? responseMessage.join(" ") : responseMessage;
      if (/token invalide|token.*expir|jwt expired/i.test(`${errorMessage ?? ""} ${paymentError instanceof Error ? paymentError.message : ""}`)) {
        await logout();
        router.replace({ pathname: "/login", params: { returnTo: "checkout" } } as any);
        setBusy(false);
        return;
      }
      if (createdPayment) {
        setReference(createdPayment.reference);
        setPaymentUrl(createdPayment.payment_url);
        setResult('PENDING');
      }
      setError(paymentError instanceof Error ? paymentError.message : 'Impossible d’initialiser le paiement FedaPay.');
      setBusy(false);
    }
  };

  if (authLoading || !isAuthenticated || !user) {
    return <SafeAreaView style={styles.root}><ActivityIndicator color={Palette.primary[500]} style={styles.loading} /></SafeAreaView>;
  }

  if (result === 'SUCCESS' && pickup.length) {
    const placed = placedShops(pickup);
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <AppHeader variant="back" title="C’est payé. Va chercher ton colis." subtitle="Sur place, scanne le code QR du vendeur depuis Mes achats." onBack={() => router.replace('/(client)/orders')} />
        <ScrollView contentContainerStyle={styles.content}>
          {placed.length ? <RouteMap shops={placed} /> : null}
          {pickup.map((shop) => (
            <Card key={shop.id} style={styles.shopCard}>
              <ShopLine shop={shop} />
              <Pressable accessibilityRole="button" accessibilityLabel={`Itinéraire vers ${shop.nom}`} onPress={() => openDirections(shop)} style={styles.directions}>
                <Navigation size={15} color="#fff" /><Text style={styles.directionsText}>Itinéraire</Text>
              </Pressable>
            </Card>
          ))}
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={styles.footer}><Button title="Voir ma commande" onPress={() => router.replace('/(client)/orders')} size="lg" fullWidth /></SafeAreaView>
      </SafeAreaView>
    );
  }

  if (result) {
    const success = result === 'SUCCESS';
    const pending = result === 'PENDING';
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <AppHeader variant="back" title="État du paiement" />
        <View style={styles.resultWrap}>
          <Card style={styles.card}>
            <Text style={styles.resultTitle}>{success ? 'Paiement confirmé' : pending ? 'Confirmation en attente' : 'Paiement non confirmé'}</Text>
            <Text style={styles.muted}>
              {params.purpose === 'mission' ? (success ? 'FedaPay a confirmé les frais. Ta mission est maintenant publiée.' : pending ? 'La confirmation des frais est en attente. Relance la vérification dans quelques instants.' : 'Le paiement a échoué ou a été annulé. Ta mission reste en brouillon.') : (success ? 'FedaPay a confirmé ta commande. Tu peux la retrouver dans Mes achats.' : pending ? 'Le statut n’est pas encore définitif. Tu peux reprendre le paiement ou relancer la vérification.' : 'Le paiement a échoué ou a été annulé. Ton panier est conservé pour réessayer.')}
            </Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            {pending && paymentUrl ? <Button title="Reprendre le paiement FedaPay" onPress={() => void reopenPayment()} disabled={busy} fullWidth /> : null}
            {pending && reference ? <Button title="Vérifier à nouveau" onPress={() => void verifyPayment(reference)} disabled={busy} variant="outline" fullWidth /> : null}
            <Button title={params.purpose === 'mission' ? 'Retour au tableau de bord' : success ? 'Voir mes achats' : 'Retour au panier'} onPress={() => router.replace(params.purpose === 'mission' ? '/' as any : success ? '/(client)/orders' : '/(client)/cart')} variant={pending ? 'outline' : 'secondary'} fullWidth />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  const total = getTotalPrice() + deliveryFee;
  const title = { choix: 'Comment recevoir ta commande ?', carte: 'Où livrer ?', trajet: 'Ta livraison', retrait: 'Retrait en boutique' }[step];
  const progress = { choix: 1, carte: 2, trajet: 3, retrait: 3 }[step];
  const kilometers = quote.data ? `environ ${quote.data.distanceKm.toLocaleString('fr-FR')} km${quote.data.nuit ? ', tarif de nuit' : ''}` : '';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <AppHeader variant="back" title={title} onBack={step === 'choix' ? undefined : () => { goBack(); }} />
      <View style={styles.progress} accessibilityLabel={`Étape ${progress} sur 3`}>{[1, 2, 3].map((index) => <View key={index} style={[styles.progressBar, index <= progress && styles.progressOn]} />)}</View>
      <ScrollView key={step} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {step === 'choix' ? (
          <>
            <Choice icon={<Truck size={28} color={Palette.primary[500]} />} title="Me faire livrer" text="Place ta position sur la carte. Un livreur t’apporte le colis." price="Prix selon la distance" onPress={() => setStep('carte')} />
            <Choice icon={<Store size={28} color={Palette.primary[500]} />} title="Retrait en boutique" text="Tu vas chercher le colis chez le vendeur, avec ton code QR." price="Sans frais" onPress={() => setStep('retrait')} />
          </>
        ) : null}

        {step === 'carte' ? <MapPointPicker value={point} onChange={(next) => { setPoint(next); setPlaceName(''); }} onPlaceName={setPlaceName} hint="Le livreur viendra à ce point exact." /> : null}

        {step === 'trajet' && point && quote.data ? (
          <>
            <DelayPicker value={delay} onChange={(days) => { setDelay(days); setError(''); }} />
            <RouteMap shops={placedShops(quote.data.boutiques)} customer={point} />
            <Card style={styles.route}>
              {quote.data.boutiques.map((shop, index) => <RouteStop key={shop.id} label={index ? 'Puis' : 'Départ'} name={shop.nom} />)}
              <RouteStop label="Arrivée" name={placeName || 'Ta position'} last />
            </Card>
          </>
        ) : null}

        {step === 'retrait' ? (
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>{shops.length > 1 ? 'Tu récupères tes articles chez' : 'Tu récupères ta commande chez'}</Text>
            {shops.map((shop) => <ShopLine key={shop.id} shop={shop} />)}
            <Text style={styles.muted}>Dès que le paiement est confirmé, la position de la boutique s’affiche sur la carte avec l’itinéraire.</Text>
          </Card>
        ) : null}

        {step === 'choix' || step === 'retrait' ? (
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Ta commande</Text>
            {items.map((item) => <PriceLine key={item.id} label={`${item.name} × ${item.quantity}`} value={formatCurrency(item.price * item.quantity)} />)}
          </Card>
        ) : null}
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        {mode === 'livraison' ? (
          <>
            <PriceLine label="Commande" value={formatCurrency(getTotalPrice())} />
            <PriceLine label={`Livraison${kilometers ? `, ${kilometers}` : ''}`} value={quote.data ? formatCurrency(quote.data.total) : quote.error ? 'Indisponible' : point ? 'Calcul…' : 'Place l’épingle'} />
          </>
        ) : null}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>{mode === 'livraison' && !quote.data ? 'Total sans livraison' : 'Total'}</Text>
          <Text style={styles.total}>{formatCurrency(total)}</Text>
        </View>
        {error || quote.error ? <Text accessibilityRole="alert" style={styles.error}>{error || quote.error}</Text> : null}
        {step === 'carte' ? <Button title="Livrer ici" onPress={() => setStep('trajet')} disabled={!quote.data} size="lg" fullWidth icon="arrow-forward" iconPosition="right" /> : null}
        {step === 'trajet' || step === 'retrait' ? <Button title={busy ? 'Ouverture de FedaPay…' : `Payer ${formatCurrency(total)}`} onPress={() => void startPayment()} disabled={busy || !items.length} size="lg" fullWidth icon="lock-closed-outline" /> : null}
      </SafeAreaView>
    </SafeAreaView>
  );
}

/** Pour quand le client espère sa commande : réponse obligatoire avant de payer. */
function DelayPicker({ value, onChange }: { value: number | null; onChange: (days: number) => void }) {
  return (
    <Card style={styles.card}>
      <View style={styles.delayHead}><Text style={styles.sectionTitle}>Recevoir au plus tard</Text><Text style={styles.required}>Obligatoire</Text></View>
      <View accessibilityRole="radiogroup" style={styles.delays}>
        {delayChoices().map((choice) => {
          const chosen = choice.days === value;
          return (
            <Pressable key={choice.days} accessibilityRole="radio" accessibilityState={{ checked: chosen }} accessibilityLabel={`${choice.label}, ${choice.date}`} onPress={() => onChange(choice.days)} style={[styles.delay, chosen && styles.delayChosen]}>
              <Text style={styles.sectionTitle}>{choice.label}</Text>
              <Text style={styles.muted}>{choice.date}</Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

function Choice({ icon, title, text, price, onPress }: { icon: ReactNode; title: string; text: string; price: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.choice, pressed && styles.choicePressed]}>
      <View style={styles.choiceIcon}>{icon}</View>
      <View style={styles.choiceText}>
        <Text style={styles.choiceTitle}>{title}</Text>
        <Text style={styles.muted}>{text}</Text>
        <Text style={styles.choicePrice}>{price}</Text>
      </View>
      <ArrowRight size={20} color={Palette.primary[500]} />
    </Pressable>
  );
}

function PriceLine({ label, value }: { label: string; value: string }) {
  return <View style={styles.summaryLine}><Text style={styles.summaryLabel}>{label}</Text><Text style={styles.lineTotal}>{value}</Text></View>;
}

function ShopLine({ shop }: { shop: PickupShop }) {
  return (
    <View style={styles.shopLine}>
      <View style={styles.shopIcon}><Store size={18} color={Palette.primary[500]} /></View>
      <View style={styles.choiceText}><Text style={styles.sectionTitle}>{shop.nom}</Text>{shop.address ? <Text style={styles.muted}>{shop.address}</Text> : null}</View>
    </View>
  );
}

function RouteStop({ label, name, last }: { label: string; name: string; last?: boolean }) {
  return (
    <View style={styles.stop}>
      <View style={styles.stopRail}><View style={[styles.stopDot, last && styles.stopDotLast]} />{last ? null : <View style={styles.stopLine} />}</View>
      <View style={[styles.stopText, last && styles.stopTextLast]}><Text style={styles.muted}>{label}</Text><Text style={styles.sectionTitle}>{name}</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.background },
  loading: { flex: 1 },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  progressBar: { width: 40, height: 5, borderRadius: 3, backgroundColor: Palette.primary[100] },
  progressOn: { backgroundColor: Palette.primary[500] },
  content: { padding: Spacing.four, gap: Spacing.three },
  card: { gap: Spacing.three },
  muted: { color: Palette.textSecondary, fontSize: 13.5, lineHeight: 19 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Palette.text },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderColor: Palette.border, borderRadius: 20, padding: 18, backgroundColor: Palette.surface },
  choicePressed: { borderColor: Palette.primary[500], transform: [{ scale: 0.985 }] },
  choiceIcon: { width: 58, height: 58, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: Palette.primary[50] },
  choiceText: { flex: 1, gap: 3 },
  choiceTitle: { fontSize: 18, fontWeight: '800', color: Palette.text },
  choicePrice: { marginTop: 4, fontSize: 13.5, fontWeight: '700', color: Palette.primary[500] },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  summaryLabel: { flex: 1, color: Palette.textSecondary, fontSize: 13.5, lineHeight: 19 },
  lineTotal: { fontSize: 14, fontWeight: '700', color: Palette.text },
  shopCard: { gap: Spacing.three },
  shopLine: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shopIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Palette.primary[50] },
  directions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, borderRadius: 999, backgroundColor: '#8A1538' },
  directionsText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  delayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  required: { color: Palette.primary[500], fontSize: 13, fontWeight: '700' },
  delays: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  delay: { flexGrow: 1, flexBasis: '45%', minHeight: 58, justifyContent: 'center', borderWidth: 1.5, borderColor: Palette.border, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  delayChosen: { borderColor: Palette.primary[500], backgroundColor: Palette.primary[50] },
  route: { gap: 0 },
  stop: { flexDirection: 'row', gap: 12 },
  stopRail: { width: 14, alignItems: 'center', paddingTop: 3 },
  stopDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 4, borderColor: Palette.primary[500], backgroundColor: Palette.surface },
  stopDotLast: { backgroundColor: Palette.primary[500] },
  stopLine: { flex: 1, width: 3, backgroundColor: Palette.primary[500], marginBottom: -4 },
  stopText: { flex: 1, paddingBottom: 16 },
  stopTextLast: { paddingBottom: 0 },
  footer: { gap: 8, borderTopWidth: 1, borderTopColor: Palette.border, backgroundColor: Palette.surface, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { fontSize: 15, fontWeight: '700', color: Palette.text },
  total: { fontSize: 24, fontWeight: '900', color: Palette.primary[500] },
  error: { color: Palette.danger.base, fontSize: 13, lineHeight: 19 },
  resultWrap: { flex: 1, justifyContent: 'center', padding: Spacing.four },
  resultTitle: { fontSize: 21, fontWeight: '900', color: Palette.text },
});
