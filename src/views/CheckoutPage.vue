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
            <div class="recap-info">
              <strong>{{ clothes.title }}</strong>
              <small>Taille {{ clothes.size }} · {{ clothes.condition === 'neuf' ? 'Neuf importé' : 'Occasion' }}</small>
            </div>
            <p class="recap-price">{{ clothes.price.toLocaleString('fr-FR') }} Ar</p>
          </div>

          <form novalidate @submit.prevent="confirmOrder">
            <!-- Coordonnées -->
            <section class="block">
              <h2 class="block-title"><ion-icon :icon="personOutline" /> Tes coordonnées</h2>

              <label class="field" :class="{ invalid: errors.fullName }">
                <span class="field-label">Nom complet <em>obligatoire</em></span>
                <span class="field-box">
                  <ion-icon :icon="personOutline" />
                  <input v-model="form.fullName" autocomplete="name" placeholder="Ex. Hery Rakoto" @input="errors.fullName = ''" />
                </span>
                <span v-if="errors.fullName" class="field-error">{{ errors.fullName }}</span>
              </label>

              <label class="field" :class="{ invalid: errors.phone }">
                <span class="field-label">Téléphone <em>obligatoire</em></span>
                <span class="field-box">
                  <ion-icon :icon="callOutline" />
                  <input v-model="form.phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="Ex. 034 12 345 67" @input="errors.phone = ''" />
                </span>
                <span v-if="errors.phone" class="field-error">{{ errors.phone }}</span>
                <span v-else class="field-help">Le vendeur t'appellera pour la livraison.</span>
              </label>
            </section>

            <!-- Adresse -->
            <section class="block">
              <h2 class="block-title"><ion-icon :icon="locationOutline" /> Adresse de livraison</h2>

              <label class="field" :class="{ invalid: errors.city }">
                <span class="field-label">Ville <em>obligatoire</em></span>
                <span class="field-box">
                  <ion-icon :icon="businessOutline" />
                  <input v-model="form.city" autocomplete="address-level2" placeholder="Ex. Antananarivo" @input="errors.city = ''" />
                </span>
                <span v-if="errors.city" class="field-error">{{ errors.city }}</span>
              </label>

              <label class="field" :class="{ invalid: errors.address }">
                <span class="field-label">Adresse <em>obligatoire</em></span>
                <span class="field-box">
                  <ion-icon :icon="homeOutline" />
                  <input id="checkout-address" v-model="form.address" autocomplete="street-address" placeholder="Quartier, rue, point de repère" @input="errors.address = ''" />
                </span>
                <span v-if="errors.address" class="field-error">{{ errors.address }}</span>
                <span v-else class="field-help">Ex. Analakely, près du marché, portail bleu.</span>
              </label>

              <label class="field">
                <span class="field-label">Note pour le livreur <em class="optional">facultatif</em></span>
                <span class="field-box multiline">
                  <ion-icon :icon="chatboxEllipsesOutline" />
                  <textarea v-model="form.note" rows="2" maxlength="200" placeholder="Horaires, étage, instructions..." />
                </span>
              </label>
            </section>

            <!-- Total -->
            <section class="block total-block">
              <div class="total-row"><span>Article</span><strong>{{ clothes.price.toLocaleString('fr-FR') }} Ar</strong></div>
              <div class="total-row"><span>Livraison</span><span class="muted">fixée par le vendeur</span></div>
              <p class="hint">
                Le vendeur calcule les frais selon ton adresse et t'envoie le total par message.
                Vous choisissez ensemble le paiement : Mvola, Orange Money ou à la livraison.
              </p>
            </section>

            <button type="submit" class="submit" :disabled="sending">
              <ion-spinner v-if="sending" name="crescent" />
              <span v-else>Envoyer ma commande</span>
            </button>
          </form>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonPage, IonContent, IonIcon, IonSpinner } from '@ionic/vue';
import {
  businessOutline, callOutline, chatboxEllipsesOutline, homeOutline, locationOutline, personOutline,
} from 'ionicons/icons';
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

