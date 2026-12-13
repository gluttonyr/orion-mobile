import { View, StyleSheet, ScrollView, TouchableOpacity, Image } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSubscription } from "@/features/seller/subscription-context";
import { useStore } from "@/features/seller/boutique-context";
import { useAuth } from "@/features/auth/hooks";
import { uploadedImageUrl } from "@/features/redesign/mappers";
import { AppHeader } from "@/components/AppHeader";
import { BottomTabInset, Spacing } from "@/constants/theme";
import { ui } from "@/constants/scheme";
import { formatCurrency } from "@/lib/format";
import { Text } from "@/components/ui/OrionText";

type Row = { icon: keyof typeof Ionicons.glyphMap; label: string; value?: string | null };

function InfoRows({ rows }: { rows: Row[] }) {
  return (
    <>
      {rows.map(({ icon, label, value }, index) => (
        <View key={label} style={[styles.row, index > 0 && styles.rowDivider]}>
          <View style={styles.rowIcon}><Ionicons name={icon} size={18} color={ui.burgundy} /></View>
          <View style={styles.flex}>
            <Text style={styles.rowLabel}>{label}</Text>
            <Text style={[styles.rowValue, !value && styles.rowEmpty]}>{value || "Non renseigné"}</Text>
          </View>
        </View>
      ))}
    </>
  );
}

/**
 * Profil du commerçant : uniquement les vraies données du compte connecté et de la boutique active.
 * Les modifications passent par les écrans qui enregistrent réellement (mon profil, fiche boutique).
 */
