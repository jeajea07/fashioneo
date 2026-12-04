<!-- src/views/ChatPage.vue -->
<template>
  <ion-page>
    <ion-content ref="content">
      <div class="chat">
        <HomeHeader
          logo-src="/logo.png"
          show-back
          @back="router.back()"
        />

        <p v-if="!clothes" class="empty">Cette annonce n'existe plus.</p>

        <template v-else>
          <!-- Rappel de l'article discuté -->
          <div class="recap">
            <img :src="clothes.imageUrls[0]" :alt="clothes.title" />
            <div>
              <strong>{{ clothes.title }}</strong>
              <p>
                {{ clothes.price.toLocaleString('fr-FR') }} Ar ·
                {{ isSeller ? 'Client' : 'Vendeur' }} : {{ other.name }}
              </p>
            </div>
          </div>

          <!-- Messages -->
          <div class="messages">
            <p v-if="messages.length === 0" class="no-message">
              Écris un message à {{ other.name }} pour commencer.
            </p>

            <div
              v-for="message in messages"
              :key="message.id"
              class="bubble"
              :class="message.senderId === currentUser.id ? 'bubble--me' : 'bubble--other'"
            >
              {{ message.text }}
            </div>
          </div>
        </template>
      </div>
    </ion-content>

    <!-- Zone de saisie, toujours en bas -->
    <ion-footer v-if="clothes">
      <div class="input-bar">
        <input
          v-model="draft"
          class="input"
          type="text"
          placeholder="Écrire un message…"
          @keyup.enter="send"
        />
        <button class="send" aria-label="Envoyer" @click="send">
          <ion-icon :icon="sendOutline" />
        </button>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonPage, IonContent, IonFooter, IonIcon } from '@ionic/vue';
import { sendOutline } from 'ionicons/icons';
import type { Unsubscribe } from 'firebase/firestore';
import HomeHeader from '@/components/HomeHeader.vue';
import { currentUser } from '@/data/currentUser';
import { useCatalog } from '@/composables/useCatalog';
import { useInbox } from '@/composables/useInbox';
import { userInfo } from '@/composables/useUsers';
import { bumpCounter } from '@/services/clothingService';
import {
  conversationId, ensureConversation, listenMessages, sendChatMessage,
} from '@/services/chatService';
import type { ChatMessage } from '@/services/chatService';
import { sendNotification } from '@/services/notificationService';
import { useToast } from '@/composables/useToast';

const route = useRoute();
const router = useRouter();
const { showToast } = useToast();
const { findById } = useCatalog();
const { markConversationRead } = useInbox();

// L'adresse est /chat/idDuVêtement/idDeLAcheteur
const clothingId = route.params.clothingId as string;
const buyerId = route.params.buyerId as string;

const clothes = computed(() => findById(clothingId));
const sellerId = computed(() => clothes.value?.sellerId ?? '');

// Suis-je le vendeur de cette annonce ? Alors l'autre personne est l'acheteur
const isSeller = computed(() => currentUser.id === sellerId.value);
const otherId = computed(() => (isSeller.value ? buyerId : sellerId.value));
const other = computed(() => userInfo(otherId.value));

// Les messages de cette conversation (Firestore, en temps réel)
const conversation = conversationId(clothingId, buyerId);
const messages = ref<ChatMessage[]>([]);

const draft = ref('');
const content = ref<InstanceType<typeof IonContent> | null>(null);

function scrollToBottom() {
  nextTick(() => content.value?.$el.scrollToBottom(300));
}

// Descend en bas à chaque nouveau message
watch(() => messages.value.length, scrollToBottom);

let unsubscribe: Unsubscribe | null = null;
let started = false;

// Dès que l'annonce est connue : on ouvre la conversation et on écoute les messages
async function start() {
  if (started || !clothes.value) return;
  started = true;
  try {
    await ensureConversation(clothingId, sellerId.value, buyerId);
    unsubscribe = listenMessages(
      conversation,
      (list) => {
        messages.value = list;
        // Conversation à l'écran : ses notifications sont lues
        markConversationRead(clothingId, buyerId).catch(() => {});
      },
      (error) => {
        console.error(error);
        showToast('Conversation indisponible.');
      }
    );

    // Si on arrive depuis "Faire une offre", le premier message est déjà prêt
    const offer = route.query.offer;
    if (offer) {
      const price = Number(offer).toLocaleString('fr-FR');
      await sendText(
        `Bonjour, je te propose ${price} Ar pour « ${clothes.value.title} ». Est-ce possible ?`,
        false // la notification « offre » est déjà partie depuis la fiche
      );
      // On efface l'offre de l'adresse pour ne pas renvoyer le message en revenant sur la page
      router.replace({ path: route.path });
    }
  } catch (error) {
    console.error(error);
    started = false;
    showToast('Conversation indisponible. Vérifie ta connexion.');
  }
}

watch(clothes, start);
onMounted(() => {
  start();
  scrollToBottom();
});
onUnmounted(() => unsubscribe?.());

async function sendText(text: string, notify = true) {
  const isFirstMessage = messages.value.length === 0;
  await sendChatMessage({
    clothingId,
    sellerId: sellerId.value,
    buyerId,
    senderId: currentUser.id,
    text,
    clothingTitle: clothes.value?.title,
  });

  // Nouvelle conversation : compteur "messages" de l'annonce
  if (isFirstMessage && !isSeller.value) bumpCounter(clothingId, 'messagesCount', 1).catch(() => {});

  if (!notify) return;

  // Notification à l'autre personne (sans "await" : envoyée dès que le téléphone a du réseau)
  sendNotification({
    userId: otherId.value,
    type: 'message',
    message: `${currentUser.firstName} : ${text}`,
    clothingId,
    buyerId,
  }).catch(() => {});
}

function send() {
  const text = draft.value.trim();
  if (!text || !clothes.value) return;
  draft.value = '';
  sendText(text).catch(() => {
    draft.value = text; // on garde le texte pour réessayer
    showToast('Message non envoyé. Vérifie ta connexion.');
  });
}
</script>

<style scoped>
.chat {
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  background: var(--surface);
}

.empty,
.no-message {
  padding: 30px 18px;
  color: var(--night-bordeaux);
  text-align: center;
  opacity: 0.7;
}

.recap {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 14px 18px 0;
  padding: 10px;
  border-radius: 16px;
  background: var(--soft-apricot);
  color: var(--night-bordeaux);
  font-size: 0.85rem;
}

.recap img {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  object-fit: cover;
}

.recap p {
  margin: 2px 0 0;
  font-size: 0.75rem;
}

.messages {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 18px 24px;
}

.bubble {
  max-width: 80%;
  padding: 10px 14px;
  border-radius: 18px;
  font-size: 0.88rem;
  line-height: 1.4;
  white-space: pre-line;   /* garde les retours à la ligne du message "total à payer" */
}

.bubble--me {
  align-self: flex-end;
  background: var(--berry-crush);
  color: white;
}

.bubble--other {
  align-self: flex-start;
  background: var(--soft-apricot);
  color: var(--night-bordeaux);
}

/* Zone de saisie */
.input-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 520px;
  margin: 0 auto;
  padding: 10px 14px;
  background: var(--surface);
}

.input {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid rgba(165, 56, 96, 0.3);
  border-radius: 999px;
  outline: none;
  background: var(--surface);
  color: var(--night-bordeaux);
  font-family: inherit;
  font-size: 0.9rem;
}

.send {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 50%;
  background: var(--berry-crush);
  color: white;
  font-size: 1.2rem;
}
</style>
