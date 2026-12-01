// src/services/clothingService.ts
import {
  collection, doc, addDoc, getDoc, getDocs, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp, increment,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './firebase';
import { Clothes } from '@/types/clothes';

// Les champs à remplir pour créer une annonce (l'id et la date sont ajoutés automatiquement)
export type NewClothes = Omit<Clothes, 'id' | 'createdAt'>;

const clothingsRef = collection(db, 'clothings');

// Récupère toutes les annonces, les plus récentes d'abord
export async function getClothings(): Promise<Clothes[]> {
  const q = query(clothingsRef, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Clothes));
}

// Récupère une seule annonce (renvoie null si elle n'existe pas)
export async function getClothing(id: string): Promise<Clothes | null> {
  const snapshot = await getDoc(doc(db, 'clothings', id));
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() } as Clothes;
}

// Crée une annonce et renvoie son id
export async function addClothing(data: NewClothes): Promise<string> {
  const created = await addDoc(clothingsRef, {
    ...data,
    createdAt: serverTimestamp(),
  });
  return created.id;
}

// Modifie quelques champs d'une annonce
export async function updateClothing(id: string, changes: Partial<NewClothes>) {
  await updateDoc(doc(db, 'clothings', id), changes);
}

// Supprime une annonce
export async function deleteClothing(id: string) {
  await deleteDoc(doc(db, 'clothings', id));
}

// Envoie une photo dans Storage et renvoie son adresse (URL)
// photoPath = le webPath d'une photo (Capacitor Camera)
export async function uploadPhoto(userId: string, photoPath: string): Promise<string> {
  const response = await fetch(photoPath);
  const blob = await response.blob();

  const photoRef = ref(storage, `clothings/${userId}/${Date.now()}.jpg`);
  await uploadBytes(photoRef, blob);
  return await getDownloadURL(photoRef);
}

// Compteurs affichés au vendeur (vues, favoris, messages) : +1 ou -1
export async function bumpCounter(
  id: string,
  field: 'views' | 'favoritesCount' | 'messagesCount',
  delta: 1 | -1
): Promise<void> {
  await updateDoc(doc(db, 'clothings', id), { [field]: increment(delta) });
}
