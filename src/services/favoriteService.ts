import {
  collection, doc, setDoc, deleteDoc, getDocs, query, where, serverTimestamp,
} from 'firebase/firestore';

import { db } from './firebase';

function favoriteId(userId: string, clothingId: string) {
  return `${userId}_${clothingId}`;
}

export async function getFavoriteIds(userId: string): Promise<string[]> {
  const q = query(collection(db, 'favorites'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data().clothingId as string);
}

export async function addFavorite(userId: string, clothingId: string) {
  await setDoc(doc(db, 'favorites', favoriteId(userId, clothingId)), {
    userId,
    clothingId,
    createdAt: serverTimestamp(),
  });
}

export async function removeFavorite(userId: string, clothingId: string) {
  await deleteDoc(doc(db, 'favorites', favoriteId(userId, clothingId)));
}
