import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ui } from '@/constants/scheme';
import { Text } from '@/components/ui/OrionText';

export type FloatingTab = { name: string; label: string; icon: string };

/** Ce que la barre d'onglets d'expo-router transmet (sous-ensemble utile, sans dépendre de @react-navigation). */
type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: { emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean }; navigate: (name: string) => void };
};

/**
 * Barre d'onglets flottante de la direction B : bordeaux très foncé, arrondie,
 * l'onglet actif en pastille or avec son nom, les autres en icônes seules.
 * Seuls les onglets listés sont affichés (les écrans « href: null » restent cachés).
 */
export function makeFloatingTabBar(tabs: FloatingTab[]) {
  return function FloatingTabBar({ state, navigation }: TabBarProps) {
    const activeName = state.routes[state.index]?.name;
    return (
      <View style={styles.bar}>
        {tabs.map((tab) => {
          const route = state.routes.find((item) => item.name === tab.name || item.name === `${tab.name}/index`);
          if (!route) return null;
          const active = activeName === tab.name || activeName === `${tab.name}/index`;
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!active && !event.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <Pressable key={tab.name} onPress={onPress} style={[styles.item, active && styles.itemActive]} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: active }}>
              <Ionicons name={(active ? tab.icon : `${tab.icon}-outline`) as keyof typeof Ionicons.glyphMap} size={20} color={active ? ui.onGold : '#F6DFE6'} />
              {active ? <Text style={styles.label} numberOfLines={1}>{tab.label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    );
  };
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 16, right: 16, bottom: 16, height: 66, borderRadius: 33, backgroundColor: '#3A0817', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, shadowColor: '#1E030C', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  item: { height: 48, minWidth: 42, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 10 },
  itemActive: { backgroundColor: ui.gold, paddingHorizontal: 14 },
  label: { color: ui.onGold, fontSize: 13, fontWeight: '800' },
});
