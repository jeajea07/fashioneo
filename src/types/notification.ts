import type { Timestamp } from 'firebase/firestore';

// Tous les cas où un utilisateur est prévenu
export type NotificationType =
  | 'offer'        // un acheteur propose un prix (-> vendeur)
  | 'message'      // nouveau message dans le chat (-> l'autre personne)
  | 'order'        // nouvelle commande (-> vendeur)
  | 'payment'      // total à payer envoyé / paiement reçu (-> acheteur)
  | 'delivery'     // commande livrée (-> acheteur)
  | 'favorite'     // quelqu'un a mis ma pièce en favori (-> vendeur)
  | 'price_drop'   // baisse de prix d'un de mes favoris (Cloud Function)
  | 'sold'         // un de mes favoris vient d'être vendu (Cloud Function)
  | 'color_match'  // nouvelle pièce dans mes couleurs (Cloud Function)
  | 'info';

export interface AppNotification {
  id: string;
  userId: string;                  // le destinataire
  senderId: string;                // qui a déclenché la notification ('' = système)
  type: NotificationType;
  message: string;
  clothingId?: string;
  buyerId?: string;                // pour rouvrir la bonne conversation
  amount?: number;
  read: boolean;
  createdAt: Timestamp;
}
