import { useState, type ReactNode } from "react";
import { View, StyleSheet, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { ArrowUpRight, MapPin, Search } from "lucide-react-native";
import { useOpportunities } from "@/features/opportunities/hooks";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/AppHeader";
import { BottomTabInset } from "@/constants/theme";
import { ui } from "@/constants/scheme";
import { formatCurrency } from "@/lib/format";
import { MarketTag } from "@/components/orion/Motifs";
import { Pills, ScreenTitle } from "@/components/orion/Vitrine";
import { Text, TextInput } from '@/components/ui/OrionText';

/**
 * Missions (direction B) : grand titre, recherche et types en pastilles fixés en haut, missions en cartes.
 * `embedded` : affiché comme onglet de l'app (sans en-tête ni zone sûre, la barre du bas reste visible).
 */
export function MissionsBoard({ embedded = false, headerRight }: { embedded?: boolean; headerRight?: ReactNode }) {
  const router = useRouter();
  const { opportunities, loading } = useOpportunities();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("Toutes");

  // Types réellement publiés, avec leur nombre de missions (pas de liste figée)
  const typeCounts = [...opportunities.reduce((map, item) => map.set(item.type ?? "Opportunité", (map.get(item.type ?? "Opportunité") ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const query = searchQuery.trim().toLowerCase();
  const filtered = opportunities.filter((o) => {
    const matchSearch = !query || `${o.titre ?? ""} ${o.descriptionCourte ?? ""} ${o.localisation ?? ""}`.toLowerCase().includes(query);
    const matchType = selectedType === "Toutes" || (o.type ?? "Opportunité") === selectedType;
    return matchSearch && matchType;
  });

  const board = (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, embedded && styles.contentEmbedded]} stickyHeaderIndices={[1]}>
        <ScreenTitle title="Opportunités" subtitle="Des commerçants d’ici cherchent du renfort. Postulez en ligne." style={embedded ? styles.titleEmbedded : styles.title0} right={headerRight} />
        <View style={styles.sticky}>
          <View style={styles.search}>
            <Search size={18} color={ui.muted} />
            <TextInput style={styles.searchInput} placeholder="Rechercher une opportunité" placeholderTextColor={ui.muted} value={searchQuery} onChangeText={setSearchQuery} returnKeyType="search" />
          </View>
          {typeCounts.length ? <Pills items={[{ key: "Toutes", label: `Toutes · ${opportunities.length}` }, ...typeCounts.map(([name, count]) => ({ key: name, label: `${name} · ${count}` }))]} value={selectedType} onChange={setSelectedType} style={styles.pills} /> : null}
        </View>

        <View style={styles.listWrap}>
          {loading ? (
            <ActivityIndicator color={ui.brand} size="large" style={styles.loader} />
          ) : filtered.length === 0 ? (
            <Text style={styles.empty}>{opportunities.length ? "Aucune opportunité ne correspond à votre recherche." : "Les opportunités publiées par les commerçants apparaîtront ici."}</Text>
          ) : (
            filtered.map((opp) => (
              <Pressable key={opp.id} style={styles.row} onPress={() => router.push(`/opportunities/${opp.id}` as any)} accessibilityRole="button" accessibilityLabel={`Voir l’opportunité ${opp.titre}`}>
                <View style={styles.rowMain}>
                  <Text style={styles.type}>{opp.type ?? "Opportunité"}</Text>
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
  );

  if (embedded) return board;
  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <AppHeader variant="public" />
      {board}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas },
  content: { paddingBottom: BottomTabInset },
  title0: { paddingTop: 0 },
  titleEmbedded: { paddingTop: 16 },
  contentEmbedded: { paddingBottom: 120 },
  sticky: { backgroundColor: ui.canvas, paddingTop: 10, paddingBottom: 10 },
  pills: { paddingTop: 12 },
  search: { height: 52, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 26, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, paddingHorizontal: 18, marginHorizontal: 20 },
  searchInput: { flex: 1, color: ui.ink, fontSize: 14 },
  listWrap: { gap: 12, paddingHorizontal: 20, paddingTop: 6 },
  loader: { marginVertical: 40 },
  empty: { color: ui.muted, fontSize: 14, textAlign: "center", marginVertical: 30 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: ui.surface, borderRadius: 22, borderWidth: 1, borderColor: ui.line, padding: 14 },
  rowMain: { flex: 1 },
  type: { alignSelf: "flex-start", color: ui.brand, backgroundColor: ui.soft, borderRadius: 999, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 3, fontSize: 11, fontWeight: "700" },
  title: { color: ui.ink, fontSize: 16, fontWeight: "800", marginTop: 6 },
  meta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 5 },
  metaText: { color: ui.muted, fontSize: 12 },
  rowSide: { alignItems: "flex-end", gap: 6 },
  frequency: { color: ui.muted, fontSize: 11 },
  go: { width: 40, height: 40, borderRadius: 20, backgroundColor: ui.brand, alignItems: "center", justifyContent: "center" },
});
