// firebase-config.js
// Replace all values below with your Firebase project config

const firebaseConfig = {
  apiKey: "AIzaSyCWdYtwQdnE5LoZb5dMmWn-PEMIznw8F4g",
  authDomain: "sabari-alerts.firebaseapp.com",
  projectId: "sabari-alerts",
  storageBucket: "sabari-alerts.firebasestorage.app",
  messagingSenderId: "241775841600",
  appId: "1:241775841600:web:86d80da076c72a3ae56aa5",
  measurementId: "G-9890JRFJQL"
};

// Your VAPID key from Firebase Console > Project Settings > Cloud Messaging
const VAPID_KEY = "BDK4S4yWlWfPtkICM8jlbJh9rN1hnN7kJJlLySRONisxh3XxxSo1ILDm4MDN1aY6_G8Le5A93fIbedvLFL_gVsQ";

// Init Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const messaging = firebase.messaging();
