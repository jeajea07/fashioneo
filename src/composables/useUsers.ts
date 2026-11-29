// src/composables/useUsers.ts
// Infos publiques des autres utilisateurs (vendeurs, clients), gardées en mémoire
import { reactive } from 'vue';

import { getUserProfile } from '@/services/userService';
import type { User } from '@/types/user';

const cache = reactive<Record<string, User | null>>({});
const pending = new Set<string>();

export interface PublicUser {
  id: string;
  name: string;
  handle: string;
  city: string;
  imageUrl: string;
  verified: boolean;
}

// Lecture réactive : renvoie tout de suite une valeur par défaut, puis le vrai profil une fois chargé
export function userInfo(id: string, fallback = 'Utilisateur'): PublicUser {
  if (id && !(id in cache) && !pending.has(id)) {
    pending.add(id);
    getUserProfile(id)
      .then((user) => (cache[id] = user))
      .catch(() => (cache[id] = null))
      .finally(() => pending.delete(id));
  }
  const user = cache[id];
  return {
    id,
    name: user ? `${user.firstName} ${user.lastName}`.trim() : fallback,
    handle: user?.username ? '@' + user.username : '',
    city: user?.city ?? '',
    imageUrl: user?.imageUrl ?? '',
    verified: user?.verified ?? false,
  };
}
