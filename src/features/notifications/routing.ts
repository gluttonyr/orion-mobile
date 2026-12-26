import type { DashboardScreen } from '@/components/dashboard/shared';

/** Types de notification rattachés à chaque entrée du menu. Sans entrée ici, pas de chiffre : on n'en invente jamais. */
const CLIENT: Partial<Record<DashboardScreen, string[]>> = {
  orders: ['order_paid', 'order_refunded', 'handover_confirmed', 'delivery_picked_up', 'delivery_on_way', 'delivery_done'],
  applications: ['mission_application_accepted', 'mission_application_refused'],
  messages: ['message_new'],
};
const SELLER: Partial<Record<DashboardScreen, string[]>> = {
  orders: ['order_received', 'order_refunded', 'handover_confirmed'],
  opportunities: ['mission_application', 'mission_published'],
  wallet: ['withdrawal_sent', 'withdrawal_failed'],
  messages: ['message_new'],
};
const ADMIN: Partial<Record<DashboardScreen, string[]>> = {
  'admin-orders': ['admin_order', 'admin_refund'],
  'admin-wallet': ['admin_mission', 'admin_withdrawal_failed'],
};

export function menuTypes(role: string | undefined, screen: DashboardScreen): string[] {
  const menu = role === 'ADMIN' ? ADMIN : role === 'COMMERCANT' ? SELLER : role === 'UTILISATEUR' ? CLIENT : {};
  return menu[screen] ?? [];
}

/**
 * Écran à ouvrir quand on touche une notification : un écran de l'espace, « purchases » (mes achats),
 * ou null quand il n'y a rien de plus à voir dans l'app (livreur déjà sur ses courses, signalements gérés sur le site).
 */
export function notificationTarget(type: string, role: string | undefined): DashboardScreen | 'purchases' | null {
  if (role === 'ADMIN') {
    if (type === 'admin_order' || type === 'admin_refund') return 'admin-orders';
    return type === 'admin_mission' || type === 'admin_withdrawal_failed' ? 'admin-wallet' : null;
  }
  if (role !== 'COMMERCANT' && role !== 'UTILISATEUR') return null;
  if (type === 'message_new') return 'messages';
  if (type.startsWith('mission_')) return role === 'COMMERCANT' ? 'opportunities' : 'applications';
  if (type.startsWith('withdrawal_')) return 'wallet';
  if (role === 'COMMERCANT' && !type.startsWith('delivery_') && type !== 'order_paid') return 'orders';
  return 'purchases';
}
