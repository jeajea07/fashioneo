import { toastController } from '@ionic/vue';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { computed, ref, watch } from 'vue';

import { useAuth } from '@/composables/useAuth';
import { currentUser } from '@/data/currentUser';
import { notificationTitles } from '@/data/notificationTitles';
import router from '@/router';
import { db } from '@/services/firebase';
import { markAllNotificationsRead, markNotificationRead } from '@/services/notificationService';
import { showSystemNotification } from '@/services/systemNotifier';
import type { AppNotification } from '@/types/notification';

const notifications = ref<AppNotification[]>([]);
const loading = ref(true);
let unsubscribe: Unsubscribe | null = null;

// Page à ouvrir quand on touche une notification
export function notificationRoute(type: string, clothingId?: string, buyerId?: string): string {
  const chatTypes = ['offer', 'message', 'order', 'payment', 'delivery'];
  if (chatTypes.includes(type) && clothingId && buyerId) return `/chat/${clothingId}/${buyerId}`;
  if (type === 'order') return '/orders';
  if (type === 'favorite' && clothingId) return `/my-clothes/${clothingId}`;
  if (clothingId) return `/clothes/${clothingId}`;
  return '/notifications';
}

function allowedBySettings(n: AppNotification): boolean {
  const settings = useAuth().profile.value?.notificationSettings;
  if (!settings) return true;
  if (n.type === 'message') return settings.messages;
  if (n.type === 'color_match') return settings.colorMatches;
  if (n.type === 'price_drop') return settings.priceDrops;
  return true;
}

function openNotification(n: AppNotification) {
  markNotificationRead(n.id).catch(() => {});
  router.push(notificationRoute(n.type, n.clothingId, n.buyerId));
}

// App à l'écran : bannière en haut ; app en arrière-plan : notification du téléphone
async function announce(n: AppNotification) {
  if (!allowedBySettings(n)) return;
  const title = notificationTitles[n.type] ?? 'Fashioneo';

  if (document.visibilityState === 'hidden') {
    await showSystemNotification(n.id, title, n.message, {
      type: n.type,
      clothingId: n.clothingId ?? '',
      buyerId: n.buyerId ?? '',
    });
    return;
  }

  const chatIsOpen = location.pathname === `/chat/${n.clothingId}/${n.buyerId}`;
  if (n.type === 'message' && chatIsOpen) return;

  const toast = await toastController.create({
    header: title,
    message: n.message,
    duration: 4000,
    position: 'top',
    buttons: [{ text: 'Voir', handler: () => openNotification(n) }],
  });
  await toast.present();
}

function start(userId: string) {
  stop();
  loading.value = true;
  let firstLoad = true;

  const q = query(collection(db, 'notifications'), where('userId', '==', userId));
  unsubscribe = onSnapshot(q, (snapshot) => {
    const list = snapshot.docs.map(
      (d) => ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id }) as AppNotification
    );
    list.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
    notifications.value = list;
    loading.value = false;

    // Au premier chargement on ne fait que lire ; ensuite on annonce les nouvelles
    if (!firstLoad) {
      for (const change of snapshot.docChanges()) {
        const n = list.find((item) => item.id === change.doc.id);
        if (change.type === 'added' && n && !n.read) announce(n);
      }
    }
    firstLoad = false;
  });
}

function stop() {
  if (unsubscribe) unsubscribe();
  unsubscribe = null;
  notifications.value = [];
}

watch(
  () => currentUser.id,
  (userId) => (userId ? start(userId) : stop()),
  { immediate: true }
);

export function useNotifications() {
  const unreadCount = computed(() => notifications.value.filter((n) => !n.read).length);

  async function markRead(id: string) {
    const n = notifications.value.find((item) => item.id === id);
    if (!n || n.read) return;
    n.read = true;
    await markNotificationRead(id);
  }

  async function markAllRead() {
    notifications.value.forEach((n) => (n.read = true));
    await markAllNotificationsRead(currentUser.id);
  }

  return { notifications, loading, unreadCount, markRead, markAllRead };
}
