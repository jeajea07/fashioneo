import { onAuthStateChanged } from 'firebase/auth';
import type { User as FirebaseUser } from 'firebase/auth';
import { computed, ref } from 'vue';

import { currentUser } from '@/data/currentUser';
import * as authService from '@/services/authService';
import { auth } from '@/services/firebase';
import { updateUserProfile } from '@/services/userService';
import type { User, UserChanges } from '@/types/user';

const firebaseUser = ref<FirebaseUser | null>(null);
const profile = ref<User | null>(null);

// Pendant l'inscription, c'est register() qui crée le profil
let registering = false;

function updateCurrentUser() {
  currentUser.id = firebaseUser.value?.uid ?? '';
  currentUser.firstName = profile.value?.firstName ?? '';
  currentUser.imageUrl = profile.value?.imageUrl ?? '';
}

async function loadProfile() {
  const user = auth.currentUser;
  if (!user) return;
  try {
    profile.value = await authService.ensureUserProfile(user.uid, user.email ?? '', user.displayName ?? '');
  } catch (error) {
    console.error('Impossible de charger le profil :', error);
  }
  updateCurrentUser();
}

let profileLoading = Promise.resolve();

onAuthStateChanged(auth, (user) => {
  firebaseUser.value = user;
  updateCurrentUser();
  if (!user) {
    profile.value = null;
  } else if (!registering) {
    profileLoading = loadProfile();
  }
});

// Utilisé par le routeur : attend de savoir qui est connecté et que son profil soit chargé
export function waitForAuth() {
  return new Promise<void>((resolve) => {
    const stop = onAuthStateChanged(auth, async () => {
      stop();
      await profileLoading;
      resolve();
    });
  });
}

export function useAuth() {
  const isLoggedIn = computed(() => firebaseUser.value !== null);

  async function signUp(fullName: string, email: string, password: string) {
    registering = true;
    try {
      await authService.register(fullName, email, password);
    } finally {
      registering = false;
    }
    await loadProfile();
  }

  async function signIn(email: string, password: string) {
    await authService.login(email, password);
    await loadProfile();
  }

  async function signInWithGoogle() {
    await authService.loginWithGoogle();
    await loadProfile();
  }

  async function signOut() {
    await authService.logout();
    profile.value = null;
    updateCurrentUser();
  }

  async function saveProfile(changes: UserChanges) {
    if (!profile.value) throw new Error('Profil non chargé');
    await updateUserProfile(profile.value.id, changes);
    profile.value = { ...profile.value, ...changes };
    updateCurrentUser();
  }

  return {
    firebaseUser,
    profile,
    isLoggedIn,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    saveProfile,
    reloadProfile: loadProfile,
  };
}
