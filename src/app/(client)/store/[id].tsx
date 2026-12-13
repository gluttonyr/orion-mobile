import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "@/components/AppHeader";
import { ReportSheet } from "@/components/ReportSheet";
import { EmptyState } from "@/components/ui";
import { Palette, Spacing } from "@/constants/theme";
import { formatCurrency } from "@/lib/format";
import { boutiqueService } from "@/service/boutique.service";
import { useProducts } from "@/features/products/hooks";
import { getSellingProductPrice } from "@/features/products/pricing";
import { uploadedImageUrl } from "@/features/redesign/mappers";
import { useCart } from "@/store/cart-store";
import { useAuth } from "@/features/auth/hooks";
import type { Boutique } from "@/model/model";
import { ui } from "@/constants/scheme";
import { PricePill, RoundButton } from "@/components/orion/Vitrine";
import { Text } from '@/components/ui/OrionText';

/** Vitrine publique d'une boutique — équivalent mobile de /store/:id sur le web. */
export default function StorefrontScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { addToCart, getTotalItems } = useCart();
  const { products, loading: productsLoading } = useProducts();
  const [store, setStore] = useState<Boutique | null>(null);
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    boutiqueService.getById(Number(id))
      .then((record) => { if (active) setStore(record); })
      .catch(() => { if (active) setStore(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const storeProducts = useMemo(
    () => store?.proprietaireId == null ? [] : products.filter((product) => product.proprietaireId === store.proprietaireId),
    [products, store?.proprietaireId],
  );

  if (loading) {
    return <SafeAreaView style={styles.flex} edges={["top"]}><ActivityIndicator color={Palette.primary[500]} size="large" style={{ flex: 1 }} /></SafeAreaView>;
  }

  if (!store) {
    return (
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <AppHeader variant="back" title="Boutique" />
        <EmptyState icon="storefront-outline" title="Boutique introuvable" description="Cette boutique n’est pas disponible actuellement." actionLabel="Retour au marketplace" onAction={() => router.replace("/(client)/search")} />
      </SafeAreaView>
    );
  }

  const mapsLink = store.location && /^https?:\/\//i.test(store.location) ? store.location : null;
  const logo = uploadedImageUrl(store.logo);

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <RoundButton label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}><Ionicons name="arrow-back" size={20} color={ui.ink} /></RoundButton>
          <RoundButton label="Voir le panier" badge={getTotalItems()} onPress={() => router.push("/cart")}><Ionicons name="bag-outline" size={20} color={ui.ink} /></RoundButton>
        </View>

        {/* L'étal comme un profil : anneau or et bordeaux, nom, chiffres, actions */}
        <View style={styles.profile}>
          <View style={styles.ring}>
            <View style={styles.ringInner}>
              {logo ? <Image source={{ uri: logo }} style={styles.ringImage} /> : <Text style={styles.initial}>{store.nom.slice(0, 1).toUpperCase()}</Text>}
            </View>
          </View>
          <Text style={styles.name}>{store.nom}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.category}>{store.category || "Boutique locale"}</Text>
            <View style={styles.verified}><Ionicons name="checkmark-circle" size={15} color={ui.goldDeep} /><Text style={styles.verifiedText}>Vérifiée</Text></View>
          </View>
          {store.description ? <Text style={styles.description}>{store.description}</Text> : null}
          {store.address ? <View style={styles.addressRow}><Ionicons name="location-outline" size={15} color={ui.muted} /><Text style={styles.address}>{store.address}</Text></View> : null}
          <View style={styles.stats}>
            <View style={styles.stat}><Text style={styles.statValue}>{storeProducts.length}</Text><Text style={styles.statLabel}>produit{storeProducts.length > 1 ? "s" : ""}</Text></View>
            {mapsLink ? (
              <TouchableOpacity style={styles.mapsButton} onPress={() => void Linking.openURL(mapsLink)} accessibilityRole="button">
                <Ionicons name="map-outline" size={16} color={ui.onGold} />
                <Text style={styles.mapsButtonText}>Itinéraire</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Sur cet étal</Text>
        {productsLoading ? <ActivityIndicator color={ui.brand} style={{ marginTop: Spacing.six }} /> : storeProducts.length === 0 ? (
          <EmptyState icon="cube-outline" title="Aucun produit publié" description="Cette boutique n’a pas encore de produit disponible." />
        ) : (
          <View style={styles.grid}>
            {storeProducts.map((product) => {
              const price = getSellingProductPrice(product);
              return (
                <View key={product.id} style={styles.card}>
                  <TouchableOpacity onPress={() => router.push(`/(client)/product/${product.id}` as any)} accessibilityRole="button" accessibilityLabel={`Voir ${product.nom}`}>
                    <View style={styles.photo}>
                      <Image source={{ uri: uploadedImageUrl(product.image) }} style={styles.photoImage} />
                      <PricePill tone="white" style={styles.photoPrice}>{formatCurrency(price)}</PricePill>
                    </View>
                    <Text style={styles.cardName} numberOfLines={1}>{product.nom}</Text>
                    {price < Number(product.prix ?? 0) ? <Text style={styles.cardMeta}>Au lieu de {formatCurrency(Number(product.prix))}</Text> : null}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.add}
                    accessibilityRole="button"
                    accessibilityLabel={`Ajouter ${product.nom} au panier`}
                    onPress={() => {
                      addToCart({ id: String(product.id), name: product.nom, price, image: uploadedImageUrl(product.image), seller: store.nom });
                      setAddedId(product.id);
                      setTimeout(() => setAddedId(null), 1500);
                    }}
                  >
                    <Ionicons name={addedId === product.id ? "checkmark" : "add"} size={22} color={ui.onGold} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.reportRow}>
          <Text style={styles.reportText}>Un problème avec cette boutique ?</Text>
          {isAuthenticated
            ? <ReportSheet target={{ type: "store", id: store.id, name: store.nom }} />
            : <TouchableOpacity onPress={() => router.push("/login")}><Text style={styles.mapsText}>Se connecter pour signaler</Text></TouchableOpacity>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas },
  topBar: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 10 },
  profile: { alignItems: "center", paddingHorizontal: 24, marginTop: 4 },
  ring: { width: 112, height: 112, borderRadius: 56, padding: 4, backgroundColor: ui.gold, borderWidth: 2, borderColor: ui.burgundy },
  ringInner: { flex: 1, borderRadius: 52, borderWidth: 4, borderColor: ui.canvas, backgroundColor: ui.burgundy, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  ringImage: { width: "100%", height: "100%" },
  initial: { color: ui.gold, fontSize: 40, fontWeight: "800" },
  name: { fontSize: 28, fontWeight: "800", color: ui.brand, marginTop: 12, textAlign: "center", letterSpacing: -0.6 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
  category: { fontSize: 14, fontWeight: "700", color: ui.muted },
  verified: { flexDirection: "row", alignItems: "center", gap: 4 },
  verifiedText: { color: ui.goldDeep, fontSize: 13, fontWeight: "800" },
  description: { fontSize: 15, lineHeight: 21, color: ui.ink, textAlign: "center", marginTop: 10 },
  addressRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8 },
  address: { fontSize: 13, color: ui.muted },
  stats: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
  stat: { flexDirection: "row", alignItems: "baseline", gap: 5, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  statValue: { color: ui.brand, fontSize: 17, fontWeight: "800" },
  statLabel: { color: ui.muted, fontSize: 13, fontWeight: "700" },
  mapsButton: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, backgroundColor: ui.gold, paddingHorizontal: 16, paddingVertical: 11 },
  mapsButtonText: { fontSize: 14, fontWeight: "800", color: ui.onGold },
  mapsText: { fontSize: 13, fontWeight: "800", color: ui.brand },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: ui.ink, marginHorizontal: 20, marginTop: 28, marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingHorizontal: 20 },
  card: { width: "47%", flexGrow: 1 },
  photo: { height: 190, borderRadius: 20, overflow: "hidden", backgroundColor: ui.soft },
  photoImage: { width: "100%", height: "100%" },
  photoPrice: { position: "absolute", left: 10, bottom: 10 },
  cardName: { color: ui.ink, fontSize: 14, fontWeight: "800", marginTop: 8, paddingRight: 44 },
  cardMeta: { color: ui.muted, fontSize: 12, marginTop: 1, paddingRight: 44 },
  add: { position: "absolute", right: 0, top: 198, width: 40, height: 40, borderRadius: 20, backgroundColor: ui.gold, alignItems: "center", justifyContent: "center" },
  reportRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: 20, marginTop: 28, gap: Spacing.three },
  reportText: { flex: 1, fontSize: 13, color: ui.muted },
});
