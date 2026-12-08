// notify.js - Sends FCM push notifications to all subscribed users

const { admin, db } = require('./firebaseAdmin');

async function notifyAllUsers(date, count) {
  try {
    // Get all FCM tokens from Firestore
    const snapshot = await db.collection('fcm_tokens').get();

    if (snapshot.empty) {
      console.log('[Notify] No subscribers found.');
      return;
    }

    const tokens = snapshot.docs.map(doc => doc.data().token).filter(Boolean);
    console.log(`[Notify] Sending to ${tokens.length} subscribers...`);

    const message = {
      notification: {
        title: '🛕 Sabarimala Tickets Released!',
        body: `${count} tickets available for ${date}. Book now!`
      },
      data: {
        date,
        count: String(count),
        url: 'https://www.sabarimalaonline.org/'
      },
      tokens
    };

    const response = await admin.messaging().sendEachForMulticast(message);
    console.log(`[Notify] Sent: ${response.successCount} success, ${response.failureCount} failed`);

    // Clean up invalid tokens
    const invalidTokens = [];
    response.responses.forEach((res, i) => {
      if (!res.success) {
        const code = res.error?.code;
        if (code === 'messaging/invalid-registration-token' ||
            code === 'messaging/registration-token-not-registered') {
          invalidTokens.push(tokens[i]);
        }
      }
    });

    if (invalidTokens.length > 0) {
      const batch = db.batch();
      invalidTokens.forEach(token => {
        batch.delete(db.collection('fcm_tokens').doc(token));
      });
      await batch.commit();
      console.log(`[Notify] Removed ${invalidTokens.length} invalid tokens`);
    }

  } catch (err) {
    console.error('[Notify] Error sending notifications:', err.message);
  }
}

module.exports = { notifyAllUsers };
