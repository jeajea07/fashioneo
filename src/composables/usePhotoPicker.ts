// src/composables/usePhotoPicker.ts
// Prendre une photo ou en choisir dans la galerie, renvoyées en data URL réduites
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

import { resizeImage } from '@/utils/image';

// Lit une image (adresse webPath / blob) et la renvoie en data URL
async function webPathToDataUrl(webPath: string): Promise<string> {
  const blob = await (await fetch(webPath)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function usePhotoPicker(): {
  pickPhoto: (title: string, maxSize?: number) => Promise<string | null>;
  takePhoto: (maxSize?: number) => Promise<string | null>;
  pickPhotos: (limit: number, maxSize?: number) => Promise<string[]>;
} {
  // Une photo : l'utilisateur choisit entre appareil photo et galerie (null si annulé)
  async function pickPhoto(title: string, maxSize = 400): Promise<string | null> {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
        webUseInput: true, // navigateur : simple sélecteur de fichier
        promptLabelHeader: title,
        promptLabelPicture: 'Prendre une photo',
        promptLabelPhoto: 'Choisir dans la galerie',
        promptLabelCancel: 'Annuler',
      });
      if (!photo.dataUrl) return null;
      return await resizeImage(photo.dataUrl, maxSize);
    } catch {
      return null;
    }
  }

  // Une photo avec l'appareil photo
  async function takePhoto(maxSize = 800): Promise<string | null> {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        webUseInput: true,
      });
      if (!photo.dataUrl) return null;
      return await resizeImage(photo.dataUrl, maxSize, 0.7);
    } catch {
      return null;
    }
  }

  // Plusieurs photos de la galerie (tableau vide si annulé)
  async function pickPhotos(limit: number, maxSize = 800): Promise<string[]> {
    if (limit <= 0) return [];
    try {
      const result = await Camera.pickImages({ quality: 80, limit });
      const photos = result.photos.slice(0, limit);
      return await Promise.all(
        photos.map(async (p) => resizeImage(await webPathToDataUrl(p.webPath), maxSize, 0.7))
      );
    } catch {
      return [];
    }
  }

  return { pickPhoto, takePhoto, pickPhotos };
}
