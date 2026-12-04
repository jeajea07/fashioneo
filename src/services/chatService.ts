// src/services/chatService.ts
// Conversations en temps réel : chats/{idVêtement_idAcheteur}/messages
import {
  addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc,
} from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';

import { db } from './firebase';

export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  createdAt: number;
}

// Une conversation = un vêtement + un acheteur
export function conversationId(clothingId: string, buyerId: string): string {
  return clothingId + '_' + buyerId;
}

// Crée (ou met à jour) la conversation : seuls le vendeur et l'acheteur y ont accès
export async function ensureConversation(
  clothingId: string,
  sellerId: string,
  buyerId: string
): Promise<void> {
  await setDoc(
    doc(db, 'chats', conversationId(clothingId, buyerId)),
    { clothingId, sellerId, buyerId, participants: [sellerId, buyerId], updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function sendChatMessage(params: {
  clothingId: string;
  sellerId: string;
  buyerId: string;
  senderId: string;
  text: string;
  clothingTitle?: string;
}): Promise<void> {
  await ensureConversation(params.clothingId, params.sellerId, params.buyerId);
  // Aperçu affiché dans la liste des messages
  await setDoc(
    doc(db, 'chats', conversationId(params.clothingId, params.buyerId)),
    {
      lastMessage: params.text.slice(0, 200),
      lastSenderId: params.senderId,
      ...(params.clothingTitle ? { clothingTitle: params.clothingTitle } : {}),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  await addDoc(collection(db, 'chats', conversationId(params.clothingId, params.buyerId), 'messages'), {
    text: params.text,
    senderId: params.senderId,
    createdAt: serverTimestamp(),
  });
}

// Écoute les messages ; renvoie la fonction pour arrêter l'écoute
export function listenMessages(
  conversation: string,
  onMessages: (messages: ChatMessage[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'chats', conversation, 'messages'), orderBy('createdAt', 'asc'));
  return onSnapshot(
    q,
    (snapshot) =>
      onMessages(
        snapshot.docs.map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return {
            id: d.id,
            text: data.text,
            senderId: data.senderId,
            createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
          };
        })
      ),
    onError
  );
}
