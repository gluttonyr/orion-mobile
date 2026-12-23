import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Bike, CheckCircle2, LogOut, MapPin, Navigation, PackageCheck, Phone, QrCode, Store } from "lucide-react-native";
import { Text } from "@/components/ui/OrionText";
import { NotificationBell } from "@/components/NotificationBell";
import { Woven } from "@/components/orion/Motifs";
import { ui } from "@/constants/scheme";
import { useAuth } from "@/features/auth/hooks";
import { useToast } from "@/store/toast-store";
import { HandoverModal } from "@/features/livreur/HandoverModal";
import { NEXT_STEP, courierApi, errorMessage, type Course, type CourierProfile } from "@/features/livreur/api";

const STATUS: Record<Course["statut"], { label: string; tone: "gold" | "brand" | "blue" | "green" }> = {
  attribuee: { label: "À récupérer", tone: "gold" },
  recuperee: { label: "Colis en main", tone: "brand" },
  en_route: { label: "En route", tone: "blue" },
  livree: { label: "Livrée", tone: "green" },
};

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
    const next = NEXT_STEP[course.statut];
    if (!next) return;
    const confirmText = next.statut === "recuperee"
      ? `Confirmez que vous avez le colis de la commande ${course.commande.reference}.`
      : `Confirmez que vous partez livrer la commande ${course.commande.reference}.`;
    confirm(next.label, confirmText, "Confirmer", async () => {
        setBusy(course.id);
        try {
          const updated = await courierApi.advance(course.id, next.statut);
          setCourses((items) => items?.map((item) => item.id === updated.id ? updated : item) ?? items);
          showToast(next.statut === "recuperee" ? "Colis récupéré. Partez livrer quand vous êtes prêt." : "Bonne route ! Montrez-vous au client à l’arrivée.");
        } catch (reason) {
          showToast(errorMessage(reason, "Cette étape n’a pas pu être enregistrée."), "error");
          void load();
        } finally { setBusy(null); }
    });
  };

  const delivered = (updated: Course) => {
    setHanding(null);
    setCourses((items) => items?.map((item) => item.id === updated.id ? updated : item) ?? items);
    showToast(`Commande ${updated.commande.reference} livrée. Bravo !`);
  };

  const confirmLogout = () => confirm("Se déconnecter ?", "Vous ne recevrez plus vos courses sur ce téléphone.", "Se déconnecter", () => { void logout(); }, true);

  const active = courses?.filter((course) => course.statut !== "livree") ?? [];
  const done = courses?.filter((course) => course.statut === "livree") ?? [];
  const name = profile ? `${profile.prenom}`.trim() : user?.prenom ?? "";

  return <SafeAreaView style={styles.safe} edges={["top"]}>
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={ui.brand} colors={[ui.brand]} />}>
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
        <Text style={styles.section}>Mes courses {active.length ? `(${active.length})` : ""}</Text>
        {active.length ? active.map((course) => <CourseCard key={course.id} course={course} busy={busy === course.id} onAdvance={() => advance(course)} onHandOver={() => setHanding(course)} />)
          : <View style={styles.empty}><PackageCheck size={26} color={ui.brand} /><Text style={styles.emptyTitle}>Aucune course pour l’instant</Text><Text style={styles.emptyText}>Restez disponible : dès que votre gestionnaire vous attribue une commande, elle apparaît ici. Tirez vers le bas pour actualiser.</Text></View>}

        {done.length ? <>
          <Text style={styles.section}>Livrées récemment</Text>
          {done.slice(0, 10).map((course) => <View key={course.id} style={styles.doneRow}>
            <CheckCircle2 size={18} color="#1F7041" />
            <View style={styles.flex}><Text style={styles.doneRef}>{course.commande.reference}</Text><Text style={styles.doneMeta}>{course.client.nom || "Client"} · {time(course.dates.livree)}</Text></View>
          </View>)}
        </> : null}
      </> : null}
    </ScrollView>
    <HandoverModal course={handing} onClose={() => setHanding(null)} onDelivered={delivered} />
  </SafeAreaView>;
}

