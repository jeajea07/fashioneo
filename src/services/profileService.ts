// src/services/profileService.ts
// Données affichées sur les profils (le sien et celui des autres vendeurs)
import { collection, getDocs, query, where } from 'firebase/firestore';

import { db } from './firebase';

import type { Clothes } from '@/types/clothes';

// Statut d'une annonce (ajouté par l'écran Vendre ; absent = en vente)
export type ClothesWithStatus = Clothes & { status?: 'en_vente' | 'reserve' | 'vendu' };

// Les annonces d'un vendeur, les plus récentes d'abord.
// (tri fait ici pour éviter de créer un index composite dans Firestore)
export async function getClothingsBySeller(sellerId: string): Promise<ClothesWithStatus[]> {
  const q = query(collection(db, 'clothings'), where('sellerId', '==', sellerId));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((d) => ({ ...d.data(), id: d.id }) as ClothesWithStatus)
    .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
}
