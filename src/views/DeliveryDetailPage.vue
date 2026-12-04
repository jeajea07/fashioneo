<!-- src/views/DeliveryDetailPage.vue — Fiche livraison : détails et suivi d'une commande -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page detail">
        <PageHeader
          :eyebrow="delivery ? `Livraison N° ${delivery.id.slice(0, 6).toUpperCase()}` : 'Livraison'"
          title="Fiche livraison"
          fallback="/deliveries"
        />

        <div v-if="loading" class="center"><ion-spinner name="crescent" /></div>

        <div v-else-if="!delivery" class="center">
          <p>Cette livraison n'existe plus.</p>
          <button class="pf-btn ghost" @click="ionRouter.navigate('/deliveries', 'back', 'replace')">
            Retour aux livraisons
          </button>
        </div>

        <template v-else>
          <div class="badges top">
            <span class="badge" :class="form.paid ? 'paid' : 'unpaid'">{{ form.paid ? 'Payé' : 'Non payé' }}</span>
            <span class="badge" :class="form.status === 'termine' ? 'done' : 'progress'">
              {{ form.status === 'termine' ? 'Terminé' : 'En cours' }}
            </span>
            <span class="date">Commandée le {{ orderedOn }}</span>
          </div>

          <!-- Article -->
          <div class="pf-panel">
            <h3>Article</h3>
            <ArticleRow :clothing-id="delivery.clothingId" :title="delivery.productTitle" :price="delivery.productPrice" />
            <div class="total-row"><span>Article</span><b>{{ money(delivery.productPrice) }}</b></div>
            <div class="total-row"><span>Livraison</span><b>{{ feeValue === null ? 'à définir' : money(feeValue) }}</b></div>
            <div class="total-row grand"><span>Total</span><b>{{ money(delivery.productPrice + (feeValue ?? 0)) }}</b></div>
          </div>

          <form class="pf-stack" novalidate @submit.prevent="onSave">
            <!-- Client -->
            <div class="pf-panel pf-stack">
              <h3>Client</h3>
              <label class="pf-label">Nom du client<input v-model="form.buyerName" class="pf-input" /></label>
              <label class="pf-label">
                Téléphone
                <span class="with-action">
                  <input v-model="form.phone" class="pf-input" type="tel" />
                  <a v-if="form.phone" class="call" :href="'tel:' + form.phone.replace(/\s/g, '')" aria-label="Appeler">
                    <ion-icon :icon="callOutline" />
                  </a>
                </span>
              </label>
              <div class="pf-two-col">
                <label class="pf-label">Ville<input v-model="form.city" class="pf-input" /></label>
                <label class="pf-label">Date de livraison<input v-model="form.deliveryDate" class="pf-input" type="date" /></label>
              </div>
              <label class="pf-label">
                Adresse de livraison
                <textarea v-model="form.address" class="pf-input" rows="2" />
              </label>
              <label class="pf-label">
                Note
                <textarea v-model="form.note" class="pf-input" rows="2" placeholder="Infos utiles pour le livreur..." />
              </label>
            </div>

            <!-- Suivi -->
            <div class="pf-panel pf-stack">
              <h3>Suivi</h3>
              <label class="pf-label">
                Frais de livraison (Ar)
                <input v-model="form.fee" class="pf-input" type="number" min="0" inputmode="numeric" placeholder="Ex. 5000" />
              </label>
              <div class="pf-two-col">
                <label class="pf-label">
                  Paiement
                  <select v-model="form.paid" class="pf-input">
                    <option :value="false">Non payé</option>
                    <option :value="true">Payé</option>
                  </select>
                </label>
                <label class="pf-label">
                  Livraison
                  <select v-model="form.status" class="pf-input">
                    <option value="en_cours">En cours</option>
                    <option value="termine">Terminé</option>
                  </select>
                </label>
              </div>
              <label class="pf-label">
                Référence de paiement
                <input v-model="form.reference" class="pf-input" placeholder="Mvola / Orange Money (facultatif)" />
              </label>
              <p class="pf-error">{{ error }}</p>
              <button type="submit" class="pf-btn" :disabled="saving">
                <ion-spinner v-if="saving" name="crescent" />
                <span v-else>Enregistrer les modifications</span>
              </button>
              <button type="button" class="pf-btn ghost" :disabled="saving" @click="onSendTotal">
                <ion-icon :icon="sendOutline" /> Envoyer le total au client
              </button>
            </div>
          </form>

          <div class="pf-panel pf-stack">
            <button class="pf-btn ghost" @click="router.push(`/chat/${delivery.clothingId}/${delivery.buyerId}`)">
              <ion-icon :icon="chatbubbleEllipsesOutline" /> Ouvrir la discussion
            </button>
            <button class="pf-btn danger" @click="onDelete">
              <ion-icon :icon="trashOutline" /> Supprimer la livraison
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
import { callOutline, chatbubbleEllipsesOutline, sendOutline, trashOutline } from 'ionicons/icons';
import { doc, getDoc } from 'firebase/firestore';
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import ArticleRow from '@/components/ArticleRow.vue';
import PageHeader from '@/components/PageHeader.vue';
import { useToast } from '@/composables/useToast';
import { currentUser } from '@/data/currentUser';
import { saveDelivery, sendTotalToBuyer } from '@/services/deliveryActions';
import type { DeliveryChanges } from '@/services/deliveryService';
import { deleteDelivery } from '@/services/deliveryService';
import { db } from '@/services/firebase';
import type { Delivery } from '@/types/delivery';
import { isDeliveryPaid } from '@/types/delivery';
import '@/theme/forms.css';

