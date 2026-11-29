<!-- src/views/ClotheDetailPage.vue -->
<template>
  <ion-page>
    <ion-content>
      <div class="detail">
        <HomeHeader
          logo-src="/logo.png"
          show-back
          @back="goBack"
          @notifications="showToast('Les notifications arrivent bientôt.')"
        />

        <p v-if="!clothes && loading" class="empty">Chargement…</p>
        <p v-else-if="!clothes" class="empty">Cette annonce n'existe plus.</p>

        <template v-else>
          <!-- Galerie de photos : on fait glisser avec le doigt -->
          <div class="gallery-wrap">
            <div class="gallery" @scroll="onGalleryScroll">
              <img
                v-for="(url, index) in photos"
                :key="index"
                :src="url"
                :alt="clothes.title"
              />
            </div>

            <!-- Cœur (seulement sur l'annonce d'un autre vendeur) -->
            <button v-if="!isMine" class="heart" aria-label="Favori" @click="toggleFavorite(clothes.id)">
              <ion-icon :icon="isFavorite ? heart : heartOutline" />
            </button>

            <!-- Petits points : quelle photo est affichée -->
            <div v-if="photos.length > 1" class="dots">
              <span
                v-for="(url, index) in photos"
                :key="index"
                class="dot"
                :class="{ 'dot--active': index === currentPhoto }"
              ></span>
            </div>
          </div>

          <!-- ============ VERSION : ANNONCE D'UN AUTRE VENDEUR ============ -->
          <div class="content">
            <div class="title-row">
              <h1 class="title">{{ clothes.title }}</h1>
              <p class="price">{{ clothes.price.toLocaleString('fr-FR') }} Ar</p>
            </div>

            <div class="tags">
              <span class="fo-badge" :class="{ 'fo-badge--new': clothes.condition === 'neuf' }">
                {{ conditionLabel }}
              </span>
              <span class="fo-badge">{{ categoryLabel }}</span>
            </div>

            <div class="infos">
              <div class="info"><small>Taille</small><strong>{{ clothes.size }}</strong></div>
              <div class="info"><small>Couleur</small><strong>{{ clothes.color }}</strong></div>
              <div class="info"><small>État</small><strong>{{ conditionLabel }}</strong></div>
            </div>

            <h2 class="section-title">Description</h2>
            <p class="description">{{ clothes.description || 'Pas de description.' }}</p>
            <p class="date">Publié le {{ publishedDate }}</p>

            <!-- Carte du vendeur -->
            <div class="seller">
              <div class="seller-avatar">
                <img v-if="seller.imageUrl" :src="seller.imageUrl" :alt="seller.name" />
                <template v-else>{{ seller.name.charAt(0) }}</template>
              </div>
              <div class="seller-info">
                <strong>{{ seller.name }}</strong>
                <small>{{ seller.handle }}<template v-if="seller.city"> · {{ seller.city }}</template></small>
              </div>
              <button class="seller-btn" @click="router.push('/sellers/' + clothes.sellerId)">
                Voir le profil
              </button>
            </div>

            <p v-if="clothes.status && clothes.status !== 'en_vente'" class="unavailable">
              Cette pièce est {{ clothes.status === 'vendu' ? 'déjà vendue' : 'réservée' }}.
            </p>
            <ion-button expand="block" color="primary" :disabled="clothes.status === 'vendu'" @click="buy">
              Acheter
            </ion-button>
            <ion-button expand="block" color="secondary" @click="makeOffer">
              Faire une offre
            </ion-button>
            <ion-button expand="block" fill="outline" color="primary" @click="contactSeller">
              Contacter le vendeur
            </ion-button>
            <!-- Pas encore de logique : juste un message -->
            <ion-button
              expand="block"
              fill="outline"
              color="primary"
              @click="showToast('L\'essayage virtuel arrive bientôt.')"
            >
              ✦ Essayer virtuellement
            </ion-button>

            <button class="report" @click="showToast('Annonce signalée. Merci !')">
              Signaler l'annonce
            </button>
          </div>

        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonPage, IonContent, IonIcon, IonButton, alertController } from '@ionic/vue';
import { heart, heartOutline } from 'ionicons/icons';
import HomeHeader from '@/components/HomeHeader.vue';
import { currentUser } from '@/data/currentUser';
import { categories } from '@/data/categories';
import { useToast } from '@/composables/useToast';
import { useFavorites } from '@/composables/useFavorites';
import { useCatalog } from '@/composables/useCatalog';
import { userInfo } from '@/composables/useUsers';
import { bumpCounter } from '@/services/clothingService';
import { sendOfferNotification } from '@/services/notificationService';

const route = useRoute();
const router = useRouter();
const { showToast } = useToast();
const { favorites, toggleFavorite } = useFavorites();
const { findById, loading } = useCatalog();

// L'annonce demandée : l'id est dans l'adresse (/clothes/3)
const id = route.params.id as string;
const clothes = computed(() => findById(id));

const isMine = computed(() => clothes.value?.sellerId === currentUser.id);
const isFavorite = computed(() => favorites.value.includes(id));

// Infos du vendeur (son profil Firestore)
const seller = computed(() => userInfo(clothes.value?.sellerId ?? '', 'Vendeur'));

const conditionLabel = computed(() =>
  clothes.value?.condition === 'neuf' ? 'Neuf importé' : 'Occasion'
);
const categoryLabel = computed(() => categories[clothes.value?.categoryId ?? 0]);
const publishedDate = computed(() =>
  clothes.value?.createdAt?.toDate
    ? clothes.value.createdAt.toDate().toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : ''
);

const photos = computed(() => clothes.value?.imageUrls ?? []);

