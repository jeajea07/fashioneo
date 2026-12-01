<!-- src/views/DeliveriesPage.vue -->
<template>
  <ion-page>
    <ion-content>
      <div class="deliveries">
        <HomeHeader
          logo-src="/logo.png"
          show-back
          @back="router.back()"
        />

        <div class="content">
          <h1 class="fo-title">Mes livraisons</h1>
          <p class="subtitle">{{ myDeliveries.length }} commande(s) à gérer</p>

          <p v-if="myDeliveries.length === 0" class="empty">Aucune commande pour le moment.</p>

          <!-- Le tableau défile de gauche à droite sur téléphone -->
          <div v-else class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Adresse</th>
                  <th>Produit</th>
                  <th>Montant total</th>
                  <th>Référence</th>
                  <th>Paiement</th>
                  <th>Livraison</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="delivery in myDeliveries" :key="delivery.id">
                  <td>
                    <strong>{{ delivery.buyerName }}</strong>
                    <small>{{ delivery.phone }}</small>
                    <button class="btn-chat" @click="openChat(delivery)">Chat</button>
                  </td>
                  <td>
                    {{ delivery.address }}
                    <small>{{ delivery.city }}</small>
                    <small v-if="delivery.note">Note : {{ delivery.note }}</small>
                  </td>
                  <td>{{ delivery.productTitle }}</td>
                  <td>
                    <strong>{{ format(total(delivery)) }} Ar</strong>
                    <small v-if="delivery.deliveryFee === null">frais à définir</small>
                    <small v-else>dont {{ format(delivery.deliveryFee) }} Ar de livraison</small>
                  </td>
                  <td>{{ delivery.paymentReference || '—' }}</td>
                  <td>
                    <span class="status" :class="isPaid(delivery) ? 'status--ok' : 'status--wait'">
                      {{ isPaid(delivery) ? 'Payé' : 'Non payé' }}
                    </span>
                  </td>
                  <td>
                    <span class="status" :class="delivery.deliveryStatus === 'termine' ? 'status--ok' : 'status--progress'">
                      {{ delivery.deliveryStatus === 'termine' ? 'Terminé' : 'En cours' }}
                    </span>
                  </td>
                  <td class="actions">
                    <button class="btn-edit" @click="openEdit(delivery)">Modifier</button>
                    <button class="btn-delete" @click="confirmDelete(delivery)">Supprimer</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Fenêtre de modification -->
      <ion-modal :is-open="isOpen" @didDismiss="closeEdit">
        <ion-content>
          <div v-if="editing" class="modal-body">
            <h2 class="fo-title">Modifier la livraison</h2>
            <p class="modal-recap">
              {{ editing.productTitle }} · {{ editing.buyerName }}<br />
              Article : {{ format(editing.productPrice) }} Ar
            </p>

            <div class="form">
              <ion-input
                v-model="form.fee"
                class="fo-field"
                type="number"
                label="Frais de livraison (Ar)"
                label-placement="floating"
                fill="outline"
              />

              <p class="total">Total à payer : <strong>{{ format(modalTotal) }} Ar</strong></p>

              <ion-input
                v-model="form.reference"
                class="fo-field"
                label="Référence de la transaction (Mvola / Orange Money)"
                label-placement="floating"
                fill="outline"
              />
              <p class="help">
                Laisse vide tant que le client n'a pas payé. Dès qu'une référence est saisie,
                la commande est « Payée ».
              </p>
            </div>

            <p class="form-label">Statut de livraison</p>
            <div class="chips-box">
              <FilterChips
                :options="['En cours', 'Terminé']"
                :selected="form.status"
                @select="(value: string) => (form.status = value)"
              />
            </div>

            <ion-button expand="block" color="primary" @click="save(false)">
              Enregistrer
            </ion-button>
            <ion-button expand="block" color="secondary" @click="save(true)">
              Enregistrer et envoyer le total au client
            </ion-button>
            <ion-button expand="block" fill="clear" color="primary" @click="isOpen = false">
              Annuler
            </ion-button>
          </div>
        </ion-content>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import type { Unsubscribe } from 'firebase/firestore';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonModal, IonInput, IonButton, alertController } from '@ionic/vue';
