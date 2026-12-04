import { reactive } from 'vue';

import { getUserProfile } from '@/services/userService';
import type { User } from '@/types/user';

// Profils déjà chargés (null = en cours de chargement ou introuvable)
const cache = reactive<Record<string, User | null>>({});

export interface PublicUser {
  id: string;
  name: string;
  handle: string;
  city: string;
  imageUrl: string;
  verified: boolean;
}

export function userInfo(id: string, fallback = 'Utilisateur'): PublicUser {
  if (id && !(id in cache)) {
    cache[id] = null;
    getUserProfile(id)
      .then((user) => (cache[id] = user))
      .catch((error) => console.error(error));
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
