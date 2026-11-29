<!-- src/components/ClothesCard.vue -->
<template>
  <article class="fo-card card" @click="emit('open', clothes.id)">
    <div class="card-photo">
      <img :src="clothes.imageUrls[0]" :alt="clothes.title" />

      <!-- Badge "Mon annonce" si le vêtement appartient à l'utilisateur -->
      <span v-if="isMine" class="fo-badge fo-badge--own card-own">Mon annonce</span>

      <!-- Bouton cœur : .stop empêche d'ouvrir la page détail en même temps -->
      <button class="heart" aria-label="Favori" @click.stop="emit('favorite', clothes.id)">
        <ion-icon :icon="isFavorite ? heart : heartOutline" />
      </button>
    </div>

    <div class="card-info">
      <h3 class="card-title">{{ clothes.title }}</h3>
      <p class="card-price">{{ clothes.price.toLocaleString('fr-FR') }} Ar</p>

      <p class="card-meta">
        {{ clothes.size }} ·
        <!-- Badge d'état -->
        <span v-if="clothes.condition === 'neuf'" class="fo-badge fo-badge--new">Neuf importé</span>
        <span v-else class="fo-badge">Occasion</span>
      </p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { heart, heartOutline } from 'ionicons/icons';
import { Clothes } from '@/types/clothes';

// Les infos viennent de la page qui utilise ce composant
defineProps<{
  clothes: Clothes;
  isFavorite: boolean;
  isMine: boolean;
}>();

// Clic sur le cœur : on envoie l'id du vêtement
// Clic sur la carte : on demande d'ouvrir la page détail
const emit = defineEmits(['favorite', 'open']);
</script>

<style scoped>
.card {
  cursor: pointer;
}

.card-photo {
  position: relative;
}

.card-photo img {
  display: block;
  width: 100%;
  height: 170px;
  object-fit: cover;
}

.card-own {
  position: absolute;
  top: 8px;
  left: 8px;
}

.heart {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: var(--surface);
  color: var(--berry-crush);
  font-size: 1.1rem;
}

.card-info {
  padding: 10px 12px 12px;
}

.card-title {
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 0.85rem;
  font-weight: 600;
}

.card-price {
  margin: 4px 0;
  color: var(--berry-crush);
  font-size: 0.95rem;
  font-weight: 700;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 0.72rem;
}
</style>
