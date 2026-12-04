<!-- src/components/HomeHeader.vue -->
<template>
  <header class="home-header fo-header-gradient">
    <div class="left">
      <button v-if="showBack" class="bell" aria-label="Retour" @click="emit('back')">
        <ion-icon :icon="arrowBackOutline" />
      </button>
      <img :src="logoSrc" alt="fashioneo" class="home-logo" />
    </div>

    <!-- Messages / commandes et notifications -->
    <div class="actions">
      <MessagesButton />
      <NotificationBell />
    </div>
  </header>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { arrowBackOutline } from 'ionicons/icons';
import MessagesButton from '@/components/MessagesButton.vue';
import NotificationBell from '@/components/NotificationBell.vue';

// Le chemin du logo est donné par la page qui utilise ce composant
// showBack = affiche la flèche retour (pages détail, chat...)
defineProps<{ logoSrc: string; showBack?: boolean }>();

// Quand on clique sur la flèche, on prévient la page
const emit = defineEmits(['back']);
</script>

<style scoped>
.home-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px;
}

.actions {
  display: flex;
  gap: 8px;
}

.left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.home-logo {
  height: 34px;
}

.bell {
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
</style>
