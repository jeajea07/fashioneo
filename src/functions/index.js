// functions/index.js
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();

// Se déclenche à chaque nouveau document dans "notifications"
exports.sendPushOnNotification = onDocumentCreated('notifications/{id}', async (event) => {
  const notification = event.data && event.data.data();
  if (!notification) return;

  const db = getFirestore();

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
      title: notification.type === 'offer' ? 'Nouvelle offre' : 'Fashioneo',
      body: notification.message,
    },
    data: {
      type: String(notification.type || ''),
      clothingId: String(notification.clothingId || ''),
    },
    android: { priority: 'high' }, // livraison rapide dès que le téléphone a du réseau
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