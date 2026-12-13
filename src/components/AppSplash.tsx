import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { BriefcaseBusiness, ShoppingBag, Store } from "lucide-react-native";
import { OrionLogo } from "@/components/OrionLogo";
import { BogolanStrip } from "@/components/orion/Motifs";
import { useAuth } from "@/features/auth/hooks";
import { Text } from "@/components/ui/OrionText";

// Garde l'écran natif affiché jusqu'à ce que notre écran animé prenne le relais (pas de flash blanc).
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const BURGUNDY = "#8A1538";
const GOLD = "#E8A93A";
const LOGO = 120; // même taille que l'écran natif : le logo ne saute pas au passage
const DURATION = 2100;
const MIN_VISIBLE_MS = 2400;

const LETTERS = ["O", "r", "i", "o", "n"];
const PILLS = [
  { label: "Acheter", Icon: ShoppingBag },
  { label: "Vendre", Icon: Store },
  { label: "Opportunités", Icon: BriefcaseBusiness },
];

/**
 * Écran de démarrage Orion, rendu par l'app elle-même (il s'affiche aussi dans Expo Go).
 * Le vrai logo reste au centre, là où l'écran natif l'affichait ; autour, des bandes de bogolan
 * se croisent à angle droit comme les fils d'un pagne tissé. Le logo monte, reçoit un reflet,
 * puis le nom et ce que fait Orion (acheter, vendre, saisir des opportunités) apparaissent.
 * À la sortie, l'écran se lève comme le rideau d'une boutique qui ouvre.
 */
