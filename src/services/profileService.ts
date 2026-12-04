import { collection, getDocs, query, where } from 'firebase/firestore';

import { db } from './firebase';

import type { Listing } from '@/types/listing';

export type ClothesWithStatus = Listing;

export async function getClothingsBySeller(sellerId: string): Promise<ClothesWithStatus[]> {
  const q = query(collection(db, 'clothings'), where('sellerId', '==', sellerId));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((d) => ({ ...d.data(), id: d.id }) as ClothesWithStatus)
    .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
}
