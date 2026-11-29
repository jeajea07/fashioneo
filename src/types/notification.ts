import { Timestamp } from 'firebase/firestore';

export interface AppNotification {
  id: string;
  userId: string;                                            // le destinataire
  type: 'offer' | 'message' | 'order' | 'payment' | 'info';
  message: string;
  clothingId?: string;
  buyerId?: string;                                          // pour rouvrir la bonne conversation
  amount?: number;
  read: boolean;
  createdAt: Timestamp;
}
