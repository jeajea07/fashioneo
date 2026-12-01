<template>
  <ion-app>
    <ion-router-outlet />
    <BottomNav />
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';

import BottomNav from '@/components/BottomNav.vue';
import { notificationRoute, useNotifications } from '@/composables/useNotifications';
import { currentUser } from '@/data/currentUser';
import { registerPush, unregisterPush } from '@/services/pushService';
import { initSystemNotifications } from '@/services/systemNotifier';

const router = useRouter();

// Démarre l'écoute des notifications (cloche, page Notifications, messages dans l'app)
useNotifications();

// Push : on enregistre le téléphone à la connexion, on le retire à la déconnexion
watch(
  () => currentUser.id,
  (userId, previousId) => {
    if (userId) {
      // Notifications dans la barre du téléphone quand l'app est en arrière-plan
      initSystemNotifications(openFromSystem).catch((error) =>
        console.error('Notifications système non activées :', error)
      );

      registerPush(userId, {
        // L'utilisateur touche une notification du téléphone : on ouvre la bonne page
        onOpen: (data) => router.push(notificationRoute({
          type: data.type ?? '',
          clothingId: data.clothingId,
          buyerId: data.buyerId,
        })),
      }).catch((error) => console.error('Push non activé :', error));
    } else if (previousId) {
      unregisterPush().catch(() => {});
    }
  },
  { immediate: true }
);

// Toucher une notification de la barre du téléphone ouvre la bonne page
function openFromSystem(data: Record<string, string>) {
  router.push(notificationRoute({ type: data.type ?? '', clothingId: data.clothingId, buyerId: data.buyerId }));
}

// Bouton « Voir » d'une notification affichée dans l'app
function onNavigate(event: Event) {
  router.push((event as CustomEvent<string>).detail);
}
onMounted(() => window.addEventListener('fashioneo:navigate', onNavigate));
onUnmounted(() => window.removeEventListener('fashioneo:navigate', onNavigate));
</script>
