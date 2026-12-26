import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { LiveMap } from '@/components/map/LiveMap';
import { Text } from '@/components/ui/OrionText';
import { ui } from '@/constants/scheme';
import { getTracking, type CustomerDelivery, type Tracking } from './customer';

const REFRESH_MS = 5_000;
/** Le livreur envoie sa position toutes les 5 s : au-delà de 30 s sans nouvelle, ce n'est plus du direct. */
const LIVE_SECONDS = 30;

const ago = (seconds: number) => seconds < 60 ? `${seconds} s` : seconds < 3600 ? `${Math.floor(seconds / 60)} min` : `${Math.floor(seconds / 3600)} h`;

/** Où est le livreur, en direct, pour le client qui attend sa commande. */
export function CourierTracking({ delivery, onChange }: { delivery: CustomerDelivery; onChange: () => void }) {
  const [tracking, setTracking] = useState<(Tracking & { receivedAt: number }) | null>(null);
  const [offline, setOffline] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let version: number | null = null;
    const run = async () => {
      if (AppState.currentState !== 'background') {
        try {
          const next = await getTracking(delivery.id, version);
          if (stopped) return;
          version = next.trajetVersion;
          setTracking((current) => ({ ...next, trajet: next.trajet ?? (next.trajetVersion ? current?.trajet ?? null : null), receivedAt: Date.now() }));
          setOffline(false);
          if (next.statut !== delivery.statut) onChangeRef.current();
        } catch { if (!stopped) setOffline(true); }
      }
      if (stopped) return;
      setNow(Date.now());
      timer = setTimeout(() => void run(), REFRESH_MS);
    };
    void run();
    return () => { stopped = true; clearTimeout(timer); };
  }, [delivery.id, delivery.statut]);

  if (!tracking?.position) return <View style={styles.waiting}><Text style={styles.title}>{offline ? 'Connexion perdue' : 'En attente de la position du livreur'}</Text><Text style={styles.copy}>{offline ? 'Nouvel essai dans quelques secondes.' : 'La carte s’affichera dès que son téléphone l’enverra.'}</Text></View>;
  const age = (tracking.ageSecondes ?? 0) + Math.max(0, Math.round((now - tracking.receivedAt) / 1000));
  const live = age <= LIVE_SECONDS;
  return <View style={styles.box}>
    <View style={styles.head}>
      <View style={[styles.dot, !live && styles.dotOld]} />
      <Text style={styles.title}>{live ? 'En direct' : `Dernière position il y a ${ago(age)}`}</Text>
    </View>
    {live && tracking.arrivee ? <Text style={styles.arrival}>Arrive dans environ {tracking.arrivee.minutes} min · {tracking.arrivee.distanceKm.toLocaleString('fr-FR')} km</Text> : null}
    {tracking.autresCourses ? <Text style={styles.copy}>Votre livreur a plusieurs colis : il peut s’arrêter ailleurs avant vous.</Text> : null}
    {!live ? <Text style={styles.copy}>{offline ? 'Votre connexion est coupée. Nouvel essai dans quelques secondes.' : 'Le téléphone du livreur n’envoie plus sa position pour le moment.'}</Text> : null}
    <LiveMap destination={tracking.destination} position={tracking.position} trajet={tracking.trajet} ancien={!live} />
  </View>;
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  waiting: { gap: 3, borderRadius: 14, backgroundColor: ui.canvas, padding: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#1F9D55' },
  dotOld: { backgroundColor: '#9A9294' },
  title: { color: ui.ink, fontSize: 14, fontWeight: '800' },
  arrival: { color: ui.brand, fontSize: 17, fontWeight: '800' },
  copy: { color: ui.muted, fontSize: 13, lineHeight: 18 },
});