// Dès que l'annonce est connue :
// - si c'est la mienne, on ouvre la page de gestion (modifier, statut, supprimer)
// - sinon on compte une vue (une seule fois)
let viewCounted = false;
watch(
  clothes,
  (item) => {
    if (!item) return;
    if (item.sellerId === currentUser.id) {
      router.replace('/my-clothes/' + id);
    } else if (!viewCounted) {
      viewCounted = true;
      bumpCounter(id, 'views', 1).catch(() => {});
    }
  },
  { immediate: true }
);

// ---------- Galerie ----------
const currentPhoto = ref(0);

function onGalleryScroll(event: Event) {
  const gallery = event.target as HTMLElement;
  currentPhoto.value = Math.round(gallery.scrollLeft / gallery.clientWidth);
}

// ---------- Actions ----------
function goBack() {
  router.back();
}

// Ouvre le formulaire de livraison
function buy() {
  router.push('/checkout/' + id);
}

// Ouvre le chat sans offre
function contactSeller() {
  router.push('/chat/' + id + '/' + currentUser.id);
}

// Demande un prix, envoie la notification au vendeur, puis ouvre le chat avec l'offre
async function makeOffer() {
  if (!clothes.value) return;

  const alert = await alertController.create({
    header: 'Faire une offre',
    message: 'Prix demandé : ' + clothes.value.price.toLocaleString('fr-FR') + ' Ar',
    inputs: [{ name: 'amount', type: 'number', placeholder: 'Ton prix en Ar' }],
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Envoyer',
        handler: (data) => {
          const amount = Number(data.amount);
          if (!amount || amount <= 0) {
            showToast('Entre un prix valide.');
            return false; // garde la fenêtre ouverte
          }

          // Pas de "await" : sans réseau, Firestore garde l'envoi en attente
          // et le fait dès que la connexion revient (app ouverte)
          sendOfferNotification({
            sellerId: clothes.value!.sellerId,
            buyerId: currentUser.id,
            buyerName: currentUser.firstName,
            clothingId: id,
            clothingTitle: clothes.value!.title,
            amount,
          }).catch(() => showToast('Notification non envoyée au vendeur.'));

          router.push({
            path: '/chat/' + id + '/' + currentUser.id,
            query: { offer: String(amount) },
          });
        },
      },
    ],
  });
  await alert.present();
}
</script>

<style scoped>
.detail {
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  background: var(--surface);
}

.empty {
  padding: 40px 18px;
  text-align: center;
}

/* Galerie */
.gallery-wrap {
  position: relative;
}

.gallery {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;   /* chaque photo s'arrête bien au centre */
  scrollbar-width: none;
}

.gallery::-webkit-scrollbar {
  display: none;
}

.gallery img {
  flex: 0 0 100%;
  width: 100%;
  height: 350px;
  object-fit: cover;
  scroll-snap-align: center;
}

.heart {
  position: absolute;
  top: 14px;
  right: 14px;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 50%;
  background: var(--surface);
  color: var(--berry-crush);
  font-size: 1.2rem;
}

.dots {
  position: absolute;
  bottom: 12px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  gap: 6px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.55);
}

.dot--active {
  width: 20px;
  background: white;
}

/* Contenu */
.content {
  padding: 18px 18px 110px;       /* le bas laisse la place à la barre de navigation */
}

.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.title {
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 1.3rem;
  font-weight: 800;
}

.price {
  margin: 0;
  color: var(--berry-crush);
  font-size: 1.2rem;
  font-weight: 800;
  white-space: nowrap;
}

.tags {
  display: flex;
  gap: 8px;
  margin: 10px 0 18px;
}

.infos {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 8px;
}

.info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: 14px;
  background: rgba(255, 165, 171, 0.15);
  color: var(--night-bordeaux);
}

.info small {
  font-size: 0.68rem;
  opacity: 0.7;
}

.info strong {
  font-size: 0.85rem;
  text-transform: capitalize;
}

.section-title {
  margin: 20px 0 8px;
  color: var(--night-bordeaux);
  font-size: 1rem;
  font-weight: 700;
}

.description {
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 0.85rem;
  line-height: 1.5;
}

.date {
  margin: 10px 0 16px;
  color: var(--night-bordeaux);
  font-size: 0.78rem;
  opacity: 0.6;
}

/* Carte vendeur */
.seller {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px;
  border: 1px solid rgba(165, 56, 96, 0.25);
  border-radius: 16px;
  background: var(--surface);
}

.seller-avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--cotton-candy), var(--berry-crush));
  overflow: hidden;
  color: white;
  font-weight: 700;
}

.seller-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.unavailable {
  margin: 0 0 10px;
  padding: 10px 14px;
  border-radius: 12px;
  background: #fff0ef;
  color: var(--berry-crush);
  font-size: 0.85rem;
  font-weight: 600;
  text-align: center;
}

.seller-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  color: var(--night-bordeaux);
}

.seller-info small {
  font-size: 0.72rem;
  opacity: 0.7;
}

.seller-btn {
  padding: 8px 12px;
  border: 0;
  border-radius: 999px;
  background: var(--soft-apricot);
  color: var(--berry-crush);
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 700;
}

.report {
  display: block;
  margin: 12px auto 0;
  border: 0;
  background: none;
  color: var(--berry-crush);
  font-family: inherit;
  font-size: 0.8rem;
  font-weight: 600;
}

/* Formulaire */
.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 16px 0;
}

.form-label {
  margin: 14px 0 8px;
  color: var(--night-bordeaux);
  font-size: 0.85rem;
  font-weight: 700;
}

.chips-box {
  margin: 0 -18px 16px;           /* les chips ont déjà leur propre marge de 18px */
}
</style>
