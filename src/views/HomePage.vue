<!-- src/views/HomePage.vue -->
<template>
  <ion-page>
    <ion-content>
      <!-- Pull-to-refresh : tirer vers le bas pour actualiser -->
      <ion-refresher slot="fixed" @ionRefresh="onRefresh">
        <ion-refresher-content />
      </ion-refresher>

      <div class="home">
        <HomeHeader logo-src="/logo.png" @notifications="onNotifications" />

        <HomeWelcome
          :first-name="user.firstName"
          :image-url="user.imageUrl"
          @avatar="onAvatar"
        />

        <HomeSearch @search="onSearch" @camera="onCamera" />

        <!-- Aperçu de la photo choisie pour la recherche -->
        <div v-if="searchImage" class="photo-preview">
          <img :src="searchImage" alt="Photo de recherche" />
          <span>Recherche par photo</span>
          <button class="photo-remove" @click="searchImage = ''">✕</button>
        </div>

        <!-- Filtres par catégorie -->
        <div class="filters">
          <FilterChips
            :options="categories"
            :selected="selectedCategory"
            @select="onCategory"
          />
        </div>

        <!-- Filtres par état -->
        <div class="filters">
          <FilterChips
            :options="conditions"
            :selected="selectedCondition"
            @select="onCondition"
          />
        </div>

        <!-- Titre + compteur -->
        <div class="list-header">
          <h2 class="fo-title">À découvrir</h2>
          <span class="count">{{ filteredClothes.length }} pièces</span>
        </div>

        <!-- 1. Chargement : cartes grises (skeleton) -->
        <div v-if="loading" class="grid">
          <div v-for="n in 4" :key="n" class="fo-card">
            <ion-skeleton-text animated style="height: 170px; margin: 0" />
            <div class="skeleton-info">
              <ion-skeleton-text animated style="width: 80%" />
              <ion-skeleton-text animated style="width: 50%" />
            </div>
          </div>
        </div>

        <!-- 2. Liste vide -->
        <p v-else-if="allClothes.length === 0" class="empty">
          Aucune pièce en vente pour le moment.<br />
          Touche « Vendre » pour publier la première !
        </p>
        <p v-else-if="filteredClothes.length === 0" class="empty">
          Aucune pièce ne correspond à ta recherche.
        </p>

        <!-- 3. Grille de vêtements -->
        <div v-else class="grid">
          <ClothesCard
            v-for="item in displayedClothes"
            :key="item.id"
            :clothes="item"
            :is-favorite="favorites.includes(item.id)"
            :is-mine="item.sellerId === user.id"
            @favorite="toggleFavorite"
            @open="openDetail"
          />
        </div>
      </div>

      <!-- Défilement infini : charge 4 pièces de plus en bas de la liste -->
      <ion-infinite-scroll
        :disabled="displayedClothes.length >= filteredClothes.length"
        @ionInfinite="onInfinite"
      >
        <ion-infinite-scroll-content />
      </ion-infinite-scroll>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonContent,
  IonRefresher,
  IonRefresherContent,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonSkeletonText,
  RefresherCustomEvent,
  InfiniteScrollCustomEvent,
} from '@ionic/vue';
import HomeHeader from '@/components/HomeHeader.vue';
import HomeWelcome from '@/components/HomeWelcome.vue';
import HomeSearch from '@/components/HomeSearch.vue';
import FilterChips from '@/components/FilterChips.vue';
import ClothesCard from '@/components/ClothesCard.vue';
import { useCatalog } from '@/composables/useCatalog';
import { currentUser } from '@/data/currentUser';
import { categories } from '@/data/categories';
import { useToast } from '@/composables/useToast';
import { useCamera } from '@/composables/useCamera';
import { useFavorites } from '@/composables/useFavorites';
import { registerPush } from '@/services/pushService';

const router = useRouter();
const { showToast } = useToast();
const { takePhoto } = useCamera();
const { favorites, toggleFavorite } = useFavorites();

// Utilisateur provisoire (défini dans src/data/currentUser.ts)
const user = currentUser;

// Recherche : mot-clé tapé et photo choisie
const searchKeyword = ref('');
const searchImage = ref('');

