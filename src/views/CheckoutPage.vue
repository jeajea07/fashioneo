<!-- src/views/CheckoutPage.vue -->
<template>
  <ion-page>
    <ion-content>
      <div class="checkout">
        <HomeHeader
          logo-src="/logo.png"
          show-back
          @back="router.back()"
          @notifications="showToast('Les notifications arrivent bientôt.')"
        />

        <p v-if="!clothes" class="empty">Cette annonce n'existe plus.</p>

        <div v-else class="content">
          <h1 class="fo-title">Finaliser l'achat</h1>

          <!-- Récapitulatif de l'article -->
          <div class="recap">
            <img :src="clothes.imageUrls[0]" :alt="clothes.title" />
            <div>
              <strong>{{ clothes.title }}</strong>
              <p>{{ clothes.price.toLocaleString('fr-FR') }} Ar</p>
            </div>
          </div>

          <h2 class="section-title">Informations de livraison</h2>
          <div class="form">
            <ion-input v-model="form.fullName" class="fo-field" label="Nom complet" label-placement="floating" fill="outline" />
            <ion-input v-model="form.phone" class="fo-field" type="tel" label="Téléphone" label-placement="floating" fill="outline" />
            <ion-input v-model="form.city" class="fo-field" label="Ville" label-placement="floating" fill="outline" />
            <ion-input v-model="form.address" class="fo-field" label="Adresse (quartier, repère)" label-placement="floating" fill="outline" />
            <ion-textarea
              v-model="form.note"
              class="fo-field"
              label="Note pour le livreur (facultatif)"
              label-placement="floating"
              fill="outline"
              :rows="2"
            />
          </div>

          <p class="hint">
            Le vendeur calculera les frais de livraison selon ton adresse et t'enverra le total à payer
            par message. Vous choisirez ensemble le moyen de paiement (Mvola, Orange Money ou à la livraison).
          </p>

          <ion-button expand="block" color="primary" :disabled="sending" @click="confirmOrder">
            Envoyer ma commande
          </ion-button>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonPage, IonContent, IonInput, IonTextarea, IonButton } from '@ionic/vue';
import HomeHeader from '@/components/HomeHeader.vue';
import { currentUser } from '@/data/currentUser';
import { useAuth } from '@/composables/useAuth';
import { useCatalog } from '@/composables/useCatalog';
import { sendChatMessage } from '@/services/chatService';
import { createDelivery, hasPendingOrder } from '@/services/deliveryService';
import { sendNotification } from '@/services/notificationService';
import { useToast } from '@/composables/useToast';

const route = useRoute();
const router = useRouter();
const { showToast } = useToast();
const { profile } = useAuth();
const { findById } = useCatalog();

const id = route.params.id as string;
const clothes = computed(() => findById(id));

// Pré-rempli avec le profil de l'acheteur
const form = reactive({
  fullName: profile.value
    ? `${profile.value.firstName} ${profile.value.lastName}`.trim()
    : currentUser.firstName,
  phone: profile.value?.phone ?? '',
  city: profile.value?.city ?? '',
  address: '',
  note: '',
});

const sending = ref(false);

async function confirmOrder() {
  if (!clothes.value) return;

  if (!form.fullName.trim() || !form.phone.trim() || !form.city.trim() || !form.address.trim()) {
    showToast('Remplis ton nom, téléphone, ville et adresse.');
    return;
  }
  if (clothes.value.status === 'vendu') {
    showToast('Cette pièce est déjà vendue.');
    return;
  }

  sending.value = true;
  const item = clothes.value;

  try {
    // Évite de commander deux fois la même pièce
    if (await hasPendingOrder(id, currentUser.id)) {
      showToast('Tu as déjà commandé cette pièce.');
      return;
    }

    // 1. On crée la ligne de livraison (frais à définir par le vendeur, pas encore payé)
    await createDelivery({
      clothingId: id,
      sellerId: item.sellerId,
      buyerId: currentUser.id,
      buyerName: form.fullName.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      address: form.address.trim(),
      note: form.note.trim(),
      productTitle: item.title,
      productPrice: item.price,
      deliveryFee: null,
      paymentReference: '',
      deliveryStatus: 'en_cours',
    });

    // 2. Premier message dans le chat avec le vendeur
    await sendChatMessage({
      clothingId: id,
      sellerId: item.sellerId,
      buyerId: currentUser.id,
      senderId: currentUser.id,
      text: `Bonjour, je viens de commander « ${item.title} ». Peux-tu m'envoyer le total avec les frais de livraison ?`,
    });

    // 3. Push au vendeur (sans "await" : si pas de réseau, Firestore garde l'envoi en attente)
    sendNotification({
      userId: item.sellerId,
      type: 'order',
      message: `${form.fullName.trim()} a commandé « ${item.title} »`,
      clothingId: id,
      buyerId: currentUser.id,
    }).catch(() => {});

    showToast('Commande envoyée au vendeur !');

    // On ouvre le chat pour attendre le total
    router.replace('/chat/' + id + '/' + currentUser.id);
  } catch (error) {
    console.error(error);
    showToast('Commande non envoyée. Vérifie ta connexion.');
  } finally {
    sending.value = false;
  }
}
</script>

<style scoped>
.checkout {
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  background: var(--surface);
}

.empty {
  padding: 40px 18px;
  text-align: center;
}

.content {
  padding: 18px 18px 110px;
}

.content h1 {
  margin: 0 0 16px;
  font-size: 1.4rem;
}

.recap {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 16px;
  background: var(--soft-apricot);
  color: var(--night-bordeaux);
}

.recap img {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  object-fit: cover;
}

.recap p {
  margin: 4px 0 0;
  color: var(--berry-crush);
  font-weight: 700;
}

.section-title {
  margin: 22px 0 10px;
  color: var(--night-bordeaux);
  font-size: 1rem;
  font-weight: 700;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.hint {
  margin: 16px 0;
  color: var(--night-bordeaux);
  font-size: 0.78rem;
  line-height: 1.4;
  opacity: 0.75;
}
</style>
