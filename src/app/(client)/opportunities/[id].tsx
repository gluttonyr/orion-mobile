import { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useOpportunity } from "@/features/opportunities/hooks";
import { useAuth } from "@/features/auth/hooks";
import { useToast } from "@/store/toast-store";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/AppHeader";
import { BottomTabInset, Palette, Spacing, Typography } from "@/constants/theme";
import { formatCurrency } from "@/lib/format";
import { Button, Card, Chip } from "@/components/ui";
import { mission } from "@/service/mission.service";
import { Text } from '@/components/ui/OrionText';
import { ui } from '@/constants/scheme';
import { GoldBar, MarketTag, Woven } from '@/components/orion/Motifs';

export default function OpportunityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated, isSeller } = useAuth();
  const { showToast } = useToast();
  const { opportunity: opp, loading } = useOpportunity(Number(id));
  const [applied, setApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applicationError, setApplicationError] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated || isSeller || !id) { setApplied(false); return () => { cancelled = true; }; }
    mission.getMyApplication(Number(id))
      .then((application) => { if (!cancelled) setApplied(Boolean(application)); })
      .catch(() => { if (!cancelled) setApplied(false); });
    return () => { cancelled = true; };
  }, [id, isAuthenticated, isSeller]);

  const handleApply = async () => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (isSeller) {
      Alert.alert("Candidature réservée", "Connectez-vous avec un profil entrepreneur pour candidater.");
      return;
    }
    if (!opp || applied || applying) return;
    setApplying(true);
    setApplicationError("");
    try {
      await mission.apply(Number(id), "Candidature envoyée depuis l’application Orion.");
      setApplied(true);
      showToast("Votre candidature a bien été transmise.");
    } catch (error: any) {
      const message = error?.response?.data?.message || "Impossible d’envoyer votre candidature.";
      setApplicationError(Array.isArray(message) ? message.join("\n") : String(message));
    } finally { setApplying(false); }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <ActivityIndicator color={Palette.primary[500]} size="large" style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  if (!opp) {
    return (
      <SafeAreaView style={styles.flex} edges={["top"]}>
        <View style={styles.errorCenter}>
          <Ionicons name="alert-circle-outline" size={48} color={Palette.danger.base} />
          <Text style={styles.errorTitle}>Opportunité non trouvée</Text>
          <Button title="Retour" onPress={() => router.back()} variant="primary" size="sm" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <AppHeader variant="back" title="Détail opportunité" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: BottomTabInset }}>

        {/* Bandeau tissé : type, titre, ville et paie sur étiquette, comme sur le site */}
        <Woven style={styles.hero}>
          <Text style={styles.heroType}>{opp.type ?? "Mission"}</Text>
          <Text style={styles.heroTitle}>{opp.titre}</Text>
          <GoldBar />
          {opp.localisation ? (
            <View style={styles.heroMeta}>
              <Ionicons name="location-outline" size={16} color={ui.gold} />
              <Text style={styles.heroMetaText}>{opp.localisation}</Text>
            </View>
          ) : null}
          {opp.montant != null ? <MarketTag size="lg" holeColor={ui.burgundy} style={styles.heroTag}>{`${formatCurrency(opp.montant)}${opp.frequencePaiement ? ` · ${opp.frequencePaiement}` : ""}`}</MarketTag> : null}
        </Woven>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Détails de la mission</Text>
          <Text style={styles.desc}>{opp.description ?? opp.descriptionCourte ?? "Aucune description."}</Text>

          <View style={styles.detailsList}>
            {opp.montant != null && (
              <View style={styles.detailRow}>
                <Ionicons name="cash-outline" size={18} color={Palette.secondary[600]} />
                <Text style={styles.detailLabel}>Rémunération :</Text>
                <Text style={styles.detailValue}>{formatCurrency(opp.montant)} / {opp.frequencePaiement ?? "projet"}</Text>
              </View>
            )}
            {opp.dureeMission != null && (
              <View style={styles.detailRow}>
                <Ionicons name="time-outline" size={18} color={Palette.warning.base} />
                <Text style={styles.detailLabel}>Durée :</Text>
                <Text style={styles.detailValue}>{opp.dureeMission} mois</Text>
              </View>
            )}
            {opp.dateLimiteCandidature && (
              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={18} color={Palette.secondary[700]} />
                <Text style={styles.detailLabel}>Date limite :</Text>
                <Text style={styles.detailValue}>{new Date(opp.dateLimiteCandidature).toLocaleDateString("fr-FR")}</Text>
              </View>
            )}
            {opp.datePublication && (
              <View style={styles.detailRow}>
                <Ionicons name="create-outline" size={18} color={Palette.textSecondary} />
                <Text style={styles.detailLabel}>Publiée le :</Text>
                <Text style={styles.detailValue}>{new Date(opp.datePublication).toLocaleDateString("fr-FR")}</Text>
              </View>
            )}
          </View>
        </Card>

        {opp.requis && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Prérequis</Text>
            <Text style={styles.desc}>{opp.requis}</Text>
          </Card>
        )}

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Comment ça se passe</Text>
          {["Vous postulez : votre profil part chez le commerçant.", "Vous échangez avec lui dans votre messagerie Orion.", "Vous fixez ensemble le début de la mission."].map((step, index) => (
            <View key={step} style={styles.step}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>{index + 1}</Text></View><Text style={styles.stepText}>{step}</Text></View>
          ))}
        </Card>

        <View style={styles.applySection}>
          <Button
            title={!isAuthenticated ? "Se connecter pour postuler" : isSeller ? "Réservé aux entrepreneurs" : applied ? "Candidature envoyée" : applying ? "Envoi en cours…" : "Postuler à cette opportunité"}
            onPress={handleApply}
            variant="primary"
            size="lg"
            icon={!isAuthenticated ? "log-in-outline" : isSeller ? "lock-closed-outline" : applied ? "checkmark-circle-outline" : "send-outline"}
            disabled={applying || applied || isSeller}
            fullWidth
          />
          {applicationError ? <Text style={styles.applicationError}>{applicationError}</Text> : null}
          {!isAuthenticated && (
            <Text style={styles.applyNote}>Un compte est requis pour postuler à cette opportunité</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  hero: { marginHorizontal: Spacing.four, marginTop: Spacing.three, marginBottom: Spacing.four, borderRadius: 24, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 34 },
  heroType: { alignSelf: "flex-start", color: ui.onGold, backgroundColor: ui.gold, borderRadius: 999, overflow: "hidden", paddingHorizontal: 12, paddingVertical: 4, fontSize: 12, fontWeight: "800" },
  heroTitle: { color: "#FFFFFF", fontSize: 26, fontWeight: "800", lineHeight: 30, marginTop: 14 },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14 },
  heroMetaText: { color: "#F6DFE6", fontSize: 14, fontWeight: "600" },
  heroTag: { marginTop: 16 },
  step: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 },
  stepNumber: { width: 34, height: 34, borderRadius: 17, backgroundColor: ui.burgundy, alignItems: "center", justifyContent: "center" },
  stepNumberText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  stepText: { flex: 1, color: ui.ink, fontSize: 14, lineHeight: 20 },
  flex: { flex: 1, backgroundColor: Palette.background },
  header: { margin: Spacing.four, backgroundColor: Palette.primary[50] },
  badgeRow: { flexDirection: "row", gap: Spacing.two, marginBottom: Spacing.three },
  title: { fontSize: Typography.h2.fontSize, fontWeight: "800", color: Palette.text, marginBottom: Spacing.three },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontSize: 14, color: Palette.textSecondary },
  card: { marginHorizontal: Spacing.four, marginBottom: Spacing.four },
  cardTitle: { fontSize: Typography.h3.fontSize, fontWeight: "700", color: Palette.text, marginBottom: Spacing.three },
  desc: { fontSize: 14, color: Palette.textSecondary, lineHeight: 22 },
  detailsList: { marginTop: Spacing.four, gap: Spacing.three },
  detailRow: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  detailLabel: { fontSize: 14, color: Palette.textSecondary, fontWeight: "600", minWidth: 120 },
  detailValue: { fontSize: 14, fontWeight: "700", color: Palette.text, flex: 1 },
  applySection: { marginHorizontal: Spacing.four, marginBottom: Spacing.four },
  applyNote: { textAlign: "center", fontSize: 12, color: Palette.textSecondary, marginTop: Spacing.three },
  applicationError: { color: Palette.danger.base, fontSize: 13, marginTop: Spacing.three, textAlign: "center" },
  errorCenter: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.eight, gap: Spacing.four },
  errorTitle: { fontSize: Typography.h3.fontSize, fontWeight: "700", color: Palette.text },
});
