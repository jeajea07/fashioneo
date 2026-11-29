<!-- src/views/SettingsPage.vue — Paramètres -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page">
        <PageHeader eyebrow="Personnalisation" title="Paramètres" fallback="/profile" />

        <div v-if="profile" class="pf-panel">
          <h3>Notifications</h3>
          <label class="row">
            Nouveaux messages
            <ion-toggle :checked="notif.messages" @ionChange="setNotif('messages', $event.detail.checked)" />
          </label>
          <label class="row">
            Nouveaux articles dans mes couleurs
            <ion-toggle :checked="notif.colorMatches" @ionChange="setNotif('colorMatches', $event.detail.checked)" />
          </label>
          <label class="row">
            Baisses de prix
            <ion-toggle :checked="notif.priceDrops" @ionChange="setNotif('priceDrops', $event.detail.checked)" />
          </label>

          <h3 class="spaced">Apparence</h3>
          <label class="row">
            Langue
            <select class="lang" :value="profile.language" @change="setLanguage(($event.target as HTMLSelectElement).value)">
              <option v-for="lang in languages" :key="lang">{{ lang }}</option>
            </select>
          </label>

          <h3 class="spaced">Compte</h3>
          <p class="account">Connecté avec <b>{{ profile.email }}</b></p>
          <button v-if="hasPassword" class="row link" @click="onChangePassword">
            Changer le mot de passe <ion-icon :icon="chevronForward" />
          </button>
          <button class="row link" @click="onAbout">
            À propos de Fashioneo <ion-icon :icon="chevronForward" />
          </button>

          <button class="pf-btn danger logout" @click="onLogout">
            <ion-icon :icon="logOutOutline" /> Se déconnecter
          </button>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonIcon, IonToggle, alertController, useIonRouter } from '@ionic/vue';
import { chevronForward, logOutOutline } from 'ionicons/icons';
import { computed } from 'vue';

import PageHeader from '@/components/PageHeader.vue';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { languages } from '@/data/profileOptions';
import { changePassword, translateAuthError } from '@/services/authService';
import type { NotificationSettings } from '@/types/user';
import '@/theme/forms.css';

const ionRouter = useIonRouter();
const { profile, firebaseUser, saveProfile, signOut } = useAuth();
const { showToast } = useToast();

const notif = computed<NotificationSettings>(
  () =>
    profile.value?.notificationSettings ?? { messages: true, colorMatches: true, priceDrops: false }
);

// Le compte a un mot de passe (pas seulement Google)
const hasPassword = computed(
  () => firebaseUser.value?.providerData.some((p) => p.providerId === 'password') ?? false
);

async function setNotif(key: keyof NotificationSettings, value: boolean) {
  try {
    await saveProfile({ notificationSettings: { ...notif.value, [key]: value } });
  } catch {
    showToast('Réglage non enregistré. Vérifie ta connexion.');
  }
}

async function setLanguage(language: string) {
  try {
    await saveProfile({ language });
    showToast(`Langue sélectionnée : ${language}`);
  } catch {
    showToast('Réglage non enregistré. Vérifie ta connexion.');
  }
}

async function onChangePassword() {
  const alert = await alertController.create({
    header: 'Changer le mot de passe',
    inputs: [
      { name: 'old', type: 'password', placeholder: 'Mot de passe actuel' },
      { name: 'new', type: 'password', placeholder: 'Nouveau (6 caractères min.)' },
      { name: 'confirm', type: 'password', placeholder: 'Confirmer le nouveau' },
    ],
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Valider',
        handler: (data: { old: string; new: string; confirm: string }) => {
          if (data.new.length < 6) {
            showToast('Le nouveau mot de passe doit contenir au moins 6 caractères.');
            return false;
          }
          if (data.new !== data.confirm) {
            showToast('Les mots de passe ne correspondent pas.');
            return false;
          }
          changePassword(data.old, data.new)
            .then(() => showToast('Mot de passe modifié ✓'))
            .catch((e) => showToast(translateAuthError(e)));
        },
      },
    ],
  });
  await alert.present();
}

async function onAbout() {
  const alert = await alertController.create({
    header: 'À propos de Fashioneo',
    message:
      'Fashioneo est une marketplace de seconde main et de vêtements importés, pensée pour donner une nouvelle vie à chaque pièce.',
    buttons: ['OK'],
  });
  await alert.present();
}

async function onLogout() {
  const alert = await alertController.create({
    header: 'Se déconnecter ?',
    message: 'Tu pourras revenir à tout moment.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Se déconnecter',
        role: 'destructive',
        handler: async () => {
          await signOut();
          ionRouter.navigate('/auth', 'root', 'replace');
          showToast('À bientôt !');
        },
      },
    ],
  });
  await alert.present();
}
</script>

<style scoped>
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 14px 0;
  border: 0;
  border-bottom: 1px solid rgba(165, 56, 96, 0.12);
  background: none;
  color: var(--night-bordeaux);
  font: inherit;
  font-size: 0.88rem;
  text-align: left;
}

ion-toggle {
  --track-background-checked: var(--berry-crush);
}

.link ion-icon {
  color: var(--berry-crush);
}

.lang {
  padding: 8px 10px;
  border: 1px solid rgba(165, 56, 96, 0.25);
  border-radius: 10px;
  background: var(--surface);
  color: var(--night-bordeaux);
  font: inherit;
  font-size: 0.85rem;
}

.spaced {
  margin-top: 22px !important;
}

.account {
  margin: 0 0 4px;
  color: rgba(69, 9, 32, 0.65);
  font-size: 0.82rem;
}

.logout {
  margin-top: 24px;
}
</style>
