import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/features/auth/hooks';
import { notificationTarget } from './routing';

/** Ouvre l'écran lié à une notification, qu'elle soit touchée dans la cloche ou sur l'écran du téléphone. */
export function useOpenNotification() {
  const { user } = useAuth();
  const router = useRouter();
  const role = user?.role;
  return useCallback((type: string) => {
    const target = notificationTarget(type, role);
    if (target === 'purchases') router.push('/(client)/orders' as any);
    else if (target) router.dismissTo({ pathname: '/', params: { open: target } } as any);
  }, [role, router]);
}
