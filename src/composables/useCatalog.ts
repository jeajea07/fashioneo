import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ref } from 'vue';

import { db } from '@/services/firebase';
import type { Listing } from '@/types/listing';

// Toutes les annonces, mises à jour en temps réel (une seule écoute pour toute l'app)
const items = ref<Listing[]>([]);
const loading = ref(true);
let started = false;

function start() {
  started = true;
  const q = query(collection(db, 'clothings'), orderBy('createdAt', 'desc'));
  onSnapshot(q, (snapshot) => {
    items.value = snapshot.docs.map(
      (d) => ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id }) as Listing
    );
    loading.value = false;
  });
}

export function useCatalog() {
  if (!started) start();

  function findById(id: string) {
    return items.value.find((item) => item.id === id) ?? null;
  }

  return { items, loading, findById };
}
