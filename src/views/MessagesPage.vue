<!-- src/views/MessagesPage.vue — mes conversations + accès aux commandes -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page inbox">
        <PageHeader eyebrow="Tes échanges" title="Messages" fallback="/home" />

        <!-- Accès aux commandes -->
        <button class="orders-entry" @click="router.push('/orders')">
          <span class="ico"><ion-icon :icon="receiptOutline" /></span>
          <span class="orders-text">
            <b>Commandes</b>
            <small>{{ openOrders }} en cours · {{ totalOrders }} au total</small>
          </span>
          <ion-icon :icon="chevronForward" class="chevron" />
        </button>

        <div class="section-heading">
          <h2>Conversations</h2>
          <span v-if="unreadMessages" class="muted">{{ unreadMessages }} non lu{{ unreadMessages > 1 ? 's' : '' }}</span>
        </div>

        <div v-if="loading" class="center"><ion-spinner name="crescent" /></div>

        <div v-else-if="conversations.length === 0" class="center empty">
          <span class="empty-icon"><ion-icon :icon="chatbubblesOutline" /></span>
          <p>Aucune conversation pour l'instant.</p>
          <small>Contacte un vendeur depuis une annonce pour commencer.</small>
        </div>

        <div v-else class="list">
          <button v-for="c in conversations" :key="c.id" class="convo" @click="open(c)">
            <span class="avatar">
              <img v-if="other(c).imageUrl" :src="other(c).imageUrl" :alt="other(c).name" />
              <template v-else>{{ other(c).name.charAt(0) }}</template>
            </span>
            <span class="convo-body">
              <span class="convo-top">
                <b>{{ other(c).name }}</b>
                <small>{{ timeLabel(c.updatedAt) }}</small>
              </span>
              <span class="convo-last" :class="{ unread: unreadByConversation[c.id] }">
                <template v-if="c.lastSenderId === currentUser.id">Toi : </template>{{ c.lastMessage }}
              </span>
              <span class="tags">
                <span class="tag">{{ titleOf(c) }}</span>
                <span class="tag role">{{ c.sellerId === currentUser.id ? 'Client' : 'Vendeur' }}</span>
              </span>
            </span>
            <span v-if="unreadByConversation[c.id]" class="count">{{ unreadByConversation[c.id] }}</span>
          </button>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonIcon, IonSpinner } from '@ionic/vue';
import { chatbubblesOutline, chevronForward, receiptOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import PageHeader from '@/components/PageHeader.vue';
import { useCatalog } from '@/composables/useCatalog';
import type { Conversation } from '@/composables/useInbox';
import { useInbox } from '@/composables/useInbox';
import { userInfo } from '@/composables/useUsers';
import { currentUser } from '@/data/currentUser';
import { orderStatus } from '@/types/delivery';
import '@/theme/forms.css';

const router = useRouter();
const { findById } = useCatalog();
const { conversations, sales, purchases, loading, unreadByConversation, unreadMessages } = useInbox();

const totalOrders = computed(() => sales.value.length + purchases.value.length);
const openOrders = computed(
  () => [...sales.value, ...purchases.value].filter((d) => orderStatus(d) !== 'Livrée').length
);

// L'autre personne de la conversation
const other = (c: Conversation) =>
  userInfo(c.sellerId === currentUser.id ? c.buyerId : c.sellerId);

const titleOf = (c: Conversation) => c.clothingTitle || findById(c.clothingId)?.title || 'Article';

// "09:15", "Hier", "lun.", "12 nov."
function timeLabel(ms: number): string {
  if (!ms) return '';
  const date = new Date(ms);
  const now = new Date();
  const days = Math.floor((now.setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (days === 1) return 'Hier';
  if (days < 7) return date.toLocaleDateString('fr-FR', { weekday: 'short' });
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function open(c: Conversation) {
  router.push(`/chat/${c.clothingId}/${c.buyerId}`);
}
</script>

<style scoped>
.inbox {
  padding-bottom: 40px;
}

.orders-entry {
  display: flex;
  align-items: center;
  gap: 12px;
  width: calc(100% - 36px);
  margin: 14px 18px 0;
  padding: 14px;
  border: 0;
  border-radius: 18px;
  background: var(--berry-crush);
  box-shadow: 0 6px 16px rgba(165, 56, 96, 0.19);
  color: white;
  font: inherit;
  text-align: left;
}

.ico {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.18);
  font-size: 1.3rem;
}

.orders-text {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.orders-text small {
  color: #fde7ea;
  font-size: 0.75rem;
}

.chevron {
  font-size: 1.3rem;
}

.section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 22px 18px 10px;
}

.section-heading h2 {
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 1.05rem;
}

.muted {
  color: rgba(69, 9, 32, 0.6);
  font-size: 0.8rem;
}

.center {
  display: grid;
  gap: 8px;
  place-items: center;
  padding: 50px 24px;
  color: rgba(69, 9, 32, 0.7);
  text-align: center;
}

.empty p {
  margin: 6px 0 0;
  font-weight: 600;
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
  gap: 10px;
  padding: 0 18px;
}

.convo {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px;
  border: 1px solid #f6e8e2;
  border-radius: 16px;
  background: white;
  box-shadow: 0 4px 14px rgba(69, 9, 32, 0.06);
  color: var(--night-bordeaux);
  font: inherit;
  text-align: left;
}

.avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  overflow: hidden;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--cotton-candy), var(--berry-crush));
  color: white;
  font-weight: 700;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.convo-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.convo-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.convo-top b {
  font-size: 0.9rem;
}

.convo-top small {
  flex-shrink: 0;
  color: rgba(69, 9, 32, 0.5);
  font-size: 0.72rem;
}

.convo-last {
  overflow: hidden;
  color: rgba(69, 9, 32, 0.6);
  font-size: 0.82rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.convo-last.unread {
  color: var(--night-bordeaux);
  font-weight: 600;
}

.tags {
  display: flex;
  gap: 6px;
  min-width: 0;
}

.tag {
  overflow: hidden;
  max-width: 70%;
  padding: 3px 9px;
  border-radius: 30px;
  background: #fff0ef;
  color: var(--berry-crush);
  font-size: 0.68rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tag.role {
  flex-shrink: 0;
  background: var(--soft-apricot);
  color: var(--night-bordeaux);
}

.count {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 11px;
  background: var(--berry-crush);
  color: white;
  font-size: 0.7rem;
  font-weight: 700;
}
</style>
