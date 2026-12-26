import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, BackHandler, Image, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { ArrowLeft, Bike, CheckCircle2, ChevronRight, LogOut, MapPin, Navigation, PackageCheck, Phone, QrCode, ShoppingBag, Store } from "lucide-react-native";
import { Text } from "@/components/ui/OrionText";
import { NotificationBell } from "@/components/NotificationBell";
import { Woven } from "@/components/orion/Motifs";
import { ui } from "@/constants/scheme";
import { useAuth } from "@/features/auth/hooks";
import { useNotifications } from "@/store/notifications-store";
import { useToast } from "@/store/toast-store";
import { HandoverModal } from "@/features/livreur/HandoverModal";
import { useSharePosition, type ShareState } from "@/features/livreur/useSharePosition";
import { LiveMap } from "@/components/map/LiveMap";
import { uploadedImageUrl } from "@/features/redesign/mappers";
import { DeadlineTag } from "@/features/livreur/DeadlineTag";
import { courierApi, errorMessage, nextStep, type Course, type CourierProfile } from "@/features/livreur/api";

const STATUS: Record<Course["statut"], { label: string; tone: "gold" | "brand" | "blue" | "green" }> = {
  attribuee: { label: "À récupérer", tone: "gold" },
  recuperee: { label: "Colis en main", tone: "brand" },
  en_route: { label: "En route", tone: "blue" },
  livree: { label: "Livrée", tone: "green" },
};

const ORDER: Record<Course["statut"], number> = { en_route: 0, recuperee: 1, attribuee: 2, livree: 3 };
/** « 2 × Sandales, Sac tissé » */
const articlesText = ({ commande }: Course) => commande.lignes.map((line) => line.quantite > 1 ? `${line.quantite} × ${line.nom}` : line.nom).join(", ") || "Commande Orion";

const REFRESH_MS = 30_000;
/** Sur le web, react-native-web colore le bouton actif à part : on le garde blanc comme sur téléphone. */
const webThumb = (Platform.OS === "web" ? { activeThumbColor: "#FFFFFF" } : {}) as object;
const isLink = (value: string | null | undefined): value is string => Boolean(value && /^https:\/\//.test(value));
const time = (value: string | null) => value ? new Date(value).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
const money = (value: number) => `${Math.round(value).toLocaleString("fr-FR")} FCFA`;

/** Alert.alert n'affiche rien sur le web : on passe alors par la boîte de confirmation du navigateur. */
function confirm(title: string, message: string, confirmLabel: string, onConfirm: () => void, destructive = false) {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Annuler", style: "cancel" },
    { text: confirmLabel, style: destructive ? "destructive" : "default", onPress: onConfirm },
  ]);
}

function open(url: string) {
  void Linking.openURL(url).catch(() => Alert.alert("Ouverture impossible", "Aucune application ne peut ouvrir ce lien sur ce téléphone."));
}

