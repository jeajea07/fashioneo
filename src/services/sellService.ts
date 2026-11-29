// src/services/sellService.ts
// Vente : créer, lire, modifier et supprimer MES annonces (collection "clothings")
import {
  addDoc, collection, deleteDoc, doc, getDoc, serverTimestamp, updateDoc,
} from 'firebase/firestore';

import { db } from './firebase';
import { deleteStoredPhoto, uploadDataUrl } from './photoUpload';

import type { Listing, ListingFields } from '@/types/listing';

export const MAX_PHOTOS = 6;

// Un document Firestore est limité à 1 Mo : on garde une marge
const MAX_DOC_PHOTOS_SIZE = 900_000;

// Envoie les nouvelles photos (data URL) ; les photos déjà en ligne sont gardées telles quelles
async function uploadPhotos(uid: string, photos: string[]): Promise<string[]> {
  const stamp = Date.now();
  const urls = await Promise.all(
    photos.map((photo, i) =>
      photo.startsWith('data:')
        ? uploadDataUrl(`clothings/${uid}/${stamp}-${i}.jpg`, photo)
        : Promise.resolve(photo)
    )
  );

  // Sans Storage les photos sont dans le document : on vérifie la taille
  const inlineSize = urls.filter((u) => u.startsWith('data:')).reduce((sum, u) => sum + u.length, 0);
  if (inlineSize > MAX_DOC_PHOTOS_SIZE) throw new Error('photos-too-large');

  return urls;
}

// Publie une annonce et renvoie son id
export async function createListing(
  uid: string,
  fields: ListingFields,
  photos: string[]
): Promise<string> {
  const imageUrls = await uploadPhotos(uid, photos);
  const created = await addDoc(collection(db, 'clothings'), {
    ...fields,
    status: 'en_vente',
    imageUrls,
    sellerId: uid,
    views: 0,
    favoritesCount: 0,
    messagesCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return created.id;
}

export async function getListing(id: string): Promise<Listing | null> {
  const snapshot = await getDoc(doc(db, 'clothings', id));
  if (!snapshot.exists()) return null;
  return { ...snapshot.data(), id: snapshot.id } as Listing;
}

// Modifie une annonce, garde l'historique des changements et renvoie l'annonce à jour
export async function updateListing(
  listing: Listing,
  fields: ListingFields,
  photos: string[]
): Promise<Listing> {
  const imageUrls = await uploadPhotos(listing.sellerId, photos);

  // Seulement les champs qui ont vraiment changé
  const changes: Record<string, unknown> = {};
  const previous: Record<string, unknown> = {};
  (Object.keys(fields) as (keyof ListingFields)[]).forEach((key) => {
    const before = listing[key] ?? null;
    if (fields[key] !== before) {
      changes[key] = fields[key];
      previous[key] = before;
    }
  });
  if (imageUrls.join('|') !== listing.imageUrls.join('|')) {
    changes.imageUrls = imageUrls;
    previous.imageUrls = listing.imageUrls;
  }

  if (Object.keys(changes).length === 0) return listing;

  await updateDoc(doc(db, 'clothings', listing.id), { ...changes, updatedAt: serverTimestamp() });

  // Historique (les photos en data URL sont trop lourdes : on ne garde que leur nombre)
  const light = (values: Record<string, unknown>) =>
    'imageUrls' in values
      ? { ...values, imageUrls: `${(values.imageUrls as string[]).length} photo(s)` }
      : values;
  await addDoc(collection(db, 'clothingHistory'), {
    clothingId: listing.id,
    sellerId: listing.sellerId,
    changes: light(changes),
    previous: light(previous),
    modifiedAt: serverTimestamp(),
  }).catch((error) => console.warn('Historique non enregistré :', error));

  // Photos retirées : on les supprime de Storage
  listing.imageUrls.filter((url) => !imageUrls.includes(url)).forEach(deleteStoredPhoto);

  return { ...listing, ...fields, imageUrls };
}

export async function deleteListing(listing: Listing): Promise<void> {
  await deleteDoc(doc(db, 'clothings', listing.id));
  listing.imageUrls.forEach(deleteStoredPhoto);
}
