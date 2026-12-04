import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

// initializeAuth garde la session sur Android (getAuth peut bloquer dans la WebView)
export const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
export const db = getFirestore(app);
export const storage = getStorage(app);

// Un envoi de photo qui échoue s'arrête après 20 s (au lieu de plusieurs minutes)
storage.maxUploadRetryTime = 20000;
storage.maxOperationRetryTime = 20000;

if (import.meta.env.VITE_USE_EMULATOR === 'true') {
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, 'localhost', 8085);
  connectStorageEmulator(storage, 'localhost', 9199);
}

export default app;
