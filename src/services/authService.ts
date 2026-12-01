// src/services/authService.ts
// Connexion / inscription avec Firebase Authentication
import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  reauthenticateWithCredential,
  updatePassword,
  EmailAuthProvider,
} from 'firebase/auth';
import type { User as FirebaseUser } from 'firebase/auth';

import { auth } from './firebase';
import {
  createUserProfile, defaultProfile, findFreeUsername, getUserProfile, makeUsername,
} from './userService';

import type { User } from '@/types/user';

// "Jeannie Rakoto Be" -> prénom "Jeannie", nom "Rakoto Be"
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  return { firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') };
}

// Crée le profil Firestore s'il n'existe pas encore (inscription, 1re connexion Google...)
export async function ensureUserProfile(
  uid: string,
  email: string,
  fullName: string
): Promise<User | null> {
  const existing = await getUserProfile(uid);
  if (existing) return existing;

  const { firstName, lastName } = splitFullName(fullName || email.split('@')[0]);
  const profile = defaultProfile(uid, email, firstName, lastName);
  profile.username = await findFreeUsername(makeUsername(firstName, lastName), uid);
  await createUserProfile(uid, profile);
  return await getUserProfile(uid);
}

// Inscription : compte Firebase Auth + document users/{uid}
export async function register(
  fullName: string,
  email: string,
  password: string
): Promise<FirebaseUser> {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(credential.user, { displayName: fullName.trim() });
  await ensureUserProfile(credential.user.uid, email.trim(), fullName);
  return credential.user;
}

export async function login(email: string, password: string): Promise<FirebaseUser> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

// Google : fonctionne dans le navigateur seulement (la popup est bloquée dans l'APK)
export async function loginWithGoogle(): Promise<FirebaseUser> {
  const credential = await signInWithPopup(auth, new GoogleAuthProvider());
  const user = credential.user;
  await ensureUserProfile(user.uid, user.email ?? '', user.displayName ?? '');
  return user;
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

// Firebase demande de retaper l'ancien mot de passe avant d'en mettre un nouveau
export async function changePassword(oldPassword: string, newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Non connecté');
  const credential = EmailAuthProvider.credential(user.email, oldPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

// Traduit les erreurs Firebase en messages compréhensibles
export function translateAuthError(error: unknown): string {
  const code = error instanceof FirebaseError ? error.code : '';
  const messages: Record<string, string> = {
    'auth/invalid-email': 'Adresse email invalide.',
    'auth/invalid-credential': 'Email ou mot de passe incorrect.',
    'auth/wrong-password': 'Email ou mot de passe incorrect.',
    'auth/user-not-found': 'Email ou mot de passe incorrect.',
    'auth/missing-password': 'Entre ton mot de passe.',
    'auth/email-already-in-use': 'Cet email a déjà un compte.',
    'auth/weak-password': 'Le mot de passe doit contenir au moins 6 caractères.',
    'auth/network-request-failed': 'Pas de connexion internet.',
    'auth/too-many-requests': 'Trop d\'essais. Réessaie dans quelques minutes.',
    'auth/popup-closed-by-user': 'Connexion Google annulée.',
    'auth/operation-not-allowed': 'Cette méthode de connexion n\'est pas activée.',
    'auth/requires-recent-login': 'Reconnecte-toi puis réessaie.',
    // Problèmes de configuration du projet Firebase (pas de l'utilisateur)
    'auth/configuration-not-found':
      'Connexion indisponible : Authentication n\'est pas activé dans Firebase (Email/Mot de passe).',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      'Clé Firebase invalide : vérifie le fichier .env puis recompile l\'app.',
    'auth/invalid-api-key': 'Clé Firebase invalide : vérifie le fichier .env puis recompile l\'app.',
    'permission-denied': 'Accès refusé par la base de données (règles Firestore non publiées ?).',
    unavailable: 'Base de données injoignable. Vérifie ta connexion.',
  };

  // Toujours visible dans la console (chrome://inspect sur téléphone) pour le diagnostic
  console.error('Erreur Firebase :', code || error);

  // Code inconnu : on l'affiche pour pouvoir le chercher
  return messages[code] ?? `Une erreur est survenue${code ? ` (${code})` : ''}. Réessaie.`;
}
