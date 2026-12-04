// src/services/deliveryActions.ts
// Actions du vendeur sur une livraison : enregistrer (avec notifications) et envoyer le total
import { sendChatMessage } from './chatService';
import type { DeliveryChanges } from './deliveryService';
import { updateDelivery } from './deliveryService';
import { sendNotification } from './notificationService';

import { currentUser } from '@/data/currentUser';
import type { Delivery } from '@/types/delivery';
import { isDeliveryPaid } from '@/types/delivery';

const format = (amount: number) => amount.toLocaleString('fr-FR');

export function deliveryTotal(d: Pick<Delivery, 'productPrice' | 'deliveryFee'>): number {
  return d.productPrice + (d.deliveryFee ?? 0);
}

// Enregistre les changements et prévient l'acheteur (paiement reçu, commande livrée)
export async function saveDelivery(delivery: Delivery, changes: DeliveryChanges): Promise<Delivery> {
  await updateDelivery(delivery.id, changes);
  const updated = { ...delivery, ...changes };

  const notify = (type: 'payment' | 'delivery', message: string) =>
    sendNotification({
      userId: delivery.buyerId,
      type,
      message,
      clothingId: delivery.clothingId,
      buyerId: delivery.buyerId,
    }).catch(() => {});

  if (!isDeliveryPaid(delivery) && isDeliveryPaid(updated)) {
    notify('payment', `Paiement reçu pour « ${delivery.productTitle} ». Merci !`);
  }
  if (delivery.deliveryStatus !== 'termine' && updated.deliveryStatus === 'termine') {
    notify('delivery', `Ta commande « ${delivery.productTitle} » a été livrée.`);
  }
  return updated;
}

// Envoie le détail du total dans le chat, avec une notification
export async function sendTotalToBuyer(delivery: Delivery): Promise<void> {
  const fee = delivery.deliveryFee ?? 0;
  const totalAmount = deliveryTotal(delivery);

  const text =
    `Bonjour ${delivery.buyerName}, voici le détail de ta commande « ${delivery.productTitle} » :\n` +
    `- Article : ${format(delivery.productPrice)} Ar\n` +
    `- Livraison : ${format(fee)} Ar\n` +
    `- Total à payer : ${format(totalAmount)} Ar\n` +
    `Comment préfères-tu payer : Mvola, Orange Money ou à la livraison ?`;

  await sendChatMessage({
    clothingId: delivery.clothingId,
    sellerId: delivery.sellerId,
    buyerId: delivery.buyerId,
    senderId: currentUser.id,
    text,
    clothingTitle: delivery.productTitle,
  });

  sendNotification({
    userId: delivery.buyerId,
    type: 'payment',
    message: `${currentUser.firstName} t'a envoyé le total à payer : ${format(totalAmount)} Ar`,
    clothingId: delivery.clothingId,
    buyerId: delivery.buyerId,
    amount: totalAmount,
  }).catch(() => {});
}
