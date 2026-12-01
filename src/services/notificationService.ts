// src/services/notificationService.ts
// Crée les notifications dans Firestore (collection "notifications").
// - L'app les affiche en temps réel (cloche + page Notifications)
// - La Cloud Function (functions/index.js) envoie le push au téléphone du destinataire
import {
  addDoc, collection, doc, getDocs, query, serverTimestamp, updateDoc, where, writeBatch,
} from 'firebase/firestore';

import { db } from './firebase';

import { currentUser } from '@/data/currentUser';
import type { NotificationType } from '@/types/notification';

export async function sendNotification(params: {
  userId: string;
  type: NotificationType;
  message: string;
  clothingId?: string;
  buyerId?: string;
  amount?: number;
}): Promise<void> {
  // Pas de notification à soi-même
  if (!params.userId || params.userId === currentUser.id) return;

  await addDoc(collection(db, 'notifications'), {
    userId: params.userId,
    senderId: currentUser.id,
    type: params.type,
    message: params.message,
    clothingId: params.clothingId ?? '',   // Firestore refuse les valeurs "undefined"
    buyerId: params.buyerId ?? '',
    amount: params.amount ?? 0,
    read: false,
    createdAt: serverTimestamp(),
  });
}

// Notification d'offre pour le vendeur
export async function sendOfferNotification(params: {
  sellerId: string;
  buyerId: string;
  buyerName: string;
  clothingId: string;
  clothingTitle: string;
  amount: number;
}): Promise<void> {
  await sendNotification({
    userId: params.sellerId,
    type: 'offer',
    message: `${params.buyerName} te propose ${params.amount.toLocaleString('fr-FR')} Ar pour « ${params.clothingTitle} »`,
    clothingId: params.clothingId,
    buyerId: params.buyerId,
    amount: params.amount,
  });
}

export async function markNotificationRead(id: string): Promise<void> {
  await updateDoc(doc(db, 'notifications', id), { read: true });
}

// Marque toutes mes notifications non lues comme lues
export async function markAllNotificationsRead(userId: string): Promise<void> {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    where('read', '==', false)
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return;
  const batch = writeBatch(db);
  snapshot.docs.forEach((d) => batch.update(d.ref, { read: true }));
  await batch.commit();
}
