import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Keyboard, QrCode, X } from "lucide-react-native";
import { Text, TextInput } from "@/components/ui/OrionText";
import { ui } from "@/constants/scheme";
import { courierApi, errorMessage, type Course } from "@/features/livreur/api";

/**
 * Remise au client : le livreur scanne le QR affiché dans « Mes commandes » du client,
 * ou tape les 6 chiffres écrits sous le QR (téléphone du client éteint, caméra en panne…).
 */
export function HandoverModal({ course, onClose, onDelivered }: { course: Course | null; onClose: () => void; onDelivered: (course: Course) => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<"scan" | "code">("scan");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Un même QR est lu plusieurs fois par seconde : on n'envoie qu'une lecture à la fois.
  const sending = useRef(false);

  useEffect(() => {
    if (!course) return;
    setCode(""); setError(""); setBusy(false); sending.current = false;
    setMode(Platform.OS === "web" ? "code" : "scan");
  }, [course]);

  const submit = async (value: string) => {
    if (!course || sending.current) return;
    sending.current = true; setBusy(true); setError("");
    try {
      onDelivered(await courierApi.handOver(course.id, value));
    } catch (reason) {
      setError(errorMessage(reason, "La remise n’a pas pu être confirmée. Réessayez."));
      setCode("");
      // Laisse au livreur le temps de lire l'erreur avant de relire le QR.
      setTimeout(() => { sending.current = false; }, 1500);
    } finally { setBusy(false); }
  };

  const onScan = ({ data }: { data: string }) => {
    if (sending.current) return;
    if (!data.startsWith("ORION-LIVRAISON:")) { setError("Ce QR n’est pas un code de remise Orion."); return; }
    void submit(data);
  };

  return <Modal visible={Boolean(course)} animationType="slide" onRequestClose={onClose}>
    <View style={styles.screen}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Text style={styles.title}>Remettre la commande</Text>
          <Text style={styles.sub}>{course ? `${course.commande.reference} · ${course.client.nom || "Client"}` : ""}</Text>
        </View>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer" style={styles.close}><X size={20} color={ui.ink} /></Pressable>
      </View>

      <View style={styles.tabs}>
        <Pressable onPress={() => { setMode("scan"); setError(""); }} accessibilityRole="tab" accessibilityState={{ selected: mode === "scan" }} style={[styles.tab, mode === "scan" && styles.tabOn]}>
          <QrCode size={16} color={mode === "scan" ? ui.onBrand : ui.brand} /><Text style={[styles.tabText, mode === "scan" && styles.tabTextOn]}>Scanner le QR</Text>
        </Pressable>
        <Pressable onPress={() => { setMode("code"); setError(""); }} accessibilityRole="tab" accessibilityState={{ selected: mode === "code" }} style={[styles.tab, mode === "code" && styles.tabOn]}>
          <Keyboard size={16} color={mode === "code" ? ui.onBrand : ui.brand} /><Text style={[styles.tabText, mode === "code" && styles.tabTextOn]}>Taper le code</Text>
        </Pressable>
      </View>

      {mode === "scan" ? <View style={styles.body}>
        <Text style={styles.help}>Demandez au client d’ouvrir « Mes commandes » sur Orion et visez son QR.</Text>
        {permission?.granted ? <View style={styles.cameraBox}>
          <CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={busy ? undefined : onScan} />
          {busy ? <View style={styles.cameraBusy}><ActivityIndicator color="#FFFFFF" size="large" /></View> : null}
        </View> : <View style={styles.permission}>
          <Text style={styles.help}>Orion a besoin de la caméra pour lire le QR du client.</Text>
          <Pressable onPress={() => void requestPermission()} accessibilityRole="button" style={styles.action}><Text style={styles.actionText}>Autoriser la caméra</Text></Pressable>
          {permission && !permission.canAskAgain ? <Text style={styles.sub}>Autorisez la caméra dans les réglages du téléphone, ou tapez le code.</Text> : null}
        </View>}
      </View> : <View style={styles.body}>
        <Text style={styles.help}>Le client trouve ses 6 chiffres sous son QR, dans « Mes commandes ».</Text>
        <TextInput value={code} onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6} autoFocus
          placeholder="······" placeholderTextColor={ui.line} style={styles.codeInput} accessibilityLabel="Code de remise à 6 chiffres" onSubmitEditing={() => code.length === 6 && void submit(code)} />
        <Pressable onPress={() => void submit(code)} disabled={code.length !== 6 || busy} accessibilityRole="button" style={[styles.action, (code.length !== 6 || busy) && styles.actionOff]}>
          {busy ? <ActivityIndicator color={ui.onBrand} /> : <Text style={styles.actionText}>Confirmer la remise</Text>}
        </Pressable>
      </View>}

      {error ? <View style={styles.error} accessibilityRole="alert"><Text style={styles.errorText}>{error}</Text></View> : null}
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ui.canvas, paddingHorizontal: 18, paddingTop: 54, paddingBottom: 28, gap: 16 },
  flex: { flex: 1, minWidth: 0 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  title: { color: ui.ink, fontSize: 22, fontWeight: "800" },
  sub: { color: ui.muted, fontSize: 13.5, marginTop: 3 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", gap: 8, padding: 4, borderRadius: 16, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line },
  tab: { flex: 1, minHeight: 44, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  tabOn: { backgroundColor: ui.brand },
  tabText: { color: ui.brand, fontSize: 14, fontWeight: "800" },
  tabTextOn: { color: ui.onBrand },
  body: { gap: 14 },
  help: { color: ui.ink, fontSize: 15, lineHeight: 21 },
  cameraBox: { height: 340, borderRadius: 22, overflow: "hidden", backgroundColor: "#000", borderWidth: 3, borderColor: ui.gold },
  camera: { flex: 1 },
  cameraBusy: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" },
  permission: { gap: 12, borderRadius: 18, backgroundColor: ui.surface, borderWidth: 1, borderColor: ui.line, padding: 16 },
  codeInput: { height: 72, borderRadius: 18, borderWidth: 2, borderColor: ui.brand, backgroundColor: ui.surface, color: ui.ink, fontSize: 34, fontWeight: "800", letterSpacing: 10, textAlign: "center" },
  action: { minHeight: 54, borderRadius: 16, backgroundColor: ui.brand, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  actionOff: { opacity: 0.5 },
  actionText: { color: ui.onBrand, fontSize: 16, fontWeight: "800" },
  error: { borderRadius: 14, backgroundColor: ui.brandSoft, padding: 14 },
  errorText: { color: ui.brand, fontSize: 14.5, fontWeight: "700" },
});
