import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

// Notifications du téléphone quand l'app est en arrière-plan (sans serveur).
// Avec les Cloud Functions déployées, mettre VITE_PUSH_SERVER=true : le vrai push prend le relais.
const enabled = Capacitor.isNativePlatform() && import.meta.env.VITE_PUSH_SERVER !== 'true';
let ready = false;

export async function initSystemNotifications(onOpen: (data: Record<string, string>) => void) {
  if (!enabled || ready) return;

  const permission = await LocalNotifications.requestPermissions();
  if (permission.display !== 'granted') return;

  await LocalNotifications.createChannel({
    id: 'fashioneo',
    name: 'Fashioneo',
    description: 'Offres, messages, commandes et ventes',
    importance: 5,
  });

  await LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    onOpen(action.notification.extra);
  });

  ready = true;
}

// Android demande un identifiant numérique : on le calcule à partir de l'id Firestore
function numberFromId(id: string): number {
  let result = 0;
  for (let i = 0; i < id.length; i++) {
    result = (result * 31 + id.charCodeAt(i)) % 2000000000;
  }
  return result;
}

export async function showSystemNotification(id: string, title: string, body: string, data: Record<string, string>) {
  if (!ready) return;
  await LocalNotifications.schedule({
    notifications: [
      {
        id: numberFromId(id),
        title,
        body,
        largeBody: body,
        channelId: 'fashioneo',
        smallIcon: 'ic_stat_fashioneo',
        iconColor: '#A53860',
        extra: data,
      },
    ],
  });
}
