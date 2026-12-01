// src/data/notificationTitles.ts
// Titre affiché pour chaque type de notification (page, bannière, barre du téléphone)
import type { NotificationType } from '@/types/notification';

export const notificationTitles: Record<NotificationType, string> = {
  offer: 'Nouvelle offre',
  message: 'Nouveau message',
  order: 'Nouvelle commande',
  payment: 'Paiement',
  delivery: 'Livraison',
  favorite: 'Nouveau favori',
  price_drop: 'Baisse de prix',
  sold: 'Pièce vendue',
  color_match: 'Dans tes couleurs',
  info: 'Fashioneo',
};
