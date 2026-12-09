import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader } from "@/components/AppHeader";
import { BottomTabInset, Palette, Radius, Spacing } from "@/constants/theme";
import { supportService, type HelpCategory } from "@/features/support/content";
import { SupportContact } from "@/features/support/SupportContact";
import { ui } from "@/constants/scheme";
import { GoldBar, MarketTag, Woven } from "@/components/orion/Motifs";
import { Text, TextInput } from '@/components/ui/OrionText';

/** Centre d'aide — équivalent mobile de /aide (questions gérées par l'admin sur le web). */
export default function HelpScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<number | "all">("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [categories, setCategories] = useState<HelpCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    supportService.getHelpCategories()
      .then((rows) => { if (mounted) setCategories(rows); })
      .catch(() => { if (mounted) setError("Impossible de charger l’aide."); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("fr-FR");
    return categories
      .filter((category) => active === "all" || category.id === active)
      .map((category) => ({ ...category, questions: category.questions.filter((question) => !normalized || `${question.titre} ${question.description}`.toLocaleLowerCase("fr-FR").includes(normalized)) }))
      .filter((category) => category.questions.length > 0);
  }, [categories, query, active]);

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <AppHeader variant="back" title="Centre d’aide" subtitle="Comment pouvons-nous t’aider ?" />
      <ScrollView contentContainerStyle={{ paddingBottom: BottomTabInset }} keyboardShouldPersistTaps="handled">
        <Woven style={styles.hero}>
          <Text style={styles.heroTitle}>Comment pouvons-nous t’aider ?</Text>
          <GoldBar />
          <View style={styles.search}>
            <Ionicons name="search" size={17} color={ui.brand} />
            <TextInput value={query} onChangeText={setQuery} placeholder="Paiement, commande, boutique, compte…" placeholderTextColor={ui.muted} style={styles.searchInput} />
          </View>
          <View style={styles.board}>
            <View style={styles.pin} />
            <MarketTag>Accès rapides</MarketTag>
            {([["cube-outline", "Suivre ma commande", "Mes achats et leur statut", "/(client)/orders"], ["storefront-outline", "Le grand marché", "Les produits des boutiques d’ici", "/(client)/search"], ["briefcase-outline", "Trouver une mission", "Le tableau des missions", "/(client)/opportunities"]] as const).map(([icon, title, copy, href]) => (
              <TouchableOpacity key={title} style={styles.shortcut} onPress={() => router.push(href as any)}>
                <View style={styles.shortcutIcon}><Ionicons name={icon} size={20} color={ui.gold} /></View>
                <View style={{ flex: 1 }}><Text style={styles.shortcutTitle}>{title}</Text><Text style={styles.shortcutCopy}>{copy}</Text></View>
                <Ionicons name="arrow-forward" size={17} color={ui.brand} />
              </TouchableOpacity>
            ))}
          </View>
        </Woven>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {[{ id: "all" as const, titre: "Tout" }, ...categories].map((category) => (
            <TouchableOpacity key={category.id} style={[styles.tab, active === category.id && styles.tabActive]} onPress={() => setActive(category.id)}>
              <Text style={[styles.tabText, active === category.id && styles.tabTextActive]}>{category.titre}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? <ActivityIndicator color={Palette.primary[500]} style={{ marginTop: Spacing.six }} /> : error ? <Text style={styles.empty}>{error}</Text> : results.length === 0 ? (
          <Text style={styles.empty}>{query.trim() ? `Aucune réponse ne correspond à « ${query} ». Essaie un autre mot, ou contacte le support ci-dessous.` : "Aucune question d’aide pour le moment. Contacte le support ci-dessous."}</Text>
        ) : results.map((category) => (
          <View key={category.id} style={styles.section}>
            {category.description ? <Text style={styles.kicker}>{category.description}</Text> : null}
            <Text style={styles.sectionTitle}>{category.titre}</Text>
            {category.questions.map((question) => {
              const open = openId === question.id;
              return (
                <TouchableOpacity key={question.id} style={styles.question} onPress={() => setOpenId(open ? null : question.id)} activeOpacity={0.8}>
                  <View style={styles.questionHead}>
                    <Text style={styles.questionTitle}>{question.titre}</Text>
                    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={Palette.textSecondary} />
                  </View>
                  {open ? <Text style={styles.answer}>{question.description}</Text> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        <SupportContact title="Tu n’as pas trouvé ta réponse ?" copy="Notre équipe te répond généralement dans la journée." secondary={{ label: "Conditions d’utilisation", onPress: () => router.push("/(client)/support/conditions" as any) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas },
  hero: { margin: Spacing.four, borderRadius: 24, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 34 },
  heroTitle: { color: "#FFFFFF", fontSize: 28, fontWeight: "800", lineHeight: 32, letterSpacing: -0.6 },
  search: { flexDirection: "row", alignItems: "center", gap: Spacing.two, marginTop: 18, paddingHorizontal: Spacing.four, borderRadius: Radius.pill, backgroundColor: "#FFFFFF" },
  searchInput: { flex: 1, paddingVertical: 14, color: ui.ink, fontSize: 14 },
  board: { marginTop: 24, backgroundColor: "#FFFFFF", borderRadius: 18, paddingHorizontal: 14, paddingTop: 24, paddingBottom: 10, gap: 4, transform: [{ rotate: "1deg" }] },
  pin: { position: "absolute", top: -11, alignSelf: "center", width: 22, height: 22, borderRadius: 11, borderWidth: 4, borderColor: "#FFFFFF", backgroundColor: ui.gold },
  shortcut: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  shortcutIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: ui.burgundy, alignItems: "center", justifyContent: "center" },
  shortcutTitle: { color: ui.brand, fontSize: 15, fontWeight: "800" },
  shortcutCopy: { color: ui.muted, fontSize: 12 },
  tabs: { paddingHorizontal: Spacing.four, gap: Spacing.two },
  tab: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.two, borderRadius: Radius.pill, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface },
  tabActive: { backgroundColor: ui.brand, borderColor: ui.brand },
  tabText: { fontSize: 13, fontWeight: "700", color: ui.ink },
  tabTextActive: { color: "#fff" },
  empty: { margin: Spacing.four, fontSize: 14, color: ui.muted, textAlign: "center" },
  section: { marginHorizontal: Spacing.four, marginTop: Spacing.six },
  kicker: { fontSize: 13, fontWeight: "700", color: ui.goldDeep },
  sectionTitle: { fontSize: 20, fontWeight: "800", color: ui.brand, marginBottom: Spacing.three },
  question: { backgroundColor: ui.surface, borderRadius: 16, padding: Spacing.four, marginBottom: Spacing.two, borderWidth: 1, borderColor: ui.line },
  questionHead: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  questionTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: ui.ink },
  answer: { marginTop: Spacing.two, fontSize: 14, lineHeight: 20, color: ui.muted },
});
