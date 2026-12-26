import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useRootNavigationState } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useAuth } from '@/features/auth/hooks';
import { notificationsService } from '@/features/orders/api';
import { useNotifications } from '@/store/notifications-store';
import { useOpenNotification } from './open';

const TOKEN_KEY = 'orion-push-token';
/** Même nom que « channelId » côté serveur : c'est lui qui porte la sonnerie sur Android. */
const CHANNEL = 'default';

// Application ouverte : la notification sonne et s'affiche aussi.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Une demande à la fois : une déconnexion suivie d'une connexion rapide doit garder cet ordre sur le serveur. */
let queue: Promise<unknown> = Promise.resolve();
const inOrder = <T,>(task: () => Promise<T>): Promise<T> => {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
};

/** Vrai une fois le téléphone enregistré. « ask » : afficher la demande d'autorisation, une seule fois par connexion. */
async function register(ask: boolean): Promise<boolean> {
  // Android n'affiche la demande d'autorisation qu'une fois ce canal créé.
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Commandes et messages', importance: Notifications.AndroidImportance.MAX, sound: 'default', vibrationPattern: [0, 250, 250, 250],
  });
  let permission = await Notifications.getPermissionsAsync();
  if (ask && !permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return false;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: Constants.expoConfig?.extra?.eas?.projectId });
  // Noté avant l'envoi : une déconnexion pourra toujours retirer ce téléphone.
  await AsyncStorage.setItem(TOKEN_KEY, token);
  await notificationsService.registerDevice(token);
  return true;
}

/** Plus personne de connecté : ce téléphone ne doit plus sonner pour l'ancien compte. */
async function unregister() {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  await notificationsService.removeDevice(token);
  await AsyncStorage.removeItem(TOKEN_KEY);
}

/** Relie le téléphone au compte connecté et ouvre le bon écran quand une notification est touchée. */
export function PushNotificationsNative() {
  const { user, isLoading } = useAuth();
  const { refresh, markRead } = useNotifications();
  const openNotification = useOpenNotification();
  const navigationReady = Boolean(useRootNavigationState()?.key);
  const response = Notifications.useLastNotificationResponse();
  const opened = useRef<string | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (isLoading) return;
    let done = false;
    let running = false;
    let asked = false;
    // Sans réseau ou sans autorisation, on réessaie au prochain retour dans l'application, sans redemander.
    const sync = async () => {
      if (done || running) return;
      running = true;
      try {
        if (userId) {
          const ask = !asked;
          asked = true;
          done = await inOrder(() => register(ask));
        } else { await inOrder(unregister); done = true; }
      } catch (error) {
        if (__DEV__) console.warn('Notifications du téléphone indisponibles :', error);
      } finally { running = false; }
    };
    void sync();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') void sync(); });
    return () => { done = true; subscription.remove(); };
  }, [userId, isLoading]);

  useEffect(() => {
    if (!userId) return;
    const subscription = Notifications.addNotificationReceivedListener(() => void refresh());
    return () => subscription.remove();
  }, [userId, refresh]);

  useEffect(() => {
    if (!response || !userId || !navigationReady || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = response.notification.request;
    if (opened.current === identifier) return;
    opened.current = identifier;
    // Consommée : elle ne doit pas rouvrir le même écran au prochain démarrage.
    Notifications.clearLastNotificationResponse();
    const { id, type, userId: recipient } = (content.data ?? {}) as { id?: number; type?: string; userId?: number };
    if (typeof type !== 'string' || recipient !== userId) return;
    if (typeof id === 'number') void markRead(id);
    openNotification(type);
  }, [response, userId, navigationReady, markRead, openNotification]);

  return null;
}
