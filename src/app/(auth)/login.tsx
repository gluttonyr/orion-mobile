import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react-native';
import { useAuth } from '@/features/auth/hooks';
import { useToast } from '@/store/toast-store';
import { ui } from '@/constants/scheme';
import { BogolanTiles } from '@/components/orion/Motifs';
import { Text, TextInput } from '@/components/ui/OrionText';

// Mosaïque de la maquette « B · Connexion », reproduite à l'identique (mêmes photos, mêmes hauteurs).
const MOSAIC = [
  { marginTop: 40, items: [
    { image: require('../../../assets/images/vitrine/atelier-ewe.jpg'), height: 170 },
    { image: require('../../../assets/images/vitrine/saveurs-kloto.jpg'), height: 150 },
    { image: require('../../../assets/images/vitrine/pots-ceramique.jpg'), height: 150 },
  ] },
  { marginTop: 0, items: [
    { image: require('../../../assets/images/vitrine/sac-cuir.jpg'), height: 150 },
    { image: require('../../../assets/images/vitrine/tech-agoe.jpg'), height: 170 },
    { image: require('../../../assets/images/vitrine/karite-dor.jpg'), height: 150 },
  ] },
  { marginTop: 70, items: [
    { image: require('../../../assets/images/vitrine/sac-tresse.jpg'), height: 160 },
    { image: require('../../../assets/images/vitrine/baskets.jpg'), height: 160 },
  ] },
];

/**
 * Connexion, direction B : une mosaïque de vrais produits, la marque, deux gros boutons.
 * « Se connecter » fait monter la feuille du formulaire ; « Explorer sans compte » ouvre l'app.
 */
