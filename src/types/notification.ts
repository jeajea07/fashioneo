import type { Timestamp } from 'firebase/firestore';

export type NotificationType =
  | 'offer'
  | 'message'
  | 'order'
  | 'payment'
  | 'delivery'
  | 'favorite'
  | 'price_drop'
  | 'sold'
  | 'color_match'
  | 'info';

export interface AppNotification {
  id: string;
  userId: string;
  senderId: string;
  type: NotificationType;
  message: string;
  clothingId?: string;
  buyerId?: string;
  amount?: number;
  read: boolean;
  createdAt: Timestamp;
}
