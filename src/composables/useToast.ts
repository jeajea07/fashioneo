// src/composables/useToast.ts
import { toastController } from '@ionic/vue';

export function useToast() {
  // Affiche un petit message en bas de l'écran pendant 2 secondes
  async function showToast(message: string) {
    const toast = await toastController.create({
      message: message,
      duration: 2000,
      position: 'bottom',
    });
    await toast.present();
  }

  return { showToast };
}
