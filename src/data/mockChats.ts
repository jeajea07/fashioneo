// src/data/mockChats.ts
import { reactive } from 'vue';

export interface ChatMessage {
  text: string;
  senderId: string;
  createdAt: number;
}

// Toutes les conversations (plus tard : Firestore, avec onSnapshot pour le temps réel)
export const mockChats = reactive<Record<string, ChatMessage[]>>({});

// Une conversation = un vêtement + un acheteur
export function conversationId(clothingId: string, buyerId: string) {
  return clothingId + '_' + buyerId;
}

// Ajoute un message dans une conversation
export function addChatMessage(conversation: string, senderId: string, text: string) {
  if (!mockChats[conversation]) {
    mockChats[conversation] = [];
  }
  mockChats[conversation].push({ text, senderId, createdAt: Date.now() });
}
