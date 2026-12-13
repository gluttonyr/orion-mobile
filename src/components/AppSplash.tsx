import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { OrionLogo } from "@/components/OrionLogo";
import { BogolanBand } from "@/components/orion/Motifs";
import { useAuth } from "@/features/auth/hooks";
import { Text } from "@/components/ui/OrionText";

// Garde l'écran natif affiché jusqu'à ce que notre écran animé prenne le relais (pas de flash blanc).
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const BURGUNDY = "#8A1538"; // même couleur que l'écran natif (app.json) : le relais est invisible
const CANVAS = "#FAF0F3"; // fond rosé de l'app
const GOLD = "#E8A93A";
const LOGO = 120; // même taille que l'image native (imageWidth)
const PEEK = 76; // hauteur de la feuille rosée visible en bas pendant l'attente
const MIN_VISIBLE_MS = 1500;

/**
 * Écran de démarrage, direction B (« La vitrine vivante »).
 * 1. Le logo de l'écran natif reste en place ; l'anneau or et bordeaux des étals se referme autour.
 * 2. « Orion » et la promesse montent ; une feuille rosée à lisière de bogolan apparaît en bas.
 * 3. Quand la session est prête, la feuille monte et recouvre tout : elle devient le fond de l'app.
 * Rendu par l'app elle-même, il s'affiche aussi dans Expo Go. Mouvement réduit : simple fondu.
 */
export function AppSplash() {
  const { isLoading } = useAuth();
  const { height } = useWindowDimensions();
  const [visible, setVisible] = useState(true);
  const [minElapsed, setMinElapsed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const ring = useRef(new Animated.Value(0)).current; // 0 → 1 : l'anneau se referme
  const words = useRef(new Animated.Value(0)).current; // 0 → 1 : « Orion » puis la promesse
  const sheet = useRef(new Animated.Value(height)).current; // position haute de la feuille rosée
  const content = useRef(new Animated.Value(1)).current; // logo et textes, effacés à la sortie
  const overlay = useRef(new Animated.Value(1)).current;
  const shape = useRef(new Animated.Value(0)).current; // 0 : carré arrondi de l’écran natif, 1 : rond

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      setReduceMotion(reduce);
      if (reduce) {
        ring.setValue(1);
        shape.setValue(1);
        words.setValue(1);
        sheet.setValue(height - PEEK);
        return;
      }
      Animated.sequence([
        Animated.delay(120),
        Animated.parallel([
          Animated.spring(ring, { toValue: 1, friction: 7, tension: 70, useNativeDriver: true }),
          Animated.timing(words, { toValue: 1, duration: 520, delay: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.timing(sheet, { toValue: height - PEEK, duration: 620, delay: 360, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]),
      ]).start();
      // Le carré de l’icône devient le rond des étals (rayon : propriété de mise en page, animée côté JS)
      Animated.timing(shape, { toValue: 1, duration: 560, delay: 160, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
    }).catch(() => undefined);
    const timer = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
    return () => { cancelled = true; clearTimeout(timer); };
    // La hauteur initiale suffit : l'écran de démarrage ne dure qu'un instant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!minElapsed || isLoading) return;
    const done = () => setVisible(false);
    if (reduceMotion) {
      Animated.timing(overlay, { toValue: 0, duration: 250, useNativeDriver: true }).start(done);
      return;
    }
    // La feuille rosée monte et couvre l'écran : elle devient le fond de l'app, puis l'écran s'efface.
    Animated.sequence([
      Animated.parallel([
        Animated.timing(content, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(sheet, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.timing(overlay, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(done);
  }, [content, isLoading, minElapsed, overlay, reduceMotion, sheet]);

  if (!visible) return null;

  const ringStyle = {
    opacity: ring.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
    transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1.35, 1] }) }],
  };
  const rise = (from: number) => ({
    opacity: words,
    transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
  });

  return (
    <Animated.View style={[styles.overlay, { opacity: overlay }]} pointerEvents="none" accessibilityLabel="Chargement d’Orion">
      <Animated.View style={[styles.center, { opacity: content, marginBottom: PEEK }]}>
        <View style={styles.mark}>
          <Animated.View style={[styles.ring, ringStyle]} />
          <Animated.View style={[styles.logoClip, { borderRadius: shape.interpolate({ inputRange: [0, 1], outputRange: [LOGO * 0.2, LOGO / 2] }) }]}>
            <OrionLogo size={LOGO} boxed={false} />
          </Animated.View>
        </View>
        <Animated.Text style={[styles.name, rise(14)]}>Orion</Animated.Text>
        <Animated.View style={rise(20)}>
          <Text style={styles.tagline}>Les boutiques d’ici, dans votre poche.</Text>
        </Animated.View>
      </Animated.View>

      {/* Feuille rosée : la même que l'écran de connexion, avec sa lisière de bogolan */}
      <Animated.View style={[styles.sheet, { height, transform: [{ translateY: sheet }] }]}>
        <BogolanBand style={styles.sheetEdge} />
      </Animated.View>
    </Animated.View>
  );
}

const RING = LOGO + 28;

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000, backgroundColor: BURGUNDY, overflow: "hidden" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  mark: { width: RING, height: RING, alignItems: "center", justifyContent: "center" },
  logoClip: { width: LOGO, height: LOGO, overflow: "hidden" },
  ring: { position: "absolute", width: RING, height: RING, borderRadius: RING / 2, borderWidth: 4, borderColor: GOLD },
  name: { marginTop: 22, color: "#FFFFFF", fontFamily: "Urbanist_800ExtraBold", fontSize: 40, letterSpacing: -1.2 },
  tagline: { marginTop: 6, color: "#F6DFE6", fontSize: 15, textAlign: "center" },
  sheet: { position: "absolute", left: 0, right: 0, top: 0, backgroundColor: CANVAS, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: "hidden" },
  sheetEdge: { top: 0, height: 20 },
});
