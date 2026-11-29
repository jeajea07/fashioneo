// src/services/photoUpload.ts
// Envoi d'une photo (data URL déjà réduite) dans Firebase Storage.
// Si Storage n'est pas disponible (plan gratuit Spark), on renvoie la data URL
// elle-même : la photo est alors gardée directement dans le document Firestore.
import { deleteObject, getDownloadURL, ref, uploadString } from 'firebase/storage';

import { storage } from './firebase';

const UPLOAD_TIMEOUT = 20000; // Storage réessaie longtemps en cas de problème

export async function uploadDataUrl(path: string, dataUrl: string): Promise<string> {
  try {
    const photoRef = ref(storage, path);
    const upload = async () => {
      await uploadString(photoRef, dataUrl, 'data_url');
      return await getDownloadURL(photoRef);
    };
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), UPLOAD_TIMEOUT)
    );
    return await Promise.race([upload(), timeout]);
  } catch (error) {
    console.warn('Storage indisponible, photo gardée dans Firestore :', error);
    return dataUrl;
  }
}

// Supprime une photo de Storage (ignore les data URL et les liens externes)
export async function deleteStoredPhoto(url: string): Promise<void> {
  if (!url.includes('firebasestorage.googleapis.com') && !url.includes(':9199/')) return;
  try {
    await deleteObject(ref(storage, url));
  } catch (error) {
    console.warn('Photo non supprimée de Storage :', error);
  }
}
