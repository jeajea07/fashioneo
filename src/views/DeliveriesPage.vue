<!-- src/views/DeliveriesPage.vue — Mes livraisons : liste avec tri, accès à la fiche -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page deliveries">
        <PageHeader
          eyebrow="Suivi des envois"
          title="Mes livraisons"
          subtitle="Suis chaque colis, du paiement à la remise au client."
          fallback="/profile"
        />

        <!-- Boutons de tri -->
        <div class="chips">
          <button
            v-for="f in filters"
            :key="f.value"
            class="chip"
            :class="{ active: filter === f.value }"
            @click="filter = f.value"
          >
            {{ f.label }} <span class="n">{{ countFor(f.value) }}</span>
          </button>
        </div>

        <div v-if="loading" class="center"><ion-spinner name="crescent" /></div>

        <div v-else-if="filtered.length === 0" class="center empty">
          <span class="empty-icon"><ion-icon :icon="cubeOutline" /></span>
          <p>{{ sales.length === 0 ? 'Aucune commande pour le moment.' : 'Aucune livraison dans cette catégorie.' }}</p>
        </div>

        <div v-else class="list">
          <article v-for="d in filtered" :key="d.id" class="card">
            <div class="client-row">
              <span class="avatar">{{ d.buyerName.charAt(0) }}</span>
              <span class="info">
                <b>{{ d.buyerName }}</b>
                <small><ion-icon :icon="locationOutline" /> {{ d.address }}, {{ d.city }}</small>
              </span>
            </div>

            <ArticleRow :clothing-id="d.clothingId" :title="d.productTitle" :price="d.productPrice" />

            <div class="foot">
              <div class="badges">
                <span class="badge" :class="isDeliveryPaid(d) ? 'paid' : 'unpaid'">
                  {{ isDeliveryPaid(d) ? 'Payé' : 'Non payé' }}
                </span>
                <span class="badge" :class="d.deliveryStatus === 'termine' ? 'done' : 'progress'">
                  {{ d.deliveryStatus === 'termine' ? 'Terminé' : 'En cours' }}
                </span>
              </div>
              <button class="pf-btn ghost more" @click="router.push('/deliveries/' + d.id)">Voir plus</button>
            </div>
          </article>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonIcon, IonSpinner } from '@ionic/vue';
import { cubeOutline, locationOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import ArticleRow from '@/components/ArticleRow.vue';
import PageHeader from '@/components/PageHeader.vue';
import { useInbox } from '@/composables/useInbox';
import type { Delivery } from '@/types/delivery';
import { isDeliveryPaid } from '@/types/delivery';
import '@/theme/forms.css';

type Filter = 'toutes' | 'en_cours' | 'termine' | 'non_paye';

const router = useRouter();
// Les commandes de MES ventes, en temps réel
const { sales, loading } = useInbox();

const filters: { value: Filter; label: string }[] = [
  { value: 'toutes', label: 'Toutes' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'termine', label: 'Terminées' },
  { value: 'non_paye', label: 'Non payées' },
];
const filter = ref<Filter>('toutes');

function matches(d: Delivery, f: Filter): boolean {
  if (f === 'en_cours') return d.deliveryStatus === 'en_cours';
  if (f === 'termine') return d.deliveryStatus === 'termine';
  if (f === 'non_paye') return !isDeliveryPaid(d);
  return true;
}

const filtered = computed(() => sales.value.filter((d) => matches(d, filter.value)));
const countFor = (f: Filter) => sales.value.filter((d) => matches(d, f)).length;
</script>

<style scoped>
.chips {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 14px 18px 4px;
  scrollbar-width: none;
}

.chip {
  flex-shrink: 0;
  padding: 8px 14px;
  border: 1px solid rgba(165, 56, 96, 0.25);
  border-radius: 999px;
  background: var(--surface);
  color: var(--night-bordeaux);
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
}

.chip.active {
  border-color: var(--night-bordeaux);
  background: var(--night-bordeaux);
  color: white;
}

.n {
  margin-left: 4px;
  opacity: 0.6;
}

.center {
  display: grid;
  gap: 8px;
  place-items: center;
  padding: 50px 24px;
  color: rgba(69, 9, 32, 0.7);
  text-align: center;
}

.empty-icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #fff0ef;
  color: var(--berry-crush);
  font-size: 1.8rem;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 12px 18px 0;
}

.card {
  padding: 14px;
  border: 1px solid #f6e8e2;
  border-radius: 18px;
  background: white;
  box-shadow: 0 6px 18px rgba(69, 9, 32, 0.07);
}

.client-row {
  display: flex;
  align-items: center;
  gap: 11px;
}

.avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--cotton-candy), var(--berry-crush));
  color: white;
  font-weight: 700;
}

.info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  color: var(--night-bordeaux);
}

.info small {
  overflow: hidden;
  color: rgba(69, 9, 32, 0.6);
  font-size: 0.75rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.badge {
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
}

.badge.paid,
.badge.done { background: #e1f6ed; color: #1f7a5a; }
.badge.unpaid { background: #ffe2e2; color: #b02a4f; }
.badge.progress { background: #fff0bf; color: #765b14; }

.more {
  width: auto;
  min-height: 40px;
  font-size: 0.82rem;
}
</style>
