<!-- src/views/EditProfilePage.vue — Modifier le profil -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page">
        <PageHeader eyebrow="Ton espace" title="Modifier le profil" fallback="/profile" />

        <form v-if="profile" class="pf-stack" novalidate @submit.prevent="onSave">
          <!-- Photo de profil -->
          <div class="pf-panel photo-edit">
            <div class="avatar">
              <img v-if="photo" :src="photo" alt="Photo de profil" />
              <span v-else>{{ (form.firstName || '?').charAt(0).toUpperCase() }}</span>
            </div>
            <div class="photo-actions">
              <button type="button" class="pf-btn ghost small" @click="onPickPhoto">
                <ion-icon :icon="cameraOutline" /> Modifier la photo
              </button>
              <button v-if="photo" type="button" class="link-danger" @click="photo = ''">
                Retirer la photo
              </button>
            </div>
          </div>

          <!-- Informations -->
          <div class="pf-panel pf-stack">
            <div class="pf-two-col">
              <label class="pf-label">Prénom<input v-model="form.firstName" class="pf-input" autocomplete="given-name" /></label>
              <label class="pf-label">Nom<input v-model="form.lastName" class="pf-input" autocomplete="family-name" /></label>
            </div>
            <label class="pf-label">
              Pseudo
              <input v-model="form.username" class="pf-input" autocapitalize="off" @input="normalizeUsername" />
            </label>
            <label class="pf-label">Email<input :value="profile.email" class="pf-input" readonly /></label>
            <label class="pf-label">
              Téléphone
              <input v-model="form.phone" class="pf-input" type="tel" placeholder="+261 34 00 000 00" />
            </label>
            <label class="pf-label">
              Ville
              <input v-model="form.city" class="pf-input" placeholder="Antananarivo" />
            </label>
            <label class="pf-label">
              Bio
              <textarea v-model="form.bio" class="pf-input" rows="3" :maxlength="BIO_MAX" placeholder="Parle un peu de ton style..." />
              <span class="pf-counter">{{ form.bio.length }}/{{ BIO_MAX }}</span>
            </label>
          </div>

          <!-- Préférences de style -->
          <div id="preferences" class="pf-panel">
            <h3>Mes couleurs</h3>
            <div class="pf-chips">
              <button
                v-for="(hex, name) in styleColors"
                :key="name"
                type="button"
                class="pf-color"
                :class="{ active: colors.includes(name) }"
                :style="{ background: hex }"
                :title="name"
                :aria-label="name"
                @click="toggle(colors, name)"
              />
            </div>

            <h3 class="spaced">Mes tailles</h3>
            <div class="pf-chips">
              <button
                v-for="size in styleSizes"
                :key="size"
                type="button"
                class="pf-chip"
                :class="{ active: sizes.includes(size) }"
                @click="toggle(sizes, size)"
              >
                {{ size }}
              </button>
            </div>

            <h3 class="spaced">Mes catégories</h3>
            <div class="pf-chips">
              <button
                v-for="(name, id) in categories.slice(1)"
                :key="name"
                type="button"
                class="pf-chip"
                :class="{ active: categoryIds.includes(id + 1) }"
                @click="toggle(categoryIds, id + 1)"
              >
                {{ name }}
              </button>
            </div>
            <p class="pf-hint">On s'en sert pour te proposer des pièces qui te ressemblent.</p>
          </div>

          <div class="pf-panel pf-stack">
            <p class="pf-error">{{ error }}</p>
            <div class="pf-two-col">
              <button type="button" class="pf-btn ghost" :disabled="saving" @click="cancel">Annuler</button>
              <button type="submit" class="pf-btn" :disabled="saving">
                <ion-spinner v-if="saving" name="crescent" />
                <span v-else>Enregistrer</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage, IonContent, IonIcon, IonSpinner, onIonViewWillEnter, onIonViewDidEnter, useIonRouter,
} from '@ionic/vue';
import { cameraOutline } from 'ionicons/icons';
import { reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import PageHeader from '@/components/PageHeader.vue';
import { useAuth } from '@/composables/useAuth';
import { usePhotoPicker } from '@/composables/usePhotoPicker';
import { useToast } from '@/composables/useToast';
import { categories } from '@/data/categories';
import { styleColors, styleSizes } from '@/data/profileOptions';
import { isUsernameTaken, uploadAvatar } from '@/services/userService';
import { BIO_MAX, validateProfile } from '@/utils/profileValidation';
import '@/theme/forms.css';

const route = useRoute();
const ionRouter = useIonRouter();
const { profile, saveProfile } = useAuth();
const { pickPhoto } = usePhotoPicker();
const { showToast } = useToast();

const form = reactive({ firstName: '', lastName: '', username: '', phone: '', city: '', bio: '' });
const photo = ref('');
const colors = ref<string[]>([]);
const sizes = ref<string[]>([]);
const categoryIds = ref<number[]>([]);
const error = ref('');
const saving = ref(false);

// Remplit le formulaire avec le profil actuel (à chaque ouverture de la page)
function fillForm() {
  const p = profile.value;
  if (!p) return;
  Object.assign(form, {
    firstName: p.firstName, lastName: p.lastName, username: p.username,
    phone: p.phone, city: p.city, bio: p.bio,
  });
  photo.value = p.imageUrl;
  colors.value = [...p.preferredColor];
  sizes.value = [...p.preferredSizes];
  categoryIds.value = [...p.preferredCategories];
  error.value = '';
}

onIonViewWillEnter(fillForm);

// "Modifier mes préférences" ouvre directement la bonne section
onIonViewDidEnter(() => {
  if (route.hash === '#preferences') {
    document.getElementById('preferences')?.scrollIntoView({ behavior: 'smooth' });
  }
});

// Ajoute la valeur si elle n'y est pas, sinon la retire
function toggle<T>(list: T[], value: T) {
  const index = list.indexOf(value);
  if (index === -1) list.push(value);
  else list.splice(index, 1);
}

// Le pseudo est toujours en minuscules sans espaces
function normalizeUsername() {
  form.username = form.username.toLowerCase().replace(/\s+/g, '.');
}

async function onPickPhoto() {
  const picked = await pickPhoto('Photo de profil');
  if (picked) photo.value = picked;
}

function cancel() {
  ionRouter.navigate('/profile', 'back', 'replace');
}

async function onSave() {
  const p = profile.value;
  if (!p) return;

  error.value = validateProfile(form);
  if (error.value) return;

  saving.value = true;
  try {
    if (form.username !== p.username && (await isUsernameTaken(form.username, p.id))) {
      error.value = 'Ce pseudo est déjà utilisé.';
      return;
    }

    // Nouvelle photo choisie (data URL) : on l'envoie d'abord
    let imageUrl = photo.value;
    if (imageUrl.startsWith('data:')) imageUrl = await uploadAvatar(p.id, imageUrl);

    await saveProfile({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      username: form.username,
      phone: form.phone.trim(),
      city: form.city.trim(),
      bio: form.bio.trim(),
      imageUrl,
      preferredColor: colors.value,
      preferredSizes: sizes.value,
      preferredCategories: categoryIds.value,
    });

    showToast('Profil mis à jour ✓');
    ionRouter.navigate('/profile', 'back', 'replace');
  } catch (e) {
    console.error(e);
    error.value = 'Enregistrement impossible. Vérifie ta connexion.';
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.photo-edit {
  display: flex;
  align-items: center;
  gap: 16px;
}

.avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  overflow: hidden;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--cotton-candy), var(--berry-crush));
  color: white;
  font-size: 1.8rem;
  font-weight: 800;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.pf-btn.small {
  width: auto;
  min-height: 40px;
  font-size: 0.82rem;
}

.link-danger {
  padding: 0;
  border: 0;
  background: none;
  color: #bd244b;
  font: inherit;
  font-size: 0.78rem;
}

.spaced {
  margin-top: 18px !important;
}
</style>
