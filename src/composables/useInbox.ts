import { collection, onSnapshot, query, where } from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { computed, ref, watch } from 'vue';

import { useNotifications } from '@/composables/useNotifications';
import { currentUser } from '@/data/currentUser';
import { conversationId } from '@/services/chatService';
import { db } from '@/services/firebase';
import type { Delivery } from '@/types/delivery';

export interface Conversation {
  id: string;
  clothingId: string;
  sellerId: string;
  buyerId: string;
  clothingTitle: string;
  lastMessage: string;
  lastSenderId: string;
  updatedAt: number;
}

const conversations = ref<Conversation[]>([]);
const sales = ref<Delivery[]>([]);
const purchases = ref<Delivery[]>([]);
const loading = ref(true);
let listeners: Unsubscribe[] = [];

function toDeliveries(docs: { id: string; data: () => any }[]): Delivery[] {
  const list = docs.map((d) => ({ ...d.data(), id: d.id }) as Delivery);
  list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  return list;
}

function start(userId: string) {
  stop();
  loading.value = true;

  const chatsQuery = query(collection(db, 'chats'), where('participants', 'array-contains', userId));
  const salesQuery = query(collection(db, 'deliveries'), where('sellerId', '==', userId));
  const purchasesQuery = query(collection(db, 'deliveries'), where('buyerId', '==', userId));

  listeners.push(
    onSnapshot(chatsQuery, (snapshot) => {
      const list: Conversation[] = [];
      for (const d of snapshot.docs) {
        const data = d.data({ serverTimestamps: 'estimate' });
        if (!data.lastMessage) continue;
        list.push({
          id: d.id,
          clothingId: data.clothingId,
          sellerId: data.sellerId,
          buyerId: data.buyerId,
          clothingTitle: data.clothingTitle ?? '',
          lastMessage: data.lastMessage,
          lastSenderId: data.lastSenderId ?? '',
          updatedAt: data.updatedAt?.toMillis() ?? 0,
        });
      }
      list.sort((a, b) => b.updatedAt - a.updatedAt);
      conversations.value = list;
      loading.value = false;
    })
  );
  listeners.push(onSnapshot(salesQuery, (snapshot) => (sales.value = toDeliveries(snapshot.docs))));
  listeners.push(onSnapshot(purchasesQuery, (snapshot) => (purchases.value = toDeliveries(snapshot.docs))));
}

function stop() {
  listeners.forEach((unsubscribe) => unsubscribe());
  listeners = [];
  conversations.value = [];
  sales.value = [];
  purchases.value = [];
}

watch(
  () => currentUser.id,
  (userId) => (userId ? start(userId) : stop()),
  { immediate: true }
);

export function useInbox() {
  const { notifications, markRead } = useNotifications();

  // Nombre de messages non lus pour chaque conversation
  const unreadByConversation = computed(() => {
    const counts: Record<string, number> = {};
    for (const n of notifications.value) {
      if (n.type === 'message' && !n.read && n.clothingId && n.buyerId) {
        const id = conversationId(n.clothingId, n.buyerId);
        counts[id] = (counts[id] ?? 0) + 1;
      }
    }
    return counts;
  });

  const unreadMessages = computed(() => {
    let total = 0;
    for (const count of Object.values(unreadByConversation.value)) total += count;
    return total;
  });

  async function markConversationRead(clothingId: string, buyerId: string) {
    for (const n of notifications.value) {
      if (!n.read && n.clothingId === clothingId && n.buyerId === buyerId) {
        await markRead(n.id);
      }
    }
  }

  return { conversations, sales, purchases, loading, unreadByConversation, unreadMessages, markConversationRead };
}
