// src/composables/useCamera.ts
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

export function useCamera() {
  // Ouvre la caméra ou la galerie et renvoie l'adresse de la photo
  // Renvoie null si l'utilisateur annule
  async function takePhoto(): Promise<string | null> {
    try {
      const photo = await Camera.getPhoto({
        quality: 70,
        resultType: CameraResultType.Uri,
        source: CameraSource.Prompt,
        promptLabelHeader: 'Recherche par photo',
        promptLabelPicture: 'Prendre une photo',
        promptLabelPhoto: 'Choisir dans la galerie',
        promptLabelCancel: 'Annuler',
      });
      return photo.webPath ?? null;
    } catch (error) {
      return null;
    }
  }

  return { takePhoto };
}
