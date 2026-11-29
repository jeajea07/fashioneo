// src/services/favoriteService.ts
import {
  collection, doc, setDoc, deleteDoc, getDocs, query, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

// L'id du document = userId + clothingId : un favori ne peut pas être créé en double
function favoriteId(userId: string, clothingId: string) {
  return `${userId}_${clothingId}`;
}

// Récupère les ids des vêtements favoris d'un utilisateur
export async function getFavoriteIds(userId: string): Promise<string[]> {
  const q = query(collection(db, 'favorites'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data().clothingId as string);
}

// Ajoute un favori
export async function addFavorite(userId: string, clothingId: string) {
  await setDoc(doc(db, 'favorites', favoriteId(userId, clothingId)), {
    userId,
    clothingId,
    createdAt: serverTimestamp(),
  });
}

// Retire un favori
export async function removeFavorite(userId: string, clothingId: string) {
  await deleteDoc(doc(db, 'favorites', favoriteId(userId, clothingId)));
}