// Erreur affichée sous chaque champ ('' = pas d'erreur)
const errors = reactive({ fullName: '', phone: '', city: '', address: '' });

function validate(): boolean {
  errors.fullName = form.fullName.trim().length < 2 ? 'Entre ton nom complet.' : '';
  const phone = form.phone.replace(/[\s.-]/g, '');
  errors.phone = !phone
    ? 'Entre ton numéro de téléphone.'
    : !/^\+?[0-9]{9,15}$/.test(phone)
      ? 'Numéro invalide (ex. 034 12 345 67).'
      : '';
  errors.city = form.city.trim() ? '' : 'Entre ta ville.';
  errors.address = form.address.trim().length < 5 ? 'Précise ton adresse (quartier, repère).' : '';
  return !errors.fullName && !errors.phone && !errors.city && !errors.address;
}

async function confirmOrder() {
  if (!clothes.value) return;

  if (!validate()) {
    showToast('Vérifie les champs en rouge.');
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
  padding: 10px 14px 10px 10px;
  border-radius: 16px;
  background: var(--soft-apricot);
  color: var(--night-bordeaux);
}

.recap img {
  flex-shrink: 0;
  width: 60px;
  height: 60px;
  border-radius: 12px;
  object-fit: cover;
}

.recap-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.recap-info small {
  opacity: 0.7;
}

.recap-price {
  margin: 0;
  color: var(--berry-crush);
  font-weight: 800;
  white-space: nowrap;
}

.block {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 16px;
  padding: 16px;
  border-radius: 18px;
  background: white;
  box-shadow: 0 6px 18px rgba(69, 9, 32, 0.07);
}

.block-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--berry-crush);
  font-size: 0.95rem;
  font-weight: 700;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  color: var(--night-bordeaux);
  font-size: 0.82rem;
  font-weight: 700;
}

.field-label em {
  margin-left: 6px;
  color: var(--berry-crush);
  font-size: 0.68rem;
  font-style: normal;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.field-label em.optional {
  color: rgba(69, 9, 32, 0.45);
}

.field-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  border: 1.5px solid rgba(165, 56, 96, 0.25);
  border-radius: 14px;
  background: var(--surface);
  transition: border-color 0.15s;
}

.field-box.multiline {
  align-items: flex-start;
  padding-top: 12px;
}

.field-box ion-icon {
  flex-shrink: 0;
  color: var(--berry-crush);
  font-size: 1.1rem;
}

.field-box:focus-within {
  border-color: var(--berry-crush);
  background: white;
}

.field input,
.field textarea {
  flex: 1;
  min-width: 0;
  padding: 13px 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--night-bordeaux);
  font: inherit;
  font-size: 0.95rem;
}

.field textarea {
  padding-top: 0;
  resize: none;
}

.field input::placeholder,
.field textarea::placeholder {
  color: rgba(69, 9, 32, 0.4);
}

.field.invalid .field-box {
  border-color: #bd244b;
  background: #fff5f6;
}

.field-error {
  color: #bd244b;
  font-size: 0.75rem;
  font-weight: 600;
}

.field-help {
  color: rgba(69, 9, 32, 0.55);
  font-size: 0.72rem;
}

.total-block {
  gap: 8px;
}

.total-row {
  display: flex;
  justify-content: space-between;
  color: var(--night-bordeaux);
  font-size: 0.9rem;
}

.total-row strong {
  color: var(--berry-crush);
}

.muted {
  color: rgba(69, 9, 32, 0.55);
  font-style: italic;
}

.hint {
  margin: 6px 0 0;
  color: var(--night-bordeaux);
  font-size: 0.75rem;
  line-height: 1.5;
  opacity: 0.7;
}

.submit {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 52px;
  margin-top: 18px;
  border: 0;
  border-radius: 999px;
  background: var(--berry-crush);
  color: white;
  font: inherit;
  font-size: 1rem;
  font-weight: 700;
  box-shadow: 0 8px 18px rgba(165, 56, 96, 0.25);
}

.submit:disabled {
  opacity: 0.7;
}

.submit ion-spinner {
  color: white;
}
</style>
