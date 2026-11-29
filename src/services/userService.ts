// src/services/userService.ts
// Profil utilisateur dans Firestore (collection "users", id du document = uid)
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, query, where, limit,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';

import { db, storage } from './firebase';

import type { User, UserChanges } from '@/types/user';

const usersRef = collection(db, 'users');

// Valeurs par défaut d'un nouveau profil
export type NewUserProfile = Omit<User, 'createdAt' | 'updatedAt'>;

export function defaultProfile(
  uid: string,
  email: string,
  firstName: string,
  lastName: string
): NewUserProfile {
  return {
    id: uid,
    firstName,
    lastName,
    username: '',
    email,
    phone: '',
    city: '',
    bio: '',
    imageUrl: '',
    preferredColor: [],
    preferredSizes: [],
    preferredCategories: [],
    verified: false,
    rating: 0,
    reviewCount: 0,
    language: 'Français',
    notificationSettings: { messages: true, colorMatches: true, priceDrops: false },
  };
}

// Crée le document users/{uid}
export async function createUserProfile(
  uid: string,
  data: NewUserProfile
): Promise<void> {
  await setDoc(doc(db, 'users', uid), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// Lit un profil (null s'il n'existe pas)
export async function getUserProfile(uid: string): Promise<User | null> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) return null;
  return { ...snapshot.data(), id: snapshot.id } as User;
}

// Modifie quelques champs du profil
export async function updateUserProfile(uid: string, changes: UserChanges): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { ...changes, updatedAt: serverTimestamp() });
}

// Vrai si le pseudo est déjà utilisé par quelqu'un d'autre
export async function isUsernameTaken(username: string, myUid: string): Promise<boolean> {
  const q = query(usersRef, where('username', '==', username), limit(2));
  const snapshot = await getDocs(q);
  return snapshot.docs.some((d) => d.id !== myUid);
}

// "Jeannie Rakoto" -> "jeannie.rakoto" (sans accents ni caractères spéciaux)
export function makeUsername(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')    // enlève les accents
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '.')        // espaces et symboles -> point
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 24) || 'utilisateur';
}

// Trouve un pseudo libre : jeannie.rakoto, jeannie.rakoto2, jeannie.rakoto3...
export async function findFreeUsername(base: string, myUid: string): Promise<string> {
  let candidate = base;
  for (let i = 2; i < 50 && (await isUsernameTaken(candidate, myUid)); i++) {
    candidate = `${base}${i}`;
  }
  return candidate;
}

// Envoie la photo de profil (data URL déjà réduite) et renvoie l'URL à enregistrer.
// Si Storage n'est pas disponible (plan gratuit Spark), on garde la petite
// image en data URL directement dans le profil (environ 30 Ko).
export async function uploadAvatar(uid: string, dataUrl: string): Promise<string> {
  try {
    const avatarRef = ref(storage, `avatars/${uid}/avatar.jpg`);
    const upload = async () => {
      await uploadString(avatarRef, dataUrl, 'data_url');
      return await getDownloadURL(avatarRef);
    };
    // Storage réessaie longtemps en cas de problème : on abandonne après 20 s
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 20000)
    );
    return await Promise.race([upload(), timeout]);
  } catch (error) {
    console.warn('Storage indisponible, photo gardée dans Firestore :', error);
    return dataUrl;
  }
}
