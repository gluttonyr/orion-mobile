import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/features/auth/hooks';
import { notificationsService, type NotificationList, type OrionNotification } from '@/features/orders/api';

const REFRESH_MS = 30_000;
const EMPTY: NotificationList = { items: [], unreadCount: 0, unreadByType: {} };

type NotificationsValue = {
  items: OrionNotification[];
  unreadCount: number;
  unreadByType: Record<string, number>;
  /** Vrai dès la première réponse du serveur. */
  loaded: boolean;
  refresh: () => Promise<void>;
  markRead: (id: number) => Promise<void>;
  markAllRead: (types?: string[]) => Promise<void>;
};

const NotificationsContext = createContext<NotificationsValue | null>(null);

/** Une seule relecture toutes les 30 s (app ouverte), partagée par toutes les cloches et les chiffres du menu. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [list, setList] = useState<NotificationList>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  // Numéro d'ordre : une réponse partie avant une lecture (ou avant un changement de compte) ne l'écrase pas.
  const latest = useRef(0);

  const run = useCallback(async (request: () => Promise<NotificationList>) => {
    const id = ++latest.current;
    try {
      const result = await request();
      if (id !== latest.current) return;
      setList(result);
      setLoaded(true);
    } catch { /* On garde ce qui est affiché : la prochaine relecture corrigera. */ }
  }, []);
  const refresh = useCallback(() => run(() => notificationsService.getAll()), [run]);

  useEffect(() => {
    latest.current += 1;
    setList(EMPTY);
    setLoaded(false);
    if (!userId) return;
    void refresh();
    const timer = setInterval(() => { if (AppState.currentState !== 'background') void refresh(); }, REFRESH_MS);
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') void refresh(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [userId, refresh]);

  const markRead = useCallback((id: number) => run(() => notificationsService.markRead(id)), [run]);
  const markAllRead = useCallback((types?: string[]) => run(() => notificationsService.markAllRead(types)), [run]);

  const value = useMemo<NotificationsValue>(() => ({
    items: list.items, unreadCount: list.unreadCount, unreadByType: list.unreadByType ?? {}, loaded, refresh, markRead, markAllRead,
  }), [list, loaded, refresh, markRead, markAllRead]);
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): NotificationsValue {
  const value = useContext(NotificationsContext);
  if (!value) throw new Error('useNotifications doit être utilisé dans NotificationsProvider.');
  return value;
}
