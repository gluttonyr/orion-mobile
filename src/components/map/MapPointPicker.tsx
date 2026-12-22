import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import * as Location from 'expo-location';
import { LocateFixed, MapPin, Search } from 'lucide-react-native';
import { Palette } from '@/constants/theme';
import { Text } from '@/components/ui/OrionText';
import { mapHtml } from './mapHtml';
import { placeAt, searchPlaces, type PlaceResult } from './search';
import { LOME, roundPoint, samePoint, type MapPoint, type MapPointPickerProps } from './types';

type MapMessage =
  | { type: 'ready' | 'failed' | 'dragstart' }
  | { type: 'moveend'; latitude: number; longitude: number; user: boolean }
  | { type: 'poi'; latitude: number; longitude: number; name: string };

/**
 * Point précis choisi en déplaçant la carte sous l'épingle fixe (comme les apps de course), en touchant un lieu,
 * en cherchant un lieu ou avec « Ma position ». Carte OpenStreetMap gratuite (sans clé Google), affichée dans une WebView.
 */
export function MapPointPicker({ value, onChange, hint }: MapPointPickerProps) {
  const web = useRef<WebView>(null);
  const last = useRef<MapPoint | null>(value);
  /** Vrai dès que le client bouge la carte, touche ou cherche un lieu ou prend sa position : l'affichage initial n'est pas un choix. */
  const touched = useRef(Boolean(value));
  /** Nom du lieu touché ou choisi dans la recherche : il prime sur le nom deviné sous l'épingle. */
  const chosenName = useRef<{ point: MapPoint; label: string } | null>(null);
  const picked = useRef('');
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [moving, setMoving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searchError, setSearchError] = useState('');
  const [here, setHere] = useState<{ label: string; detail: string } | null>(null);
  // La page de carte n'est construite qu'une fois : les déplacements suivants passent par orionGoTo.
  const html = useMemo(() => mapHtml(value ?? LOME, value ? 17 : 13), []); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (point: MapPoint, zoom = 17) => {
    touched.current = true;
    web.current?.injectJavaScript(`window.orionGoTo && window.orionGoTo(${point.latitude}, ${point.longitude}, ${zoom}); true;`);
  };

  const onMessage = (event: WebViewMessageEvent) => {
    let message: MapMessage;
    try { message = JSON.parse(event.nativeEvent.data) as MapMessage; } catch { return; }
    if (message.type === 'ready') setStatus('ready');
    else if (message.type === 'failed') setStatus((current) => (current === 'ready' ? current : 'failed'));
    else if (message.type === 'dragstart') { touched.current = true; chosenName.current = null; setMoving(true); }
    else if (message.type === 'poi') {
      touched.current = true;
      const point = roundPoint(message.latitude, message.longitude);
      chosenName.current = message.name ? { point, label: message.name } : null;
    } else if (message.type === 'moveend') {
      setMoving(false);
      const point = roundPoint(message.latitude, message.longitude);
      if (!touched.current || samePoint(point, last.current)) return;
      last.current = point;
      onChangeRef.current(point);
    }
  };

  // Point changé de l'extérieur (formulaire rechargé) : on recentre.
  useEffect(() => {
    if (!value || samePoint(value, last.current)) return;
    last.current = value;
    goTo(value);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nom de l'endroit sous l'épingle, une fois la carte immobile.
  useEffect(() => {
    if (!value) { setHere(null); return; }
    const chosen = chosenName.current && samePoint(chosenName.current.point, value) ? chosenName.current.label : '';
    if (chosen) setHere({ label: chosen, detail: '' });
    const controller = new AbortController();
    const timer = setTimeout(() => {
      placeAt(value, controller.signal)
        .then((place) => {
          if (chosen) setHere({ label: chosen, detail: place ? [place.label === chosen ? '' : place.label, place.detail].filter(Boolean).join(', ') : '' });
          else setHere(place ? { label: place.label, detail: place.detail } : null);
        })
        .catch(() => { if (!controller.signal.aborted && !chosen) setHere(null); });
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [value]);

  // Recherche au fil de la frappe, avec un petit délai pour ne pas interroger le service à chaque lettre.
  useEffect(() => {
    const text = query.trim();
    if (text.length < 3 || query === picked.current) { setResults([]); setSearchError(''); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchPlaces(text, controller.signal)
        .then((found) => { setResults(found); setSearchError(found.length ? '' : 'Aucun lieu trouvé. Déplace la carte ou utilise ta position.'); })
        .catch((error: unknown) => { if ((error as Error).name !== 'AbortError') { setResults([]); setSearchError('Recherche indisponible pour le moment.'); } });
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  const pick = (place: PlaceResult) => {
    picked.current = place.label;
    chosenName.current = { point: place.point, label: place.label };
    setQuery(place.label);
    setResults([]);
    setSearchError('');
    goTo(place.point);
  };

  const locate = async () => {
    setLocating(true); setLocateError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') throw new Error('Autorise la localisation pour utiliser ta position.');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      chosenName.current = null;
      const point = roundPoint(coords.latitude, coords.longitude);
      if (status === 'ready') goTo(point);
      else { touched.current = true; last.current = point; onChange(point); }
    } catch (error) {
      setLocateError(error instanceof Error ? error.message : 'Position inaccessible.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.searchWrap}>
        <View style={styles.search}>
          <Search size={16} color={Palette.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Chercher un quartier, une rue, un lieu…"
            placeholderTextColor={Palette.textSecondary}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={() => { if (results[0]) pick(results[0]); }}
            autoCorrect={false}
          />
        </View>
        {results.length ? (
          <View style={styles.results}>
            {results.map((place) => (
              <Pressable key={place.id} accessibilityRole="button" onPress={() => pick(place)} style={({ pressed }) => [styles.result, pressed && styles.resultPressed]}>
                <Text style={styles.resultLabel}>{place.label}</Text>
                {place.detail ? <Text style={styles.resultDetail}>{place.detail}</Text> : null}
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
      <View style={styles.frame}>
        <WebView
          ref={web}
          source={{ html, baseUrl: 'https://orion.local/' }}
          originWhitelist={['*']}
          onMessage={onMessage}
          onError={() => setStatus('failed')}
          javaScriptEnabled
          scrollEnabled={false}
          overScrollMode="never"
          nestedScrollEnabled
          style={StyleSheet.absoluteFill}
        />
        {status !== 'failed' ? (
          <View pointerEvents="none" style={[styles.pin, moving && styles.pinMoving]}>
            <MapPin size={36} color={Palette.primary[500]} fill="#fff" strokeWidth={2.2} />
            <View style={styles.pinShadow} />
          </View>
        ) : null}
        {status !== 'ready' ? (
          <View pointerEvents="none" style={styles.overlay}>
            <Text style={styles.overlayText}>{status === 'loading' ? 'Chargement de la carte…' : 'La carte n’a pas pu se charger. Utilise ta position.'}</Text>
          </View>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => void locate()} disabled={locating} style={styles.locate}>
          {locating ? <ActivityIndicator size="small" color={Palette.primary[500]} /> : <LocateFixed size={16} color={Palette.primary[500]} />}
          <Text style={styles.locateText}>{locating ? 'Localisation…' : 'Ma position'}</Text>
        </Pressable>
      </View>
      {value && here && !moving ? (
        <View style={styles.here}>
          <MapPin size={16} color={Palette.primary[500]} />
          <View style={styles.hereText}>
            <Text style={styles.hereLabel}>{here.label}</Text>
            {here.detail ? <Text style={styles.hereDetail}>{here.detail}</Text> : null}
          </View>
        </View>
      ) : null}
      <Text style={[styles.hint, locateError ? styles.error : null]}>
        {locateError || searchError || (value ? hint ?? 'Point placé. Déplace la carte ou touche un lieu pour l’ajuster.' : 'Déplace la carte ou touche un lieu pour mettre l’épingle au bon endroit.')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  searchWrap: { gap: 4, zIndex: 2 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: Palette.border, borderRadius: 14, backgroundColor: Palette.surface, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: Palette.text },
  results: { borderWidth: 1, borderColor: Palette.border, borderRadius: 14, backgroundColor: Palette.surface, padding: 4 },
  result: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, gap: 2 },
  resultPressed: { backgroundColor: '#f3e1e7' },
  resultLabel: { color: Palette.text, fontSize: 14, fontWeight: '600' },
  resultDetail: { color: Palette.textSecondary, fontSize: 12 },
  frame: { height: 280, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: Palette.border, backgroundColor: '#f8f4f0' },
  pin: { position: 'absolute', left: '50%', top: '50%', marginLeft: -18, marginTop: -36, alignItems: 'center' },
  pinMoving: { transform: [{ translateY: -10 }] },
  pinShadow: { width: 8, height: 4, borderRadius: 4, marginTop: -3, backgroundColor: 'rgba(58,8,23,0.35)' },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f8f4f0' },
  overlayText: { color: Palette.textSecondary, fontSize: 14, textAlign: 'center' },
  locate: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, elevation: 3, shadowColor: '#141414', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  locateText: { color: Palette.primary[500], fontSize: 13, fontWeight: '700' },
  here: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 14, backgroundColor: '#f3e1e7', paddingHorizontal: 12, paddingVertical: 10 },
  hereText: { flex: 1, gap: 2 },
  hereLabel: { color: Palette.text, fontSize: 14, fontWeight: '600' },
  hereDetail: { color: Palette.textSecondary, fontSize: 12 },
  hint: { color: Palette.textSecondary, fontSize: 12 },
  error: { color: Palette.danger.text },
});
