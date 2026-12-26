import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import * as Location from "expo-location";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import type { MapPoint } from "@/components/map/types";
import { courierApi } from "./api";

const SEND_MS = 5_000;
/** Au-delà, on redemande sa position au téléphone : une vieille position ne doit jamais passer pour du direct. */
const FRESH_MS = 15_000;
const KEEP_AWAKE = "orion-suivi";

export type ShareStatus = "off" | "starting" | "live" | "offline" | "refused";
export type ShareState = { status: ShareStatus; position: MapPoint | null; livraisonId: number | null; trajet: [number, number][] | null; arrivee: { distanceKm: number; minutes: number } | null };
const OFF: ShareState = { status: "off", position: null, livraisonId: null, trajet: null, arrivee: null };

/**
 * Tant que le livreur a un colis et que l'app est à l'écran : l'écran reste allumé et sa position part toutes les 5 s.
 * Tout s'arrête dès qu'il n'a plus de colis, se déconnecte ou quitte l'écran. « attempt » relance après un refus.
 */
export function useSharePosition(active: boolean, attempt: number): ShareState {
  const [state, setState] = useState<ShareState>(OFF);
  const version = useRef<number | null>(null);

  useEffect(() => {
    if (!active) { setState(OFF); return; }
    let stopped = false;
    let busy = false;
    let watch: Location.LocationSubscription | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let last: { point: MapPoint; at: number } | null = null;
    version.current = null;
    setState({ ...OFF, status: "starting" });
    void activateKeepAwakeAsync(KEEP_AWAKE).catch(() => undefined);

    const keep = (location: Location.LocationObject) => {
      if (stopped) return;
      last = { point: { latitude: location.coords.latitude, longitude: location.coords.longitude }, at: Date.now() };
      const { point } = last;
      setState((current) => ({ ...current, position: point }));
    };

    const send = async () => {
      if (busy || stopped || AppState.currentState === "background") return;
      busy = true;
      try {
        if (!last || Date.now() - last.at > FRESH_MS) keep(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
        if (stopped || !last) return;
        const answer = await courierApi.sendPosition(last.point, version.current);
        if (stopped) return;
        version.current = answer.trajetVersion;
        setState((current) => ({
          ...current, status: "live", livraisonId: answer.livraisonId, arrivee: answer.arrivee,
          trajet: answer.trajet ?? (answer.trajetVersion && answer.livraisonId === current.livraisonId ? current.trajet : null),
        }));
      } catch {
        if (!stopped) setState((current) => ({ ...current, status: "offline" }));
      } finally { busy = false; }
    };

    const start = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (stopped) return;
        if (!permission.granted) { setState({ ...OFF, status: "refused" }); return; }
        const subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: SEND_MS, distanceInterval: 0 }, keep);
        if (stopped) { subscription.remove(); return; }
        watch = subscription;
        void send();
        timer = setInterval(() => void send(), SEND_MS);
      } catch {
        // Localisation du téléphone éteinte.
        if (!stopped) setState({ ...OFF, status: "refused" });
      }
    };
    void start();
    const app = AppState.addEventListener("change", (next) => { if (next === "active" && timer) void send(); });

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      watch?.remove();
      app.remove();
      void Promise.resolve(deactivateKeepAwake(KEEP_AWAKE)).catch(() => undefined);
    };
  }, [active, attempt]);

  return state;
}
