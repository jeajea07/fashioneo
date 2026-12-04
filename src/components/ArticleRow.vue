<!-- src/components/ArticleRow.vue — vignette d'un article (commande, livraison) -->
<template>
  <div class="article-row">
    <img v-if="image" :src="image" alt="" />
    <span v-else class="placeholder"><ion-icon :icon="shirtOutline" /></span>
    <div>
      <p class="title">{{ title }}</p>
      <p class="price">{{ price.toLocaleString('fr-FR') }} Ar</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { shirtOutline } from 'ionicons/icons';
import { computed } from 'vue';

import { useCatalog } from '@/composables/useCatalog';

// Titre et prix viennent de la commande (gardés même si l'annonce est supprimée)
const props = defineProps<{ clothingId: string; title: string; price: number }>();

const { findById } = useCatalog();
const image = computed(() => findById(props.clothingId)?.imageUrls?.[0] ?? '');
</script>

<style scoped>
.article-row {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 12px 0;
  padding: 10px;
  border-radius: 13px;
  background: #fff8f6;
}

img,
.placeholder {
  flex-shrink: 0;
  width: 54px;
  height: 60px;
  border-radius: 10px;
  background: #f4d9d2;
  object-fit: cover;
}

.placeholder {
  display: grid;
  place-items: center;
  color: var(--berry-crush);
  font-size: 1.4rem;
}

div {
  min-width: 0;
}

p {
  margin: 0 0 3px;
}

.title {
  overflow: hidden;
  color: var(--night-bordeaux);
  font-size: 0.85rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.price {
  color: var(--berry-crush);
  font-weight: 700;
}
</style>
