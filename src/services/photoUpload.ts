import { deleteObject, getDownloadURL, ref, uploadString } from 'firebase/storage';

import { storage } from './firebase';

// Sans Storage (plan gratuit), la photo réduite est gardée telle quelle dans Firestore
export async function uploadDataUrl(path: string, dataUrl: string): Promise<string> {
  try {
    const photoRef = ref(storage, path);
    await uploadString(photoRef, dataUrl, 'data_url');
    return await getDownloadURL(photoRef);
  } catch (error) {
    console.warn('Storage indisponible, photo gardée dans Firestore :', error);
    return dataUrl;
  }
}

export async function deleteStoredPhoto(url: string): Promise<void> {
  if (url.startsWith('data:')) return;
  try {
    await deleteObject(ref(storage, url));
  } catch (error) {
    console.warn('Photo non supprimée :', error);
  }
}
