// firebase-messaging-sw.js
// This file MUST be at the root of your project

importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCWdYtwQdnE5LoZb5dMmWn-PEMIznw8F4g",
  authDomain: "sabari-alerts.firebaseapp.com",
  projectId: "sabari-alerts",
  storageBucket: "sabari-alerts.firebasestorage.app",
  messagingSenderId: "241775841600",
  appId: "1:241775841600:web:86d80da076c72a3ae56aa5"
});

const messaging = firebase.messaging();

// Handle background push notifications
messaging.onBackgroundMessage(payload => {
  const { title, body } = payload.notification;
  self.registration.showNotification(title, {
    body,
    icon: '/SABARI-ALERTS/icon.png',
    badge: '/SABARI-ALERTS/icon.png'
  });
});
