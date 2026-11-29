<!-- src/views/MyListingPage.vue — Mon annonce : voir, modifier, supprimer (/my-clothes/:id) -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page">
        <PageHeader
          :eyebrow="editing ? 'Ton annonce' : undefined"
          :title="editing ? 'Modifier l\'annonce' : 'Mon annonce'"
          fallback="/profile"
        />

        <div v-if="loading" class="center"><ion-spinner name="crescent" /></div>

        <div v-else-if="!listing" class="center">
          <p>{{ notFoundMessage }}</p>
          <button class="pf-btn ghost" @click="ionRouter.navigate('/profile', 'back', 'replace')">Retour au profil</button>
        </div>

        <!-- Mode édition -->
        <ListingForm
          v-else-if="editing"
          ref="form"
          :initial-fields="currentFields"
          :initial-photos="listing.imageUrls"
          submit-label="Enregistrer"
          :saving="saving"
          show-status
          show-cancel
          @submit="onSave"
          @cancel="editing = false"
        />

        <!-- Mode lecture -->
        <template v-else>
          <div class="owner-banner">
            ✦ Votre annonce
            <span class="fo-badge" :class="'status-' + status">{{ statusLabels[status] }}</span>
          </div>

          <div class="gallery" @scroll="onGalleryScroll">
            <img v-for="(url, i) in listing.imageUrls" :key="i" :src="url" :alt="listing.title" />
          </div>
          <div v-if="listing.imageUrls.length > 1" class="dots">
            <span v-for="(_, i) in listing.imageUrls" :key="i" class="dot" :class="{ active: i === currentPhoto }" />
          </div>

          <div class="pf-panel">
            <div class="title-row">
              <div>
                <h2>{{ listing.title }}</h2>
                <div class="tags">
                  <span class="fo-badge" :class="{ 'fo-badge--new': listing.condition === 'neuf' }">
                    {{ listing.condition === 'neuf' ? 'Neuf importé' : 'Occasion' }}
                  </span>
                  <span class="fo-badge fo-badge--new">{{ categories[listing.categoryId] ?? 'Autre' }}</span>
                </div>
              </div>
              <p class="price">{{ listing.price.toLocaleString('fr-FR') }} Ar</p>
            </div>

            <div class="specs">
              <div><small>Taille</small><b>{{ listing.size }}</b></div>
              <div><small>Couleur</small><b>{{ listing.color }}</b></div>
              <div><small>État</small><b>{{ listing.condition === 'neuf' ? 'Neuf' : 'Très bon' }}</b></div>
            </div>

            <h3>Description</h3>
            <p class="description">{{ listing.description }}</p>
            <p class="date">Publié le {{ publishedAt }}</p>

            <div class="stats">
              <div><b>{{ listing.views ?? 0 }}</b><small>Vues</small></div>
              <div><b>{{ listing.favoritesCount ?? 0 }}</b><small>Favoris</small></div>
              <div><b>{{ listing.messagesCount ?? 0 }}</b><small>Messages</small></div>
            </div>
          </div>

          <!-- Changement rapide du statut -->
          <div class="pf-panel">
            <h3>Statut</h3>
            <div class="pf-chips">
              <button
                v-for="(label, value) in statusLabels"
                :key="value"
                class="pf-chip"
                :class="{ active: status === value }"
                :disabled="saving"
                @click="setStatus(value)"
              >
                {{ label }}
              </button>
            </div>
          </div>

          <div class="pf-panel pf-stack">
            <button class="pf-btn" @click="editing = true">
              <ion-icon :icon="createOutline" /> Modifier
            </button>
            <button class="pf-btn danger" :disabled="saving" @click="onDelete">
              <ion-icon :icon="trashOutline" /> Supprimer l'annonce
            </button>
          </div>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage, IonContent, IonIcon, IonSpinner, alertController, onIonViewWillEnter, useIonRouter,
} from '@ionic/vue';
import { createOutline, trashOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';

import ListingForm from '@/components/ListingForm.vue';
import PageHeader from '@/components/PageHeader.vue';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { categories } from '@/data/categories';
import { deleteListing, getListing, updateListing } from '@/services/sellService';
import type { Listing, ListingFields, ListingStatus } from '@/types/listing';
import { statusLabels } from '@/types/listing';
import { sellErrorMessage } from '@/utils/sellErrors';
import '@/theme/forms.css';

const route = useRoute();
const ionRouter = useIonRouter();
const { firebaseUser } = useAuth();
const { showToast } = useToast();

const listing = ref<Listing | null>(null);
const loading = ref(true);
const editing = ref(false);
const saving = ref(false);
const notFoundMessage = ref('');
const currentPhoto = ref(0);
const form = ref<InstanceType<typeof ListingForm> | null>(null);

const status = computed<ListingStatus>(() => listing.value?.status ?? 'en_vente');

const currentFields = computed<ListingFields | undefined>(() => {
  const l = listing.value;
  if (!l) return undefined;
  return {
    title: l.title, description: l.description, categoryId: l.categoryId, size: l.size,
    color: l.color, condition: l.condition, price: l.price, status: status.value,
  };
});

const publishedAt = computed(() =>
  listing.value?.createdAt?.toDate
    ? listing.value.createdAt.toDate().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : "aujourd'hui"
);

onIonViewWillEnter(async () => {
  loading.value = true;
  editing.value = route.query.edit === '1';
  currentPhoto.value = 0;
  try {
    const found = await getListing(String(route.params.id));
    if (!found) {
      notFoundMessage.value = "Cette annonce n'existe plus.";
      listing.value = null;
    } else if (found.sellerId !== firebaseUser.value?.uid) {
      notFoundMessage.value = "Cette annonce appartient à un autre vendeur.";
      listing.value = null;
    } else {
      listing.value = found;
    }
  } catch (error) {
    console.error(error);
    notFoundMessage.value = 'Impossible de charger l\'annonce. Vérifie ta connexion.';
    listing.value = null;
  } finally {
    loading.value = false;
  }
});

function onGalleryScroll(event: Event) {
  const el = event.target as HTMLElement;
  currentPhoto.value = Math.round(el.scrollLeft / el.clientWidth);
}

async function onSave(fields: ListingFields, photos: string[]) {
  if (!listing.value) return;
  saving.value = true;
  try {
    listing.value = await updateListing(listing.value, fields, photos);
    editing.value = false;
    showToast('Annonce mise à jour ✓');
  } catch (error) {
    console.error(error);
    form.value?.setError(sellErrorMessage(error));
  } finally {
    saving.value = false;
  }
}

async function setStatus(newStatus: ListingStatus) {
  if (!listing.value || newStatus === status.value || !currentFields.value) return;
  saving.value = true;
  try {
    listing.value = await updateListing(
      listing.value,
      { ...currentFields.value, status: newStatus },
      listing.value.imageUrls
    );
    showToast(`Statut : ${statusLabels[newStatus]}`);
  } catch (error) {
    showToast(sellErrorMessage(error));
  } finally {
    saving.value = false;
  }
}

async function onDelete() {
  const alert = await alertController.create({
    header: 'Supprimer cette annonce ?',
    message: 'Elle sera retirée de ton profil et du catalogue. Cette action est définitive.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Supprimer',
        role: 'destructive',
        handler: async () => {
          if (!listing.value) return;
          try {
            await deleteListing(listing.value);
            showToast('Annonce supprimée');
            ionRouter.navigate('/profile', 'back', 'replace');
          } catch (error) {
            showToast(sellErrorMessage(error));
          }
        },
      },
    ],
  });
  await alert.present();
}
</script>

