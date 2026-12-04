import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';

import { db } from './firebase';

// Le jeton identifie ce téléphone : la Cloud Function l'utilise pour envoyer les push
let phoneToken = '';

export async function registerPush(userId: string, onOpen: (data: Record<string, string>) => void) {
  if (!Capacitor.isNativePlatform()) return;

  await PushNotifications.removeAllListeners();

  const permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') return;

  await PushNotifications.addListener('registration', async (token) => {
    phoneToken = token.value;
    await setDoc(doc(db, 'pushTokens', token.value), {
      userId,
      token: token.value,
      updatedAt: serverTimestamp(),
    });
  });

  await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    onOpen(action.notification.data);
  });

  await PushNotifications.createChannel({
    id: 'fashioneo',
    name: 'Fashioneo',
    description: 'Offres, messages, commandes et ventes',
    importance: 5,
  });

  await PushNotifications.register();
}

export async function unregisterPush() {
  if (!Capacitor.isNativePlatform()) return;
  await PushNotifications.removeAllListeners();
  if (phoneToken) {
    await deleteDoc(doc(db, 'pushTokens', phoneToken));
    phoneToken = '';
  }
}
