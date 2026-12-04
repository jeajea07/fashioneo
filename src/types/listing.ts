import type { Timestamp } from 'firebase/firestore';

import type { Clothes } from './clothes';

export type ListingStatus = 'en_vente' | 'reserve' | 'vendu';

export const statusLabels: Record<ListingStatus, string> = {
  en_vente: 'En vente',
  reserve: 'Réservé',
  vendu: 'Vendu',
};

export type Listing = Clothes & {
  status?: ListingStatus;
  views?: number;
  favoritesCount?: number;
  messagesCount?: number;
  updatedAt?: Timestamp;
};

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
