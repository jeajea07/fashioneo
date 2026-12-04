import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, query, where, limit,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from './firebase';
import { uploadDataUrl } from './photoUpload';

import type { User, UserChanges } from '@/types/user';

const usersRef = collection(db, 'users');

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

export async function getUserProfile(uid: string): Promise<User | null> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) return null;
  return { ...snapshot.data(), id: snapshot.id } as User;
}

export async function updateUserProfile(uid: string, changes: UserChanges): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { ...changes, updatedAt: serverTimestamp() });
}

export async function isUsernameTaken(username: string, myUid: string): Promise<boolean> {
  const q = query(usersRef, where('username', '==', username), limit(2));
  const snapshot = await getDocs(q);
  return snapshot.docs.some((d) => d.id !== myUid);
}

export function makeUsername(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 24) || 'utilisateur';
}

export async function findFreeUsername(base: string, myUid: string): Promise<string> {
  let candidate = base;
  let number = 2;
  while (await isUsernameTaken(candidate, myUid)) {
    candidate = base + number;
    number++;
  }
  return candidate;
}

export async function uploadAvatar(uid: string, dataUrl: string): Promise<string> {
  return uploadDataUrl(`avatars/${uid}/avatar.jpg`, dataUrl);
}