import HomeHeader from '@/components/HomeHeader.vue';
import FilterChips from '@/components/FilterChips.vue';
import { sendChatMessage } from '@/services/chatService';
import { deleteDelivery, listenSellerDeliveries, updateDelivery } from '@/services/deliveryService';
import { currentUser } from '@/data/currentUser';
import { sendNotification } from '@/services/notificationService';
import { useToast } from '@/composables/useToast';
import { Delivery } from '@/types/delivery';

const router = useRouter();
const { showToast } = useToast();

// Seulement les livraisons de MES ventes (Firestore, en temps réel)
const myDeliveries = ref<Delivery[]>([]);
let unsubscribe: Unsubscribe | null = null;

onMounted(() => {
  unsubscribe = listenSellerDeliveries(
    currentUser.id,
    (list) => (myDeliveries.value = list),
    (error) => {
      console.error(error);
      showToast('Livraisons indisponibles. Vérifie ta connexion.');
    }
  );
});
onUnmounted(() => unsubscribe?.());

// ---------- Petites fonctions d'affichage ----------
function format(amount: number) {
  return amount.toLocaleString('fr-FR');
}

// Payé = la référence de transaction n'est pas vide
function isPaid(delivery: Delivery) {
  return delivery.paymentReference.trim() !== '';
}

// Montant total = prix de l'article + frais de livraison
function total(delivery: Delivery) {
  return delivery.productPrice + (delivery.deliveryFee ?? 0);
}

function openChat(delivery: Delivery) {
  router.push('/chat/' + delivery.clothingId + '/' + delivery.buyerId);
}

// ---------- Modifier ----------
const isOpen = ref(false);
const editing = ref<Delivery | null>(null);

const form = reactive({
  fee: '',
  reference: '',
  status: 'En cours',
});

// Total affiché dans la fenêtre, mis à jour pendant la saisie des frais
const modalTotal = computed(() =>
  editing.value ? editing.value.productPrice + (Number(form.fee) || 0) : 0
);

function openEdit(delivery: Delivery) {
  editing.value = delivery;
  form.fee = delivery.deliveryFee === null ? '' : String(delivery.deliveryFee);
  form.reference = delivery.paymentReference;
  form.status = delivery.deliveryStatus === 'termine' ? 'Terminé' : 'En cours';
  isOpen.value = true;
}

function closeEdit() {
  isOpen.value = false;
}

// sendTotal = true : on envoie aussi le total au client par chat + push
async function save(sendTotal: boolean) {
  const delivery = editing.value;
  if (!delivery) return;

  const fee = form.fee.trim() === '' ? null : Number(form.fee);

  if (fee !== null && (isNaN(fee) || fee < 0)) {
    showToast('Les frais de livraison ne sont pas valides.');
    return;
  }
  if (sendTotal && fee === null) {
    showToast("Entre d'abord les frais de livraison.");
    return;
  }

  const changes = {
    deliveryFee: fee,
    paymentReference: form.reference.trim(),
    deliveryStatus: (form.status === 'Terminé' ? 'termine' : 'en_cours') as Delivery['deliveryStatus'],
  };

  const becamePaid = !delivery.paymentReference.trim() && changes.paymentReference !== '';
  const becameDelivered = delivery.deliveryStatus !== 'termine' && changes.deliveryStatus === 'termine';

  try {
    await updateDelivery(delivery.id, changes);

    // Prévenir l'acheteur des changements importants
    if (becamePaid) {
      sendNotification({
        userId: delivery.buyerId,
        type: 'payment',
        message: `Paiement reçu pour « ${delivery.productTitle} ». Merci !`,
        clothingId: delivery.clothingId,
        buyerId: delivery.buyerId,
      }).catch(() => {});
    }
    if (becameDelivered) {
      sendNotification({
        userId: delivery.buyerId,
        type: 'delivery',
        message: `Ta commande « ${delivery.productTitle} » a été livrée.`,
        clothingId: delivery.clothingId,
        buyerId: delivery.buyerId,
      }).catch(() => {});
    }
    if (sendTotal) {
      await sendTotalToBuyer({ ...delivery, ...changes });
      showToast('Total envoyé au client.');
    } else {
      showToast('Livraison modifiée.');
    }
    closeEdit();
  } catch (error) {
    console.error(error);
    showToast('Modification non enregistrée. Vérifie ta connexion.');
  }
}

