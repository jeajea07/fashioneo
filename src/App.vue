<template>
  <ion-app>
    <ion-router-outlet />
    <BottomNav />
  </ion-app>
</template>

<script setup lang="ts">
import { App as CapacitorApp } from '@capacitor/app';
import { IonApp, IonRouterOutlet, useBackButton, useIonRouter } from '@ionic/vue';
import { watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import BottomNav from '@/components/BottomNav.vue';
import { notificationRoute, useNotifications } from '@/composables/useNotifications';
import { currentUser } from '@/data/currentUser';
import { registerPush, unregisterPush } from '@/services/pushService';
import { initSystemNotifications } from '@/services/systemNotifier';

const router = useRouter();
const route = useRoute();
const ionRouter = useIonRouter();

useNotifications();

// L'utilisateur touche une notification du téléphone : on ouvre la bonne page
function openFromPhone(data: Record<string, string>) {
  router.push(notificationRoute(data.type, data.clothingId, data.buyerId));
}

watch(
  () => currentUser.id,
  (userId, previousId) => {
    if (userId) {
      initSystemNotifications(openFromPhone).catch((error) => console.error(error));
      registerPush(userId, openFromPhone).catch((error) => console.error(error));
    } else if (previousId) {
      unregisterPush().catch((error) => console.error(error));
    }
  },
  { immediate: true }
);

// Bouton retour d'Android :
// 1. s'il y a une page précédente, on y revient
// 2. sinon, depuis Profil ou Vendre, on revient à l'Accueil
// 3. depuis l'Accueil (ou la connexion), on quitte l'app
useBackButton(10, (processNextHandler) => {
  if (ionRouter.canGoBack()) {
    processNextHandler();
  } else if (route.path === '/home' || route.path === '/auth') {
    CapacitorApp.exitApp();
  } else {
    router.replace('/home');
  }
});
</script>
