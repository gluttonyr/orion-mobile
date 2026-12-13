import { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useProduct, useProducts } from "@/features/products/hooks";
import { useCart } from "@/store/cart-store";
import { useImage } from "@/store/image-store";
import { useAuth } from "@/features/auth/hooks";
import { SafeAreaView } from "react-native-safe-area-context";
import { Palette, Radius, Shadows, Spacing, Typography } from "@/constants/theme";
import { formatCurrency } from "@/lib/format";
import { getSellingProductPrice } from "@/features/products/pricing";
import { productsApi, type ProductReviewList } from "@/features/products/api";
import { Button, Chip } from "@/components/ui";
import { ReportSheet } from "@/components/ReportSheet";
import { ReviewComposer } from "@/components/ReviewComposer";
import { useFavoriteProduct } from "@/features/products/favorites";
import { useToast } from "@/store/toast-store";
import { ui } from "@/constants/scheme";
import { MarketTag } from "@/components/orion/Motifs";
import { Text } from '@/components/ui/OrionText';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addToCart, items: cartItems } = useCart();
  const { showToast } = useToast();
  const favorite = useFavoriteProduct(Number(id) || undefined);
  const toggleFavorite = async () => {
    try {
      const liked = await favorite.toggleFavorite();
      if (liked !== undefined) showToast(liked ? "Produit ajouté à vos favoris." : "Produit retiré de vos favoris.");
    } catch {
      showToast("Impossible d’enregistrer votre like.", "error");
    }
  };
  const { getBoutiqueImageUrl } = useImage();
  const { isAuthenticated } = useAuth();
  const { product, loading } = useProduct(Number(id));
  const { products: catalog } = useProducts();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [reviews, setReviews] = useState<ProductReviewList>({ moyenne: 0, nombre: 0, avis: [] });
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsReload, setReviewsReload] = useState(0);

  useEffect(() => {
    setSelectedImage(null);
    if (!product) return;
    let active = true;
    setReviewsLoading(true);
    productsApi.getReviews(product.id)
      .then((result) => { if (active) setReviews(result); })
      .catch(() => { if (active) setReviews({ moyenne: 0, nombre: 0, avis: [] }); })
      .finally(() => { if (active) setReviewsLoading(false); });
    return () => { active = false; };
  }, [product?.id, reviewsReload]);

  // « Sur le même étal » : d'autres produits de la même boutique, sinon de la même catégorie
  const others = catalog.filter((item) => item.id !== product?.id);
  const fromStall = others.filter((item) => (product?.boutiqueId != null && item.boutiqueId === product.boutiqueId) || (product?.proprietaireId != null && item.proprietaireId === product.proprietaireId));
  const sameStall = fromStall.length >= 2;
  const related = (sameStall ? fromStall : [...others.filter((item) => item.categorie?.libellé === product?.categorie?.libellé), ...others.filter((item) => item.categorie?.libellé !== product?.categorie?.libellé)]).slice(0, 6);

  const gallery = [product?.image, ...(product?.images_secondaires ?? [])].filter((image): image is string => Boolean(image));

  const handleAddToCart = () => {
    if (!product) return;
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: product.id.toString(),
        name: product.nom,
        price: getSellingProductPrice(product),
        image: getBoutiqueImageUrl(product.image ?? ""),
        seller: product.boutiqueNom || "Boutique Orion",
      });
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <ActivityIndicator color={Palette.primary[500]} size="large" style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <View style={styles.errorCenter}>
          <Ionicons name="alert-circle-outline" size={48} color={Palette.danger.base} />
          <Text style={styles.errorTitle}>Produit non trouvé</Text>
          <Button title="Retour" onPress={() => router.back()} variant="primary" size="sm" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>

        <View style={styles.imageBox}>
          {selectedImage || product.image ? (
            <Image
              source={{ uri: getBoutiqueImageUrl(selectedImage || product.image || "") }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="cube-outline" size={80} color={Palette.neutral[300]} />
            </View>
          )}
          <View style={styles.photoBar}>
            <TouchableOpacity style={styles.photoBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} accessibilityRole="button" accessibilityLabel="Retour">
              <Ionicons name="arrow-back" size={20} color={ui.ink} />
            </TouchableOpacity>
            <View style={styles.photoBarEnd}>
              <TouchableOpacity style={styles.photoBtn} onPress={() => void toggleFavorite()} disabled={favorite.saving} accessibilityRole="button" accessibilityLabel={favorite.isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}>
                <Ionicons name={favorite.isFavorite ? "heart" : "heart-outline"} size={20} color={ui.burgundy} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.photoBtn} onPress={() => router.push("/cart")} accessibilityRole="button" accessibilityLabel="Voir le panier">
                <Ionicons name="bag-outline" size={20} color={ui.ink} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {gallery.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryThumbs}>{gallery.map((image, index) => <TouchableOpacity key={`${image}-${index}`} accessibilityRole="button" accessibilityLabel={`Afficher l’image ${index + 1}`} onPress={() => setSelectedImage(image)} style={[styles.galleryThumb, (selectedImage || product.image) === image && styles.galleryThumbActive]}><Image source={{ uri: getBoutiqueImageUrl(image) }} style={styles.galleryThumbImage} /></TouchableOpacity>)}</ScrollView> : null}

        <View style={styles.infoCard}>
          {product.boutiqueId ? <TouchableOpacity style={styles.storeLink} onPress={() => router.push(`/(client)/store/${product.boutiqueId}` as any)}><View style={styles.storeInitial}><Text style={styles.storeInitialText}>{(product.boutiqueNom || 'B').slice(0, 1)}</Text></View><Text style={styles.storeLinkText}>{product.boutiqueNom || 'Voir la boutique'}</Text><Text style={styles.storeVisit}>Visiter l’étal</Text><Ionicons name="chevron-forward" size={16} color={ui.brand} /></TouchableOpacity> : null}
          <View style={styles.infoHeader}>
            <View style={styles.titleRow}>
            <Text style={[styles.productName, { flex: 1 }]}>{product.nom}</Text>
            </View>
            {product.categorie && (
              <Chip label={product.categorie.libellé} tone="primary" size="sm" />
            )}
          </View>

          <View style={styles.priceRow}>
            <View>
              <MarketTag size="lg" textStyle={styles.priceTagText}>{formatCurrency(getSellingProductPrice(product))}</MarketTag>
              {product.prixPromotionnel != null ? <Text style={styles.originalPrice}>{formatCurrency(Number(product.prix ?? 0))}</Text> : null}
              <Text style={styles.priceLabel}>Prix unitaire</Text>
            </View>
            <Chip
              icon="cube-outline"
              label={`${product.stock} en stock`}
              tone={product.stock! > 0 ? "success" : "warning"}
              size="sm"
            />
          </View>

          <View style={styles.quantitySection}>
            <Text style={styles.quantityLabel}>Quantité</Text>
            <View style={styles.quantityRow}>
              <TouchableOpacity
                style={styles.quantityBtn}
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Ionicons name="remove" size={18} color={Palette.textSecondary} />
              </TouchableOpacity>
              <Text style={styles.quantityValue}>{quantity}</Text>
              <TouchableOpacity
                style={styles.quantityBtn}
                onPress={() => setQuantity(Math.min(product.stock ?? 99, quantity + 1))}
              >
                <Ionicons name="add" size={18} color={Palette.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.trust}>
            {([["shield-checkmark-outline", "Argent protégé", "jusqu’à la remise"], ["qr-code-outline", "Remise par code QR", "au vendeur"], ["headset-outline", "Service client", "7j/7"]] as const).map(([icon, title, copy]) => <View key={title} style={styles.trustItem}><View style={styles.trustIcon}><Ionicons name={icon} size={18} color={ui.gold} /></View><Text style={styles.trustText}><Text style={styles.trustStrong}>{title}</Text> {copy}</Text></View>)}
          </View>
          <View style={styles.communityActions}>
            <ReviewComposer productId={product.id} productName={product.nom} onSaved={() => setReviewsReload((value) => value + 1)} />
            <ReportSheet target={{ type: 'product', id: product.id, name: product.nom }} />
          </View>
        </View>

        <View style={styles.reviewsCard}>
          <View style={styles.reviewsHeading}>
            <View><Text style={styles.reviewsKicker}>Avis clients</Text><Text style={styles.reviewsTitle}>{reviews.nombre ? `${reviews.moyenne.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} / 5` : 'Pas encore noté'}</Text></View>
            <Text style={styles.reviewsCount}>{reviewsLoading ? 'Chargement…' : `${reviews.nombre} avis`}</Text>
          </View>
          {reviews.avis.length ? reviews.avis.map((review) => <View key={review.id} style={styles.reviewRow}><View style={styles.reviewTop}><Text style={styles.reviewAuthor}>{review.auteur}</Text><View style={styles.reviewStars}>{Array.from({ length: 5 }, (_, index) => <Ionicons key={index} name={index < review.note ? 'star' : 'star-outline'} size={12} color={Palette.warning.text} />)}</View><Text style={styles.reviewDate}>{new Date(review.dateCreation).toLocaleDateString('fr-FR')}</Text></View>{review.commentaire ? <Text style={styles.reviewComment}>{review.commentaire}</Text> : null}</View>) : <Text style={styles.noReviews}>Aucun avis publié. Sois le premier à noter ce produit.</Text>}
        </View>

        <View style={styles.descCard}>
          <Text style={styles.descTitle}>Description</Text>
          <Text style={styles.descText}>{product.description || "Aucune description disponible."}</Text>
        </View>

        {related.length ? <View style={styles.related}>
          <Text style={styles.relatedTitle}>{sameStall ? "Sur le même étal" : "Vous aimerez aussi"}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relatedRow}>
            {related.map((item) => <TouchableOpacity key={item.id} style={styles.relatedCard} onPress={() => router.push(`/(client)/product/${item.id}` as any)} accessibilityLabel={`Voir ${item.nom}`}>
              <Image source={{ uri: getBoutiqueImageUrl(item.image ?? "") }} style={styles.relatedImage} />
              <Text style={styles.relatedName} numberOfLines={1}>{item.nom}</Text>
              <MarketTag size="sm">{formatCurrency(getSellingProductPrice(item))}</MarketTag>
            </TouchableOpacity>)}
          </ScrollView>
        </View> : null}
      </ScrollView>
      <View style={styles.buyBar}>
        <View style={styles.buyTotal}>
          <Text style={styles.buyTotalLabel}>Total</Text>
          <Text style={styles.buyTotalValue} numberOfLines={1}>{formatCurrency(getSellingProductPrice(product) * quantity)}</Text>
        </View>
        <TouchableOpacity style={styles.buyAdd} onPress={handleAddToCart} accessibilityRole="button" accessibilityLabel="Ajouter au panier">
          <Ionicons name={added ? "checkmark" : "bag-add-outline"} size={22} color={ui.onGold} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.buyNow} onPress={() => { if (isAuthenticated) { if (!cartItems.some((item) => item.id === product.id.toString())) handleAddToCart(); router.push("/cart"); } else router.push("/login"); }} accessibilityRole="button">
          <Text style={styles.buyNowText}>{isAuthenticated ? "Acheter" : "Se connecter"}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas },
  imageBox: { backgroundColor: ui.soft, overflow: "hidden", borderBottomLeftRadius: 28, borderBottomRightRadius: 28, marginBottom: Spacing.four },
  photoBar: { position: "absolute", top: 14, left: 16, right: 16, flexDirection: "row", justifyContent: "space-between" },
  photoBarEnd: { flexDirection: "row", gap: 10 },
  photoBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.94)", alignItems: "center", justifyContent: "center" },
  buyBar: { position: "absolute", left: 16, right: 16, bottom: 16, height: 70, borderRadius: 35, backgroundColor: "#3A0817", flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 22, paddingRight: 8, shadowColor: "#1E030C", shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  buyTotal: { flex: 1 },
  buyTotalLabel: { color: "#F6DFE6", fontSize: 12, fontWeight: "700" },
  buyTotalValue: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  buyAdd: { width: 54, height: 54, borderRadius: 27, backgroundColor: ui.gold, alignItems: "center", justifyContent: "center" },
  buyNow: { height: 54, borderRadius: 27, paddingHorizontal: 22, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  buyNowText: { color: ui.burgundy, fontSize: 15, fontWeight: "800" },
  image: { width: "100%", height: 400 },
  galleryThumbs: { paddingHorizontal: Spacing.four, gap: Spacing.two, marginTop: -Spacing.two, marginBottom: Spacing.four },
  galleryThumb: { borderWidth: 2, borderColor: 'transparent', borderRadius: Radius.md, overflow: 'hidden' },
  galleryThumbActive: { borderColor: Palette.primary[500] },
  galleryThumbImage: { width: 58, height: 58 },
  imagePlaceholder: { height: 400, alignItems: "center", justifyContent: "center", backgroundColor: Palette.neutral[100] },
  infoCard: { backgroundColor: ui.surface, marginHorizontal: 20, borderRadius: 24, borderWidth: 1, borderColor: ui.line, padding: 18, marginBottom: Spacing.four },
  infoHeader: { marginBottom: Spacing.four, gap: Spacing.two },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.two },
  likeButton: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: Spacing.one },
  likeCount: { fontSize: 12, fontWeight: "700", color: Palette.textSecondary },
  productName: { fontSize: 26, fontWeight: "800", color: ui.ink, letterSpacing: -0.5, lineHeight: 30 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingTop: Spacing.four, borderTopWidth: 1, borderTopColor: Palette.border, marginBottom: Spacing.five },
  priceTagText: { fontSize: 20 },
  priceLabel: { fontSize: 12, color: Palette.textSecondary, marginTop: 2 },
  originalPrice: { fontSize: 13, color: Palette.textMuted, textDecorationLine: "line-through", marginTop: 2 },
  quantitySection: { marginBottom: Spacing.five },
  quantityLabel: { fontSize: 14, fontWeight: "600", color: Palette.textSecondary, marginBottom: Spacing.three },
  quantityRow: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  quantityBtn: { width: 40, height: 40, backgroundColor: Palette.neutral[100], borderRadius: Radius.md, alignItems: "center", justifyContent: "center" },
  quantityValue: { fontSize: 18, fontWeight: "800", color: Palette.text, minWidth: 32, textAlign: "center" },
  totalBox: { marginLeft: "auto", alignItems: "flex-end" },
  totalLabel: { fontSize: 12, color: Palette.textSecondary },
  totalValue: { fontSize: 18, fontWeight: "800", color: Palette.text },
  actionRow: { flexDirection: "row", gap: Spacing.three },
  actionBtn: { flex: 1 },
  descCard: { backgroundColor: Palette.surface, marginHorizontal: Spacing.four, borderRadius: Radius.lg, padding: Spacing.five, ...Shadows.sm },
  descTitle: { fontSize: Typography.h3.fontSize, fontWeight: "700", color: Palette.text, marginBottom: Spacing.three },
  descText: { fontSize: 14, color: Palette.textSecondary, lineHeight: 22 },
  storeLink: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingBottom: Spacing.three, borderBottomWidth: 1, borderBottomColor: Palette.border, marginBottom: Spacing.three },
  storeInitial: { width: 34, height: 34, borderRadius: 17, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  storeInitialText: { color: ui.gold, fontSize: 15, fontWeight: '800' },
  storeLinkText: { flex: 1, color: ui.ink, fontSize: 14, fontWeight: '800' },
  storeVisit: { color: ui.brand, fontSize: 12, fontWeight: '800' },
  trust: { gap: 8, marginTop: Spacing.five, backgroundColor: ui.goldSoft, borderRadius: Radius.lg, padding: Spacing.three },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  trustIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  trustText: { flex: 1, color: ui.onGold, fontSize: 13 },
  trustStrong: { fontWeight: '800' },
  related: { marginTop: Spacing.five },
  relatedTitle: { color: ui.brand, fontSize: 20, fontWeight: '800', marginHorizontal: Spacing.four, marginBottom: Spacing.three },
  relatedRow: { gap: 12, paddingHorizontal: Spacing.four },
  relatedCard: { width: 150, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, borderRadius: 18, padding: 8, gap: 8 },
  relatedImage: { width: '100%', height: 120, borderRadius: 12, backgroundColor: ui.soft },
  relatedName: { color: ui.ink, fontSize: 13, fontWeight: '700' },
  communityActions: { gap: Spacing.two, marginTop: Spacing.four },
  reviewsCard: { backgroundColor: Palette.surface, marginHorizontal: Spacing.four, borderRadius: Radius.lg, padding: Spacing.five, marginBottom: Spacing.four, ...Shadows.sm },
  reviewsHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: Spacing.three },
  reviewsKicker: { color: ui.brand, fontSize: 13, fontWeight: '800' },
  reviewsTitle: { color: Palette.text, fontSize: 18, fontWeight: '800', marginTop: 4 },
  reviewsCount: { color: Palette.textSecondary, fontSize: 11 },
  reviewRow: { borderTopWidth: 1, borderTopColor: Palette.border, paddingVertical: Spacing.three, gap: Spacing.two },
  reviewTop: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  reviewAuthor: { color: Palette.text, fontSize: 12, fontWeight: '700' },
  reviewStars: { flexDirection: 'row', gap: 1 },
  reviewDate: { marginLeft: 'auto', color: Palette.textMuted, fontSize: 10 },
  reviewComment: { color: Palette.textSecondary, fontSize: 12, lineHeight: 18 },
  noReviews: { color: Palette.textSecondary, fontSize: 12, lineHeight: 18, paddingVertical: Spacing.two },
  errorCenter: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.eight, gap: Spacing.four },
  errorTitle: { fontSize: Typography.h3.fontSize, fontWeight: "700", color: Palette.text },
});
