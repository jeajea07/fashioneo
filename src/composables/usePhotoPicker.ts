// src/composables/usePhotoPicker.ts
// Prendre une photo ou la choisir dans la galerie, renvoyée en data URL réduite
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

import { resizeImage } from '@/utils/image';

export function usePhotoPicker(): {
  pickPhoto: (title: string, maxSize?: number) => Promise<string | null>;
} {
  // Renvoie null si l'utilisateur annule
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

  return { pickPhoto };
}