export default function CourierHome() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<CourierProfile | null>(null);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [savingAvailability, setSavingAvailability] = useState(false);
  const known = useRef<Set<number> | null>(null);
  const [handing, setHanding] = useState<Course | null>(null);
  // Le détail reste dans le même écran : le suivi de position continue quand on passe de la liste au détail.
  const [openId, setOpenId] = useState<number | null>(null);
  const scroll = useRef<ScrollView>(null);
  const openCourse = (id: number | null) => { setOpenId(id); scroll.current?.scrollTo({ y: 0, animated: false }); };
  useEffect(() => {
    if (openId === null) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => { setOpenId(null); return true; });
    return () => back.remove();
  }, [openId]);

  const load = useCallback(async () => {
    try {
      const result = await courierApi.mine();
      // Nouvelle course attribuée depuis le dernier chargement : on prévient le livreur.
      const ids = new Set(result.livraisons.map((course) => course.id));
      if (known.current && result.livraisons.some((course) => !known.current!.has(course.id) && course.statut === "attribuee")) {
        showToast("Nouvelle course attribuée.", "info");
      }
      known.current = ids;
      setProfile(result.livreur);
      setCourses(result.livraisons);
      setError("");
    } catch (reason) {
      const status = (reason as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403) {
        showToast(errorMessage(reason, "Ce compte livreur est suspendu. Contactez votre gestionnaire."), "error");
        void logout();
        return;
      }
      setError(errorMessage(reason, "Impossible de charger vos courses. Vérifiez votre connexion."));
    }
  }, [logout, showToast]);

  // Relecture régulière tant que l'écran est affiché.
  useFocusEffect(useCallback(() => {
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]));
  // Une notification vient d'arriver : la course s'affiche sans attendre la prochaine relecture.
  const latestNotification = useNotifications().items[0]?.id;
  useEffect(() => { if (latestNotification) void load(); }, [latestNotification, load]);
  useEffect(() => { if (!user) known.current = null; }, [user]);

  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const toggleAvailability = async (value: boolean) => {
    if (!profile) return;
    setSavingAvailability(true);
    setProfile({ ...profile, disponible: value });
    try {
      const result = await courierApi.setAvailable(value);
      setProfile((current) => current ? { ...current, disponible: result.disponible } : current);
      showToast(result.disponible ? "Vous êtes disponible pour de nouvelles courses." : "Vous êtes indisponible.", "info");
    } catch (reason) {
      setProfile((current) => current ? { ...current, disponible: !value } : current);
      showToast(errorMessage(reason, "Changement impossible."), "error");
    } finally { setSavingAvailability(false); }
  };

  const advance = (course: Course) => {
    const next = nextStep(course, courses ?? []);
    if (!next) return;
    confirm(next.label, next.question, "Oui", async () => {
        setBusy(course.id);
        try {
          const updated = await courierApi.advance(course.id, next.statut);
          setCourses((items) => items?.map((item) => item.id === updated.id ? updated : item) ?? items);
          showToast(next.statut === "recuperee" ? "Colis récupéré. Livrez-le après la livraison en cours." : "Livraison commencée. Bonne route !");
          scroll.current?.scrollTo({ y: 0, animated: true });
        } catch (reason) {
          showToast(errorMessage(reason, "Cette étape n’a pas pu être enregistrée."), "error");
          void load();
        } finally { setBusy(null); }
    });
  };

  const delivered = (updated: Course) => {
    setHanding(null);
    openCourse(null);
    setCourses((items) => items?.map((item) => item.id === updated.id ? updated : item) ?? items);
    showToast(`Commande ${updated.commande.reference} livrée. Bravo !`);
  };

  const confirmLogout = () => confirm("Se déconnecter ?", "Vous ne recevrez plus vos courses sur ce téléphone.", "Se déconnecter", () => { void logout(); }, true);

  const active = (courses?.filter((course) => course.statut !== "livree") ?? []).sort((a, b) => ORDER[a.statut] - ORDER[b.statut]);
  const opened = openId === null ? null : courses?.find((course) => course.id === openId) ?? null;
  // Le partage démarre quand le colis est récupéré et s’arrête à la remise.
  const [shareAttempt, setShareAttempt] = useState(0);
  const share = useSharePosition(Boolean(user) && active.some((course) => course.statut === "recuperee" || course.statut === "en_route"), shareAttempt);
  const done = courses?.filter((course) => course.statut === "livree") ?? [];
  const name = profile ? `${profile.prenom}`.trim() : user?.prenom ?? "";

  if (openId !== null) return <SafeAreaView style={styles.safe} edges={["top"]}>
    <ScrollView ref={scroll} contentContainerStyle={styles.content}>
      <Pressable onPress={() => openCourse(null)} accessibilityRole="button" style={styles.back}><ArrowLeft size={20} color={ui.brand} /><Text style={styles.link}>Mes livraisons</Text></Pressable>
      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
      {opened ? <CourseDetail key={opened.id} course={opened} courses={courses ?? []} busy={busy === opened.id} share={share} banner={<ShareBanner share={share} onRetry={() => setShareAttempt((value) => value + 1)} />} onAdvance={() => advance(opened)} onHandOver={() => setHanding(opened)} />
        : <View style={styles.empty}><PackageCheck size={26} color={ui.brand} /><Text style={styles.emptyTitle}>Cette livraison n’est plus dans votre liste</Text><Text style={styles.emptyText}>Votre gestionnaire l’a peut-être confiée à quelqu’un d’autre.</Text></View>}
    </ScrollView>
    <HandoverModal course={handing} onClose={() => setHanding(null)} onDelivered={delivered} />
  </SafeAreaView>;

  return <SafeAreaView style={styles.safe} edges={["top"]}>
    <ScrollView ref={scroll} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={ui.brand} colors={[ui.brand]} />}>
      <Woven style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}><Bike size={22} color={ui.onGold} /></View>
          <View style={styles.flex}>
            <Text style={styles.heroKicker}>Espace livreur</Text>
            <Text style={styles.heroName} numberOfLines={1}>Bonjour {name || "livreur"}</Text>
          </View>
          <NotificationBell style={styles.logout} color="#F6DFE6" />
          <Pressable onPress={confirmLogout} hitSlop={10} accessibilityRole="button" accessibilityLabel="Se déconnecter" style={styles.logout}><LogOut size={18} color="#F6DFE6" /></Pressable>
        </View>
        <View style={styles.availability}>
          <View style={styles.flex}>
            <Text style={styles.availabilityTitle}>{profile?.disponible ? "Disponible" : "Indisponible"}</Text>
            <Text style={styles.availabilityText}>{profile?.disponible ? "Votre gestionnaire peut vous attribuer des courses." : "Activez quand vous êtes prêt à livrer."}</Text>
          </View>
          <Switch value={Boolean(profile?.disponible)} onValueChange={(value) => void toggleAvailability(value)} disabled={!profile || savingAvailability} trackColor={{ false: "rgba(255,255,255,0.25)", true: ui.gold }} thumbColor="#FFFFFF" {...webThumb} accessibilityLabel="Disponible pour des courses" />
        </View>
      </Woven>

      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text><Pressable onPress={() => void refresh()} accessibilityRole="button"><Text style={styles.retry}>Réessayer</Text></Pressable></View> : null}
      {!courses && !error ? <ActivityIndicator color={ui.brand} style={styles.loader} /> : null}

      {courses ? <>
        <ShareBanner share={share} onRetry={() => setShareAttempt((value) => value + 1)} />
        <Text style={styles.section}>Mes livraisons {active.length ? `(${active.length})` : ""}</Text>
        {active.length ? active.map((course) => <CourseRow key={course.id} course={course} onOpen={() => openCourse(course.id)} />)
          : <View style={styles.empty}><PackageCheck size={26} color={ui.brand} /><Text style={styles.emptyTitle}>Aucune livraison pour l’instant</Text><Text style={styles.emptyText}>Restez disponible : dès que votre gestionnaire vous confie une commande, elle apparaît ici. Tirez vers le bas pour actualiser.</Text></View>}

        {done.length ? <>
          <Text style={styles.section}>Livrées récemment</Text>
          {done.slice(0, 10).map((course) => <View key={course.id} style={styles.doneRow}>
            <CheckCircle2 size={18} color="#1F7041" />
            <View style={styles.flex}><Text style={styles.doneRef}>{course.client.nom || "Client"}</Text><Text style={styles.doneMeta}>{articlesText(course)} · {time(course.dates.livree)}</Text></View>
          </View>)}
        </> : null}
      </> : null}
    </ScrollView>
    <HandoverModal course={handing} onClose={() => setHanding(null)} onDelivered={delivered} />
  </SafeAreaView>;
}

