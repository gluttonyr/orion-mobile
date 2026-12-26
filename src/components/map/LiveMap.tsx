import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Palette } from '@/constants/theme';
import { Text } from '@/components/ui/OrionText';
import { MapFrame, type MapFrameHandle } from './MapFrame';
import { liveHtml, type LiveUpdate } from './liveHtml';
import { LOME, type MapPoint } from './types';

type Props = { destination: MapPoint | null; /** Absente : la carte montre seulement les épingles. */ position: MapPoint | null; trajet?: [number, number][] | null; ancien?: boolean; height?: number; /** Plusieurs épingles à la place d'une seule destination. */ pins?: MapPoint[] };

/** Carte du suivi en direct, pour le client comme pour le livreur. La page n'est chargée qu'une fois : seules les positions changent. */
export function LiveMap({ destination, position, trajet = null, ancien = false, height = 300, pins }: Props) {
  const frame = useRef<MapFrameHandle>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [start] = useState(position);
  const key = JSON.stringify(pins ?? (destination ? [destination] : []));
  const html = useMemo(() => { const points = JSON.parse(key) as MapPoint[]; return liveHtml(points, start ?? points[0] ?? LOME); }, [key, start]);
  const latitude = position?.latitude ?? null;
  const longitude = position?.longitude ?? null;

  useEffect(() => {
    if (status !== 'ready') return;
    const update: LiveUpdate = { position: latitude === null || longitude === null ? null : [longitude, latitude], trajet, ancien };
    frame.current?.run(`window.orionLive && window.orionLive(${JSON.stringify(update)})`);
  }, [status, latitude, longitude, trajet, ancien]);

  const onMessage = (data: string) => {
    try {
      const { type } = JSON.parse(data) as { type?: string };
      if (type === 'ready' || type === 'failed') setStatus(type);
    } catch { /* message d'une autre page */ }
  };

  return (
    <View style={[styles.frame, { height }]}>
      <MapFrame ref={frame} html={html} onMessage={onMessage} onError={() => setStatus('failed')} />
      {status !== 'ready' ? <View pointerEvents="none" style={styles.overlay}>
        <Text style={styles.overlayText}>{status === 'loading' ? 'Chargement de la carte…' : 'La carte n’a pas pu se charger. Vérifiez votre connexion.'}</Text>
      </View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: Palette.border, backgroundColor: '#f8f4f0' },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f8f4f0' },
  overlayText: { color: '#5b5b5b', fontSize: 14, textAlign: 'center' },
});