export function AppSplash() {
  const { isLoading } = useAuth();
  const { width, height } = useWindowDimensions();
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const t = useRef(new Animated.Value(0)).current; // ligne de temps de l'entrée, en millisecondes
  const shutter = useRef(new Animated.Value(0)).current; // 0 → 1 : le rideau se lève

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
    let timer: ReturnType<typeof setTimeout> | undefined;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (reduce) {
          t.setValue(DURATION);
          timer = setTimeout(() => setReady(true), 900);
          return;
        }
        Animated.timing(t, { toValue: DURATION, duration: DURATION, easing: Easing.linear, useNativeDriver: true }).start();
        timer = setTimeout(() => setReady(true), MIN_VISIBLE_MS);
      });
    return () => clearTimeout(timer);
  }, [t]);

  useEffect(() => {
    if (!ready || isLoading) return;
    Animated.timing(shutter, { toValue: 1, duration: 620, easing: Easing.inOut(Easing.cubic), useNativeDriver: true })
      .start(() => setVisible(false));
  }, [isLoading, ready, shutter]);

  if (!visible) return null;

  const at = (from: number, to: number, output: number[], easing = Easing.out(Easing.cubic)) =>
    t.interpolate({ inputRange: [from, to], outputRange: output, easing, extrapolate: "clamp" });

  // Bandes tissées : deux horizontales qui glissent depuis les côtés, deux verticales qui descendent / montent.
  const weave = Easing.out(Easing.exp);
  const bands = [
    { key: "h1", vertical: false, thickness: 44, pos: { top: height * 0.1, left: 0, right: 0 }, move: { translateX: at(0, 620, [-width, 0], weave) } },
    { key: "v1", vertical: true, thickness: 30, pos: { left: width * 0.12, top: 0 }, move: { translateY: at(110, 730, [-height, 0], weave) } },
    { key: "h2", vertical: false, thickness: 30, pos: { top: height * 0.86, left: 0, right: 0 }, move: { translateX: at(220, 840, [width, 0], weave) } },
    { key: "v2", vertical: true, thickness: 44, pos: { right: width * 0.1, top: 0 }, move: { translateY: at(330, 950, [height, 0], weave) } },
  ];

  // Le logo part du centre (relais de l'écran natif), rebondit, puis monte laisser la place au nom.
  const logoScale = t.interpolate({ inputRange: [0, 260, 520, 760], outputRange: [1, 0.9, 1.1, 1], extrapolate: "clamp" });
  const logoRise = at(600, 1050, [0, -72], Easing.inOut(Easing.cubic));
  const sheen = at(1050, 1500, [-LOGO * 1.4, LOGO * 1.4], Easing.inOut(Easing.quad));

  const contentOut = shutter.interpolate({ inputRange: [0, 0.35], outputRange: [1, 0], extrapolate: "clamp" });
  const lift = shutter.interpolate({ inputRange: [0, 1], outputRange: [0, -height - 12] });

  return (
    <Animated.View style={[styles.overlay, { transform: [{ translateY: lift }] }]} pointerEvents="none" accessibilityLabel="Chargement d’Orion">
      {bands.map((band) => (
        <Animated.View key={band.key} style={[styles.band, band.pos, { transform: [band.move as never] }]}>
          <BogolanStrip thickness={band.thickness} vertical={band.vertical} length={height} />
        </Animated.View>
      ))}

      <Animated.View style={{ opacity: contentOut, transform: [{ translateY: logoRise }, { scale: logoScale }] }}>
        <View style={styles.logoClip}>
          <OrionLogo size={LOGO} boxed={false} />
          <Animated.View style={[styles.sheen, { transform: [{ translateX: sheen }, { rotate: "20deg" }] }]} />
        </View>
      </Animated.View>

      <Animated.View style={[styles.texts, { opacity: contentOut }]}>
        <View style={styles.word} accessible accessibilityRole="header" accessibilityLabel="Orion">
          {LETTERS.map((letter, index) => {
            const start = 980 + index * 70;
            return (
              <Animated.Text
                key={index}
                style={[styles.letter, { opacity: at(start, start + 240, [0, 1]), transform: [{ translateY: at(start, start + 380, [24, 0], Easing.out(Easing.back(1.8))) }] }]}
              >
                {letter}
              </Animated.Text>
            );
          })}
        </View>

        <View style={styles.pills}>
          {PILLS.map(({ label, Icon }, index) => {
            const start = 1380 + index * 120;
            return (
              <Animated.View
                key={label}
                style={[styles.pill, { opacity: at(start, start + 240, [0, 1]), transform: [{ translateY: at(start, start + 320, [12, 0]) }, { scale: at(start, start + 320, [0.88, 1], Easing.out(Easing.back(2))) }] }]}
              >
                <Icon size={15} color={GOLD} strokeWidth={2.4} />
                <Text style={styles.pillText}>{label}</Text>
              </Animated.View>
            );
          })}
        </View>
      </Animated.View>

      {/* Bas du rideau : barre or visible quand l'écran se lève. */}
      <View style={styles.shutterEdge} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000, alignItems: "center", justifyContent: "center", backgroundColor: BURGUNDY, overflow: "hidden" },
  band: { position: "absolute", shadowColor: "#2A0510", shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
  logoClip: { width: LOGO, height: LOGO, borderRadius: LOGO * 0.22, overflow: "hidden", shadowColor: "#1E0510", shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
  sheen: { position: "absolute", top: -LOGO * 0.3, left: LOGO * 0.35, width: LOGO * 0.28, height: LOGO * 1.6, backgroundColor: "rgba(255,255,255,0.32)" },
  texts: { position: "absolute", top: "50%", left: 0, right: 0, marginTop: 8, alignItems: "center" },
  word: { flexDirection: "row" },
  letter: { color: "#FFFFFF", fontSize: 46, lineHeight: 54, fontFamily: "Urbanist_800ExtraBold", letterSpacing: -0.5 },
  pills: { flexDirection: "row", gap: 6, marginTop: 16, flexWrap: "wrap", justifyContent: "center", paddingHorizontal: 20 },
  pill: { flexDirection: "row", alignItems: "center", gap: 5, height: 32, paddingHorizontal: 10, borderRadius: 999, backgroundColor: "#6E0F2C" },
  pillText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  shutterEdge: { position: "absolute", left: 0, right: 0, bottom: 0, height: 6, backgroundColor: GOLD },
});
