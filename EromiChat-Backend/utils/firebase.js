const admin = require('firebase-admin');

let firebaseApp = null;

const initializeFirebase = () => {
  if (firebaseApp) return firebaseApp;

  if (!process.env.FIREBASE_PROJECT_ID) {
    console.warn('[Firebase] FIREBASE_PROJECT_ID not set — push notifications disabled.');
    return null;
  }

  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });

  console.log('[Firebase] Initialized');
  return firebaseApp;
};

const sendPushNotification = async ({ token, title, body, data = {} }) => {
  const app = initializeFirebase();
  if (!app) return;

  try {
    await admin.messaging().send({
      token,
      notification: { title, body },
      data,
    });
  } catch (err) {
    console.error('[Firebase] Push notification failed:', err.message);
  }
};

module.exports = { initializeFirebase, sendPushNotification };
