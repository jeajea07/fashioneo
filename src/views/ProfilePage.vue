<!-- src/views/ProfilePage.vue — Mon profil -->
<template>
  <ion-page>
    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="onRefresh">
        <ion-refresher-content />
      </ion-refresher>

      <div class="profile">
        <!-- Profil pas encore chargé (ou erreur Firestore) -->
        <div v-if="!profile" class="loading">
          <ion-spinner v-if="!loadError" name="crescent" />
          <template v-else>
            <p>Impossible de charger ton profil.</p>
            <button class="fo-btn" @click="reload">Réessayer</button>
          </template>
        </div>

        <template v-else>
          <ProfileHeader :user="profile">
            <template #actions>
              <div class="cover-actions">
                <MessagesButton />
                <NotificationBell />
                <button class="settings-btn" aria-label="Paramètres" @click="router.push('/settings')">
                  <ion-icon :icon="settingsOutline" />
                </button>
              </div>
            </template>
            <div class="head-actions">
              <button class="fo-btn" @click="router.push('/profile/edit')">Modifier le profil</button>
              <button class="fo-btn ghost" @click="router.push('/deliveries')">
                <ion-icon :icon="cubeOutline" /> Mes livraisons
              </button>
            </div>
          </ProfileHeader>

          <!-- Statistiques -->
          <div class="stats">
            <div class="stat"><b>{{ listings.length }}</b><small>Annonces</small></div>
            <div class="stat"><b>{{ soldCount }}</b><small>Vendus</small></div>
            <div class="stat"><b>{{ favorites.length }}</b><small>Favoris</small></div>
            <div class="stat"><b>{{ profile.reviewCount > 0 ? profile.rating.toFixed(1) : '–' }}</b><small>Note</small></div>
          </div>

          <!-- Onglets -->
          <div class="tabs">
            <button :class="{ active: tab === 'listings' }" @click="tab = 'listings'">Mes annonces</button>
            <button :class="{ active: tab === 'favorites' }" @click="tab = 'favorites'">Favoris</button>
            <button :class="{ active: tab === 'reviews' }" @click="tab = 'reviews'">Avis</button>
          </div>

          <!-- Mes annonces -->
          <section v-if="tab === 'listings'">
            <div v-if="listingsLoading" class="grid">
              <ion-skeleton-text v-for="n in 2" :key="n" animated class="skeleton" />
            </div>
            <div v-else-if="listings.length === 0" class="empty">
              <p>Tu n'as encore rien mis en vente.</p>
              <button class="fo-btn" @click="goSell">Vendre ma première pièce</button>
            </div>
            <div v-else class="grid">
              <div v-for="item in listings" :key="item.id" class="listing">
                <ClothesCard
                  :clothes="item"
                  :is-favorite="favorites.includes(item.id)"
                  :is-mine="true"
                  @favorite="toggleFavorite"
                  @open="openMine"
                />
                <span v-if="item.status === 'vendu'" class="fo-badge status sold">Vendu</span>
                <span v-else-if="item.status === 'reserve'" class="fo-badge status">Réservé</span>
                <div class="card-actions">
                  <button @click="router.push('/my-clothes/' + item.id + '?edit=1')">Modifier</button>
                  <button @click="onDelete(item)">Supprimer</button>
                </div>
              </div>
            </div>
          </section>

          <!-- Favoris -->
          <section v-else-if="tab === 'favorites'">
            <p v-if="favoriteClothes.length === 0" class="empty">
              Touche le cœur d'une pièce pour la retrouver ici.
            </p>
            <div v-else class="grid">
              <ClothesCard
                v-for="item in favoriteClothes"
                :key="item.id"
                :clothes="item"
                :is-favorite="true"
                :is-mine="item.sellerId === profile.id"
                @favorite="toggleFavorite"
                @open="(id: string) => (item.sellerId === profile?.id ? openMine(id) : openDetail(id))"
              />
            </div>
          </section>

          <!-- Avis -->
          <section v-else class="empty">
            <p>Aucun avis pour l'instant.</p>
            <small>Les acheteurs pourront te noter après une vente.</small>
          </section>

          <!-- Préférences de style -->
          <section class="prefs">
            <h3>Mes préférences de style</h3>
            <div v-if="hasPreferences" class="tag-list">
              <span v-for="color in profile.preferredColor" :key="'c' + color" class="tag">
                <i class="dot" :style="{ background: styleColors[color] }" />{{ color }}
              </span>
              <span v-for="size in profile.preferredSizes" :key="'s' + size" class="tag">Taille {{ size }}</span>
              <span v-for="id in profile.preferredCategories" :key="'k' + id" class="tag">{{ categories[id] }}</span>
            </div>
            <p v-else class="muted">Aucune préférence pour l'instant.</p>
            <button class="text-link" @click="router.push('/profile/edit#preferences')">
              Modifier mes préférences
            </button>
          </section>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import type { RefresherCustomEvent } from '@ionic/vue';
