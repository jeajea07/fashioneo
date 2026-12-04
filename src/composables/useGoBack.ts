import { useIonRouter } from '@ionic/vue';

// Revient à la page précédente ; s'il n'y en a pas, va sur la page de secours
export function useGoBack() {
  const ionRouter = useIonRouter();

  function goBack(fallback = '/home') {
    if (ionRouter.canGoBack()) {
      ionRouter.back();
    } else {
      ionRouter.navigate(fallback, 'back', 'replace');
    }
  }

  return { goBack };
}
