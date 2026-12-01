// functions/index.js — Cloud Functions Fashioneo (notifications)
//
// 1. sendPushOnNotification : chaque document "notifications" devient un push sur le
//    téléphone du destinataire (si ses réglages l'autorisent).
// 2. notifyColorMatches     : nouvelle annonce -> prévient les membres qui aiment cette couleur.
// 3. notifyFavoriteChanges  : baisse de prix / pièce vendue -> prévient ceux qui l'ont en favori.
//
// Déploiement (plan Blaze obligatoire) : firebase deploy --only functions
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { logger } = require('firebase-functions');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();
const db = getFirestore();

// Titre du push selon le type de notification
const TITLES = {
  offer: 'Nouvelle offre',
  message: 'Nouveau message',
  order: 'Nouvelle commande',
  payment: 'Paiement',
  delivery: 'Livraison',
  favorite: 'Nouveau favori',
  price_drop: 'Baisse de prix',
  sold: 'Pièce vendue',
  color_match: 'Dans tes couleurs',
};

// Réglage (écran Paramètres) qui peut couper ce type de push
const SETTING_FOR_TYPE = {
  message: 'messages',
  color_match: 'colorMatches',
  price_drop: 'priceDrops',
};

// Vrai si l'utilisateur accepte ce type de notification
function accepts(user, type) {
  const setting = SETTING_FOR_TYPE[type];
  if (!setting) return true;
  const settings = (user && user.notificationSettings) || {};
  return settings[setting] !== false;
}

// Crée une notification "système" (sans expéditeur) pour plusieurs utilisateurs
async function notifyUsers(userIds, data) {
  const unique = [...new Set(userIds)].filter(Boolean);
  for (let i = 0; i < unique.length; i += 400) {
    const batch = db.batch();
    unique.slice(i, i + 400).forEach((userId) => {
      batch.set(db.collection('notifications').doc(), {
        userId,
        senderId: '',
        clothingId: '',
        buyerId: '',
        amount: 0,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
        ...data,
      });
    });
    await batch.commit();
  }
  return unique.length;
}

// ---------------------------------------------------------------------------
// 1. Notification -> push sur le téléphone
// ---------------------------------------------------------------------------
exports.sendPushOnNotification = onDocumentCreated('notifications/{id}', async (event) => {
  const notification = event.data && event.data.data();
  if (!notification || !notification.userId) return;

  // Réglages du destinataire
  const userSnap = await db.collection('users').doc(notification.userId).get();
  if (!accepts(userSnap.data(), notification.type)) {
    logger.info('Push coupé par les réglages', { userId: notification.userId, type: notification.type });
    return;
  }

  // Les téléphones du destinataire
  const snapshot = await db
    .collection('pushTokens')
    .where('userId', '==', notification.userId)
    .get();

  const tokens = snapshot.docs.map((d) => d.data().token);
  if (tokens.length === 0) return;

  const result = await getMessaging().sendEachForMulticast({
    tokens,
    notification: {
      title: TITLES[notification.type] || 'Fashioneo',
      body: notification.message,
    },
    data: {
      notificationId: event.params.id,
      type: String(notification.type || ''),
      clothingId: String(notification.clothingId || ''),
      buyerId: String(notification.buyerId || ''),
    },
    android: {
      priority: 'high', // livraison rapide dès que le téléphone a du réseau
      notification: { channelId: 'fashioneo', color: '#A53860' },
    },
  });

  // Supprime les jetons qui ne sont plus valides (app désinstallée)
  const batch = db.batch();
  result.responses.forEach((response, index) => {
    const code = response.error && response.error.code;
    if (
      code === 'messaging/registration-token-not-registered' ||
      code === 'messaging/invalid-registration-token'
    ) {
      batch.delete(snapshot.docs[index].ref);
    }
  });
  await batch.commit();
});

// ---------------------------------------------------------------------------
// 2. Nouvelle annonce -> membres qui ont cette couleur dans leurs préférences
// ---------------------------------------------------------------------------
exports.notifyColorMatches = onDocumentCreated('clothings/{id}', async (event) => {
  const item = event.data && event.data.data();
  if (!item || !item.color) return;

  const users = await db
    .collection('users')
    .where('preferredColor', 'array-contains', item.color)
    .limit(500)
    .get();

  const recipients = users.docs
    .filter((d) => d.id !== item.sellerId && accepts(d.data(), 'color_match'))
    .map((d) => d.id);

  const count = await notifyUsers(recipients, {
    type: 'color_match',
    message: `Nouveau dans tes couleurs (${item.color}) : « ${item.title} » à ${Number(item.price).toLocaleString('fr-FR')} Ar`,
    clothingId: event.params.id,
  });
  logger.info('Couleurs : notifications créées', { clothingId: event.params.id, count });
});

// ---------------------------------------------------------------------------
// 3. Annonce modifiée -> baisse de prix ou pièce vendue : prévenir les favoris
// ---------------------------------------------------------------------------
exports.notifyFavoriteChanges = onDocumentUpdated('clothings/{id}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (!before || !after) return;

  const priceDropped = Number(after.price) < Number(before.price);
  const justSold = after.status === 'vendu' && before.status !== 'vendu';
  if (!priceDropped && !justSold) return;

  // Qui a cette pièce en favori ?
  const favorites = await db
    .collection('favorites')
    .where('clothingId', '==', event.params.id)
    .get();
  const fans = favorites.docs.map((d) => d.data().userId).filter((id) => id !== after.sellerId);
  if (fans.length === 0) return;

  if (justSold) {
    await notifyUsers(fans, {
      type: 'sold',
      message: `« ${after.title} », que tu avais en favori, vient d'être vendue.`,
      clothingId: event.params.id,
    });
    return;
  }

  // Baisse de prix : seulement ceux qui ont activé ce réglage
  const users = await Promise.all(fans.map((id) => db.collection('users').doc(id).get()));
  const recipients = users.filter((u) => accepts(u.data(), 'price_drop')).map((u) => u.id);
  await notifyUsers(recipients, {
    type: 'price_drop',
    message: `Baisse de prix : « ${after.title} » passe de ${Number(before.price).toLocaleString('fr-FR')} à ${Number(after.price).toLocaleString('fr-FR')} Ar`,
    clothingId: event.params.id,
  });
});
