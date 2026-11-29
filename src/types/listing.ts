// src/types/listing.ts
// Une annonce gérée par son vendeur (écran Vendre / Mon annonce)
import type { Timestamp } from 'firebase/firestore';

import type { Clothes } from './clothes';

export type ListingStatus = 'en_vente' | 'reserve' | 'vendu';

export const statusLabels: Record<ListingStatus, string> = {
  en_vente: 'En vente',
  reserve: 'Réservé',
  vendu: 'Vendu',
};

// Le vêtement + les champs propres à la vente (absents des anciennes annonces)
export type Listing = Clothes & {
  status?: ListingStatus;
  views?: number;
  favoritesCount?: number;
  messagesCount?: number;
  updatedAt?: Timestamp;
};

// Les champs remplis dans le formulaire
export interface ListingFields {
  title: string;
  description: string;
  categoryId: number;
  size: string;
  color: string;
  condition: 'neuf' | 'occasion';
  price: number;
  status: ListingStatus;
}