// Filtres : l'ordre de "categories" correspond au categoryId
// (0 = Tous, 1 = Robes, 2 = Hauts, ...)
const conditions = ['Tout état', 'Neuf importé', 'Occasion'];
const selectedCategory = ref('Tous');
const selectedCondition = ref('Tout état');

// Liste des vêtements (Firestore, mise à jour en temps réel) et état de chargement
const { items, loading } = useCatalog();

// On n'affiche pas les pièces vendues ou réservées des autres vendeurs
const allClothes = computed(() =>
  items.value.filter(
    (item) => !item.status || item.status === 'en_vente' || item.sellerId === user.id
  )
);

// Pagination : on affiche 4 pièces à la fois
const pageSize = 4;
const visibleCount = ref(pageSize);

onMounted(() => {
  // Enregistre ce téléphone pour recevoir les push (l'utilisateur est connecté ici)
  registerPush(user.id, {
    onReceive: (message) => showToast(message),
    onOpen: (data) => {
      if (data.clothingId && data.buyerId) {
        router.push('/chat/' + data.clothingId + '/' + data.buyerId);
      }
    },
  }).catch(() => {});
});

// Les vêtements qui correspondent à la recherche et aux filtres
const filteredClothes = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase();
  const categoryId = categories.indexOf(selectedCategory.value);

  return allClothes.value.filter((item) => {
    const matchKeyword = item.title.toLowerCase().includes(keyword);
    const matchCategory = categoryId === 0 || item.categoryId === categoryId;

    let matchCondition = true;
    if (selectedCondition.value === 'Neuf importé') {
      matchCondition = item.condition === 'neuf';
    } else if (selectedCondition.value === 'Occasion') {
      matchCondition = item.condition === 'occasion';
    }

    return matchKeyword && matchCategory && matchCondition;
  });
});

// Seulement les premières pièces (pour la pagination)
const displayedClothes = computed(() => filteredClothes.value.slice(0, visibleCount.value));

function onNotifications() {
  showToast('Les notifications arrivent bientôt.');
}

// L'avatar ouvre le profil (les livraisons sont accessibles depuis le profil)
function onAvatar() {
  router.replace('/profile');
}

function onSearch(keyword: string) {
  searchKeyword.value = keyword;
  visibleCount.value = pageSize;
}

async function onCamera() {
  const photo = await takePhoto();

  if (photo) {
    searchImage.value = photo;
    showToast('Photo ajoutée.');
  }
}

function onCategory(category: string) {
  selectedCategory.value = category;
  visibleCount.value = pageSize;
}

function onCondition(condition: string) {
  selectedCondition.value = condition;
  visibleCount.value = pageSize;
}

// Ouvre la page détail du vêtement
function openDetail(id: string) {
  router.push('/clothes/' + id);
}

// Défilement infini : on affiche 4 pièces de plus
function onInfinite(event: InfiniteScrollCustomEvent) {
  setTimeout(() => {
    visibleCount.value += pageSize;
    event.target.complete(); // dit à Ionic que le chargement est terminé
  }, 500);
}

// Pull-to-refresh : la liste est déjà à jour en temps réel, on revient juste au début
function onRefresh(event: RefresherCustomEvent) {
  visibleCount.value = pageSize;
  setTimeout(() => event.target.complete(), 400); // cache le petit cercle de chargement
}
</script>

<style scoped>
.home {
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  background: var(--surface);
}

.filters {
  margin-top: 14px;
}

.list-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 22px 18px 12px;
}

.list-header h2 {
  margin: 0;
  font-size: 1.1rem;
}

.count {
  color: var(--night-bordeaux);
  font-size: 0.8rem;
  opacity: 0.6;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr; /* 2 colonnes */
  gap: 12px;
  padding: 0 18px 100px;          /* le bas laisse la place à la barre de navigation */
}

.skeleton-info {
  padding: 12px;
}

.empty {
  padding: 40px 18px;
  color: var(--night-bordeaux);
  text-align: center;
}

.photo-preview {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 18px 0;
  padding: 8px;
  border-radius: 14px;
  background: var(--soft-apricot);
  color: var(--night-bordeaux);
  font-size: 0.85rem;
  font-weight: 600;
}

.photo-preview img {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  object-fit: cover;
}

.photo-preview span {
  flex: 1;
}

.photo-remove {
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: var(--surface);
  color: var(--berry-crush);
}
</style>
