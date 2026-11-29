import { Timestamp } from 'firebase/firestore';

export interface Clothes {
  id: string;
  title: string;
  description: string;
  size: string;
  color: string;
  price: number;                    // en Ar
  imageUrls: string[];              // plusieurs photos
  categoryId: number;               // 1 = Robes, 2 = Hauts, 3 = Pantalons...
  condition: 'neuf' | 'occasion';
  sellerId: string;                 // uid du vendeur
  createdAt: Timestamp;
}