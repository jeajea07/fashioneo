// src/services/emulators.ts
// Tests en local : si VITE_USE_EMULATOR=true, l'app parle aux émulateurs Firebase
// (npx firebase-tools emulators:start) au lieu de la vraie base.
import { connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator } from 'firebase/firestore';
import { connectStorageEmulator } from 'firebase/storage';

import { auth, db, storage } from './firebase';

if (import.meta.env.VITE_USE_EMULATOR === 'true') {
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, 'localhost', 8085); // 8080 est souvent pris (Tomcat)
  connectStorageEmulator(storage, 'localhost', 9199);
  console.info('Firebase : émulateurs locaux utilisés');
}
