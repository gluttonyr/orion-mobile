import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { LocateFixed, MapPin } from 'lucide-react-native';
import { Palette } from '@/constants/theme';
import { Text } from '@/components/ui/OrionText';
import { roundPoint, type MapPointPickerProps } from './types';

/** Sur le web, react-native-maps n'existe pas : on prend la position de l'appareil (le site a sa propre carte). */
export function MapPointPicker({ value, onChange, hint }: MapPointPickerProps) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const locate = async () => {
    setLocating(true); setError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') throw new Error('Autorise la localisation pour utiliser ta position.');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      onChange(roundPoint(coords.latitude, coords.longitude));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Position inaccessible.');
    } finally {
      setLocating(false);
    }
  };
  return (
    <View style={styles.box}>
      <MapPin size={22} color={Palette.primary[500]} />
      <Text style={styles.text}>{value ? hint ?? 'Position enregistrée.' : 'La carte est disponible dans l’application. Ici, utilise ta position actuelle.'}</Text>
      <Pressable accessibilityRole="button" onPress={() => void locate()} disabled={locating} style={styles.button}>
        {locating ? <ActivityIndicator size="small" color={Palette.primary[500]} /> : <LocateFixed size={16} color={Palette.primary[500]} />}
        <Text style={styles.buttonText}>{value ? 'Reprendre ma position' : 'Utiliser ma position'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8, alignItems: 'flex-start', borderRadius: 14, borderWidth: 1, borderColor: Palette.border, padding: 14, backgroundColor: Palette.surface },
  text: { color: Palette.textSecondary, fontSize: 13 },
  button: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  buttonText: { color: Palette.primary[500], fontSize: 13, fontWeight: '700' },
  error: { color: Palette.danger.text, fontSize: 12 },
});
