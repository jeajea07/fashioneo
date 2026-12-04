import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

import { resizeImage } from '@/utils/image';

// Toutes les photos sont réduites avant l'envoi (plus rapide en 3G/4G)
export function usePhotoPicker() {
  // Une photo : l'utilisateur choisit entre l'appareil photo et la galerie
  async function pickPhoto(title: string, maxSize = 400) {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
        webUseInput: true,
        promptLabelHeader: title,
        promptLabelPicture: 'Prendre une photo',
        promptLabelPhoto: 'Choisir dans la galerie',
        promptLabelCancel: 'Annuler',
      });
      return await resizeImage(photo.dataUrl!, maxSize);
    } catch {
      return null;
    }
  }

  async function takePhoto(maxSize = 800) {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        webUseInput: true,
      });
      return await resizeImage(photo.dataUrl!, maxSize, 0.7);
    } catch {
      return null;
    }
  }

  // Plusieurs photos de la galerie
  async function pickPhotos(limit: number, maxSize = 800) {
    if (limit <= 0) return [];
    try {
      const result = await Camera.pickImages({ quality: 80, limit });
      const photos: string[] = [];
      for (const photo of result.photos.slice(0, limit)) {
        photos.push(await resizeImage(photo.webPath, maxSize, 0.7));
      }
      return photos;
    } catch {
      return [];
    }
  }

  return { pickPhoto, takePhoto, pickPhotos };
}
