// src/services/notificationService.ts
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { AppNotification } from '@/types/notification';

// Crée une notification dans Firestore
// (la Cloud Function envoie ensuite le push au téléphone du destinataire)
export async function sendNotification(params: {
  userId: string;
  type: AppNotification['type'];
  message: string;
  clothingId?: string;
  buyerId?: string;
  amount?: number;
}) {
  await addDoc(collection(db, 'notifications'), {
    userId: params.userId,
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
}) {
  await sendNotification({
    userId: params.sellerId,
    type: 'offer',
    message: `${params.buyerName} te propose ${params.amount.toLocaleString('fr-FR')} Ar pour « ${params.clothingTitle} »`,
    clothingId: params.clothingId,
    buyerId: params.buyerId,
    amount: params.amount,
  });
}
