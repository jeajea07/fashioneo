<!-- src/components/MessagesButton.vue — accès direct aux messages et commandes -->
<template>
  <button class="round" :aria-label="label" @click="router.push('/messages')">
    <ion-icon :icon="chatbubbleEllipsesOutline" />
    <i v-if="unreadMessages > 0" class="dot" />
  </button>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { chatbubbleEllipsesOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { useInbox } from '@/composables/useInbox';

const router = useRouter();
const { unreadMessages } = useInbox();

const label = computed(() =>
  unreadMessages.value > 0 ? `Messages : ${unreadMessages.value} non lus` : 'Messages'
);
</script>

<style scoped>
.round {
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

.dot {
  position: absolute;
  top: 7px;
  right: 8px;
  width: 11px;
  height: 11px;
  border: 2px solid white;
  border-radius: 50%;
  background: var(--night-bordeaux);
}
</style>