export default function SellerProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { activeStore } = useStore();
  const { subscription } = useSubscription();

  const fullName = [user?.prenom, user?.nom].filter(Boolean).join(" ") || user?.email || "Commerçant Orion";
  const initials = (`${(user?.prenom ?? "")[0] ?? ""}${(user?.nom ?? "")[0] ?? ""}`.toUpperCase() || "O");
  const photo = uploadedImageUrl(user?.image);
  const phone = user?.contact ? `${user.indicatifPays ? `${user.indicatifPays} ` : ""}${user.contact}` : null;
  const storeLogo = uploadedImageUrl(activeStore?.logo);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <AppHeader variant="back" title="Mon profil" subtitle="Votre compte et votre boutique" rightIcon="create-outline" onRight={() => router.push("/account/profile")} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: BottomTabInset }}>
        <View style={styles.hero}>
          <View style={styles.ring}>
            <View style={styles.ringInner}>
              {photo ? <Image source={{ uri: photo }} style={styles.ringImage} /> : <Text style={styles.initials}>{initials}</Text>}
            </View>
          </View>
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={2}>{fullName}</Text>
            <Text style={styles.role}>Commerçant Orion</Text>
          </View>
        </View>

        {subscription ? (
          <TouchableOpacity style={styles.plan} onPress={() => router.push("/seller/subscription")} accessibilityRole="button">
            <View style={styles.flex}>
              <Text style={styles.planLabel}>Abonnement</Text>
              <Text style={styles.planName}>{subscription.titre ?? "—"}</Text>
              <Text style={styles.planMeta}>
                {formatCurrency(subscription.prix ?? 0)} / mois
                {subscription.dateExpiration ? ` · jusqu’au ${new Date(subscription.dateExpiration).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` : ""}
              </Text>
            </View>
            <View style={styles.planButton}><Ionicons name="arrow-forward" size={18} color={ui.onGold} /></View>
          </TouchableOpacity>
        ) : null}

        <Text style={styles.groupLabel}>Informations personnelles</Text>
        <View style={styles.card}>
          <InfoRows rows={[
            { icon: "person-outline", label: "Nom complet", value: fullName },
            { icon: "mail-outline", label: "E-mail", value: user?.email },
            { icon: "call-outline", label: "Téléphone", value: phone },
            { icon: "location-outline", label: "Localisation", value: user?.localisation || user?.adresse },
          ]} />
          <TouchableOpacity style={styles.cardAction} onPress={() => router.push("/account/profile")} accessibilityRole="button">
            <Text style={styles.cardActionText}>Modifier mes informations</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.groupLabel}>Ma boutique</Text>
        {activeStore ? (
          <View style={styles.card}>
            <View style={styles.storeHead}>
              <View style={styles.storeLogo}>
                {storeLogo ? <Image source={{ uri: storeLogo }} style={styles.ringImage} /> : <Ionicons name="storefront" size={22} color={ui.gold} />}
              </View>
              <View style={styles.flex}>
                <Text style={styles.storeName} numberOfLines={1}>{activeStore.nom}</Text>
                {activeStore.category ? <Text style={styles.rowLabel}>{activeStore.category}</Text> : null}
              </View>
            </View>
            {activeStore.description ? <Text style={styles.storeDescription}>{activeStore.description}</Text> : null}
            <InfoRows rows={[{ icon: "map-outline", label: "Adresse", value: activeStore.address }]} />
            <TouchableOpacity style={styles.cardAction} onPress={() => router.push(`/seller/shop/new?id=${activeStore.id}` as any)} accessibilityRole="button">
              <Text style={styles.cardActionText}>Modifier la boutique</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={[styles.card, styles.emptyStore]} onPress={() => router.push("/seller/shop/new")} accessibilityRole="button">
            <Ionicons name="storefront-outline" size={22} color={ui.brand} />
            <Text style={styles.emptyStoreText}>Aucune boutique active. Créez votre étal pour vendre sur Orion.</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ui.canvas },
  flex: { flex: 1 },
  hero: { flexDirection: "row", alignItems: "center", gap: 16, marginHorizontal: 20, marginTop: 8 },
  ring: { width: 84, height: 84, borderRadius: 42, padding: 3, backgroundColor: ui.gold, borderWidth: 2, borderColor: ui.burgundy },
  ringInner: { flex: 1, borderRadius: 38, borderWidth: 3, borderColor: ui.canvas, backgroundColor: ui.burgundy, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  ringImage: { width: "100%", height: "100%" },
  initials: { color: ui.gold, fontSize: 26, fontWeight: "800" },
  name: { color: ui.ink, fontSize: 24, fontWeight: "800", letterSpacing: -0.4 },
  role: { color: ui.goldDeep, fontSize: 13, fontWeight: "800", marginTop: 2 },
  plan: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 20, marginTop: 20, backgroundColor: "#3A0817", borderRadius: 22, padding: 16 },
  planLabel: { color: "#F6DFE6", fontSize: 12, fontWeight: "700" },
  planName: { color: "#FFFFFF", fontSize: 17, fontWeight: "800", marginTop: 2 },
  planMeta: { color: "#F6DFE6", fontSize: 13, marginTop: 2 },
  planButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: ui.gold, alignItems: "center", justifyContent: "center" },
  groupLabel: { color: ui.muted, fontSize: 13, fontWeight: "800", marginTop: 24, marginBottom: 8, marginHorizontal: 24 },
  card: { marginHorizontal: 20, backgroundColor: ui.surface, borderRadius: 20, borderWidth: 1, borderColor: ui.line, paddingHorizontal: 14, paddingTop: 6, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  rowDivider: { borderTopWidth: 1, borderTopColor: ui.line },
  rowIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: ui.soft, alignItems: "center", justifyContent: "center" },
  rowLabel: { color: ui.muted, fontSize: 12, fontWeight: "700" },
  rowValue: { color: ui.ink, fontSize: 15, fontWeight: "700", marginTop: 1 },
  rowEmpty: { color: ui.muted, fontWeight: "500" },
  cardAction: { marginHorizontal: -14, borderTopWidth: 1, borderTopColor: ui.line, paddingVertical: 14, alignItems: "center" },
  cardActionText: { color: ui.brand, fontSize: 14, fontWeight: "800" },
  storeHead: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  storeLogo: { width: 48, height: 48, borderRadius: 16, backgroundColor: ui.burgundy, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  storeName: { color: ui.ink, fontSize: 17, fontWeight: "800" },
  storeDescription: { color: ui.ink, fontSize: 14, lineHeight: 20, paddingBottom: 6 },
  emptyStore: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 16, marginTop: 0 },
  emptyStoreText: { flex: 1, color: ui.muted, fontSize: 14, lineHeight: 20 },
});
