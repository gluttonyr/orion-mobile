import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import MapView, { type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { LocateFixed, MapPin } from 'lucide-react-native';
import { Palette } from '@/constants/theme';
import { Text } from '@/components/ui/OrionText';
import { LOME, roundPoint, samePoint, type MapPoint, type MapPointPickerProps } from './types';

const ZOOMED = { latitudeDelta: 0.004, longitudeDelta: 0.004 };
const CITY = { latitudeDelta: 0.08, longitudeDelta: 0.08 };

/**
 * Point précis choisi en déplaçant la carte sous l'épingle fixe (comme les apps de course), ou avec « Ma position ».
 * Google Maps sur Android, Plans d'Apple sur iPhone.
 */
export function MapPointPicker({ value, onChange, hint }: MapPointPickerProps) {
  const map = useRef<MapView>(null);
  const last = useRef<MapPoint | null>(value);
  /** Vrai dès que le client bouge la carte ou prend sa position : l'affichage initial n'est pas un choix. */
  const touched = useRef(Boolean(value));
  const [moving, setMoving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState('');

  useEffect(() => {
    if (!value || samePoint(value, last.current)) return;
    last.current = value;
    touched.current = true;
    map.current?.animateToRegion({ ...value, ...ZOOMED }, 300);
  }, [value]);

  const settle = (region: Region) => {
    setMoving(false);
    const point = roundPoint(region.latitude, region.longitude);
    if (!touched.current || samePoint(point, last.current)) return;
    last.current = point;
    onChange(point);
  };

  const locate = async () => {
    setLocating(true); setLocateError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') throw new Error('Autorise la localisation pour utiliser ta position.');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      touched.current = true;
      map.current?.animateToRegion({ latitude: coords.latitude, longitude: coords.longitude, ...ZOOMED }, 400);
    } catch (error) {
      setLocateError(error instanceof Error ? error.message : 'Position inaccessible.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.frame}>
        <MapView
          ref={map}
          style={StyleSheet.absoluteFill}
          initialRegion={{ ...(value ?? LOME), ...(value ? ZOOMED : CITY) }}
          onPanDrag={() => { touched.current = true; if (!moving) setMoving(true); }}
          onRegionChange={(_region, details) => { if (details?.isGesture) { touched.current = true; if (!moving) setMoving(true); } }}
          onRegionChangeComplete={settle}
          showsUserLocation
          showsMyLocationButton={false}
          toolbarEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
        />
        <View pointerEvents="none" style={[styles.pin, moving && styles.pinMoving]}>
          <MapPin size={36} color={Palette.primary[500]} fill="#fff" strokeWidth={2.2} />
          <View style={styles.pinShadow} />
        </View>
        <Pressable accessibilityRole="button" onPress={() => void locate()} disabled={locating} style={styles.locate}>
          {locating ? <ActivityIndicator size="small" color={Palette.primary[500]} /> : <LocateFixed size={16} color={Palette.primary[500]} />}
          <Text style={styles.locateText}>{locating ? 'Localisation…' : 'Ma position'}</Text>
        </Pressable>
      </View>
      <Text style={[styles.hint, locateError ? styles.error : null]}>
        {locateError || (value ? hint ?? 'Point placé. Déplace la carte pour l’ajuster.' : 'Déplace la carte pour mettre l’épingle sur le bon endroit.')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  frame: { height: 260, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: Palette.border, backgroundColor: '#f3e1e7' },
  pin: { position: 'absolute', left: '50%', top: '50%', marginLeft: -18, marginTop: -36, alignItems: 'center' },
  pinMoving: { transform: [{ translateY: -10 }] },
  pinShadow: { width: 8, height: 4, borderRadius: 4, marginTop: -3, backgroundColor: 'rgba(58,8,23,0.35)' },
  locate: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, elevation: 3, shadowColor: '#141414', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  locateText: { color: Palette.primary[500], fontSize: 13, fontWeight: '700' },
  hint: { color: Palette.textSecondary, fontSize: 12 },
  error: { color: Palette.danger.text },
});
