// src/composables/useToast.ts
import { toastController } from '@ionic/vue';

export function useToast() {
  // Affiche un petit message en bas de l'écran pendant 2 secondes
  async function showToast(message: string) {
    // Si la barre de navigation du bas est affichée, le message s'affiche juste au-dessus
    const bottomNav = document.getElementById('bottom-nav');
    const toast = await toastController.create({
      message: message,
      duration: 2000,
      position: 'bottom',
      positionAnchor: bottomNav ?? undefined,
    });
    await toast.present();
  }

  return { showToast };
}
