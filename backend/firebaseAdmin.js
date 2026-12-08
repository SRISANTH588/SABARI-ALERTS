// firebaseAdmin.js - Firebase Admin SDK initialization

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'sabari-alerts'
});

const db = admin.firestore();

module.exports = { admin, db };
