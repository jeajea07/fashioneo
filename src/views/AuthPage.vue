<!-- src/views/AuthPage.vue — Connexion / Inscription -->
<template>
  <ion-page>
    <ion-content>
      <div class="auth">
        <!-- Bandeau illustré -->
        <section class="auth-art">
          <span class="orb orb-one" />
          <span class="orb orb-two" />
          <img src="/logo.png" alt="fashioneo" class="auth-logo" />
          <p class="auth-eyebrow">La mode a une seconde vie</p>
          <h1>Ton style.<br />Ta seconde chance.</h1>
          <p class="auth-sub">Découvre, vends et partage des pièces uniques.</p>
        </section>

        <section class="auth-card">
          <!-- Onglets Connexion / Inscription -->
          <div class="segmented">
            <button :class="{ active: mode === 'login' }" @click="setMode('login')">Connexion</button>
            <button :class="{ active: mode === 'signup' }" @click="setMode('signup')">Inscription</button>
          </div>

          <!-- Formulaire de connexion -->
          <form v-if="mode === 'login'" class="form-stack" novalidate @submit.prevent="onLogin">
            <label>
              Email
              <input v-model="email" type="email" autocomplete="email" placeholder="exemple@email.com" />
            </label>
            <label>
              Mot de passe
              <span class="password">
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="••••••••"
                />
                <button type="button" class="eye" aria-label="Afficher le mot de passe" @click="showPassword = !showPassword">
                  <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" />
                </button>
              </span>
            </label>
            <button type="button" class="forgot" @click="onForgotPassword">Mot de passe oublié ?</button>
            <p class="form-error">{{ error }}</p>
            <button class="fo-btn" type="submit" :disabled="loading">
              <ion-spinner v-if="loading" name="crescent" />
              <span v-else>Se connecter</span>
            </button>
          </form>

          <!-- Formulaire d'inscription -->
          <form v-else class="form-stack" novalidate @submit.prevent="onSignup">
            <label>
              Nom complet
              <input v-model="fullName" autocomplete="name" placeholder="Ton nom" />
            </label>
            <label>
              Email
              <input v-model="email" type="email" autocomplete="email" placeholder="exemple@email.com" />
            </label>
            <label>
              Mot de passe
              <span class="password">
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  placeholder="6 caractères minimum"
                />
                <button type="button" class="eye" aria-label="Afficher le mot de passe" @click="showPassword = !showPassword">
                  <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" />
                </button>
              </span>
            </label>
            <label>
              Confirmer le mot de passe
              <input
                v-model="confirm"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="Répète ton mot de passe"
              />
            </label>
            <p class="form-error">{{ error }}</p>
            <button class="fo-btn" type="submit" :disabled="loading">
              <ion-spinner v-if="loading" name="crescent" />
              <span v-else>Créer mon compte</span>
            </button>
          </form>

          <!-- Google : seulement dans le navigateur (bloqué dans l'APK) -->
          <template v-if="!isNative">
            <div class="divider"><span>ou continuer avec</span></div>
            <button class="fo-btn google" :disabled="loading" @click="onGoogle">
              <b>G</b> Continuer avec Google
            </button>
          </template>

          <p class="auth-note">En continuant, tu acceptes les conditions d'utilisation de Fashioneo.</p>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonIcon, IonSpinner, alertController } from '@ionic/vue';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { resetPassword, translateAuthError } from '@/services/authService';
import { validateLogin, validateSignup } from '@/utils/authValidation';

const router = useRouter();
const { signIn, signUp, signInWithGoogle } = useAuth();
const { showToast } = useToast();
const isNative = Capacitor.isNativePlatform();

const mode = ref<'login' | 'signup'>('login');
const fullName = ref('');
const email = ref('');
const password = ref('');
const confirm = ref('');
const showPassword = ref(false);
const error = ref('');
const loading = ref(false);

function setMode(newMode: 'login' | 'signup') {
  mode.value = newMode;
  error.value = '';
  password.value = '';
  confirm.value = '';
}

// Lance une action Firebase avec le spinner (empêche le double clic)
async function run(action: () => Promise<void>, welcome: string) {
  loading.value = true;
  error.value = '';
  try {
    await action();
    showToast(welcome);
    router.replace('/home');
  } catch (e) {
    error.value = translateAuthError(e);
  } finally {
    loading.value = false;
  }
}

function onLogin() {
  error.value = validateLogin(email.value, password.value);
  if (error.value) return;
  run(() => signIn(email.value, password.value), 'Bienvenue sur Fashioneo !');
}

function onSignup() {
  error.value = validateSignup(fullName.value, email.value, password.value, confirm.value);
  if (error.value) return;
  run(() => signUp(fullName.value, email.value, password.value), 'Ton compte a été créé !');
}

function onGoogle() {
  run(() => signInWithGoogle(), 'Bienvenue sur Fashioneo !');
}

async function onForgotPassword() {
  const alert = await alertController.create({
    header: 'Mot de passe oublié',
    message: 'Entre ton email, on t\'envoie un lien pour choisir un nouveau mot de passe.',
    inputs: [{ name: 'email', type: 'email', placeholder: 'exemple@email.com', value: email.value }],
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Envoyer',
        handler: (data: { email: string }) => {
          if (!data.email.includes('@')) {
            showToast('Adresse email invalide.');
            return false; // garde l'alerte ouverte
          }
          resetPassword(data.email)
            .then(() => showToast('Email envoyé. Regarde aussi dans les spams.'))
            .catch((e) => showToast(translateAuthError(e)));
        },
      },
    ],
  });
  await alert.present();
}
</script>

