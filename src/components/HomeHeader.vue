<!-- src/components/HomeHeader.vue -->
<template>
  <header class="home-header fo-header-gradient">
    <div class="left">
      <button v-if="showBack" class="bell" aria-label="Retour" @click="emit('back')">
        <ion-icon :icon="arrowBackOutline" />
      </button>
      <img :src="logoSrc" alt="fashioneo" class="home-logo" />
    </div>

    <button class="bell" aria-label="Notifications" @click="emit('notifications')">
      <ion-icon :icon="notificationsOutline" />
    </button>
  </header>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { notificationsOutline, arrowBackOutline } from 'ionicons/icons';

// Le chemin du logo est donné par la page qui utilise ce composant
// showBack = affiche la flèche retour (pages détail, chat...)
defineProps<{ logoSrc: string; showBack?: boolean }>();

// Quand on clique sur la cloche ou la flèche, on prévient la page
const emit = defineEmits(['notifications', 'back']);
</script>

<style scoped>
.home-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px;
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
