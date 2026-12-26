import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/features/auth/hooks';
import { notificationTarget } from './routing';

/** Ouvre l'écran lié à une notification, qu'elle soit touchée dans la cloche ou sur l'écran du téléphone. */
export function useOpenNotification() {
  const { user } = useAuth();
  const router = useRouter();
  const role = user?.role;
  return useCallback((type: string, referenceId?: number | null) => {
    const target = notificationTarget(type, role);
    // Pour une livraison, la commande concernée s'ouvre directement avec sa carte.
    if (target === 'purchases') router.push({ pathname: '/(client)/orders', params: type.startsWith('delivery_') && referenceId ? { livraison: String(referenceId) } : {} } as any);
    else if (target) router.dismissTo({ pathname: '/', params: { open: target } } as any);
  }, [role, router]);
}
