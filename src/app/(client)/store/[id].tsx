import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "@/components/AppHeader";
import { ReportSheet } from "@/components/ReportSheet";
import { EmptyState, ProductCard } from "@/components/ui";
import { BottomTabInset, Palette, Radius, Shadows, Spacing, Typography } from "@/constants/theme";
import { boutiqueService } from "@/service/boutique.service";
import { useProducts } from "@/features/products/hooks";
import { getSellingProductPrice } from "@/features/products/pricing";
import { uploadedImageUrl } from "@/features/redesign/mappers";
import { useCart } from "@/store/cart-store";
import { useAuth } from "@/features/auth/hooks";
import type { Boutique } from "@/model/model";
import { ui } from "@/constants/scheme";
import { BogolanBand, MarketTag, Woven } from "@/components/orion/Motifs";
import { Text } from '@/components/ui/OrionText';

/** Vitrine publique d'une boutique — équivalent mobile de /store/:id sur le web. */
export default function StorefrontScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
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
      <AppHeader variant="back" title={store.nom} subtitle="Boutique Orion" />
      <ScrollView contentContainerStyle={{ paddingBottom: BottomTabInset }} showsVerticalScrollIndicator={false}>
        {/* Enseigne tissée : logo ou initiale dans un rond or, nom, ville, nombre de produits sur étiquette */}
        <Woven style={styles.hero}>
          {logo ? <Image source={{ uri: logo }} style={styles.logo} /> : <View style={[styles.logo, styles.logoFallback]}><Text style={styles.initial}>{store.nom.slice(0, 1)}</Text></View>}
          <Text style={styles.eyebrow}>{store.category || "Boutique locale"}</Text>
          <Text style={styles.name}>{store.nom}</Text>
          {store.description ? <Text style={styles.description}>{store.description}</Text> : null}
          <View style={styles.heroTags}>
            <MarketTag holeColor={ui.burgundy}>{storeProducts.length ? `${storeProducts.length} produit${storeProducts.length > 1 ? "s" : ""}` : "Bientôt en rayon"}</MarketTag>
            <View style={styles.verified}><Ionicons name="checkmark-circle" size={16} color={ui.gold} /><Text style={styles.verifiedText}>Boutique vérifiée</Text></View>
          </View>
          {store.address ? (
            <View style={styles.addressRow}><Ionicons name="location-outline" size={15} color="#F6DFE6" /><Text style={styles.address}>{store.address}</Text></View>
          ) : null}
          {mapsLink ? (
            <TouchableOpacity style={styles.mapsButton} onPress={() => void Linking.openURL(mapsLink)}>
              <Ionicons name="map-outline" size={15} color={ui.onGold} />
              <Text style={styles.mapsButtonText}>Voir sur Google Maps</Text>
            </TouchableOpacity>
          ) : null}
        </Woven>

        <View style={styles.reportRow}>
          <Text style={styles.reportText}>Un problème avec cette boutique ?</Text>
          {isAuthenticated
            ? <ReportSheet target={{ type: "store", id: store.id, name: store.nom }} />
            : <TouchableOpacity onPress={() => router.push("/login")}><Text style={styles.mapsText}>Se connecter pour signaler</Text></TouchableOpacity>}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Nos produits</Text>
          <Text style={styles.sectionCount}>{storeProducts.length} produit{storeProducts.length === 1 ? "" : "s"}</Text>
        </View>

        {productsLoading ? <ActivityIndicator color={Palette.primary[500]} style={{ marginTop: Spacing.six }} /> : storeProducts.length === 0 ? (
          <EmptyState icon="cube-outline" title="Aucun produit publié" description="Cette boutique n’a pas encore de produit disponible." />
        ) : (
          <View style={styles.grid}>
            <BogolanBand style={styles.band} />
            {storeProducts.map((product) => {
              const price = getSellingProductPrice(product);
              return (
                <ProductCard
                  key={product.id}
                  style={styles.card}
                  imageUri={uploadedImageUrl(product.image)}
                  title={product.nom}
                  category={store.nom}
                  price={price}
                  originalPrice={price < Number(product.prix ?? 0) ? Number(product.prix) : null}
                  addToCartDone={addedId === product.id}
                  onPress={() => router.push(`/(client)/product/${product.id}` as any)}
                  onAddToCart={() => {
                    addToCart({ id: String(product.id), name: product.nom, price, image: uploadedImageUrl(product.image), seller: store.nom });
                    setAddedId(product.id);
                    setTimeout(() => setAddedId(null), 1500);
                  }}
                />
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas },
  hero: { alignItems: "center", paddingHorizontal: 20, paddingTop: 26, paddingBottom: 34, margin: Spacing.four, borderRadius: 24 },
  logo: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, borderColor: "#FFFFFF", marginBottom: Spacing.three },
  logoFallback: { alignItems: "center", justifyContent: "center", backgroundColor: ui.gold },
  initial: { color: ui.burgundy, fontSize: 42, fontWeight: "800" },
  eyebrow: { fontSize: 13, fontWeight: "700", color: ui.gold },
  name: { fontSize: 30, fontWeight: "800", color: "#FFFFFF", marginTop: 4, textAlign: "center", letterSpacing: -0.6 },
  description: { fontSize: 14, lineHeight: 20, color: "#F6DFE6", textAlign: "center", marginTop: Spacing.two },
  heroTags: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: Spacing.four },
  verified: { flexDirection: "row", alignItems: "center", gap: 5 },
  verifiedText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  addressRow: { flexDirection: "row", alignItems: "center", gap: Spacing.one, marginTop: Spacing.three },
  address: { fontSize: 13, color: "#F6DFE6" },
  mapsButton: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: Spacing.four, borderRadius: 999, backgroundColor: ui.gold, paddingHorizontal: 14, paddingVertical: 9 },
  mapsButtonText: { fontSize: 13, fontWeight: "800", color: ui.onGold },
  mapsText: { fontSize: 12, fontWeight: "700", color: ui.brand },
  reportRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: Spacing.four, gap: Spacing.three },
  reportText: { flex: 1, fontSize: 12, color: ui.muted },
  sectionHeading: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginHorizontal: Spacing.four, marginTop: Spacing.six, marginBottom: Spacing.three },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: ui.brand },
  sectionCount: { fontSize: 12, color: ui.muted },
  grid: { position: "relative", flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingHorizontal: Spacing.four, rowGap: Spacing.four },
  band: { top: 60, left: 0, right: 0, height: 200 },
  card: { width: "48%" },
});
