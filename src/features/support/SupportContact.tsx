import { Linking, StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Radius, Spacing } from "@/constants/theme";
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_WHATSAPP_URL } from "./content";
import { ui } from "@/constants/scheme";
import { Woven } from "@/components/orion/Motifs";
import { Text } from '@/components/ui/OrionText';

export function SupportContact({ title, copy, secondary }: { title: string; copy: string; secondary?: { label: string; onPress: () => void } }) {
  return (
    <Woven tone="bordeaux" edge={false} style={styles.card}>
      <View style={styles.icon}><Ionicons name="help-buoy-outline" size={22} color={ui.gold} /></View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.copy}>{copy}</Text>
      <TouchableOpacity style={[styles.button, styles.primary]} onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}>
        <Ionicons name="mail-outline" size={16} color="#fff" /><Text style={styles.primaryText}>Écrire au support</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={() => void Linking.openURL(SUPPORT_WHATSAPP_URL)}>
        <Ionicons name="logo-whatsapp" size={16} color={ui.burgundy} /><Text style={styles.secondaryText}>WhatsApp · {SUPPORT_PHONE}</Text>
      </TouchableOpacity>
      {secondary ? (
        <TouchableOpacity style={styles.button} onPress={secondary.onPress}>
          <Text style={styles.secondaryText}>{secondary.label}</Text><Ionicons name="arrow-forward" size={15} color={ui.burgundy} />
        </TouchableOpacity>
      ) : null}
    </Woven>
  );
}

const styles = StyleSheet.create({
  card: { margin: Spacing.four, padding: Spacing.five, borderRadius: 24, gap: Spacing.two },
  icon: { width: 46, height: 46, borderRadius: 14, backgroundColor: ui.burgundy, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "800", color: ui.onGold, marginTop: Spacing.two },
  copy: { fontSize: 14, color: "#5B2A36", marginBottom: Spacing.two },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: Spacing.two, paddingVertical: Spacing.three, borderRadius: Radius.pill, borderWidth: 1.5, borderColor: ui.burgundy, backgroundColor: "#FFFFFF" },
  primary: { backgroundColor: ui.burgundy, borderColor: ui.burgundy },
  primaryText: { color: "#fff", fontWeight: "800", fontSize: 14 },
  secondaryText: { color: ui.burgundy, fontWeight: "800", fontSize: 14 },
});
