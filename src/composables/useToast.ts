import { toastController } from '@ionic/vue';

export function useToast() {
  async function showToast(message: string) {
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
