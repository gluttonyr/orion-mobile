import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowRight, BriefcaseBusiness, ShoppingBag, Store } from "lucide-react-native";
import { AppHeader } from "@/components/AppHeader";
import { BottomTabInset } from "@/constants/theme";
import { ui } from "@/constants/scheme";
import { supportService, type AboutTeamMember } from "@/features/support/content";
import { uploadedImageUrl } from "@/features/redesign/mappers";
import { GoldBar, MarketTag, Woven } from "@/components/orion/Motifs";
import { Text } from '@/components/ui/OrionText';

const PILLARS = [
  { title: "Découvrir et acheter", copy: "Parcourir les produits des boutiques et soutenir les commerces qui font vivre leurs quartiers.", icon: ShoppingBag },
  { title: "Développer son activité", copy: "Créer sa boutique en ligne, présenter ses produits et gérer ses ventes depuis un espace dédié.", icon: Store },
  { title: "Saisir des opportunités", copy: "Publier ou rejoindre des missions, entrer en contact et transformer une intention en collaboration.", icon: BriefcaseBusiness },
];

const COMMITMENTS = [
  { title: "Accessibilité", copy: "Des outils numériques simples pour les activités locales." },
  { title: "Confiance", copy: "Des échanges clairs entre acheteurs, commerçants et talents." },
  { title: "Évolution", copy: "Une plateforme qui avance avec les retours de sa communauté." },
];

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

/** Portrait rond : les initiales tiennent la place, puis la photo apparaît une fois chargée. */
function Portrait({ member }: { member: AboutTeamMember }) {
  const [loaded, setLoaded] = useState(false);
  const photo = uploadedImageUrl(member.photo);
  return (
    <View style={styles.portrait}>
      <Text style={styles.portraitInitials}>{initials(member.name)}</Text>
      {photo ? <Image source={{ uri: photo }} style={[styles.portraitImage, { opacity: loaded ? 1 : 0 }]} onLoad={() => setLoaded(true)} /> : null}
    </View>
  );
}