import {
  alertController, IonPage, IonContent, IonIcon, IonRefresher, IonRefresherContent, IonSkeletonText, IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import { cubeOutline, settingsOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import ClothesCard from '@/components/ClothesCard.vue';
import MessagesButton from '@/components/MessagesButton.vue';
import NotificationBell from '@/components/NotificationBell.vue';
import ProfileHeader from '@/components/ProfileHeader.vue';
import { useAuth } from '@/composables/useAuth';
import { useCatalog } from '@/composables/useCatalog';
import { useFavorites } from '@/composables/useFavorites';
import { useToast } from '@/composables/useToast';
import { categories } from '@/data/categories';
import { styleColors } from '@/data/profileOptions';
import type { ClothesWithStatus } from '@/services/profileService';
import { getClothingsBySeller } from '@/services/profileService';
import { deleteListing } from '@/services/sellService';
import { sellErrorMessage } from '@/utils/sellErrors';

const router = useRouter();
const { profile, firebaseUser, reloadProfile } = useAuth();
const { favorites, toggleFavorite } = useFavorites();
const { showToast } = useToast();

const tab = ref<'listings' | 'favorites' | 'reviews'>('listings');
const listings = ref<ClothesWithStatus[]>([]);
const listingsLoading = ref(true);
const loadError = ref(false);

const soldCount = computed(() => listings.value.filter((c) => c.status === 'vendu').length);

// Favoris : on cherche les pièces dans le catalogue (Firestore)
const { items: catalog } = useCatalog();
const favoriteClothes = computed(() => {
  const all = catalog.value;
  return favorites.value
    .map((id) => all.find((c) => c.id === id))
    .filter((c): c is ClothesWithStatus => c !== undefined);
});

const hasPreferences = computed(
  () =>
    !!profile.value &&
    (profile.value.preferredColor.length > 0 ||
      profile.value.preferredSizes.length > 0 ||
      profile.value.preferredCategories.length > 0)
);

async function loadListings() {
  const uid = firebaseUser.value?.uid;
  if (!uid) return;
  listingsLoading.value = true;
  try {
    listings.value = await getClothingsBySeller(uid);
  } catch (error) {
    console.error(error);
    showToast('Impossible de charger tes annonces.');
  } finally {
    listingsLoading.value = false;
  }
}

async function reload() {
  loadError.value = false;
  await reloadProfile();
  loadError.value = !profile.value;
  await loadListings();
}

// À chaque retour sur la page (après une modification, une vente...)
onIonViewWillEnter(reload);

async function onRefresh(event: RefresherCustomEvent) {
  await reload();
  event.target.complete();
}

function openDetail(id: string) {
  router.push('/clothes/' + id);
}

// Mes annonces s'ouvrent dans la page de gestion (modifier, statut, supprimer)
function openMine(id: string) {
  router.push('/my-clothes/' + id);
}

async function onDelete(item: ClothesWithStatus) {
  const alert = await alertController.create({
    header: 'Supprimer cette annonce ?',
    message: 'Elle sera retirée de ton profil et du catalogue.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Supprimer',
        role: 'destructive',
        handler: async () => {
          try {
            await deleteListing(item);
            listings.value = listings.value.filter((c) => c.id !== item.id);
            showToast('Annonce supprimée');
          } catch (error) {
            showToast(sellErrorMessage(error));
          }
        },
      },
    ],
  });
  await alert.present();
}

function goSell() {
  if (router.resolve('/sell').matched.length) router.replace('/sell');
  else showToast('Bientôt disponible.');
}
</script>

<style scoped>
.profile {
  position: relative;
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  padding-bottom: 110px; /* place pour la barre de navigation */
  background: var(--surface);
}

.loading {
  display: grid;
  gap: 12px;
  place-items: center;
  padding: 120px 24px;
  text-align: center;
}

.cover-actions {
  display: flex;
  gap: 8px;
}

.settings-btn {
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

.head-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 14px;
}

.fo-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 42px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: var(--berry-crush);
  color: white;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 700;
}

.fo-btn.ghost {
  border: 1px solid rgba(165, 56, 96, 0.3);
  background: transparent;
  color: var(--berry-crush);
}

.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  padding: 0 18px;
}

.stat {
  padding: 12px 4px;
  border-radius: 14px;
  background: white;
  box-shadow: 0 6px 18px rgba(69, 9, 32, 0.08);
  text-align: center;
}

.stat b {
  display: block;
  color: var(--berry-crush);
  font-size: 1.15rem;
}

.stat small {
  color: rgba(69, 9, 32, 0.6);
  font-size: 0.68rem;
}

.tabs {
  display: flex;
  gap: 4px;
  margin: 18px 18px 14px;
  border-bottom: 1px solid rgba(165, 56, 96, 0.15);
}

.tabs button {
  flex: 1;
  padding: 12px 4px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: rgba(69, 9, 32, 0.55);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
}

.tabs button.active {
  border-color: var(--berry-crush);
  color: var(--berry-crush);
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 0 18px;
}

.skeleton {
  height: 240px;
  margin: 0;
  border-radius: 18px;
}

.listing {
  position: relative;
}

.status {
  position: absolute;
  top: 40px;
  left: 8px;
}

.card-actions {
  display: flex;
  gap: 6px;
  margin-top: 6px;
}

.card-actions button {
  flex: 1;
  padding: 8px 4px;
  border: 0;
  border-radius: 10px;
  background: #fff0ef;
  color: var(--berry-crush);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 700;
}

.status.sold {
  background: #e1f6ed;
  color: #228b66;
}

.empty {
  display: grid;
  gap: 10px;
  justify-items: center;
  padding: 28px 18px;
  color: rgba(69, 9, 32, 0.7);
  text-align: center;
}

.empty p {
  margin: 0;
}

.prefs {
  margin: 24px 18px 0;
}

.prefs h3 {
  margin: 0 0 10px;
  color: var(--night-bordeaux);
  font-size: 1rem;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 30px;
  background: #fff0ef;
  color: var(--berry-crush);
  font-size: 0.78rem;
}

.dot {
  width: 10px;
  height: 10px;
  border: 1px solid rgba(69, 9, 32, 0.2);
  border-radius: 50%;
}

.muted {
  margin: 0;
  color: rgba(69, 9, 32, 0.6);
  font-size: 0.85rem;
}

.text-link {
  margin-top: 10px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--link-color);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
}
</style>
