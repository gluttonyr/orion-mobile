import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bell, Briefcase, MessageCircle, Package, ShieldAlert, Store, Truck, Wallet } from 'lucide-react-native';
import { Text } from '@/components/ui/OrionText';
import { ui } from '@/constants/scheme';
import { useAuth } from '@/features/auth/hooks';
import { notificationTarget } from '@/features/notifications/routing';
import type { OrionNotification } from '@/features/orders/api';
import { useNotifications } from '@/store/notifications-store';

function iconFor(type: string) {
  if (type === 'message_new') return MessageCircle;
  if (type === 'admin_report') return ShieldAlert;
  if (type === 'admin_store') return Store;
  if (type.includes('mission')) return Briefcase;
  if (type.includes('withdrawal')) return Wallet;
  if (type.startsWith('delivery_')) return Truck;
  return Package;
}

/** Cloche de notifications, la même dans tous les espaces. Rien ne s'affiche pour un visiteur non connecté. */
export function NotificationBell({ style, color = ui.ink }: { style?: StyleProp<ViewStyle>; color?: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { items, unreadCount, refresh, markRead, markAllRead } = useNotifications();
  const [visible, setVisible] = useState(false);
  if (!user) return null;

  const open = () => { setVisible(true); void refresh(); };
  const openItem = (item: OrionNotification) => {
    if (!item.readAt) void markRead(item.id);
    setVisible(false);
    const target = notificationTarget(item.type, user.role);
    if (target === 'purchases') router.push('/(client)/orders' as any);
    else if (target) router.dismissTo({ pathname: '/', params: { open: target } } as any);
  };

  return <>
    <Pressable style={[styles.button, style]} onPress={open} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Notifications${unreadCount ? `, ${unreadCount} non lues` : ''}`}>
      <Bell size={20} color={color} strokeWidth={1.9} />
      {unreadCount ? <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text></View> : null}
    </Pressable>
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
      <View style={[styles.overlay, { paddingTop: insets.top + 70 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setVisible(false)} accessibilityLabel="Fermer les notifications" />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Notifications{unreadCount ? ` (${unreadCount})` : ''}</Text>
            <Pressable onPress={() => void markAllRead()} disabled={!unreadCount} hitSlop={10} accessibilityRole="button"><Text style={[styles.readAll, !unreadCount && styles.readAllOff]}>Tout lire</Text></Pressable>
          </View>
          <ScrollView>
            {items.length ? items.map((item) => {
              const Icon = iconFor(item.type);
              return <Pressable key={item.id} style={[styles.row, !item.readAt && styles.rowUnread]} onPress={() => openItem(item)} accessibilityRole="button">
                <View style={[styles.icon, !item.readAt && styles.iconUnread]}><Icon size={17} color={ui.brand} /></View>
                <View style={styles.copy}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.message}>{item.message}</Text>
                  <Text style={styles.date}>{item.createdAt ? new Date(item.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Récemment'}</Text>
                </View>
              </Pressable>;
            }) : <Text style={styles.empty}>Aucune notification pour le moment.</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: ui.gold, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: ui.onGold, fontSize: 11, fontWeight: '800' },
  overlay: { flex: 1, alignItems: 'flex-end', paddingHorizontal: 16, paddingBottom: 24, backgroundColor: 'rgba(24,16,16,0.4)' },
  sheet: { width: 370, maxWidth: '100%', maxHeight: '80%', backgroundColor: ui.surface, borderRadius: 20, overflow: 'hidden', elevation: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: ui.line },
  title: { color: ui.ink, fontSize: 17, fontWeight: '800' },
  readAll: { color: ui.brand, fontSize: 14, fontWeight: '700' },
  readAllOff: { color: ui.muted },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingHorizontal: 15, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: ui.line },
  rowUnread: { backgroundColor: ui.brandSoft },
  icon: { width: 34, height: 34, borderRadius: 11, backgroundColor: ui.soft, alignItems: 'center', justifyContent: 'center' },
  iconUnread: { backgroundColor: ui.surface },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  itemTitle: { color: ui.ink, fontSize: 14, fontWeight: '800' },
  message: { color: ui.muted, fontSize: 13, lineHeight: 18 },
  date: { color: ui.muted, fontSize: 12 },
  empty: { color: ui.muted, fontSize: 14, textAlign: 'center', padding: 28 },
});