/** Dit clairement au livreur si le client voit sa position, et ce qu'il doit faire sinon. */
function ShareBanner({ share, onRetry }: { share: ShareState; onRetry: () => void }) {
  if (share.status === "off") return null;
  if (share.status === "refused") return <View style={styles.errorBox}>
    <Text style={styles.errorText}>Le client ne voit pas votre position. Activez la localisation du téléphone et autorisez Orion à l’utiliser.</Text>
    <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}><Text style={styles.retry}>Réessayer</Text></Pressable>
    {Platform.OS !== "web" ? <Pressable onPress={() => void Linking.openSettings()} accessibilityRole="button" hitSlop={8}><Text style={styles.retry}>Ouvrir les réglages</Text></Pressable> : null}
  </View>;
  const live = share.status === "live";
  return <View style={[styles.share, live && styles.shareLive]}>
    <View style={[styles.shareDot, live && styles.shareDotLive]} />
    <View style={styles.flex}>
      <Text style={styles.shareTitle}>{live ? "Suivi en cours" : share.status === "starting" ? "Démarrage du suivi…" : "Suivi interrompu, nouvel essai…"}</Text>
      <Text style={styles.shareText}>{share.status === "offline" ? "Vérifiez votre connexion et la localisation du téléphone." : "Gardez cette page ouverte : le client et votre gestionnaire voient votre position jusqu’à la remise du colis."}</Text>
    </View>
  </View>;
}

