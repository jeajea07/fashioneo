// src/composables/useAuth.ts
// État de connexion partagé par toute l'application
import { computed, ref } from 'vue';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/services/firebase';
import * as authService from '@/services/authService';
import { updateUserProfile } from '@/services/userService';
import { currentUser } from '@/data/currentUser';
import { User, UserChanges } from '@/types/user';

// En dehors de la fonction : le même état pour toutes les pages
const firebaseUser = ref<FirebaseUser | null>(null);
const profile = ref<User | null>(null);
const authReady = ref(false);

// Pendant l'inscription, c'est register() qui crée le profil (évite un doublon)
let registering = false;

let markReady: () => void;
const readyPromise = new Promise<void>((resolve) => (markReady = resolve));

// Recopie les infos utiles dans currentUser (utilisé par les autres pages)
function syncCurrentUser() {
  const user = firebaseUser.value;
  currentUser.id = user?.uid ?? '';
  currentUser.firstName =
    profile.value?.firstName || user?.displayName?.split(' ')[0] || '';
  currentUser.imageUrl = profile.value?.imageUrl || '';
}

// Charge (ou crée s'il manque) le profil Firestore de l'utilisateur connecté
async function loadProfile() {
  const user = auth.currentUser;
  if (!user) return;
  try {
    profile.value = await authService.ensureUserProfile(
      user.uid,
      user.email ?? '',
      user.displayName ?? ''
    );
  } catch (error) {
    console.error('Impossible de charger le profil :', error);
  }
  syncCurrentUser();
}

// Firebase appelle cette fonction au démarrage, à la connexion et à la déconnexion
onAuthStateChanged(auth, async (user) => {
  firebaseUser.value = user;
  if (!user) profile.value = null;
  else if (!registering) await loadProfile();
  syncCurrentUser();
  authReady.value = true;
  markReady();
});

// Attendre que Firebase sache si quelqu'un est connecté (utilisé par le router)
export function waitForAuth() {
  return readyPromise;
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
    syncCurrentUser();
  }

  // Enregistre les modifications dans Firestore puis met à jour l'écran
  async function saveProfile(changes: UserChanges) {
    if (!profile.value) throw new Error('Profil non chargé');
    await updateUserProfile(profile.value.id, changes);
    profile.value = { ...profile.value, ...changes };
    syncCurrentUser();
  }

  return {
    firebaseUser,
    profile,
    authReady,
    isLoggedIn,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    saveProfile,
    reloadProfile: loadProfile,
  };
}
