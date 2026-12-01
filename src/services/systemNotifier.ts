// src/services/systemNotifier.ts
// Affiche une notification dans la barre du téléphone (hors de l'app) quand
// l'app est en arrière-plan, sans serveur (plugin Local Notifications).
//
// - Avec les Cloud Functions déployées (plan Blaze), c'est le vrai push (FCM) qui
//   s'en charge, même app fermée : mettre VITE_PUSH_SERVER=true dans .env pour
//   désactiver ce relais et éviter les doublons.
// - Sans Cloud Functions, ce relais marche tant qu'Android garde l'app en mémoire
//   (arrière-plan), mais pas quand l'app est complètement fermée.
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const CHANNEL_ID = 'fashioneo';
const pushServerDeployed = import.meta.env.VITE_PUSH_SERVER === 'true';
let ready = false;

export function systemNotificationsEnabled(): boolean {
  return Capacitor.isNativePlatform() && !pushServerDeployed;
}

// Permission + canal Android + clic sur la notification
export async function initSystemNotifications(onOpen: (data: Record<string, string>) => void): Promise<void> {
  if (!systemNotificationsEnabled() || ready) return;
  ready = true;

  const permission = await LocalNotifications.requestPermissions();
  if (permission.display !== 'granted') {
    ready = false;
    return;
  }

  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: 'Fashioneo',
    description: 'Offres, messages, commandes et ventes',
    importance: 5, // bannière + son
    visibility: 1,
  }).catch(() => {});

  await LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    onOpen((action.notification.extra ?? {}) as Record<string, string>);
  });
}

// Identifiant numérique stable à partir de l'id Firestore (exigé par Android)
function numericId(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash);
}

export async function showSystemNotification(n: {
  id: string;
  title: string;
  body: string;
  data: Record<string, string>;
}): Promise<void> {
  if (!systemNotificationsEnabled() || !ready) return;
  await LocalNotifications.schedule({
    notifications: [
      {
        id: numericId(n.id),
        title: n.title,
        body: n.body,
        largeBody: n.body,
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_fashioneo',
        iconColor: '#A53860',
        extra: n.data,
      },
    ],
  });
}
