import {
  addDoc, collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp,
  updateDoc, where,
} from 'firebase/firestore';

import { db } from './firebase';

import type { Delivery } from '@/types/delivery';

export type NewDelivery = Omit<Delivery, 'id' | 'createdAt'>;

export async function createDelivery(data: NewDelivery): Promise<string> {
  const created = await addDoc(collection(db, 'deliveries'), { ...data, createdAt: serverTimestamp() });
  return created.id;
}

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
