import { Timestamp } from 'firebase/firestore';

export interface Favorite {
  userId: string;
  clothingId: string;
  createdAt: Timestamp;
}