export default function LoginScreen() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [showForm, setShowForm] = useState(Boolean(returnTo));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const registerHref = returnTo === 'checkout' ? { pathname: '/register' as const, params: { returnTo } } : '/register' as const;

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Connexion', 'Saisis ton adresse e-mail et ton mot de passe.');
      return;
    }
    setLoading(true);
    const success = await login(email.trim(), password);
    setLoading(false);
    if (success) { showToast('Connexion réussie. Bienvenue sur Orion.'); router.replace(returnTo === 'checkout' ? '/checkout' as any : '/'); }
    else Alert.alert('Connexion impossible', 'Vérifie ton adresse e-mail et ton mot de passe.');
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Mosaïque inclinée de vrais produits */}
      <View style={styles.mosaic} pointerEvents="none">
        {MOSAIC.map((column, columnIndex) => (
          <View key={columnIndex} style={[styles.mosaicColumn, { marginTop: column.marginTop }]}>
            {column.items.map((item, index) => <Image key={index} source={item.image} style={[styles.mosaicImage, { height: item.height }]} />)}
          </View>
        ))}
      </View>

      {!showForm ? (
        <View style={styles.sheet}>
          <View style={styles.sheetStrip}><BogolanTiles tone="couleur" tileSize={120} /></View>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>ORO</Text></View>
            <View>
              <Text style={styles.brandName}>ORION</Text>
              <Text style={styles.brandCaption}>Commerce · Opportunités</Text>
            </View>
          </View>
          <Text style={styles.title} accessibilityRole="header">Les boutiques d’ici, dans votre poche.</Text>
          <Text style={styles.copy}>Achetez, vendez ou trouvez une opportunité. Paiement par Mobile Money.</Text>
          <View style={styles.actions}>
            <Pressable style={styles.primary} onPress={() => setShowForm(true)} accessibilityRole="button"><Text style={styles.primaryText}>Se connecter</Text></Pressable>
            <Link href={registerHref} asChild>
              <Pressable style={styles.gold} accessibilityRole="button"><Text style={styles.goldText}>Créer un compte</Text></Pressable>
            </Link>
            <Pressable style={styles.ghost} onPress={() => router.replace('/')} accessibilityRole="button"><Text style={styles.ghostText}>Explorer sans compte</Text></Pressable>
          </View>
        </View>
      ) : (
        <ScrollView style={styles.formSheet} contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.handle} />
          <View style={styles.formHead}>
            <Pressable style={styles.back} onPress={() => setShowForm(false)} accessibilityRole="button" accessibilityLabel="Retour"><ArrowLeft size={20} color={ui.ink} /></Pressable>
            <View style={styles.flexText}>
              <Text style={styles.formTitle} accessibilityRole="header">Connexion</Text>
              <Text style={styles.formSubtitle}>Ravi de vous revoir sur Orion.</Text>
            </View>
          </View>

          <Text style={styles.label}>Adresse e-mail</Text>
          <View style={styles.field}>
            <Mail size={18} color={ui.muted} />
            <TextInput style={styles.input} placeholder="vous@exemple.com" placeholderTextColor={ui.muted} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" returnKeyType="next" />
          </View>

          <Text style={styles.label}>Mot de passe</Text>
          <View style={styles.field}>
            <LockKeyhole size={18} color={ui.muted} />
            <TextInput style={styles.input} placeholder="Votre mot de passe" placeholderTextColor={ui.muted} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoComplete="current-password" onSubmitEditing={handleLogin} returnKeyType="done" />
            <Pressable onPress={() => setShowPassword((value) => !value)} hitSlop={10} accessibilityLabel={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
              {showPassword ? <EyeOff size={18} color={ui.muted} /> : <Eye size={18} color={ui.muted} />}
            </Pressable>
          </View>

          <Link href={{ pathname: '/forgot-password', params: email.trim() ? { email: email.trim() } : {} } as any} asChild>
            <Pressable style={styles.forgot} hitSlop={6} accessibilityRole="link"><Text style={styles.forgotText}>Mot de passe oublié ?</Text></Pressable>
          </Link>

          <Pressable style={[styles.primary, styles.submit, loading && styles.disabled]} onPress={handleLogin} disabled={loading} accessibilityRole="button">
            <Text style={styles.primaryText}>{loading ? 'Connexion…' : 'Se connecter'}</Text>
          </Pressable>
          <View style={styles.signupRow}>
            <Text style={styles.signupText}>Pas encore de compte ?</Text>
            <Link href={registerHref} asChild>
              <Pressable hitSlop={8} accessibilityRole="link"><Text style={styles.signupLink}>Créer un compte</Text></Pressable>
            </Link>
          </View>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: ui.canvas, overflow: 'hidden' },
  flexText: { flex: 1 },
  mosaic: { position: 'absolute', top: -30, left: -20, right: -20, height: 470, flexDirection: 'row', gap: 10, transform: [{ rotate: '-6deg' }] },
  mosaicColumn: { flex: 1, gap: 10 },
  mosaicImage: { width: '100%', borderRadius: 20, backgroundColor: ui.soft },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 420, backgroundColor: ui.canvas, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingBottom: 28, overflow: 'hidden' },
  sheetStrip: { position: 'relative', height: 22, marginHorizontal: -24, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22 },
  brandMark: { width: 46, height: 46, borderRadius: 14, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: ui.gold, fontSize: 16, fontWeight: '800', letterSpacing: -0.5 },
  brandName: { color: ui.brand, fontSize: 18, fontWeight: '800', letterSpacing: 2 },
  brandCaption: { color: ui.goldDeep, fontSize: 12, fontWeight: '700' },
  title: { color: ui.ink, fontSize: 30, fontWeight: '800', lineHeight: 33, letterSpacing: -0.5, marginTop: 20 },
  copy: { color: ui.muted, fontSize: 15, lineHeight: 21, marginTop: 10 },
  actions: { gap: 10, marginTop: 'auto' },
  primary: { height: 56, borderRadius: 999, backgroundColor: ui.burgundy, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  gold: { height: 56, borderRadius: 999, backgroundColor: ui.gold, alignItems: 'center', justifyContent: 'center' },
  goldText: { color: ui.onGold, fontSize: 16, fontWeight: '800' },
  ghost: { marginTop: 4, alignItems: 'center', justifyContent: 'center' },
  ghostText: { color: ui.brand, fontSize: 14, fontWeight: '800' },
  formSheet: { position: 'absolute', left: 0, right: 0, bottom: 0, top: 180, backgroundColor: ui.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  formContent: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 32 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: ui.line },
  formHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, marginBottom: 12 },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ui.line, alignItems: 'center', justifyContent: 'center' },
  formTitle: { color: ui.brand, fontSize: 26, fontWeight: '800' },
  formSubtitle: { color: ui.muted, fontSize: 14, marginTop: 2 },
  label: { color: ui.ink, fontSize: 13, fontWeight: '700', marginBottom: 7, marginTop: 12 },
  field: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: ui.line, borderRadius: 14, backgroundColor: ui.canvas, paddingHorizontal: 14 },
  input: { flex: 1, color: ui.ink, fontSize: 15, paddingVertical: 12 },
  forgot: { alignSelf: 'flex-end', marginTop: 12 },
  forgotText: { color: ui.brand, fontSize: 13, fontWeight: '800' },
  submit: { marginTop: 22 },
  disabled: { opacity: 0.65 },
  signupRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 16 },
  signupText: { color: ui.muted, fontSize: 14 },
  signupLink: { color: ui.brand, fontSize: 14, fontWeight: '800' },
});
