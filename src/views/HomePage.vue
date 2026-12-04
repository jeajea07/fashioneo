<template>
  <ion-page>
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="onRefresh">
        <ion-refresher-content />
      </ion-refresher>

      <div class="home">
        <HomeHeader logo-src="/logo.png" />

        <HomeWelcome
          :first-name="user.firstName"
          :image-url="user.imageUrl"
          @avatar="onAvatar"
        />

        <HomeSearch @search="onSearch" @camera="onCamera" />

        <div class="filters">
          <FilterChips
            :options="categories"
            :selected="selectedCategory"
            @select="onCategory"
          />
        </div>

        <div class="filters">
          <FilterChips
            :options="conditions"
            :selected="selectedCondition"
            @select="onCondition"
          />
        </div>

        <div class="list-header">
          <h2 class="fo-title">À découvrir</h2>
          <span class="count">{{ filteredClothes.length }} pièces</span>
        </div>

        <div v-if="loading" class="grid">
          <div v-for="n in 4" :key="n" class="fo-card">
            <ion-skeleton-text animated style="height: 170px; margin: 0" />
            <div class="skeleton-info">
              <ion-skeleton-text animated style="width: 80%" />
              <ion-skeleton-text animated style="width: 50%" />
            </div>
          </div>
        </div>

        <p v-else-if="allClothes.length === 0" class="empty">
          Aucune pièce en vente pour le moment.<br />
          Touche « Vendre » pour publier la première !
        </p>
        <p v-else-if="filteredClothes.length === 0" class="empty">
          Aucune pièce ne correspond à ta recherche.
        </p>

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
import { ref, computed } from 'vue';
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
import { useFavorites } from '@/composables/useFavorites';

const router = useRouter();
const { showToast } = useToast();
const { favorites, toggleFavorite } = useFavorites();

const user = currentUser;

const searchKeyword = ref('');

const conditions = ['Tout état', 'Neuf importé', 'Occasion'];
const selectedCategory = ref('Tous');
const selectedCondition = ref('Tout état');

const { items, loading } = useCatalog();

const allClothes = computed(() =>
  items.value.filter(
    (item) => !item.status || item.status === 'en_vente' || item.sellerId === user.id
  )
);

const pageSize = 4;
const visibleCount = ref(pageSize);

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

const displayedClothes = computed(() => filteredClothes.value.slice(0, visibleCount.value));

function onAvatar() {
  router.replace('/profile');
}

function onSearch(keyword: string) {
  searchKeyword.value = keyword;
  visibleCount.value = pageSize;
}

function onCamera() {
  showToast('Fonctionnalités à venir');
}

function onCategory(category: string) {
  selectedCategory.value = category;
  visibleCount.value = pageSize;
}

function onCondition(condition: string) {
  selectedCondition.value = condition;
  visibleCount.value = pageSize;
}

function openDetail(id: string) {
  router.push('/clothes/' + id);
}

function onInfinite(event: InfiniteScrollCustomEvent) {
  setTimeout(() => {
    visibleCount.value += pageSize;
    event.target.complete();
  }, 500);
}

function onRefresh(event: RefresherCustomEvent) {
  visibleCount.value = pageSize;
  setTimeout(() => event.target.complete(), 400);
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
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 0 18px 100px;
}

.skeleton-info {
  padding: 12px;
}

.empty {
  padding: 40px 18px;
  color: var(--night-bordeaux);
  text-align: center;
}
</style>
