import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Palette } from '@/constants/theme';
import { Text } from '@/components/ui/OrionText';
import { MapFrame } from './MapFrame';
import { routeHtml, type RouteShop } from './routeHtml';
import type { MapPoint } from './types';

/** Carte à lire : les boutiques et, si un point client est donné, le trajet tracé jusqu'à lui. */
export function RouteMap({ shops, customer = null }: { shops: RouteShop[]; customer?: MapPoint | null }) {
  const { height } = useWindowDimensions();
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const key = JSON.stringify([shops, customer]);
  const html = useMemo(() => { const [places, target] = JSON.parse(key) as [RouteShop[], MapPoint | null]; return routeHtml(places, target); }, [key]);
  const onMessage = (data: string) => {
    try {
      const { type } = JSON.parse(data) as { type?: string };
      if (type === 'ready') setStatus('ready');
      else if (type === 'failed') setStatus('failed');
    } catch { /* message d'une autre page */ }
  };
  return (
    <View style={[styles.frame, { height: Math.round(Math.min(480, Math.max(280, height * 0.42))) }]}>
      <MapFrame html={html} onMessage={onMessage} onError={() => setStatus('failed')} />
      {status !== 'ready' ? (
        <View pointerEvents="none" style={styles.overlay}>
          <Text style={styles.overlayText}>{status === 'loading' ? 'Chargement de la carte…' : 'La carte n’a pas pu se charger. Le prix affiché reste valable.'}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: Palette.border, backgroundColor: '#f8f4f0' },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f8f4f0' },
  overlayText: { color: '#5b5b5b', fontSize: 14, textAlign: 'center' },
});
