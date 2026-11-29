<!-- src/components/PageHeader.vue — en-tête des sous-pages : retour + titre -->
<template>
  <header class="page-header fo-header-gradient">
    <span v-if="noBack" class="spacer" />
    <button v-else class="round" aria-label="Retour" @click="goBack">
      <ion-icon :icon="arrowBackOutline" />
    </button>
    <img src="/logo.png" alt="fashioneo" class="logo" />
    <span class="spacer" />
  </header>

  <div class="page-heading">
    <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
    <h1>{{ title }}<span>.</span></h1>
    <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
  </div>
</template>

<script setup lang="ts">
import { IonIcon, useIonRouter } from '@ionic/vue';
import { arrowBackOutline } from 'ionicons/icons';

const props = defineProps<{
  title: string;
  eyebrow?: string;
  subtitle?: string;
  fallback?: string;
  noBack?: boolean;
}>();

const ionRouter = useIonRouter();

// Revient à la page précédente, ou à la page de secours si on est arrivé directement ici
function goBack() {
  if (ionRouter.canGoBack()) ionRouter.back();
  else ionRouter.navigate(props.fallback ?? '/profile', 'back', 'replace');
}
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px;
}

.round {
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

.logo {
  height: 34px;
}

.spacer {
  width: 40px;
}

.page-heading {
  padding: 22px 18px 6px;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--berry-crush);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 1.8rem;
  font-weight: 800;
  line-height: 1.1;
}

h1 span {
  color: var(--berry-crush);
}

.subtitle {
  margin: 8px 0 0;
  color: rgba(69, 9, 32, 0.65);
  font-size: 0.85rem;
}
</style>
