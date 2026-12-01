// src/composables/useNotifications.ts
// Mes notifications en temps réel : liste, nombre de non lues, message dans l'app à l'arrivée
import { toastController } from '@ionic/vue';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { computed, ref, watch } from 'vue';
import type { ComputedRef } from 'vue';

import { useAuth } from '@/composables/useAuth';
import { currentUser } from '@/data/currentUser';
import { notificationTitles } from '@/data/notificationTitles';
import { db } from '@/services/firebase';
import { markAllNotificationsRead, markNotificationRead } from '@/services/notificationService';
import { showSystemNotification } from '@/services/systemNotifier';
import type { AppNotification, NotificationType } from '@/types/notification';

// En dehors de la fonction : le même état pour toute l'application
const notifications = ref<AppNotification[]>([]);
const loading = ref(true);
let unsubscribe: Unsubscribe | null = null;
let firstSnapshot = true;

// Page à ouvrir quand on touche une notification
export function notificationRoute(n: {
  type: string;
  clothingId?: string;
  buyerId?: string;
}): string {
  const type = n.type as NotificationType;
  if (['offer', 'message', 'order', 'payment', 'delivery'].includes(type) && n.clothingId && n.buyerId) {
    return `/chat/${n.clothingId}/${n.buyerId}`;
  }
  if (type === 'order') return '/deliveries';
  if (type === 'favorite' && n.clothingId) return `/my-clothes/${n.clothingId}`;
  if (n.clothingId) return `/clothes/${n.clothingId}`;
  return '/notifications';
}

// Les réglages de l'utilisateur (écran Paramètres) autorisent-ils ce type ?
function allowedBySettings(n: AppNotification): boolean {
  const { profile } = useAuth();
  const settings = profile.value?.notificationSettings;
  if (!settings) return true;
  if (n.type === 'message') return settings.messages;
  if (n.type === 'color_match') return settings.colorMatches;
  if (n.type === 'price_drop') return settings.priceDrops;
  return true;
}

// Nouvelle notification reçue :
// - app à l'écran       -> bannière dans l'app
// - app en arrière-plan -> notification dans la barre du téléphone
function announce(n: AppNotification) {
  if (!allowedBySettings(n)) return;
  if (document.visibilityState === 'hidden') {
    showSystemNotification({
      id: n.id,
      title: notificationTitles[n.type] ?? 'Fashioneo',
      body: n.message,
      data: { type: n.type, clothingId: n.clothingId ?? '', buyerId: n.buyerId ?? '' },
    }).catch((error) => console.error('Notification système impossible :', error));
  } else {
    showInApp(n);
  }
}

// Bannière affichée dans l'app
async function showInApp(n: AppNotification) {
  // Inutile d'annoncer un message si la conversation est déjà ouverte à l'écran
  if (n.type === 'message' && n.clothingId && location.pathname === `/chat/${n.clothingId}/${n.buyerId}`) {
    return;
  }

  // En haut de l'écran, comme une notification du téléphone
  const toast = await toastController.create({
    header: notificationTitles[n.type] ?? 'Fashioneo',
    message: n.message,
    duration: 4000,
    position: 'top',
    buttons: [{ text: 'Voir', handler: () => openFromToast(n) }],
  });
  await toast.present();
}

// Le router n'est pas disponible ici : App.vue écoute cet événement et ouvre la page
function openFromToast(n: AppNotification) {
  markNotificationRead(n.id).catch(() => {});
  window.dispatchEvent(new CustomEvent('fashioneo:navigate', { detail: notificationRoute(n) }));
}

function start(userId: string) {
  stop();
  loading.value = true;
  firstSnapshot = true;
  // Pas d'orderBy : évite de créer un index composite, on trie ici
  const q = query(collection(db, 'notifications'), where('userId', '==', userId));
  unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id }) as AppNotification)
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));

      // Nouvelles notifications reçues pendant que l'app est ouverte
      if (!firstSnapshot) {
        snapshot
          .docChanges()
          .filter((c) => c.type === 'added' && !c.doc.metadata.hasPendingWrites)
          .forEach((c) => {
            const n = list.find((x) => x.id === c.doc.id);
            if (n && !n.read) announce(n);
          });
      }
      firstSnapshot = false;
      notifications.value = list;
      loading.value = false;
    },
    (error) => {
      console.error('Notifications indisponibles :', error);
      loading.value = false;
    }
  );
}

function stop() {
  unsubscribe?.();
  unsubscribe = null;
  notifications.value = [];
}

// Démarre / arrête l'écoute à la connexion / déconnexion
watch(
  () => currentUser.id,
  (userId) => (userId ? start(userId) : stop()),
  { immediate: true }
);

export function useNotifications(): {
  notifications: typeof notifications;
  loading: typeof loading;
  unreadCount: ComputedRef<number>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
} {
  const unreadCount = computed(() => notifications.value.filter((n) => !n.read).length);

  async function markRead(id: string) {
    const n = notifications.value.find((x) => x.id === id);
    if (!n || n.read) return;
    n.read = true; // l'écran change tout de suite
    await markNotificationRead(id).catch(() => (n.read = false));
  }

  async function markAllRead() {
    if (!currentUser.id) return;
    notifications.value.forEach((n) => (n.read = true));
    await markAllNotificationsRead(currentUser.id);
  }

  return { notifications, loading, unreadCount, markRead, markAllRead };
}
