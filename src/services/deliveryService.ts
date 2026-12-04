// src/services/deliveryService.ts
// Commandes / livraisons (collection "deliveries")
import {
  addDoc, collection, deleteDoc, doc, getDocs, limit, onSnapshot, query, serverTimestamp,
  updateDoc, where,
} from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';

import { db } from './firebase';

import type { Delivery } from '@/types/delivery';

export type NewDelivery = Omit<Delivery, 'id' | 'createdAt'>;

export async function createDelivery(data: NewDelivery): Promise<string> {
  const created = await addDoc(collection(db, 'deliveries'), { ...data, createdAt: serverTimestamp() });
  return created.id;
}

// Vrai si cet acheteur a déjà une commande en cours pour cette pièce
export async function hasPendingOrder(clothingId: string, buyerId: string): Promise<boolean> {
  const q = query(
    collection(db, 'deliveries'),
    where('buyerId', '==', buyerId),
    where('clothingId', '==', clothingId),
    where('deliveryStatus', '==', 'en_cours'),
    limit(1)
  );
  return !(await getDocs(q)).empty;
}

// Les commandes de MES ventes, en temps réel (les plus récentes d'abord)
export function listenSellerDeliveries(
  sellerId: string,
  onChange: (deliveries: Delivery[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'deliveries'), where('sellerId', '==', sellerId));
  return onSnapshot(
    q,
    (snapshot) =>
      onChange(
        snapshot.docs
          .map((d) => ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id }) as Delivery)
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
      ),
    onError
  );
}

// Champs que le vendeur peut modifier depuis la fiche livraison
export type DeliveryChanges = Partial<
  Pick<
    Delivery,
    | 'buyerName' | 'phone' | 'city' | 'address' | 'note' | 'deliveryFee'
    | 'paymentReference' | 'paid' | 'deliveryStatus' | 'deliveryDate'
  >
>;

export async function updateDelivery(id: string, changes: DeliveryChanges): Promise<void> {
  await updateDoc(doc(db, 'deliveries', id), changes);
}

export async function deleteDelivery(id: string): Promise<void> {
  await deleteDoc(doc(db, 'deliveries', id));
}