<style scoped>
.center {
  display: grid;
  gap: 14px;
  place-items: center;
  padding: 80px 24px;
  text-align: center;
}

.owner-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 14px 18px 0;
  padding: 12px 16px;
  border-radius: 14px;
  background: var(--night-bordeaux);
  color: white;
  font-size: 0.85rem;
  font-weight: 700;
}

.status-en_vente { background: var(--cotton-candy); }
.status-reserve { background: #ffe2a8; }
.status-vendu { background: #e1f6ed; color: #228b66; }

.gallery {
  display: flex;
  overflow-x: auto;
  margin: 14px 18px 0;
  border-radius: 20px;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.gallery img {
  flex: 0 0 100%;
  height: 360px;
  object-fit: cover;
  scroll-snap-align: start;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(165, 56, 96, 0.25);
}

.dot.active {
  width: 18px;
  border-radius: 999px;
  background: var(--berry-crush);
}

.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

h2 {
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 1.25rem;
  font-weight: 800;
}

.tags {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.price {
  margin: 0;
  color: var(--berry-crush);
  font-size: 1.2rem;
  font-weight: 800;
  white-space: nowrap;
}

.specs,
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin: 16px 0;
}

.specs div,
.stats div {
  padding: 10px 6px;
  border-radius: 12px;
  background: #fff6f4;
  text-align: center;
}

.specs small,
.stats small {
  display: block;
  color: rgba(69, 9, 32, 0.55);
  font-size: 0.7rem;
}

.specs b {
  color: var(--night-bordeaux);
  font-size: 0.9rem;
}

.stats b {
  display: block;
  color: var(--berry-crush);
  font-size: 1.1rem;
}

.description {
  margin: 0;
  color: rgba(69, 9, 32, 0.8);
  font-size: 0.9rem;
  line-height: 1.6;
  white-space: pre-line;
}

.date {
  margin: 10px 0 0;
  color: rgba(69, 9, 32, 0.5);
  font-size: 0.75rem;
}

.pf-chip:disabled {
  opacity: 0.6;
}
</style>