const route = useRoute();
const router = useRouter();
const ionRouter = useIonRouter();
const { showToast } = useToast();

const delivery = ref<Delivery | null>(null);
const loading = ref(true);
const saving = ref(false);
const error = ref('');

const form = reactive({
  buyerName: '', phone: '', city: '', address: '', note: '', deliveryDate: '',
  fee: '', paid: false, status: 'en_cours' as Delivery['deliveryStatus'], reference: '',
});

const money = (n: number) => `${n.toLocaleString('fr-FR')} Ar`;
const feeValue = computed(() => (form.fee === '' ? null : Number(form.fee)));
const orderedOn = computed(
  () => delivery.value?.createdAt?.toDate?.().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) ?? ''
);

function fillForm(d: Delivery) {
  Object.assign(form, {
    buyerName: d.buyerName, phone: d.phone, city: d.city, address: d.address, note: d.note,
    deliveryDate: d.deliveryDate ?? '',
    fee: d.deliveryFee === null || d.deliveryFee === undefined ? '' : String(d.deliveryFee),
    paid: isDeliveryPaid(d), status: d.deliveryStatus, reference: d.paymentReference,
  });
  error.value = '';
}

onIonViewWillEnter(async () => {
  loading.value = true;
  try {
    const snap = await getDoc(doc(db, 'deliveries', String(route.params.id)));
    const d = snap.exists() ? ({ ...snap.data(), id: snap.id } as Delivery) : null;
    // Seul le vendeur gère la fiche livraison
    delivery.value = d && d.sellerId === currentUser.id ? d : null;
    if (delivery.value) fillForm(delivery.value);
  } catch (e) {
    console.error(e);
    delivery.value = null;
  } finally {
    loading.value = false;
  }
});

// Vérifie le formulaire et renvoie les changements (null si erreur)
function collectChanges(): DeliveryChanges | null {
  const fee = feeValue.value;
  if (!form.buyerName.trim() || !form.address.trim()) {
    error.value = 'Le nom du client et l\'adresse sont obligatoires.';
    return null;
  }
  if (fee !== null && (!Number.isFinite(fee) || fee < 0)) {
    error.value = 'Les frais de livraison ne sont pas valides.';
    return null;
  }
  error.value = '';
  return {
    buyerName: form.buyerName.trim(),
    phone: form.phone.trim(),
    city: form.city.trim(),
    address: form.address.trim(),
    note: form.note.trim(),
    deliveryDate: form.deliveryDate,
    deliveryFee: fee,
    paid: form.paid,
    paymentReference: form.reference.trim(),
    deliveryStatus: form.status,
  };
}

async function onSave() {
  if (!delivery.value) return;
  const changes = collectChanges();
  if (!changes) return;
  saving.value = true;
  try {
    delivery.value = await saveDelivery(delivery.value, changes);
    showToast('Livraison mise à jour.');
  } catch (e) {
    console.error(e);
    error.value = 'Modification non enregistrée. Vérifie ta connexion.';
  } finally {
    saving.value = false;
  }
}

async function onSendTotal() {
  if (!delivery.value) return;
  if (feeValue.value === null) {
    error.value = "Entre d'abord les frais de livraison.";
    return;
  }
  const changes = collectChanges();
  if (!changes) return;
  saving.value = true;
  try {
    delivery.value = await saveDelivery(delivery.value, changes);
    await sendTotalToBuyer(delivery.value);
    showToast('Total envoyé au client.');
  } catch (e) {
    console.error(e);
    error.value = 'Envoi impossible. Vérifie ta connexion.';
  } finally {
    saving.value = false;
  }
}

async function onDelete() {
  const d = delivery.value;
  if (!d) return;
  const alert = await alertController.create({
    header: 'Supprimer cette livraison ?',
    message: `Commande de ${d.buyerName} pour « ${d.productTitle} ».`,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Supprimer',
        role: 'destructive',
        handler: () => {
          deleteDelivery(d.id)
            .then(() => {
              showToast('Livraison supprimée.');
              ionRouter.navigate('/deliveries', 'back', 'replace');
            })
            .catch(() => showToast('Suppression impossible. Vérifie ta connexion.'));
        },
      },
    ],
  });
  await alert.present();
}
</script>

<style scoped>
.detail {
  padding-bottom: 40px;
}

.center {
  display: grid;
  gap: 14px;
  place-items: center;
  padding: 80px 24px;
  text-align: center;
}

.badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.badges.top {
  padding: 8px 18px 0;
}

.badge {
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
}

.badge.paid,
.badge.done { background: #e1f6ed; color: #1f7a5a; }
.badge.unpaid { background: #ffe2e2; color: #b02a4f; }
.badge.progress { background: #fff0bf; color: #765b14; }

.date {
  margin-left: auto;
  color: rgba(69, 9, 32, 0.55);
  font-size: 0.75rem;
}

.total-row {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  color: var(--night-bordeaux);
  font-size: 0.88rem;
}

.total-row.grand {
  margin-top: 6px;
  padding-top: 10px;
  border-top: 1px solid rgba(165, 56, 96, 0.15);
}

.total-row.grand b {
  color: var(--berry-crush);
  font-size: 1.05rem;
}

.with-action {
  display: flex;
  gap: 8px;
}

.call {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 46px;
  border-radius: 12px;
  background: var(--berry-crush);
  color: white;
  font-size: 1.2rem;
}

select.pf-input {
  appearance: none;
}
</style>
