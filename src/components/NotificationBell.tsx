import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, Briefcase, MessageCircle, Navigation, Package, ShieldAlert, Store, Truck, Wallet } from 'lucide-react-native';
import { Text } from '@/components/ui/OrionText';
import { ui } from '@/constants/scheme';
import { useAuth } from '@/features/auth/hooks';
import { useOpenNotification } from '@/features/notifications/open';
import { canFollowFrom } from '@/features/notifications/routing';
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
  const openNotification = useOpenNotification();
  const insets = useSafeAreaInsets();
  const { items, unreadCount, refresh, markRead, markAllRead } = useNotifications();
  const [visible, setVisible] = useState(false);
  if (!user) return null;

  const open = () => { setVisible(true); void refresh(); };
  const openItem = (item: OrionNotification) => {
    if (!item.readAt) void markRead(item.id);
    setVisible(false);
    openNotification(item.type, item.referenceId);
  };
  const unread = items.filter((item) => !item.readAt);
  const read = items.filter((item) => item.readAt);
  const row = (item: OrionNotification) => {
    const Icon = iconFor(item.type);
    const isNew = !item.readAt;
    return <View key={item.id} style={[styles.item, isNew && styles.itemUnread]}>
      <Pressable style={styles.row} onPress={() => openItem(item)} accessibilityRole="button">
        <View style={[styles.icon, isNew && styles.iconUnread]}><Icon size={18} color={isNew ? '#FFFFFF' : ui.muted} /></View>
        <View style={styles.copy}>
          <Text style={[styles.itemTitle, isNew && styles.itemTitleUnread]}>{item.title}</Text>
          <Text style={[styles.message, isNew && styles.messageUnread]}>{item.message}</Text>
          <Text style={styles.date}>{item.createdAt ? new Date(item.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Récemment'}</Text>
        </View>
        {isNew ? <View style={styles.newTag}><Text style={styles.newTagText}>Nouveau</Text></View> : null}
      </Pressable>
      {canFollowFrom(item, items, user.role) ? <Pressable style={styles.follow} onPress={() => openItem(item)} accessibilityRole="button"><Navigation size={16} color="#FFFFFF" /><Text style={styles.followText}>Suivre la livraison</Text></Pressable> : null}
    </View>;
  };

  return <>
    <Pressable style={[styles.button, style, unreadCount > 0 && styles.buttonUnread]} onPress={open} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Notifications${unreadCount ? `, ${unreadCount} non lues` : ''}`}>
      <Bell size={20} color={unreadCount ? '#8A1538' : color} fill={unreadCount ? '#8A1538' : 'none'} strokeWidth={1.9} />
      {unreadCount ? <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text></View> : null}
    </Pressable>
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
      <View style={[styles.overlay, { paddingTop: insets.top + 70 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setVisible(false)} accessibilityLabel="Fermer les notifications" />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Notifications</Text>
            <Pressable onPress={() => void markAllRead()} disabled={!unreadCount} hitSlop={10} accessibilityRole="button"><Text style={[styles.readAll, !unreadCount && styles.readAllOff]}>Tout marquer comme lu</Text></Pressable>
          </View>
          <ScrollView>
            {unread.length ? <Text style={styles.group}>Non lues ({unreadCount})</Text> : null}
            {unread.map(row)}
            {read.length ? <Text style={styles.group}>Déjà lues</Text> : null}
            {read.map(row)}
            {items.length ? null : <Text style={styles.empty}>Aucune notification pour le moment.</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ui.line, backgroundColor: ui.surface, alignItems: 'center', justifyContent: 'center' },
  buttonUnread: { backgroundColor: '#FFFFFF', borderColor: '#D92D20' },
  badge: { position: 'absolute', top: -7, right: -7, minWidth: 23, height: 23, borderRadius: 12, borderWidth: 2, borderColor: '#FFFFFF', paddingHorizontal: 4, backgroundColor: '#D92D20', alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontSize: 12, lineHeight: 15, fontWeight: '800' },
  overlay: { flex: 1, alignItems: 'flex-end', paddingHorizontal: 16, paddingBottom: 24, backgroundColor: 'rgba(24,16,16,0.4)' },
  sheet: { width: 370, maxWidth: '100%', maxHeight: '80%', backgroundColor: ui.surface, borderRadius: 20, overflow: 'hidden', elevation: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: ui.line },
  title: { color: ui.ink, fontSize: 17, fontWeight: '800' },
  readAll: { color: ui.brand, fontSize: 14, fontWeight: '700' },
  readAllOff: { color: ui.muted },
  group: { color: ui.muted, fontSize: 13, fontWeight: '700', paddingHorizontal: 15, paddingTop: 13, paddingBottom: 7 },
  item: { borderTopWidth: 1, borderTopColor: ui.line },
  itemUnread: { backgroundColor: ui.brandSoft },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingHorizontal: 15, paddingVertical: 13 },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: ui.soft, alignItems: 'center', justifyContent: 'center' },
  iconUnread: { backgroundColor: '#8A1538' },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  itemTitle: { color: ui.muted, fontSize: 14, fontWeight: '600' },
  itemTitleUnread: { color: ui.ink, fontWeight: '800' },
  message: { color: ui.muted, fontSize: 13, lineHeight: 18 },
  messageUnread: { color: ui.ink },
  newTag: { borderRadius: 999, backgroundColor: '#D92D20', paddingHorizontal: 8, paddingVertical: 2 },
  newTagText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  follow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 7, minHeight: 44, borderRadius: 999, backgroundColor: '#8A1538', paddingHorizontal: 17, marginLeft: 64, marginBottom: 14 },
  followText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  date: { color: ui.muted, fontSize: 12 },
  empty: { color: ui.muted, fontSize: 14, textAlign: 'center', padding: 28 },
});
