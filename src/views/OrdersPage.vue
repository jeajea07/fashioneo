<!-- src/views/OrdersPage.vue — commandes issues des messages -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page orders">
        <PageHeader
          eyebrow="Depuis tes messages"
          title="Commandes"
          subtitle="Les demandes d'achat de tes conversations."
          fallback="/messages"
        />

        <!-- Commandes reçues (je vends) / passées (j'achète) -->
        <div class="chips">
          <button class="chip" :class="{ active: tab === 'sales' }" @click="tab = 'sales'">
            Reçues ({{ sales.length }})
          </button>
          <button class="chip" :class="{ active: tab === 'purchases' }" @click="tab = 'purchases'">
            Mes achats ({{ purchases.length }})
          </button>
        </div>

        <div v-if="list.length === 0" class="center empty">
          <span class="empty-icon"><ion-icon :icon="receiptOutline" /></span>
          <p>{{ tab === 'sales' ? 'Aucune commande reçue.' : "Tu n'as encore rien commandé." }}</p>
        </div>

        <div v-else class="list">
          <article v-for="o in list" :key="o.id" class="card">
            <div class="client-row">
              <span class="avatar">{{ personName(o).charAt(0) }}</span>
              <span class="info">
                <b>{{ personName(o) }}</b>
                <small>Commande {{ o.id.slice(0, 6).toUpperCase() }} · {{ dateLabel(o) }}</small>
              </span>
              <span class="badge" :class="statusClass[orderStatus(o)]">{{ orderStatus(o) }}</span>
            </div>

            <ArticleRow :clothing-id="o.clothingId" :title="o.productTitle" :price="o.productPrice" />

            <p v-if="lastMessage(o)" class="order-msg">{{ lastMessage(o) }}</p>

            <div class="actions">
              <button class="pf-btn ghost" @click="router.push(`/chat/${o.clothingId}/${o.buyerId}`)">
                <ion-icon :icon="chatbubbleEllipsesOutline" /> Ouvrir la discussion
              </button>
              <button v-if="tab === 'sales'" class="pf-btn" @click="router.push('/deliveries/' + o.id)">
                Fiche livraison
              </button>
            </div>
          </article>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import { chatbubbleEllipsesOutline, receiptOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import ArticleRow from '@/components/ArticleRow.vue';
import PageHeader from '@/components/PageHeader.vue';
import { useInbox } from '@/composables/useInbox';
import { userInfo } from '@/composables/useUsers';
import { conversationId } from '@/services/chatService';
import type { Delivery, OrderStatus } from '@/types/delivery';
import { orderStatus } from '@/types/delivery';
import '@/theme/forms.css';

const router = useRouter();
const { sales, purchases, conversations } = useInbox();

const tab = ref<'sales' | 'purchases'>('sales');
const list = computed(() => (tab.value === 'sales' ? sales.value : purchases.value));

const statusClass: Record<OrderStatus, string> = {
  'En attente': 'progress',
  Confirmée: 'confirmed',
  Livrée: 'done',
};

// Reçue : le client ; achat : le vendeur
const personName = (o: Delivery) =>
  tab.value === 'sales' ? o.buyerName : userInfo(o.sellerId, 'Vendeur').name;

// Dernier message de la conversation liée à la commande
const lastMessage = (o: Delivery) =>
  conversations.value.find((c) => c.id === conversationId(o.clothingId, o.buyerId))?.lastMessage ?? '';

const dateLabel = (o: Delivery) =>
  o.createdAt?.toDate?.().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) ?? '';
</script>

<style scoped>
.orders {
  padding-bottom: 40px;
}

.chips {
  display: flex;
  gap: 8px;
  padding: 14px 18px 4px;
}

.chip {
  padding: 8px 16px;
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
  flex: 1;
  flex-direction: column;
  min-width: 0;
  color: var(--night-bordeaux);
}

.info small {
  color: rgba(69, 9, 32, 0.55);
  font-size: 0.72rem;
}

.badge {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
}

.badge.progress { background: #fff0bf; color: #765b14; }
.badge.confirmed { background: #fce1e7; color: #9e4560; }
.badge.done { background: #e1f6ed; color: #1f7a5a; }

.order-msg {
  margin: 0 0 12px;
  padding: 10px 12px;
  border-radius: 4px 14px 14px 14px;
  background: #fff1ef;
  color: #76565e;
  font-size: 0.8rem;
  line-height: 1.5;
}

.actions {
  display: flex;
  gap: 8px;
}

.actions .pf-btn {
  min-height: 42px;
  font-size: 0.82rem;
}
</style>
