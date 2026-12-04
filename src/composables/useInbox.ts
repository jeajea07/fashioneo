// src/composables/useInbox.ts
// Messages et commandes de l'utilisateur connecté, en temps réel :
// - conversations : chats où je suis participant (vendeur ou acheteur)
// - commandes     : livraisons reçues (je vends) et passées (j'achète)
// - non lus       : notifications « message » non lues, par conversation
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { computed, ref, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { useNotifications } from '@/composables/useNotifications';
import { currentUser } from '@/data/currentUser';
import { conversationId } from '@/services/chatService';
import { db } from '@/services/firebase';
import type { Delivery } from '@/types/delivery';

export interface Conversation {
  id: string;            // idVêtement_idAcheteur
  clothingId: string;
  sellerId: string;
  buyerId: string;
  clothingTitle: string;
  lastMessage: string;
  lastSenderId: string;
  updatedAt: number;     // millisecondes
}

const conversations = ref<Conversation[]>([]);
const sales = ref<Delivery[]>([]);      // commandes reçues
const purchases = ref<Delivery[]>([]);  // commandes passées
const loading = ref(true);
let stops: Unsubscribe[] = [];

const byDateDesc = (a: Delivery, b: Delivery) =>
  (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);

function listenDeliveries(field: 'sellerId' | 'buyerId', target: Ref<Delivery[]>, userId: string) {
  return onSnapshot(
    query(collection(db, 'deliveries'), where(field, '==', userId)),
    (snap) => {
      target.value = snap.docs
        .map((d) => ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id }) as Delivery)
        .sort(byDateDesc);
    },
    (error) => console.error('Commandes indisponibles :', error)
  );
}

function start(userId: string) {
  stop();
  loading.value = true;
  stops = [
    onSnapshot(
      query(collection(db, 'chats'), where('participants', 'array-contains', userId)),
      (snap) => {
        conversations.value = snap.docs
          .map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              clothingId: data.clothingId ?? '',
              sellerId: data.sellerId ?? '',
              buyerId: data.buyerId ?? '',
              clothingTitle: data.clothingTitle ?? '',
              lastMessage: data.lastMessage ?? '',
              lastSenderId: data.lastSenderId ?? '',
              updatedAt: data.updatedAt?.toMillis?.() ?? 0,
            };
          })
          // Une conversation ouverte sans message n'apparaît pas
          .filter((c) => c.lastMessage)
          .sort((a, b) => b.updatedAt - a.updatedAt);
        loading.value = false;
      },
      (error) => {
        console.error('Conversations indisponibles :', error);
        loading.value = false;
      }
    ),
    listenDeliveries('sellerId', sales, userId),
    listenDeliveries('buyerId', purchases, userId),
  ];
}

function stop() {
  stops.forEach((s) => s());
  stops = [];
  conversations.value = [];
  sales.value = [];
  purchases.value = [];
}

watch(
  () => currentUser.id,
  (userId) => (userId ? start(userId) : stop()),
  { immediate: true }
);

export function useInbox(): {
  conversations: Ref<Conversation[]>;
  sales: Ref<Delivery[]>;
  purchases: Ref<Delivery[]>;
  loading: Ref<boolean>;
  unreadByConversation: ComputedRef<Record<string, number>>;
  unreadMessages: ComputedRef<number>;
  markConversationRead: (clothingId: string, buyerId: string) => Promise<void>;
} {
  const { notifications, markRead } = useNotifications();

  // Notifications « message » non lues, regroupées par conversation
  const unreadByConversation = computed(() => {
    const counts: Record<string, number> = {};
    notifications.value
      .filter((n) => n.type === 'message' && !n.read && n.clothingId && n.buyerId)
      .forEach((n) => {
        const id = conversationId(n.clothingId!, n.buyerId!);
        counts[id] = (counts[id] ?? 0) + 1;
      });
    return counts;
  });

  const unreadMessages = computed(() =>
    Object.values(unreadByConversation.value).reduce((sum, n) => sum + n, 0)
  );

  // Ouvrir une conversation = lire ses notifications (offre, message, commande...)
  async function markConversationRead(clothingId: string, buyerId: string) {
    const toRead = notifications.value.filter(
      (n) => !n.read && n.clothingId === clothingId && n.buyerId === buyerId
    );
    await Promise.all(toRead.map((n) => markRead(n.id)));
  }

  return {
    conversations, sales, purchases, loading,
    unreadByConversation, unreadMessages, markConversationRead,
  };
}
