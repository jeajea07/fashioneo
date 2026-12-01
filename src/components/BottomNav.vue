<!-- src/components/BottomNav.vue — barre de navigation du bas (comme le template) -->
<template>
  <nav v-if="visible" id="bottom-nav" class="bottom-nav" aria-label="Navigation principale">
    <button class="nav-item" :class="{ active: route.path === '/home' }" @click="go('/home')">
      <ion-icon :icon="route.path === '/home' ? home : homeOutline" />
      <small>Accueil</small>
    </button>

    <button class="nav-item sell" @click="go('/sell')">
      <span class="sell-circle"><ion-icon :icon="add" /></span>
      <small>Vendre</small>
    </button>

    <button class="nav-item" :class="{ active: route.path === '/profile' }" @click="go('/profile')">
      <ion-icon :icon="route.path === '/profile' ? person : personOutline" />
      <small>Profil</small>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { add, home, homeOutline, person, personOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useToast } from '@/composables/useToast';

const route = useRoute();
const router = useRouter();

// La barre n'apparaît que sur les pages principales
const MAIN_PAGES = ['/home', '/profile', '/sell'];
const visible = computed(() => MAIN_PAGES.includes(route.path));

const { showToast } = useToast();

function go(path: string) {
  if (route.path === path) return;
  // Page pas encore développée : on prévient au lieu d'afficher une page vide
  if (router.resolve(path).matched.length === 0) {
    showToast('Bientôt disponible.');
    return;
  }
  router.replace(path);
}
</script>

<style scoped>
.bottom-nav {
  position: fixed;
  z-index: 30;
  bottom: 0;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: space-around;
  width: min(520px, 100%);
  height: calc(72px + env(safe-area-inset-bottom, 0px));
  padding: 6px 12px env(safe-area-inset-bottom, 0px);
  border-top: 1px solid rgba(165, 56, 96, 0.12);
  background: white;
  box-shadow: 0 -7px 20px rgba(69, 9, 32, 0.05);
  transform: translateX(-50%);
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  min-width: 64px;
  border: 0;
  background: transparent;
  color: #b18e97;
  font: inherit;
}

.nav-item ion-icon {
  font-size: 1.35rem;
}

.nav-item small {
  font-size: 0.65rem;
}

.nav-item.active {
  color: var(--berry-crush);
  font-weight: 700;
}

.sell-circle {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  margin-top: -26px;
  border: 4px solid white;
  border-radius: 50%;
  background: var(--berry-crush);
  color: white;
  box-shadow: 0 6px 14px rgba(165, 56, 96, 0.3);
}

.sell-circle ion-icon {
  font-size: 1.6rem;
}
</style>
