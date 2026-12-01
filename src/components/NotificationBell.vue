<!-- src/components/NotificationBell.vue — cloche avec le nombre de notifications non lues -->
<template>
  <button class="bell" :aria-label="label" @click="router.push('/notifications')">
    <ion-icon :icon="unreadCount > 0 ? notifications : notificationsOutline" />
    <span v-if="unreadCount > 0" class="badge">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
  </button>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { notifications, notificationsOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { useNotifications } from '@/composables/useNotifications';

const router = useRouter();
const { unreadCount } = useNotifications();

const label = computed(() =>
  unreadCount.value > 0 ? `Notifications : ${unreadCount.value} non lues` : 'Notifications'
);
</script>

<style scoped>
.bell {
  position: relative;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.22);
  color: white;
  font-size: 1.3rem;
}

.badge {
  position: absolute;
  top: -3px;
  right: -3px;
  display: grid;
  place-items: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border: 2px solid white;
  border-radius: 999px;
  background: var(--night-bordeaux);
  color: white;
  font-size: 0.65rem;
  font-weight: 800;
}
</style>
