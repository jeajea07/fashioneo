<!-- src/views/PublicProfilePage.vue — profil d'un autre vendeur (/sellers/:id) -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page">
        <div v-if="loading" class="center"><ion-spinner name="crescent" /></div>

        <div v-else-if="!seller" class="center">
          <p>Ce vendeur n'existe pas ou n'est plus disponible.</p>
          <button class="pf-btn ghost" @click="ionRouter.navigate('/home', 'back', 'replace')">Retour à l'accueil</button>
        </div>

        <template v-else>
          <button class="back" aria-label="Retour" @click="goBack">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <ProfileHeader :user="seller" />

          <div class="section-heading">
            <h2 class="fo-title">En vente</h2>
            <span class="count">{{ listings.length }} pièces</span>
          </div>

          <p v-if="listings.length === 0" class="empty">Aucune pièce en vente pour le moment.</p>
          <div v-else class="grid">
            <ClothesCard
              v-for="item in listings"
              :key="item.id"
              :clothes="item"
              :is-favorite="favorites.includes(item.id)"
              :is-mine="item.sellerId === currentUser.id"
              @favorite="toggleFavorite"
              @open="(id: string) => router.push('/clothes/' + id)"
            />
          </div>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonIcon, IonSpinner, onIonViewWillEnter, useIonRouter } from '@ionic/vue';
import { arrowBackOutline } from 'ionicons/icons';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import ClothesCard from '@/components/ClothesCard.vue';
import ProfileHeader from '@/components/ProfileHeader.vue';
import { useFavorites } from '@/composables/useFavorites';
import { currentUser } from '@/data/currentUser';
import type { ClothesWithStatus } from '@/services/profileService';
import { getClothingsBySeller } from '@/services/profileService';
import { getUserProfile } from '@/services/userService';
import type { User } from '@/types/user';
import '@/theme/forms.css';

const route = useRoute();
const router = useRouter();
const ionRouter = useIonRouter();
const { favorites, toggleFavorite } = useFavorites();

const seller = ref<User | null>(null);
const listings = ref<ClothesWithStatus[]>([]);
const loading = ref(true);

onIonViewWillEnter(async () => {
  const id = String(route.params.id);
  loading.value = true;
  try {
    const [profile, clothes] = await Promise.all([getUserProfile(id), getClothingsBySeller(id)]);
    seller.value = profile;
    // Seulement les pièces encore disponibles
    listings.value = clothes.filter((c) => !c.status || c.status === 'en_vente');
  } catch (error) {
    console.error(error);
    seller.value = null;
  } finally {
    loading.value = false;
  }
});

function goBack() {
  if (ionRouter.canGoBack()) ionRouter.back();
  else ionRouter.navigate('/home', 'back', 'replace');
}
</script>

<style scoped>
.center {
  display: grid;
  gap: 14px;
  place-items: center;
  padding: 120px 24px;
  text-align: center;
}

.back {
  position: absolute;
  z-index: 2;
  top: calc(14px + env(safe-area-inset-top, 0px));
  left: 16px;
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

.pf-page {
  position: relative;
}

.section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 8px 18px 12px;
}

.section-heading h2 {
  margin: 0;
  font-size: 1.1rem;
}

.count {
  color: rgba(69, 9, 32, 0.6);
  font-size: 0.8rem;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 0 18px;
}

.empty {
  padding: 20px 18px;
  color: rgba(69, 9, 32, 0.7);
  text-align: center;
}
</style>