// Envoie le détail du total dans le chat, avec une notification push
async function sendTotalToBuyer(delivery: Delivery) {
  const fee = delivery.deliveryFee ?? 0;
  const totalAmount = delivery.productPrice + fee;

  const text =
    `Bonjour ${delivery.buyerName}, voici le détail de ta commande « ${delivery.productTitle} » :\n` +
    `- Article : ${format(delivery.productPrice)} Ar\n` +
    `- Livraison : ${format(fee)} Ar\n` +
    `- Total à payer : ${format(totalAmount)} Ar\n` +
    `Comment préfères-tu payer : Mvola, Orange Money ou à la livraison ?`;

  await sendChatMessage({
    clothingId: delivery.clothingId,
    sellerId: delivery.sellerId,
    buyerId: delivery.buyerId,
    senderId: currentUser.id,
    text,
  });

  sendNotification({
    userId: delivery.buyerId,
    type: 'payment',
    message: `${currentUser.firstName} t'a envoyé le total à payer : ${format(totalAmount)} Ar`,
    clothingId: delivery.clothingId,
    buyerId: delivery.buyerId,
    amount: totalAmount,
  }).catch(() => {});
}

// ---------- Supprimer ----------
async function confirmDelete(delivery: Delivery) {
  const alert = await alertController.create({
    header: 'Supprimer cette livraison ?',
    message: `Commande de ${delivery.buyerName} pour « ${delivery.productTitle} ».`,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Supprimer',
        role: 'destructive',
        handler: () => {
          deleteDelivery(delivery.id)
            .then(() => showToast('Livraison supprimée.'))
            .catch(() => showToast('Suppression impossible. Vérifie ta connexion.'));
        },
      },
    ],
  });
  await alert.present();
}
</script>

<style scoped>
.deliveries {
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  background: var(--surface);
}

.content {
  padding: 18px 18px 110px;
}

.content h1 {
  margin: 0;
  font-size: 1.4rem;
}

.subtitle {
  margin: 4px 0 16px;
  color: var(--night-bordeaux);
  font-size: 0.8rem;
  opacity: 0.7;
}

.empty {
  padding: 30px 0;
  color: var(--night-bordeaux);
  text-align: center;
}

/* Tableau */
.table-wrap {
  overflow-x: auto;
  border: 1px solid rgba(165, 56, 96, 0.2);
  border-radius: 16px;
}

table {
  width: 100%;
  min-width: 820px;
  border-collapse: collapse;
  color: var(--night-bordeaux);
  font-size: 0.78rem;
}

th {
  padding: 10px 12px;
  background: var(--soft-apricot);
  font-weight: 700;
  text-align: left;
  white-space: nowrap;
}

td {
  padding: 10px 12px;
  border-top: 1px solid rgba(165, 56, 96, 0.12);
  vertical-align: top;
}

td small {
  display: block;
  margin-top: 2px;
  font-size: 0.7rem;
  opacity: 0.65;
}

/* Pastilles de statut */
.status {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
  white-space: nowrap;
}

.status--ok {
  background: #d8f0dc;
  color: #1f6b33;
}

.status--wait {
  background: var(--cotton-candy);
  color: var(--night-bordeaux);
}

.status--progress {
  background: var(--soft-apricot);
  color: var(--berry-crush);
}

/* Boutons du tableau */
.actions {
  white-space: nowrap;
}

.btn-edit,
.btn-delete,
.btn-chat {
  padding: 6px 10px;
  border: 0;
  border-radius: 999px;
  font-family: inherit;
  font-size: 0.7rem;
  font-weight: 700;
}

.btn-edit {
  margin-right: 6px;
  background: var(--berry-crush);
  color: white;
}

.btn-delete {
  background: #fde2e2;
  color: #b3261e;
}

.btn-chat {
  margin-top: 6px;
  background: var(--soft-apricot);
  color: var(--berry-crush);
}

/* Fenêtre de modification */
.modal-body {
  padding: 24px 18px 40px;
}

.modal-body h2 {
  margin: 0 0 8px;
  font-size: 1.3rem;
}

.modal-recap {
  margin: 0 0 16px;
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--soft-apricot);
  color: var(--night-bordeaux);
  font-size: 0.82rem;
  line-height: 1.5;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.total {
  margin: 0;
  color: var(--berry-crush);
  font-size: 0.95rem;
}

.help {
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 0.75rem;
  opacity: 0.7;
}

.form-label {
  margin: 16px 0 8px;
  color: var(--night-bordeaux);
  font-size: 0.85rem;
  font-weight: 700;
}

.chips-box {
  margin: 0 -18px 16px;
}
</style>