<style scoped>
.auth {
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  padding-bottom: 28px;
  background: var(--surface);
}

.auth-art {
  position: relative;
  overflow: hidden;
  min-height: 290px;
  padding: calc(36px + env(safe-area-inset-top, 0px)) 27px 60px;
  background: var(--gradient-header);
  color: white;
}

.orb {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
}
.orb-one { top: -60px; right: -50px; width: 200px; height: 200px; }
.orb-two { bottom: -40px; left: -30px; width: 140px; height: 140px; }

.auth-logo {
  position: relative;
  height: 48px;
  border-radius: 12px;
  box-shadow: 0 4px 14px rgba(69, 9, 32, 0.2);
}

.auth-eyebrow {
  margin: 14px 0 6px;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.auth-art h1 {
  margin: 0 0 8px;
  font-size: 2rem;
  font-weight: 800;
  line-height: 1.1;
}

.auth-sub {
  margin: 0;
  font-size: 0.85rem;
  opacity: 0.92;
}

.auth-card {
  position: relative;
  margin: -32px 16px 0;
  padding: 20px;
  border-radius: 22px;
  background: white;
  box-shadow: 0 12px 32px rgba(69, 9, 32, 0.09);
}

.segmented {
  display: flex;
  margin-bottom: 18px;
  padding: 4px;
  border-radius: 12px;
  background: #fff1ef;
}

.segmented button {
  flex: 1;
  padding: 10px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: rgba(69, 9, 32, 0.55);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
}

.segmented button.active {
  background: white;
  color: var(--berry-crush);
  box-shadow: 0 2px 8px rgba(69, 9, 32, 0.08);
}

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--night-bordeaux);
  font-size: 0.8rem;
  font-weight: 600;
}

input {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid rgba(165, 56, 96, 0.25);
  border-radius: 12px;
  outline: none;
  background: var(--surface);
  color: var(--night-bordeaux);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 400;
}

input:focus {
  border-color: var(--berry-crush);
}

.password {
  position: relative;
  display: block;
}

.password input {
  padding-right: 44px;
}

.eye {
  position: absolute;
  top: 50%;
  right: 8px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  background: transparent;
  color: var(--berry-crush);
  font-size: 1.1rem;
  transform: translateY(-50%);
}

.forgot {
  align-self: flex-end;
  margin-top: -4px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--link-color);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
}

.form-error {
  min-height: 1em;
  margin: 0;
  color: #bd244b;
  font-size: 0.78rem;
}

.fo-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 48px;
  border: 0;
  border-radius: 999px;
  background: var(--berry-crush);
  color: white;
  font: inherit;
  font-weight: 700;
}

.fo-btn:disabled {
  opacity: 0.7;
}

.fo-btn ion-spinner {
  color: white;
}

.fo-btn.google {
  border: 1px solid rgba(165, 56, 96, 0.2);
  background: white;
  color: var(--night-bordeaux);
}

.fo-btn.google b {
  color: #4285f4;
  font-size: 1.1rem;
}

.divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 16px 0;
  color: rgba(69, 9, 32, 0.45);
  font-size: 0.72rem;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(165, 56, 96, 0.15);
}

.auth-note {
  margin: 14px 0 0;
  color: rgba(69, 9, 32, 0.5);
  font-size: 0.7rem;
  text-align: center;
}
</style>
