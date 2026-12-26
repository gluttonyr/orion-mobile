import { forwardRef } from 'react';
import { Platform, StyleSheet, Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps, type TextStyle } from 'react-native';

/**
 * Texte d'Orion : la police Urbanist, comme sur le site web.
 *
 * React Native ne permet pas de fixer une police par défaut, et une police chargée en fichiers séparés
 * ne suit pas `fontWeight` toute seule. Ces deux composants remplacent donc `Text` et `TextInput` :
 * ils lisent la graisse demandée et choisissent le fichier Urbanist correspondant.
 * Les fichiers sont chargés au démarrage (voir `urbanistFonts`, utilisé dans app/_layout.tsx).
 */
export const urbanistFonts = {
  Urbanist_400Regular: require('@expo-google-fonts/urbanist/400Regular/Urbanist_400Regular.ttf'),
  Urbanist_500Medium: require('@expo-google-fonts/urbanist/500Medium/Urbanist_500Medium.ttf'),
  Urbanist_600SemiBold: require('@expo-google-fonts/urbanist/600SemiBold/Urbanist_600SemiBold.ttf'),
  Urbanist_700Bold: require('@expo-google-fonts/urbanist/700Bold/Urbanist_700Bold.ttf'),
  Urbanist_800ExtraBold: require('@expo-google-fonts/urbanist/800ExtraBold/Urbanist_800ExtraBold.ttf'),
  Urbanist_900Black: require('@expo-google-fonts/urbanist/900Black/Urbanist_900Black.ttf'),
};

const familyByWeight: Record<string, keyof typeof urbanistFonts> = {
  '100': 'Urbanist_400Regular',
  '200': 'Urbanist_400Regular',
  '300': 'Urbanist_400Regular',
  '400': 'Urbanist_400Regular',
  normal: 'Urbanist_400Regular',
  '500': 'Urbanist_500Medium',
  '600': 'Urbanist_600SemiBold',
  '700': 'Urbanist_700Bold',
  bold: 'Urbanist_700Bold',
  '800': 'Urbanist_800ExtraBold',
  '900': 'Urbanist_900Black',
};

/** Remplace la graisse par le fichier Urbanist correspondant, sauf si l'écran a choisi une autre police. */
function withUrbanist(style: TextProps['style']): TextStyle[] {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  if (flat.fontFamily) return [flat];
  const family = familyByWeight[String(flat.fontWeight ?? '400')] ?? 'Urbanist_400Regular';
  // La graisse est portée par le fichier : la laisser ferait un faux gras par-dessus.
  return [flat, { fontFamily: family, fontWeight: 'normal' }];
}

export const Text = forwardRef<RNText, TextProps>(function OrionText({ style, ...props }, ref) {
  return <RNText ref={ref} {...props} style={withUrbanist(style)} />;
});

// Urbanist dessine des points minuscules : le mot de passe masqué utilise la police du téléphone.
const maskedFont = { fontFamily: Platform.select({ ios: 'System', android: 'sans-serif', default: 'Verdana, Arial, sans-serif' }) };

export const TextInput = forwardRef<RNTextInput, TextInputProps>(function OrionTextInput({ style, ...props }, ref) {
  return <RNTextInput ref={ref} {...props} style={props.secureTextEntry && props.value ? [style, maskedFont] : withUrbanist(style as TextProps['style'])} />;
});
