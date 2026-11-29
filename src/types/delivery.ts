// src/types/delivery.ts
import { Timestamp } from 'firebase/firestore';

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
  paymentReference: string;           // vide = pas payé, rempli = payé
  deliveryStatus: 'en_cours' | 'termine';
  createdAt: Timestamp;
}