/** À propos — même composition que la page web : bandeau tissé, piliers, mission et vision, engagements, équipe. */
export default function AboutScreen() {
  const router = useRouter();
  const [team, setTeam] = useState<AboutTeamMember[]>([]);
  useEffect(() => { supportService.getAboutTeam().then(setTeam).catch(() => setTeam([])); }, []);

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <AppHeader variant="back" title="À propos d’Orion" />
      <ScrollView contentContainerStyle={styles.content}>
        <Woven style={styles.hero}>
          <Text style={styles.heroTitle}>Faire grandir les idées, ensemble.</Text>
          <GoldBar />
          <Text style={styles.heroCopy}>ORION réunit le commerce, les talents et les opportunités dans un même espace numérique, pensé pour celles et ceux qui entreprennent.</Text>
        </Woven>

        <Woven tone="bordeaux" edge={false} style={styles.ambition}>
          <Text style={styles.ambitionLabel}>Notre ambition</Text>
          <Text style={styles.ambitionText}>Rendre les initiatives locales plus visibles et accessibles.</Text>
          <Text style={styles.ambitionLabel}>Siège et agence à Lomé, Togo</Text>
        </Woven>

        <Text style={styles.sectionTitle}>Ce que l’on fait sur Orion</Text>
        {PILLARS.map(({ title, copy, icon: Icon }) => (
          <View key={title} style={styles.card}>
            <View style={styles.icon}><Icon size={22} color={ui.gold} /></View>
            <View style={styles.flexOne}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardCopy}>{copy}</Text></View>
          </View>
        ))}

        <Woven style={styles.duo}>
          <Text style={styles.duoLabel}>Notre mission</Text>
          <Text style={styles.duoTitle}>Donner aux idées les moyens d’exister.</Text>
          <Text style={styles.duoCopy}>Des outils simples pour aider les commerçants et les entrepreneurs à présenter leur travail et rencontrer leur public.</Text>
        </Woven>
        <Woven tone="bordeaux" edge={false} style={styles.duo}>
          <Text style={[styles.duoLabel, styles.onGold]}>Notre vision</Text>
          <Text style={[styles.duoTitle, styles.onGold]}>Un marché où chacun trouve sa place.</Text>
          <Text style={[styles.duoCopy, styles.onGoldSoft]}>Un espace ouvert, où les talents et les commerces locaux sont découverts et où les collaborations naissent.</Text>
        </Woven>

        <Text style={styles.sectionTitle}>Nos engagements</Text>
        {COMMITMENTS.map((item, index) => (
          <View key={item.title} style={styles.card}>
            <View style={styles.step}><Text style={styles.stepText}>{index + 1}</Text></View>
            <View style={styles.flexOne}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.cardCopy}>{item.copy}</Text></View>
          </View>
        ))}

        <Text style={[styles.sectionTitle, styles.center]}>Les personnes derrière Orion</Text>
        <GoldBar style={styles.centerBar} />
        {team.length ? team.map((member) => (
          <View key={member.id} style={styles.member}>
            <Portrait member={member} />
            {member.role ? <MarketTag style={styles.memberRole} holeColor={ui.canvas}>{member.role}</MarketTag> : null}
            <Text style={styles.memberName}>{member.name}</Text>
            {member.bio ? <Text style={styles.memberBio}>{member.bio}</Text> : null}
          </View>
        )) : <Text style={styles.empty}>ORION se construit progressivement avec sa communauté. Les profils de l’équipe seront présentés ici au fur et à mesure.</Text>}

        <Woven tone="bordeaux" edge={false} style={styles.join}>
          <Text style={styles.joinTitle}>La suite s’écrit avec vous</Text>
          <Text style={[styles.duoCopy, styles.onGoldSoft]}>Rejoignez une communauté qui entreprend, partage et crée des opportunités.</Text>
          <Pressable style={styles.joinButton} onPress={() => router.push("/(client)/search" as any)}><Text style={styles.joinButtonText}>Découvrir le marché</Text><ArrowRight size={16} color="#FFFFFF" /></Pressable>
        </Woven>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas },
  flexOne: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: BottomTabInset, gap: 12 },
  hero: { borderRadius: 24, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 34, marginTop: 8 },
  heroTitle: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", lineHeight: 33, letterSpacing: -0.8 },
  heroCopy: { color: "#F6DFE6", fontSize: 14, lineHeight: 20, marginTop: 14 },
  ambition: { borderRadius: 22, padding: 20, gap: 8, transform: [{ rotate: "1deg" }] },
  ambitionLabel: { color: ui.onGold, fontSize: 13, fontWeight: "700" },
  ambitionText: { color: ui.onGold, fontSize: 21, fontWeight: "800", lineHeight: 26 },
  sectionTitle: { color: ui.brand, fontSize: 24, fontWeight: "800", letterSpacing: -0.4, marginTop: 18 },
  center: { textAlign: "center" },
  centerBar: { alignSelf: "center", marginTop: 4, marginBottom: 8 },
  card: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, borderRadius: 18, padding: 14 },
  icon: { width: 48, height: 48, borderRadius: 14, backgroundColor: ui.burgundy, alignItems: "center", justifyContent: "center" },
  step: { width: 40, height: 40, borderRadius: 20, backgroundColor: ui.burgundy, alignItems: "center", justifyContent: "center" },
  stepText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  cardTitle: { color: ui.brand, fontSize: 16, fontWeight: "800" },
  cardCopy: { color: ui.muted, fontSize: 13, lineHeight: 19, marginTop: 3 },
  duo: { borderRadius: 22, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 28, gap: 8 },
  duoLabel: { color: "#F6DFE6", fontSize: 13, fontWeight: "700" },
  duoTitle: { color: "#FFFFFF", fontSize: 22, fontWeight: "800", lineHeight: 26 },
  duoCopy: { color: "#F6DFE6", fontSize: 14, lineHeight: 20 },
  onGold: { color: ui.onGold },
  onGoldSoft: { color: "#5B2A36" },
  member: { alignItems: "center", backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, borderRadius: 24, paddingHorizontal: 18, paddingTop: 24, paddingBottom: 22, gap: 10 },
  portrait: { width: 168, height: 168, borderRadius: 84, borderWidth: 5, borderColor: ui.gold, backgroundColor: ui.burgundy, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  portraitInitials: { color: ui.gold, fontSize: 46, fontWeight: "800" },
  portraitImage: { position: "absolute", width: "100%", height: "100%" },
  memberRole: { alignSelf: "center", marginTop: 6 },
  memberName: { color: ui.brand, fontSize: 22, fontWeight: "800", textAlign: "center" },
  memberBio: { color: ui.muted, fontSize: 14, lineHeight: 21, textAlign: "center" },
  empty: { fontSize: 14, color: ui.muted, textAlign: "center" },
  join: { borderRadius: 24, padding: 20, gap: 10, marginTop: 12 },
  joinTitle: { color: ui.onGold, fontSize: 24, fontWeight: "800" },
  joinButton: { alignSelf: "flex-start", minHeight: 46, borderRadius: 999, backgroundColor: ui.burgundy, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  joinButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});
