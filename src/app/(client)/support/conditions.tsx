import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/AppHeader";
import { BottomTabInset, Spacing } from "@/constants/theme";
import { CONDITIONS, CONDITIONS_LAST_UPDATE } from "@/features/support/content";
import { SupportContact } from "@/features/support/SupportContact";
import { ui } from "@/constants/scheme";
import { GoldBar, MarketTag, Woven } from "@/components/orion/Motifs";
import { Text } from '@/components/ui/OrionText';

/** Conditions d'utilisation — même texte que /conditions sur le web. */
export default function ConditionsScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <AppHeader variant="back" title="Conditions d’utilisation" subtitle={`Mise à jour : ${CONDITIONS_LAST_UPDATE}`} />
      <ScrollView contentContainerStyle={{ paddingBottom: BottomTabInset }}>
        <Woven style={styles.hero}>
          <Text style={styles.heroTitle}>Les règles d’Orion</Text>
          <GoldBar />
          <Text style={styles.heroCopy}>Elles protègent les acheteurs, les commerçants et la plateforme. Elles se lisent en quelques minutes.</Text>
          <MarketTag holeColor={ui.burgundy} style={styles.heroTag}>{`Mise à jour : ${CONDITIONS_LAST_UPDATE}`}</MarketTag>
        </Woven>
        {CONDITIONS.map((article, index) => (
          <View key={article.id} style={styles.article}>
            <View style={styles.articleHead}><View style={styles.index}><Text style={styles.indexText}>{index + 1}</Text></View><Text style={styles.title}>{article.title}</Text></View>
            {article.paragraphs.map((paragraph) => <Text key={paragraph} style={styles.paragraph}>{paragraph}</Text>)}
          </View>
        ))}
        <SupportContact title="Une question sur ces conditions ?" copy="Notre équipe peut t’expliquer n’importe quel point." secondary={{ label: "Voir le centre d’aide", onPress: () => router.push("/(client)/support/help" as any) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas },
  hero: { margin: Spacing.four, borderRadius: 24, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 32 },
  heroTitle: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", letterSpacing: -0.6 },
  heroCopy: { color: "#F6DFE6", fontSize: 14, lineHeight: 20, marginTop: 14 },
  heroTag: { marginTop: 16 },
  article: { marginHorizontal: Spacing.four, marginBottom: Spacing.three, padding: Spacing.four, backgroundColor: ui.surface, borderRadius: 18, borderWidth: 1, borderColor: ui.line },
  articleHead: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: Spacing.two },
  index: { width: 34, height: 34, borderRadius: 17, backgroundColor: ui.burgundy, alignItems: "center", justifyContent: "center" },
  indexText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  title: { flex: 1, fontSize: 16, fontWeight: "800", color: ui.brand },
  paragraph: { fontSize: 14, lineHeight: 21, color: ui.muted, marginBottom: Spacing.two },
});
