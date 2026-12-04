<template>
  <div class="search">
    <ion-icon :icon="searchOutline" class="search-icon" />

    <input
      v-model="keyword"
      type="text"
      class="search-input"
      placeholder="Rechercher une pièce…"
      @input="emit('search', keyword)"
    />

    <button class="camera" aria-label="Recherche par photo" @click="emit('camera')">
      <ion-icon :icon="cameraOutline" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonIcon } from '@ionic/vue';
import { searchOutline, cameraOutline } from 'ionicons/icons';

const keyword = ref('');

const emit = defineEmits(['search', 'camera']);
</script>

<style scoped>
.search {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 20px 18px 0;
  padding: 6px 6px 6px 14px;
  border: 1px solid rgba(165, 56, 96, 0.25);
  border-radius: 16px;
  background: var(--surface);
}

.search-icon {
  color: var(--berry-crush);
  font-size: 1.2rem;
}

.search-input {
  flex: 1;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--night-bordeaux);
  font-family: inherit;
  font-size: 0.9rem;
}

.camera {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 12px;
  background: var(--soft-apricot);
  color: var(--berry-crush);
  font-size: 1.3rem;
}
</style>