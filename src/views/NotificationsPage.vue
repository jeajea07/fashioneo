<!-- src/views/NotificationsPage.vue — toutes mes notifications -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page notifs">
        <PageHeader eyebrow="Reste informé" title="Notifications" fallback="/home" />

        <div class="toolbar">
          <span class="count">
            {{ unreadCount === 0 ? 'Tout est lu' : `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}` }}
          </span>
          <button v-if="unreadCount > 0" class="text-link" @click="markAllRead">Tout marquer comme lu</button>
        </div>

        <div v-if="loading" class="center"><ion-spinner name="crescent" /></div>

        <div v-else-if="notifications.length === 0" class="center empty">
          <span class="empty-icon"><ion-icon :icon="notificationsOutline" /></span>
          <p>Aucune notification pour l'instant.</p>
          <small>Offres, messages, commandes et ventes apparaîtront ici.</small>
        </div>

        <ul v-else class="list">
          <li v-for="n in notifications" :key="n.id">
            <button class="item" :class="{ unread: !n.read }" @click="open(n)">
              <span class="icon" :class="'icon-' + n.type">
                <ion-icon :icon="iconFor(n.type)" />
              </span>
              <span class="body">
                <span class="title">{{ titleFor(n.type) }}</span>
                <span class="message">{{ n.message }}</span>
                <span class="time">{{ timeAgo(n) }}</span>
              </span>
              <span v-if="!n.read" class="dot" aria-label="Non lue" />
            </button>
          </li>
        </ul>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonIcon, IonSpinner } from '@ionic/vue';
import {
  cashOutline, chatbubbleEllipsesOutline, colorPaletteOutline, cubeOutline, heartOutline,
  notificationsOutline, pricetagOutline, receiptOutline, trendingDownOutline, walletOutline,
} from 'ionicons/icons';
import { useRouter } from 'vue-router';

import PageHeader from '@/components/PageHeader.vue';
import { notificationRoute, useNotifications } from '@/composables/useNotifications';
import type { AppNotification, NotificationType } from '@/types/notification';
import '@/theme/forms.css';

const router = useRouter();
const { notifications, loading, unreadCount, markRead, markAllRead } = useNotifications();

const icons: Record<NotificationType, string> = {
  offer: cashOutline,
  message: chatbubbleEllipsesOutline,
  order: receiptOutline,
  payment: walletOutline,
  delivery: cubeOutline,
  favorite: heartOutline,
  price_drop: trendingDownOutline,
  sold: pricetagOutline,
  color_match: colorPaletteOutline,
  info: notificationsOutline,
};

const titles: Record<NotificationType, string> = {
  offer: 'Nouvelle offre',
  message: 'Nouveau message',
  order: 'Nouvelle commande',
  payment: 'Paiement',
  delivery: 'Livraison',
  favorite: 'Nouveau favori',
  price_drop: 'Baisse de prix',
  sold: 'Pièce vendue',
  color_match: 'Dans tes couleurs',
  info: 'Fashioneo',
};

const iconFor = (type: NotificationType) => icons[type] ?? notificationsOutline;
const titleFor = (type: NotificationType) => titles[type] ?? 'Fashioneo';

// "à l'instant", "il y a 5 min", "il y a 2 h", "hier", "12 nov."
function timeAgo(n: AppNotification): string {
  const date = n.createdAt?.toDate?.();
  if (!date) return '';
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  if (hours < 48) return 'hier';
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function open(n: AppNotification) {
  markRead(n.id);
  router.push(notificationRoute(n));
}
</script>

<style scoped>
.notifs {
  padding-bottom: 40px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 18px 6px;
}

.count {
  color: rgba(69, 9, 32, 0.6);
  font-size: 0.82rem;
}

.text-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--link-color);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
}

.center {
  display: grid;
  gap: 8px;
  place-items: center;
  padding: 70px 24px;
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
  gap: 8px;
  margin: 8px 18px 0;
  padding: 0;
  list-style: none;
}

.item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 14px;
  border: 1px solid transparent;
  border-radius: 16px;
  background: white;
  box-shadow: 0 4px 14px rgba(69, 9, 32, 0.06);
  color: var(--night-bordeaux);
  font: inherit;
  text-align: left;
}

.item.unread {
  border-color: rgba(165, 56, 96, 0.25);
  background: #fff7f6;
}

.icon {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #fff0ef;
  color: var(--berry-crush);
  font-size: 1.25rem;
}

.icon-order,
.icon-payment { background: #fff3dc; color: #a86b00; }
.icon-delivery,
.icon-sold { background: #e1f6ed; color: #228b66; }
.icon-message { background: #eaf1fb; color: #3f6fb0; }
.icon-price_drop { background: #e9f7ef; color: #1f8a4c; }

.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.title {
  font-size: 0.85rem;
  font-weight: 700;
}

.message {
  font-size: 0.85rem;
  line-height: 1.4;
  opacity: 0.85;
}

.time {
  font-size: 0.72rem;
  opacity: 0.5;
}

.dot {
  flex-shrink: 0;
  width: 10px;
  height: 10px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--berry-crush);
}
</style>
