// src/services/pushService.ts
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export async function registerPush(
  userId: string,
  handlers: {
    onReceive: (message: string) => void;            // app ouverte
    onOpen: (data: Record<string, string>) => void;  // clic sur la notification
  }
) {
  // Pas de push dans le navigateur
  if (!Capacitor.isNativePlatform()) return;

  const permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') return;

  // Le jeton identifie ce téléphone : on le garde avec l'id de l'utilisateur
  await PushNotifications.addListener('registration', async (token) => {
    await setDoc(doc(db, 'pushTokens', token.value), {
      userId,
      token: token.value,
      updatedAt: serverTimestamp(),
    });
  });

  await PushNotifications.addListener('registrationError', (error) => {
    console.error('Erreur push :', error);
  });

  // App ouverte : Android n'affiche pas la notification, on montre un message
  await PushNotifications.addListener('pushNotificationReceived', (notification) => {
    handlers.onReceive(notification.body ?? 'Nouvelle notification');
  });

  // L'utilisateur touche la notification
  await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    handlers.onOpen(action.notification.data);
  });

  await PushNotifications.register();
}