function Badge({ course }: { course: Course }) {
  const status = STATUS[course.statut];
  return <View style={[styles.badge, styles[`badge_${status.tone}`]]}><Text style={[styles.badgeText, styles[`badgeText_${status.tone}`]]}>{status.label}</Text></View>;
}

function Thumb({ image }: { image?: string | null }) {
  return <View style={styles.thumb}>{image ? <Image source={{ uri: uploadedImageUrl(image) }} style={styles.thumbImage} /> : <ShoppingBag size={20} color={ui.brand} />}</View>;
}

/** Une livraison confiée, dans la liste : à qui, quoi, et où en est-on. */
function CourseRow({ course, onOpen }: { course: Course; onOpen: () => void }) {
  const shops = course.boutiques.map((shop) => shop.nom).join(", ");
  return <Pressable onPress={onOpen} accessibilityRole="button" style={({ pressed }) => [styles.row, course.statut === "en_route" && styles.rowCurrent, pressed && styles.rowPressed]}>
    <Thumb image={course.commande.lignes.find((line) => line.image)?.image} />
    <View style={styles.rowMain}>
      <Text style={styles.rowName}>{course.client.nom || "Client"}</Text>
      <Text style={styles.rowItems}>{articlesText(course)}</Text>
      <Text style={styles.cardMeta}>{course.statut === "attribuee" ? `À récupérer chez ${shops || "la boutique"}` : course.statut === "en_route" ? "Livraison en cours" : "Colis en main, à livrer ensuite"}</Text>
      <View style={styles.rowBadge}><Badge course={course} /><DeadlineTag delivery={course} /></View>
    </View>
    <ChevronRight size={20} color={ui.muted} />
  </Pressable>;
}

