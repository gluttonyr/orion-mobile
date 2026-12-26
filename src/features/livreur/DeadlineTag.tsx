import { StyleSheet, View } from "react-native";
import { CalendarClock } from "lucide-react-native";
import { Text } from "@/components/ui/OrionText";
import { deadlineOf, type Deadline } from "./delivery-date";

const COLORS: Record<Deadline["tone"], { background: string; text: string }> = {
  none: { background: "#F1ECEE", text: "#4D4247" },
  soon: { background: "#F1ECEE", text: "#4D4247" },
  today: { background: "#FBE9C4", text: "#6B4300" },
  late: { background: "#B3261E", text: "#FFFFFF" },
};

/** Pour quand le client attend sa commande. */
export function DeadlineTag({ delivery }: { delivery: { livraisonSouhaitee?: string | null; statut?: string } }) {
  const { text, tone } = deadlineOf(delivery);
  const color = COLORS[tone];
  return <View style={[styles.tag, { backgroundColor: color.background }]}><CalendarClock size={15} color={color.text} /><Text style={[styles.text, { color: color.text }]}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  tag: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, maxWidth: "100%", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  text: { flexShrink: 1, fontSize: 13, fontWeight: "700" },
});
