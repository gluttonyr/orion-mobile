import type { ComponentType } from 'react';
import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';

// Dans Expo Go sur Android, le simple chargement du module fait planter l'application : on s'en passe.
const Native: ComponentType | null = Platform.OS === 'android' && isRunningInExpoGo()
  ? null
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  : (require('./PushNotificationsNative') as typeof import('./PushNotificationsNative')).PushNotificationsNative;

/** Notifications qui sonnent sur le téléphone, même application fermée. */
export function PushNotifications() {
  return Native ? <Native /> : null;
}
