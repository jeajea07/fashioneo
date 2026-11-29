// src/composables/useCatalog.ts
// Toutes les annonces Firestore, mises à jour en temps réel (partagées par toutes les pages)
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { ref } from 'vue';

import { db } from '@/services/firebase';
import type { Listing } from '@/types/listing';

const items = ref<Listing[]>([]);
const loading = ref(true);
const error = ref(false);
let unsubscribe: Unsubscribe | null = null;

// Démarre l'écoute une seule fois pour toute l'application
function start() {
  if (unsubscribe) return;
  const q = query(collection(db, 'clothings'), orderBy('createdAt', 'desc'));
  unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      // "estimate" : une annonce qu'on vient de publier a déjà une date
      items.value = snapshot.docs.map(
        (d) => ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id }) as Listing
      );
      loading.value = false;
      error.value = false;
    },
    (e) => {
      console.error('Catalogue indisponible :', e);
      loading.value = false;
      error.value = true;
    }
  );
}

export function useCatalog(): {
  items: typeof items;
  loading: typeof loading;
  error: typeof error;
  findById: (id: string) => Listing | null;
} {
  start();
  const findById = (id: string) => items.value.find((item) => item.id === id) ?? null;
  return { items, loading, error, findById };
}
