<template>
  <ion-app>
    <ion-router-outlet />
    <BottomNav />
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { watch } from 'vue';
import { useRouter } from 'vue-router';

import BottomNav from '@/components/BottomNav.vue';
import { notificationRoute, useNotifications } from '@/composables/useNotifications';
import { currentUser } from '@/data/currentUser';
import { registerPush, unregisterPush } from '@/services/pushService';
import { initSystemNotifications } from '@/services/systemNotifier';

const router = useRouter();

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
</script>
