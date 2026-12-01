// src/services/pushService.ts
// Notifications push (téléphone seulement) : enregistre le jeton du téléphone
// pour que la Cloud Function puisse lui envoyer les notifications.
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';

import { db } from './firebase';

let currentToken = '';

export async function registerPush(
  userId: string,
  handlers: {
    onOpen: (data: Record<string, string>) => void; // l'utilisateur touche la notification
  }
): Promise<void> {
  // Pas de push dans le navigateur
  if (!Capacitor.isNativePlatform()) return;

  // Une seule série d'écouteurs (évite les doublons)
  await PushNotifications.removeAllListeners();

  const permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') return;

  // Le jeton identifie ce téléphone : on le garde avec l'id de l'utilisateur
  await PushNotifications.addListener('registration', async (token) => {
    currentToken = token.value;
    await setDoc(doc(db, 'pushTokens', token.value), {
      userId,
      token: token.value,
      platform: Capacitor.getPlatform(),
      updatedAt: serverTimestamp(),
    });
  });

  await PushNotifications.addListener('registrationError', (error) => {
    console.error('Erreur push :', error);
  });

  // App ouverte : Android n'affiche pas le push ; l'app affiche déjà la notification
  // en temps réel (useNotifications), donc rien à faire ici.

  // L'utilisateur touche la notification
  await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    handlers.onOpen(action.notification.data ?? {});
  });

  // Canal Android (son + bannière)
  await PushNotifications.createChannel({
    id: 'fashioneo',
    name: 'Fashioneo',
    description: 'Offres, messages, commandes et ventes',
    importance: 5,
    visibility: 1,
  }).catch(() => {});

  await PushNotifications.register();
}

// À la déconnexion : ce téléphone ne doit plus recevoir les push de ce compte
export async function unregisterPush(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await PushNotifications.removeAllListeners();
  if (currentToken) {
    await deleteDoc(doc(db, 'pushTokens', currentToken)).catch(() => {});
    currentToken = '';
  }
}
