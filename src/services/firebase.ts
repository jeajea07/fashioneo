// src/services/firebase.ts
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialise Firebase une seule fois pour toute l'application
const app = initializeApp(firebaseConfig);

// Services utilisés dans Fashioneo
// initializeAuth (au lieu de getAuth) : getAuth peut bloquer dans la WebView Android.
// indexedDB garde la session : l'utilisateur reste connecté après fermeture de l'app.
export const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
export const db = getFirestore(app);    // base de données (annonces, users, favoris...)
export const storage = getStorage(app); // photos des vêtements (voir la remarque sur le plan Blaze)

export default app; // exporte ce fichier donc pas besoin d'acolades

