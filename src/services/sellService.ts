import { addDoc, collection, deleteDoc, doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';

import { db } from './firebase';
import { deleteStoredPhoto, uploadDataUrl } from './photoUpload';

import type { Listing, ListingFields } from '@/types/listing';

export const MAX_PHOTOS = 6;

// Un document Firestore ne peut pas dépasser 1 Mo
const MAX_PHOTOS_SIZE = 900000;

// Envoie les nouvelles photos ; celles déjà en ligne sont gardées telles quelles
async function uploadPhotos(uid: string, photos: string[]): Promise<string[]> {
  const urls: string[] = [];
  for (let i = 0; i < photos.length; i++) {
    if (photos[i].startsWith('data:')) {
      urls.push(await uploadDataUrl(`clothings/${uid}/${Date.now()}-${i}.jpg`, photos[i]));
    } else {
      urls.push(photos[i]);
    }
  }

  let size = 0;
  for (const url of urls) {
    if (url.startsWith('data:')) size += url.length;
  }
  if (size > MAX_PHOTOS_SIZE) throw new Error('photos-too-large');

  return urls;
}

export async function createListing(uid: string, fields: ListingFields, photos: string[]): Promise<string> {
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

// Garde une trace des champs modifiés (anciennes et nouvelles valeurs)
async function saveHistory(listing: Listing, fields: ListingFields) {
  const changes: Record<string, unknown> = {};
  const previous: Record<string, unknown> = {};

  for (const key of Object.keys(fields) as (keyof ListingFields)[]) {
    if (fields[key] !== listing[key]) {
      changes[key] = fields[key];
      previous[key] = listing[key] ?? null;
    }
  }
  if (Object.keys(changes).length === 0) return;

  await addDoc(collection(db, 'clothingHistory'), {
    clothingId: listing.id,
    sellerId: listing.sellerId,
    changes,
    previous,
    modifiedAt: serverTimestamp(),
  });
}

export async function updateListing(listing: Listing, fields: ListingFields, photos: string[]): Promise<Listing> {
  const imageUrls = await uploadPhotos(listing.sellerId, photos);

  await updateDoc(doc(db, 'clothings', listing.id), {
    ...fields,
    imageUrls,
    updatedAt: serverTimestamp(),
  });

  await saveHistory(listing, fields).catch((error) => console.warn('Historique non enregistré :', error));

  for (const url of listing.imageUrls) {
    if (!imageUrls.includes(url)) deleteStoredPhoto(url);
  }

  return { ...listing, ...fields, imageUrls };
}

export async function deleteListing(listing: Listing): Promise<void> {
  await deleteDoc(doc(db, 'clothings', listing.id));
  for (const url of listing.imageUrls) deleteStoredPhoto(url);
}
