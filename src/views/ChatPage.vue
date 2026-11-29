<!-- src/views/ChatPage.vue -->
<template>
  <ion-page>
    <ion-content ref="content">
      <div class="chat">
        <HomeHeader
          logo-src="/logo.png"
          show-back
          @back="router.back()"
          @notifications="showToast('Les notifications arrivent bientôt.')"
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
              v-for="(message, index) in messages"
              :key="index"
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
import { ref, computed, watch, nextTick, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonPage, IonContent, IonFooter, IonIcon } from '@ionic/vue';
import { sendOutline } from 'ionicons/icons';
import HomeHeader from '@/components/HomeHeader.vue';
import { mockClothes } from '@/data/mockClothes';
import { mockSellers } from '@/data/mockSellers';
import { mockChats, addChatMessage, conversationId } from '@/data/mockChats';
import { currentUser } from '@/data/currentUser';
import { sendNotification } from '@/services/notificationService';
import { useToast } from '@/composables/useToast';

const route = useRoute();
const router = useRouter();
const { showToast } = useToast();

// L'adresse est /chat/idDuVêtement/idDeLAcheteur
const clothingId = route.params.clothingId as string;
const buyerId = route.params.buyerId as string;

const clothes = computed(() => mockClothes.find((item) => item.id === clothingId) ?? null);
const sellerId = computed(() => clothes.value?.sellerId ?? '');

// Suis-je le vendeur de cette annonce ? Alors l'autre personne est l'acheteur
const isSeller = computed(() => currentUser.id === sellerId.value);
const otherId = computed(() => (isSeller.value ? buyerId : sellerId.value));
const other = computed(
  () => mockSellers[otherId.value] ?? { name: 'Utilisateur', handle: '', city: '' }
);

// Les messages de cette conversation (partagés avec le tableau des livraisons)
const conversation = conversationId(clothingId, buyerId);
const messages = computed(() => mockChats[conversation] ?? []);

const draft = ref('');
const content = ref<any>(null);

function scrollToBottom() {
  nextTick(() => content.value?.$el.scrollToBottom(300));
}

// Descend en bas à chaque nouveau message
watch(() => messages.value.length, scrollToBottom);

onMounted(() => {
  // Si on arrive depuis "Faire une offre", le premier message est déjà prêt
  const offer = route.query.offer;
  if (offer && clothes.value) {
    const price = Number(offer).toLocaleString('fr-FR');
    addChatMessage(
      conversation,
      currentUser.id,
      `Bonjour, je te propose ${price} Ar pour « ${clothes.value.title} ». Est-ce possible ?`
    );
    // On efface l'offre de l'adresse pour ne pas renvoyer le message en revenant sur la page
    router.replace({ path: route.path });
  }
  scrollToBottom();
});

function send() {
  const text = draft.value.trim();
  if (!text) return;

  addChatMessage(conversation, currentUser.id, text);
  draft.value = '';

  // Push à l'autre personne (sans "await" : envoyé dès que le téléphone a du réseau)
  sendNotification({
    userId: otherId.value,
    type: 'message',
    message: `${currentUser.firstName} : ${text}`,
    clothingId,
    buyerId,
  }).catch(() => {});

  // TEST SEULEMENT : réponse automatique du vendeur (à supprimer avec Firestore)
  const sellerNeverReplied = !messages.value.some((m) => m.senderId !== currentUser.id);
  if (!isSeller.value && sellerNeverReplied) {
    setTimeout(
      () => addChatMessage(conversation, sellerId.value, 'Bonjour ! Oui, la pièce est toujours disponible.'),
      1500
    );
  }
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