/** Le détail suit le travail : d'abord où récupérer le colis, puis la carte en direct jusqu'au client. */
function CourseDetail({ course, courses, busy, share, banner, onAdvance, onHandOver }: { course: Course; courses: Course[]; busy: boolean; share: ShareState; banner: ReactNode; onAdvance: () => void; onHandOver: () => void }) {
  const { height } = useWindowDimensions();
  const mapHeight = Math.max(300, Math.min(540, Math.round(height * 0.5)));
  const next = nextStep(course, courses);
  const pickup = course.statut === "attribuee";
  const delivered = course.statut === "livree";
  const guided = share.livraisonId === course.id;
  const shopPoints = course.boutiques.flatMap((shop) => shop.point ? [shop.point] : []);

  const shops = <View key="shops" style={styles.card}>
    <View style={styles.blockHead}><Store size={17} color={ui.brand} /><Text style={styles.blockTitle}>Récupérer chez</Text></View>
    {course.boutiques.length ? course.boutiques.map((shop) => <View key={shop.id}>
      <Text style={styles.placeName}>{shop.nom}</Text>
      {shop.adresse ? <Text style={styles.stopText}>{shop.adresse}</Text> : null}
      {pickup && isLink(shop.localisation) ? <Pressable onPress={() => open(shop.localisation!)} accessibilityRole="link" style={styles.linkRow}><Navigation size={16} color={ui.brand} /><Text style={styles.link}>Itinéraire vers la boutique</Text></Pressable> : null}
    </View>) : <Text style={styles.stopText}>Boutique non renseignée, appelez votre gestionnaire.</Text>}
  </View>;
  const customer = <View key="customer" style={styles.card}>
    <View style={styles.blockHead}><MapPin size={17} color={ui.brand} /><Text style={styles.blockTitle}>Livrer à</Text></View>
    <Text style={styles.placeName}>{course.client.nom || "Client"}</Text>
    {course.adresse && !isLink(course.adresse) ? <Text style={styles.stopText}>{course.adresse}</Text> : null}
    {!delivered && course.client.telephone ? <Pressable onPress={() => open(`tel:${course.client.telephone!.replace(/\s/g, "")}`)} accessibilityRole="button" style={styles.linkRow}><Phone size={16} color={ui.brand} /><Text style={styles.link}>Appeler {course.client.telephone}</Text></Pressable> : null}
    {!delivered && isLink(course.adresse) ? <Pressable onPress={() => open(course.adresse!)} accessibilityRole="link" style={styles.linkRow}><Navigation size={16} color={ui.brand} /><Text style={styles.link}>Itinéraire vers le client</Text></Pressable> : null}
  </View>;

  return <>
    <View style={styles.cardHead}>
      <View style={styles.flex}><Text style={styles.detailTitle}>{pickup ? "Allez récupérer le colis" : delivered ? "Livraison terminée" : course.statut === "en_route" ? `En route vers ${course.client.nom || "le client"}` : "Colis en main"}</Text><Text style={styles.cardMeta}>{course.commande.reference}</Text></View>
      <Badge course={course} />
    </View>
    <DeadlineTag delivery={course} />
    {pickup && shopPoints.length ? <LiveMap key="retrait" destination={null} pins={shopPoints} position={null} height={mapHeight} /> : null}
    {!pickup && !delivered ? <>
      {guided && share.arrivee ? <Text style={styles.arrival}>{share.arrivee.distanceKm.toLocaleString("fr-FR")} km · environ {share.arrivee.minutes} min</Text> : null}
      {course.point || share.position ? <LiveMap key="livraison" destination={course.point} position={share.position} trajet={guided ? share.trajet : null} ancien={share.status !== "live"} height={mapHeight} /> : null}
      {banner}
    </> : null}

    {delivered ? null : <>
      {next ? <Pressable onPress={onAdvance} disabled={busy} accessibilityRole="button" style={({ pressed }) => [styles.action, pressed && styles.actionPressed, busy && styles.actionBusy]}>
        {busy ? <ActivityIndicator color={ui.onBrand} /> : <Text style={styles.actionText}>{next.label}</Text>}
      </Pressable> : <Pressable onPress={onHandOver} accessibilityRole="button" style={({ pressed }) => [styles.handover, pressed && styles.actionPressed]}>
        <QrCode size={20} color={ui.onGold} /><Text style={styles.handoverText}>Remettre le colis</Text>
      </Pressable>}
      {next && !pickup ? <Pressable onPress={onHandOver} accessibilityRole="button" style={styles.linkRow}><QrCode size={16} color={ui.brand} /><Text style={styles.link}>Déjà chez le client ? Remettre le colis</Text></Pressable> : null}
    </>}

    {pickup ? [shops, customer] : [customer, shops]}
    <View style={styles.card}>
      <View style={styles.blockHead}><ShoppingBag size={17} color={ui.brand} /><Text style={styles.blockTitle}>Articles</Text></View>
      {course.commande.lignes.map((line, index) => <View key={`${line.nom}-${index}`} style={styles.line}><Thumb image={line.image} /><Text style={styles.lineName}>{line.nom}</Text><Text style={styles.rowItems}>× {line.quantite}</Text></View>)}
    </View>
    {course.dates.attribuee ? <Text style={styles.footnote}>Confiée le {time(course.dates.attribuee)}{course.frais ? ` · Frais de livraison ${money(course.frais)}` : ""}</Text> : null}
  </>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ui.canvas },
  content: { padding: 16, paddingBottom: 48, gap: 12 },
  flex: { flex: 1, minWidth: 0 },
  hero: { borderRadius: 24, padding: 18, gap: 16, overflow: "hidden" },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  heroIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: ui.gold, alignItems: "center", justifyContent: "center" },
  heroKicker: { color: "#F6DFE6", fontSize: 12, fontWeight: "700" },
  heroName: { color: "#FFFFFF", fontSize: 22, fontWeight: "800" },
  logout: { width: 40, height: 40, borderRadius: 20, borderWidth: 0, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },
  availability: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.18)", padding: 14 },
  availabilityTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  availabilityText: { color: "#F6DFE6", fontSize: 13, marginTop: 2 },
  section: { color: ui.ink, fontSize: 17, fontWeight: "800", marginTop: 8 },
  loader: { marginTop: 32 },
  errorBox: { borderRadius: 14, backgroundColor: ui.brandSoft, padding: 14, gap: 6 },
  errorText: { color: ui.ink, fontSize: 14 },
  retry: { color: ui.brand, fontSize: 14, fontWeight: "800" },
  share: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 14, backgroundColor: ui.goldSoft, padding: 14 },
  shareLive: { backgroundColor: "#E2F3E8" },
  shareDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: ui.gold },
  shareDotLive: { backgroundColor: "#1F9D55" },
  shareTitle: { color: "#1E1418", fontSize: 15, fontWeight: "800" },
  shareText: { color: "#4A3F43", fontSize: 13, lineHeight: 18, marginTop: 2 },
  arrival: { color: ui.brand, fontSize: 20, fontWeight: "800" },
  empty: { alignItems: "center", gap: 8, borderRadius: 18, borderWidth: 1, borderColor: ui.line, borderStyle: "dashed", backgroundColor: ui.surface, padding: 22 },
  emptyTitle: { color: ui.ink, fontSize: 16, fontWeight: "800" },
  emptyText: { color: ui.muted, fontSize: 13.5, lineHeight: 19, textAlign: "center" },
  card: { borderRadius: 20, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, padding: 14, gap: 10 },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  cardMeta: { color: ui.muted, fontSize: 13, marginTop: 2 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  badge_gold: { backgroundColor: ui.goldSoft },
  badge_brand: { backgroundColor: ui.brandSoft },
  badge_blue: { backgroundColor: "#E6EEFC" },
  badge_green: { backgroundColor: "#E2F3E8" },
  badgeText: { fontSize: 12, fontWeight: "800" },
  badgeText_gold: { color: "#8A5A07" },
  badgeText_brand: { color: ui.brand },
  badgeText_blue: { color: "#2B4F9A" },
  badgeText_green: { color: "#1F7041" },
  back: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, alignSelf: "flex-start" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 20, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, padding: 14 },
  rowCurrent: { borderColor: ui.brand },
  rowPressed: { backgroundColor: ui.brandSoft },
  rowMain: { flex: 1, minWidth: 0, gap: 2 },
  rowName: { color: ui.ink, fontSize: 17, fontWeight: "800" },
  rowItems: { color: ui.ink, fontSize: 14.5 },
  rowBadge: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 6 },
  thumb: { width: 54, height: 54, borderRadius: 13, overflow: "hidden", backgroundColor: ui.brandSoft, alignItems: "center", justifyContent: "center" },
  thumbImage: { width: "100%", height: "100%" },
  detailTitle: { color: ui.ink, fontSize: 22, lineHeight: 27, fontWeight: "800" },
  blockHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  blockTitle: { color: ui.brand, fontSize: 14, fontWeight: "800" },
  placeName: { color: ui.ink, fontSize: 17, fontWeight: "700" },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  lineName: { flex: 1, minWidth: 0, color: ui.ink, fontSize: 15, fontWeight: "700" },
  stopText: { color: ui.muted, fontSize: 13, marginTop: 2 },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  link: { color: ui.brand, fontSize: 14, fontWeight: "700" },
  action: { minHeight: 54, borderRadius: 16, backgroundColor: ui.brand, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  actionPressed: { transform: [{ scale: 0.98 }], backgroundColor: ui.brandDark },
  actionBusy: { opacity: 0.7 },
  actionText: { color: ui.onBrand, fontSize: 16, fontWeight: "800" },
  handover: { minHeight: 54, borderRadius: 16, backgroundColor: ui.gold, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 16 },
  handoverText: { color: ui.onGold, fontSize: 16, fontWeight: "800" },
  footnote: { color: ui.muted, fontSize: 12 },
  doneRow: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, padding: 12 },
  doneRef: { color: ui.ink, fontSize: 14, fontWeight: "700" },
  doneMeta: { color: ui.muted, fontSize: 12.5, marginTop: 1 },
});
