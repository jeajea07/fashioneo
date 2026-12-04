import type { Timestamp } from 'firebase/firestore';

export interface Clothes {
  id: string;
  title: string;
  description: string;
  size: string;
  color: string;
  price: number;
  imageUrls: string[];
  categoryId: number;
  condition: 'neuf' | 'occasion';
  sellerId: string;
  createdAt: Timestamp;
}