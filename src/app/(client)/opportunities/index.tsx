import { useState } from "react";
import { View, StyleSheet, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { ArrowUpRight, MapPin, Search } from "lucide-react-native";
import { useOpportunities } from "@/features/opportunities/hooks";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/AppHeader";
import { BottomTabInset } from "@/constants/theme";
import { ui } from "@/constants/scheme";
import { formatCurrency } from "@/lib/format";
import { BogolanBand, GoldBar, MarketTag, Woven } from "@/components/orion/Motifs";
import { Text, TextInput } from '@/components/ui/OrionText';

/** « Le tableau des missions » : bandeau tissé, affiche épinglée des types réellement publiés, missions en lignes. */
export default function OpportunitiesScreen() {
  const router = useRouter();
  const { opportunities, loading } = useOpportunities();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("Toutes");

  // Types réellement publiés, avec leur nombre de missions (pas de liste figée)
  const typeCounts = [...opportunities.reduce((map, item) => map.set(item.type ?? "Mission", (map.get(item.type ?? "Mission") ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const query = searchQuery.trim().toLowerCase();
  const filtered = opportunities.filter((o) => {
    const matchSearch = !query || `${o.titre ?? ""} ${o.descriptionCourte ?? ""} ${o.localisation ?? ""}`.toLowerCase().includes(query);
    const matchType = selectedType === "Toutes" || (o.type ?? "Mission") === selectedType;
    return matchSearch && matchType;
  });

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <AppHeader variant="public" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Woven style={styles.hero}>
          <Text style={styles.heroTitle}>Le tableau des missions</Text>
          <GoldBar />
          <Text style={styles.heroSubtitle}>Des commerçants cherchent du renfort : vente, livraison, photo, gestion. Postulez en ligne, le commerçant vous répond sur Orion.</Text>
          <View style={styles.board}>
            <View style={styles.pin} />
            <MarketTag size="lg">{opportunities.length ? `${opportunities.length} mission${opportunities.length > 1 ? "s" : ""}` : "Le tableau est libre"}</MarketTag>
            {typeCounts.length ? typeCounts.slice(0, 5).map(([name, count]) => {
              const active = selectedType === name;
              return <Pressable key={name} style={styles.boardRow} onPress={() => setSelectedType(active ? "Toutes" : name)} accessibilityRole="button" accessibilityState={{ selected: active }}>
                <Text style={[styles.boardName, active && styles.boardNameActive]}>{name}</Text>
                <View style={[styles.boardCount, active && styles.boardCountActive]}><Text style={[styles.boardCountText, active && styles.boardCountTextActive]}>{count}</Text></View>
              </Pressable>;
            }) : <Text style={styles.boardEmpty}>Aucune mission pour l’instant. Commerçant ? Publiez la première.</Text>}
          </View>
        </Woven>

        <View style={styles.search}>
          <Search size={18} color={ui.brand} />
          <TextInput style={styles.searchInput} placeholder="Rechercher une mission…" placeholderTextColor={ui.muted} value={searchQuery} onChangeText={setSearchQuery} />
        </View>

        <View style={styles.listWrap}>
          <BogolanBand style={styles.band} />
          {loading ? (
            <ActivityIndicator color={ui.brand} size="large" style={styles.loader} />
          ) : filtered.length === 0 ? (
            <Text style={styles.empty}>{opportunities.length ? "Aucune mission ne correspond à votre recherche." : "Les missions publiées par les commerçants apparaîtront ici."}</Text>
          ) : (
            filtered.map((opp) => (
              <Pressable key={opp.id} style={styles.row} onPress={() => router.push(`/opportunities/${opp.id}` as any)} accessibilityRole="button" accessibilityLabel={`Voir la mission ${opp.titre}`}>
                <View style={styles.rowMain}>
                  <Text style={styles.type}>{opp.type ?? "Mission"}</Text>
                  <Text style={styles.title} numberOfLines={2}>{opp.titre}</Text>
                  {opp.localisation ? <View style={styles.meta}><MapPin size={13} color={ui.muted} /><Text style={styles.metaText}>{opp.localisation}</Text></View> : null}
                </View>
                <View style={styles.rowSide}>
                  {opp.montant != null ? <MarketTag size="sm">{formatCurrency(opp.montant)}</MarketTag> : null}
                  {opp.frequencePaiement ? <Text style={styles.frequency}>{opp.frequencePaiement}</Text> : null}
                  <View style={styles.go}><ArrowUpRight size={18} color="#FFFFFF" /></View>
                </View>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas },
  content: { paddingHorizontal: 16, paddingBottom: BottomTabInset },
  hero: { borderRadius: 24, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 34, marginTop: 8 },
  heroTitle: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", lineHeight: 33, letterSpacing: -0.8 },
  heroSubtitle: { color: "#F6DFE6", fontSize: 14, lineHeight: 20, marginTop: 14 },
  board: { marginTop: 26, backgroundColor: "#FFFFFF", borderRadius: 18, paddingHorizontal: 16, paddingTop: 26, paddingBottom: 12, transform: [{ rotate: "1deg" }], shadowColor: "#1E030C", shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  pin: { position: "absolute", top: -11, alignSelf: "center", width: 22, height: 22, borderRadius: 11, borderWidth: 4, borderColor: "#FFFFFF", backgroundColor: ui.gold },
  boardRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderStyle: "dashed", borderBottomColor: ui.line },
  boardName: { color: ui.ink, fontSize: 15, fontWeight: "700" },
  boardNameActive: { color: ui.brand },
  boardCount: { minWidth: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: ui.soft },
  boardCountActive: { backgroundColor: ui.brand },
  boardCountText: { color: ui.brand, fontSize: 13, fontWeight: "800" },
  boardCountTextActive: { color: "#FFFFFF" },
  boardEmpty: { color: ui.muted, fontSize: 14, lineHeight: 20, marginTop: 12, marginBottom: 6 },
  search: { height: 50, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 999, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, paddingHorizontal: 16, marginTop: 18, marginBottom: 14 },
  searchInput: { flex: 1, color: ui.ink, fontSize: 14 },
  listWrap: { position: "relative", gap: 10 },
  band: { top: 40, left: -16, right: -16, height: 200 },
  loader: { marginVertical: 40 },
  empty: { color: ui.muted, fontSize: 14, textAlign: "center", marginVertical: 30 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: ui.surface, borderRadius: 18, borderWidth: 1, borderColor: ui.line, padding: 14 },
  rowMain: { flex: 1 },
  type: { alignSelf: "flex-start", color: ui.brand, backgroundColor: ui.soft, borderRadius: 999, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 3, fontSize: 11, fontWeight: "700" },
  title: { color: ui.ink, fontSize: 15, fontWeight: "800", marginTop: 6 },
  meta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 5 },
  metaText: { color: ui.muted, fontSize: 12 },
  rowSide: { alignItems: "flex-end", gap: 6 },
  frequency: { color: ui.muted, fontSize: 11 },
  go: { width: 34, height: 34, borderRadius: 17, backgroundColor: ui.brand, alignItems: "center", justifyContent: "center" },
});
