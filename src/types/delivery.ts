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
  productPrice: number;
  deliveryFee: number | null;
  paymentReference: string;
  paid?: boolean;
  deliveryDate?: string;
  deliveryStatus: 'en_cours' | 'termine';
  createdAt: Timestamp;
}

export function isDeliveryPaid(d: Pick<Delivery, 'paid' | 'paymentReference'>): boolean {
  return d.paid ?? d.paymentReference.trim() !== '';
}

export type OrderStatus = 'En attente' | 'Confirmée' | 'Livrée';

export function orderStatus(d: Delivery): OrderStatus {
  if (d.deliveryStatus === 'termine') return 'Livrée';
  if (d.deliveryFee !== null || isDeliveryPaid(d)) return 'Confirmée';
  return 'En attente';
}
