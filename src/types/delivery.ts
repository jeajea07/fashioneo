// src/types/delivery.ts
import type { Timestamp } from 'firebase/firestore';

export interface Delivery {
  id: string;
  clothingId: string;
  sellerId: string;
  buyerId: string;
  buyerName: string;
  phone: string;
  city: string;
  address: string;
  note: string;
  productTitle: string;
  productPrice: number;               // prix de l'article en Ar
  deliveryFee: number | null;         // null tant que le vendeur n'a pas fixé les frais
  paymentReference: string;           // référence Mvola / Orange Money
  paid?: boolean;                     // absent = payé si une référence est saisie
  deliveryDate?: string;              // date prévue / réelle (AAAA-MM-JJ)
  deliveryStatus: 'en_cours' | 'termine';
  createdAt: Timestamp;
}

// Payé : choix explicite du vendeur, sinon une référence de paiement saisie
export function isDeliveryPaid(d: Pick<Delivery, 'paid' | 'paymentReference'>): boolean {
  return d.paid ?? d.paymentReference.trim() !== '';
}

// Statut d'une commande vue depuis les messages
export type OrderStatus = 'En attente' | 'Confirmée' | 'Livrée';

export function orderStatus(d: Delivery): OrderStatus {
  if (d.deliveryStatus === 'termine') return 'Livrée';
  if (d.deliveryFee !== null || isDeliveryPaid(d)) return 'Confirmée';
  return 'En attente';
}
