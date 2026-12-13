import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { OrionLogo } from "@/components/OrionLogo";
import { BogolanTiles } from "@/components/orion/Motifs";
import { useAuth } from "@/features/auth/hooks";
import { Text } from "@/components/ui/OrionText";

// Garde l'écran natif affiché jusqu'à ce que notre écran animé prenne le relais (pas de flash blanc).
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const BURGUNDY = "#8A1538";
const CANVAS = "#FAF0F3";
const TILE = 72;
const LOGO = 112;
const CARD_PAD = 28;
// Décalage du logo dans la carte par rapport au centre de l'écran (relais de l'écran natif, logo centré).
const LOGO_OFFSET = 40;
const DURATION = 1700;
const MIN_VISIBLE_MS = 2000;

/**
 * Écran de démarrage Orion, rendu par l'app elle-même (il s'affiche aussi dans Expo Go).
 * Tout le fond est couvert de bogolan bordeaux sur bordeaux, qui apparaît en vague depuis le centre.
 * Le vrai logo part du centre (là où l'écran natif l'affichait), une carte rosée se forme autour,
 * puis « Orion » et « Commerce et opportunités » apparaissent dessous. Sortie : fondu.
 */
export function AppSplash() {
  const { isLoading } = useAuth();
  const { height } = useWindowDimensions();
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const t = useRef(new Animated.Value(0)).current; // ligne de temps de l'entrée, en millisecondes
  const exit = useRef(new Animated.Value(0)).current;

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
    Animated.timing(exit, { toValue: 1, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => setVisible(false));
  }, [exit, isLoading, ready]);

  if (!visible) return null;

  const at = (from: number, to: number, output: number[], easing = Easing.out(Easing.cubic)) =>
    t.interpolate({ inputRange: [from, to], outputRange: output, easing, extrapolate: "clamp" });

  // Vague : les rangées de bogolan apparaissent du centre vers le haut et le bas.
  const rows = Math.ceil(height / TILE) + 1;
  const middle = (rows - 1) / 2;

  const cardScale = at(250, 750, [0.7, 1], Easing.out(Easing.back(1.4)));
  const cardOpacity = at(250, 550, [0, 1]);
  const logoShift = at(250, 750, [LOGO_OFFSET, 0], Easing.out(Easing.cubic));
  const textOpacity = at(650, 1000, [0, 1]);
  const textRise = at(650, 1050, [10, 0]);

  const overlayOpacity = exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const overlayScale = exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });

  return (
    <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]} pointerEvents="none" accessibilityLabel="Chargement d’Orion">
      {Array.from({ length: rows }, (_, index) => {
        const start = Math.abs(index - middle) * 55;
        return (
          <Animated.View
            key={index}
            style={[styles.row, { top: index * TILE, opacity: at(start, start + 420, [0, 1]), transform: [{ translateY: at(start, start + 520, [index < middle ? -10 : 10, 0]) }] }]}
          >
            <BogolanTiles tone="clair" tileSize={TILE} style={styles.tiles} />
          </Animated.View>
        );
      })}

      <Animated.View style={{ transform: [{ scale: overlayScale }] }}>
        <Animated.View style={[styles.card, { opacity: cardOpacity, transform: [{ scale: cardScale }] }]} />
        <View style={styles.content}>
          <Animated.View style={[styles.logo, { transform: [{ translateY: logoShift }] }]}>
            <OrionLogo size={LOGO} boxed={false} />
          </Animated.View>
          <Animated.View style={{ alignItems: "center", opacity: textOpacity, transform: [{ translateY: textRise }] }}>
            <Text style={styles.name} accessibilityRole="header">Orion</Text>
            <Text style={styles.tagline}>Commerce et opportunités</Text>
          </Animated.View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000, alignItems: "center", justifyContent: "center", backgroundColor: BURGUNDY, overflow: "hidden" },
  row: { position: "absolute", left: 0, right: 0, height: TILE },
  tiles: { opacity: 1 },
  card: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: CANVAS, borderRadius: 32, shadowColor: "#2A0510", shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
  content: { alignItems: "center", paddingHorizontal: 44, paddingTop: CARD_PAD, paddingBottom: CARD_PAD + 2 },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO * 0.22, overflow: "hidden" },
  name: { marginTop: 14, color: BURGUNDY, fontSize: 36, lineHeight: 42, fontFamily: "Urbanist_800ExtraBold", letterSpacing: -0.5 },
  tagline: { marginTop: 2, color: "#7A5A64", fontSize: 14, fontWeight: "600" },
});