function CourseCard({ course, busy, onAdvance, onHandOver }: { course: Course; busy: boolean; onAdvance: () => void; onHandOver: () => void }) {
  const status = STATUS[course.statut];
  const next = NEXT_STEP[course.statut];
  const pickupFirst = course.statut === "attribuee";
  return <View style={styles.card}>
    <View style={styles.cardHead}>
      <View style={styles.flex}><Text style={styles.cardRef}>{course.commande.reference}</Text><Text style={styles.cardMeta}>{course.commande.articles.join(", ") || "Commande Orion"}</Text></View>
      <View style={[styles.badge, styles[`badge_${status.tone}`]]}><Text style={[styles.badgeText, styles[`badgeText_${status.tone}`]]}>{status.label}</Text></View>
    </View>

    <View style={[styles.stop, pickupFirst && styles.stopCurrent]}>
      <View style={styles.stopIcon}><Store size={16} color={ui.brand} /></View>
      <View style={styles.flex}>
        <Text style={styles.stopLabel}>1. Récupérer chez</Text>
        {course.boutiques.length ? course.boutiques.map((shop) => <View key={shop.id} style={styles.stopLine}>
          <Text style={styles.stopName}>{shop.nom}</Text>
          {shop.adresse ? <Text style={styles.stopText}>{shop.adresse}</Text> : null}
          {isLink(shop.localisation) ? <Pressable onPress={() => open(shop.localisation!)} accessibilityRole="link" style={styles.linkRow}><Navigation size={14} color={ui.brand} /><Text style={styles.link}>Itinéraire vers la boutique</Text></Pressable> : null}
        </View>) : <Text style={styles.stopText}>Boutique non renseignée, appelez votre gestionnaire.</Text>}
      </View>
    </View>

    <View style={[styles.stop, !pickupFirst && styles.stopCurrent]}>
      <View style={styles.stopIcon}><MapPin size={16} color={ui.brand} /></View>
      <View style={styles.flex}>
        <Text style={styles.stopLabel}>2. Livrer à</Text>
        <Text style={styles.stopName}>{course.client.nom || "Client"}</Text>
        {isLink(course.adresse) ? <Pressable onPress={() => open(course.adresse!)} accessibilityRole="link" style={styles.linkRow}><Navigation size={14} color={ui.brand} /><Text style={styles.link}>Itinéraire vers le client</Text></Pressable> : course.adresse ? <Text style={styles.stopText}>{course.adresse}</Text> : null}
        {course.client.telephone ? <Pressable onPress={() => open(`tel:${course.client.telephone!.replace(/\s/g, "")}`)} accessibilityRole="button" style={styles.linkRow}><Phone size={14} color={ui.brand} /><Text style={styles.link}>Appeler {course.client.telephone}</Text></Pressable> : null}
      </View>
    </View>

    {next ? <Pressable onPress={onAdvance} disabled={busy} accessibilityRole="button" style={({ pressed }) => [styles.action, pressed && styles.actionPressed, busy && styles.actionBusy]}>
      {busy ? <ActivityIndicator color={ui.onBrand} /> : <Text style={styles.actionText}>{next.label}</Text>}
    </Pressable> : <Pressable onPress={onHandOver} accessibilityRole="button" style={({ pressed }) => [styles.handover, pressed && styles.actionPressed]}>
      <QrCode size={20} color={ui.onGold} /><Text style={styles.handoverText}>Scanner le code du client</Text>
    </Pressable>}
    {course.statut === "recuperee" ? <Pressable onPress={onHandOver} accessibilityRole="button" style={styles.linkRow}><QrCode size={14} color={ui.brand} /><Text style={styles.link}>Déjà chez le client ? Scanner son code</Text></Pressable> : null}
    {course.dates.attribuee ? <Text style={styles.footnote}>Attribuée le {time(course.dates.attribuee)}{course.frais ? ` · Frais ${money(course.frais)}` : ""}</Text> : null}
  </View>;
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
  empty: { alignItems: "center", gap: 8, borderRadius: 18, borderWidth: 1, borderColor: ui.line, borderStyle: "dashed", backgroundColor: ui.surface, padding: 22 },
  emptyTitle: { color: ui.ink, fontSize: 16, fontWeight: "800" },
  emptyText: { color: ui.muted, fontSize: 13.5, lineHeight: 19, textAlign: "center" },
  card: { borderRadius: 20, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, padding: 14, gap: 10 },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  cardRef: { color: ui.ink, fontSize: 17, fontWeight: "800" },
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
  stop: { flexDirection: "row", gap: 10, borderRadius: 14, backgroundColor: ui.canvas, padding: 12, opacity: 0.72 },
  stopCurrent: { opacity: 1, borderWidth: 1, borderColor: ui.brand },
  stopIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: ui.brandSoft, alignItems: "center", justifyContent: "center" },
  stopLabel: { color: ui.brand, fontSize: 12, fontWeight: "800" },
  stopLine: { marginTop: 4 },
  stopName: { color: ui.ink, fontSize: 15, fontWeight: "700", marginTop: 2 },
  stopText: { color: ui.muted, fontSize: 13, marginTop: 2 },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6 },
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
