import { useState, useEffect } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Switch, Alert, ActivityIndicator } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { MapPointPicker } from "@/components/map/MapPointPicker";
import type { MapPoint } from "@/components/map/types";
import { useStore } from "@/features/seller/boutique-context";
import { boutiqueService } from "@/service/boutique.service";
import { boutiqueCategorieService, type BoutiqueCategorie } from "@/service/boutique-categorie.service";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/AppHeader";
import { Palette, Radius, Shadows, Spacing, BottomTabInset } from "@/constants/theme";
import { Button, Card, Chip, Input } from "@/components/ui";
import { useToast } from "@/store/toast-store";
import { Text } from '@/components/ui/OrionText';

export default function ShopFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { stores, refreshStores } = useStore();
  const { showToast } = useToast();

  const isEditing = !!id;
  const existingStore = stores.find((s) => s.id === Number(id));

  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [address, setAddress] = useState("");
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [active, setActive] = useState(true);
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<BoutiqueCategorie[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);

  useEffect(() => {
    let active = true;
    boutiqueCategorieService.getAll()
      .then((items) => {
        if (!active) return;
        setCategories(items);
        setCategoriesError(false);
        if (!isEditing && items.length) setCategory((current) => current || items[0].nom);
      })
      .catch(() => { if (active) setCategoriesError(true); })
      .finally(() => { if (active) setCategoriesLoading(false); });
    return () => { active = false; };
  }, [isEditing]);

  useEffect(() => {
    if (isEditing && existingStore) {
      setNom(existingStore.nom ?? "");
      setDescription(existingStore.description ?? "");
      setCategory(existingStore.category ?? "");
      setAddress(existingStore.address ?? "");
      if (existingStore.latitude != null && existingStore.longitude != null) setPoint({ latitude: existingStore.latitude, longitude: existingStore.longitude });
      setActive(existingStore.active ?? true);
      if (existingStore.logo) setLogoUri(existingStore.logo);
    }
  }, [isEditing, existingStore]);

  const pickLogo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets[0]) {
      setLogoUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!nom.trim()) { Alert.alert("Erreur", "Le nom est requis."); return; }
    if (!category) { Alert.alert("Erreur", "Sélectionnez une catégorie."); return; }
    if (!point) { Alert.alert("Emplacement requis", "Placez votre boutique sur la carte avant de la créer : les livreurs partent de ce point."); return; }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("nom", nom);
      fd.append("description", description);
      fd.append("category", category);
      fd.append("location", `https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`);
      fd.append("latitude", String(point.latitude));
      fd.append("longitude", String(point.longitude));
      // L'adresse n'est plus tapée : c'est le nom du lieu choisi sur la carte (repli : la position GPS).
      fd.append("address", address.trim() || `Position GPS ${point.latitude}, ${point.longitude}`);
      fd.append("active", String(active));

      if (logoUri && logoUri.startsWith("file://")) {
        const filename = logoUri.split("/").pop() ?? "logo.jpg";
        const match = /\.(\w+)$/.exec(filename);
        fd.append("logo", {
          uri: logoUri,
          name: filename,
          type: match ? `image/${match[1]}` : "image/jpeg",
        } as any);
      }

      if (isEditing && id) {
        await boutiqueService.update(Number(id), fd);
      } else {
        await boutiqueService.create(fd);
      }

      await refreshStores();
      showToast(isEditing ? "Votre boutique a été mise à jour." : "Votre boutique a été créée.");
      router.push("/seller/shop");
    } catch {
      Alert.alert("Erreur", "Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <AppHeader
        variant="back"
        title={isEditing ? "Modifier la boutique" : "Créer une boutique"}
        subtitle={isEditing ? "Mettez à jour les informations" : "Ajoutez un nouveau point de vente"}
      />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: BottomTabInset }}>

        {/* Form */}
        <Card style={styles.card}>
          {/* Logo */}
          <Text style={styles.label}>Logo de la boutique</Text>
          <View style={styles.logoSection}>
            {logoUri ? (
              <View style={styles.logoContainer}>
                <Image source={{ uri: logoUri }} style={styles.logoPreview} resizeMode="cover" />
                <TouchableOpacity style={styles.removeLogoBtn} onPress={() => setLogoUri(null)}>
                  <Ionicons name="close" size={14} color={Palette.onPrimary} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.logoPicker} onPress={pickLogo}>
                <Ionicons name="camera-outline" size={28} color={Palette.textMuted} />
                <Text style={styles.logoPickerText}>Télécharger un logo</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Nom */}
          <View style={styles.field}>
            <Input
              label="Nom de la boutique *"
              value={nom}
              onChangeText={setNom}
              placeholder="ex: Boutique Central Market"
            />
          </View>

          {/* Description */}
          <View style={styles.field}>
            <Input
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Décrivez votre boutique..."
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={styles.textarea}
            />
          </View>

          {/* Catégorie */}
          <Text style={styles.label}>Catégorie *</Text>
          {categoriesLoading ? <ActivityIndicator color={Palette.primary[500]} style={styles.categoryLoading} /> : null}
          {categoriesError ? <Text style={styles.categoryError}>Impossible de charger les catégories. Vérifiez votre connexion puis réessayez.</Text> : null}
          <View style={styles.catGrid}>
            {categories.map(({ id, nom }) => (
              <Chip
                key={id}
                label={nom}
                selected={category === nom}
                onPress={() => setCategory(nom)}
              />
            ))}
          </View>
          {!categoriesLoading && !categoriesError && categories.length === 0 ? <Text style={styles.categoryError}>Aucune catégorie disponible pour le moment.</Text> : null}

          {/* Emplacement : obligatoire, l'adresse en est tirée. */}
          <View style={styles.field}>
            <Text style={styles.switchLabel}>Emplacement de la boutique *</Text>
            <MapPointPicker
              value={point}
              onChange={setPoint}
              onPlaceName={setAddress}
              searchPlaceholder="Où se trouve votre boutique ?"
              hint="Les livreurs viendront chercher les commandes à ce point. Il sert aussi à calculer le prix de livraison."
            />
          </View>

          {/* Statut actif */}
          <View style={styles.switchRow}>
            <View>
              <Text style={styles.switchLabel}>Boutique active</Text>
              <Text style={styles.switchSub}>Rend la boutique visible aux clients</Text>
            </View>
            <Switch
              value={active}
              onValueChange={setActive}
              trackColor={{ false: Palette.neutral[300], true: Palette.primary[500] }}
              thumbColor={Palette.surface}
            />
          </View>
        </Card>

        {/* Info tip */}
        <View style={styles.tip}>
          <Ionicons name="information-circle-outline" size={18} color={Palette.info.text} />
          <Text style={styles.tipText}>
            Chaque boutique aura ses propres produits, commandes et statistiques.
          </Text>
        </View>

        {!point ? <Text style={styles.placeHint}>Placez d’abord votre boutique sur la carte pour pouvoir la créer.</Text> : null}
        {/* Actions */}
        <View style={styles.actions}>
          <Button title="Annuler" variant="outline" onPress={() => router.back()} style={styles.cancelBtn} />
          <Button
            title={isEditing ? "Mettre à jour" : "Créer la boutique"}
            icon="storefront-outline"
            onPress={handleSubmit}
            loading={loading || categoriesLoading}
            disabled={loading || categoriesLoading || categories.length === 0 || !point}
            style={styles.submitBtn}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Palette.background },
  card: { marginHorizontal: Spacing.four, marginBottom: Spacing.four },
  label: { fontSize: 13, fontWeight: "600", color: Palette.textSecondary, marginBottom: Spacing.three },
  field: { marginBottom: Spacing.four },
  textarea: { height: 90, textAlignVertical: "top", paddingTop: 12 },
  logoSection: { marginBottom: Spacing.five },
  logoPicker: {
    borderWidth: 1.5, borderColor: Palette.border, borderStyle: "dashed", borderRadius: Radius.md,
    alignItems: "center", paddingVertical: Spacing.six, backgroundColor: Palette.neutral[50],
  },
  logoPickerText: { fontSize: 14, color: Palette.textSecondary, marginTop: Spacing.two },
  logoContainer: { position: "relative", alignSelf: "flex-start" },
  logoPreview: { width: 100, height: 100, borderRadius: Radius.md, backgroundColor: Palette.neutral[100] },
  removeLogoBtn: {
    position: "absolute", top: -8, right: -8, width: 22, height: 22, borderRadius: Radius.pill,
    backgroundColor: Palette.danger.base, alignItems: "center", justifyContent: "center", ...Shadows.sm,
  },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two, marginBottom: Spacing.four },
  categoryLoading: { alignSelf: "flex-start", marginBottom: Spacing.three },
  placeHint: { color: Palette.textSecondary, fontSize: 12, textAlign: "center", marginHorizontal: Spacing.four, marginBottom: Spacing.two },
  categoryError: { color: Palette.danger.base, fontSize: 12, marginBottom: Spacing.three },
  locationButton: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: Spacing.two, paddingVertical: Spacing.two },
  locationButtonText: { color: Palette.primary[500], fontSize: 13, fontWeight: "600" },
  switchRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: Spacing.three,
    backgroundColor: Palette.neutral[50], borderRadius: Radius.md,
  },
  switchLabel: { fontSize: 14, fontWeight: "600", color: Palette.text },
  switchSub: { fontSize: 12, color: Palette.textSecondary, marginTop: 2 },
  tip: {
    flexDirection: "row", alignItems: "flex-start", gap: Spacing.two, marginHorizontal: Spacing.four,
    marginBottom: Spacing.four, backgroundColor: Palette.info.bg, borderRadius: Radius.md, padding: Spacing.three,
  },
  tipText: { flex: 1, fontSize: 13, color: Palette.info.text, lineHeight: 20 },
  actions: { flexDirection: "row", gap: Spacing.three, paddingHorizontal: Spacing.four },
  cancelBtn: { flex: 1 },
  submitBtn: { flex: 2 },
});
