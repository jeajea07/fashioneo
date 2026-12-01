<!-- src/components/ListingForm.vue — formulaire d'annonce (Vendre et Modifier) -->
<template>
  <form class="pf-stack" novalidate @submit.prevent="onSubmit">
    <!-- Photos -->
    <div class="pf-panel">
      <button
        v-if="photos.length === 0"
        type="button"
        class="upload-zone"
        @click="onAddPhotos"
      >
        <span class="upload-icon"><ion-icon :icon="add" /></span>
        <b>Ajouter des photos</b>
        <small>Jusqu'à {{ MAX_PHOTOS }} photos · JPG ou PNG</small>
      </button>

      <template v-else>
        <div class="photo-strip">
          <div v-for="(photo, index) in photos" :key="photo.slice(-40) + index" class="thumb">
            <img :src="photo" :alt="'Photo ' + (index + 1)" />
            <span v-if="index === 0" class="main-label">Principale</span>
            <button
              v-else
              type="button"
              class="thumb-btn star"
              aria-label="Choisir comme photo principale"
              @click="makeMain(index)"
            ><ion-icon :icon="star" /></button>
            <button type="button" class="thumb-btn remove" aria-label="Retirer la photo" @click="removePhoto(index)">×</button>
          </div>
          <button v-if="photos.length < MAX_PHOTOS" type="button" class="thumb add-thumb" aria-label="Ajouter une photo" @click="onAddPhotos">
            <ion-icon :icon="add" />
          </button>
        </div>
        <p class="pf-hint">{{ photos.length }}/{{ MAX_PHOTOS }} photos · touche l'étoile pour choisir la photo principale.</p>
      </template>
    </div>

    <!-- Détails -->
    <div class="pf-panel pf-stack">
      <label class="pf-label">
        Titre de l'annonce
        <input v-model="fields.title" class="pf-input" :maxlength="TITLE_MAX" placeholder="Ex. Robe fleurie Zara" />
        <span class="pf-counter">{{ fields.title.length }}/{{ TITLE_MAX }}</span>
      </label>
      <label class="pf-label">
        Description
        <textarea
          v-model="fields.description"
          class="pf-input"
          rows="3"
          :maxlength="DESCRIPTION_MAX"
          placeholder="Décris la pièce, sa coupe, son histoire..."
        />
      </label>

      <div class="pf-two-col">
        <label class="pf-label">
          Catégorie
          <select v-model.number="fields.categoryId" class="pf-input">
            <option :value="0" disabled>Choisir</option>
            <option v-for="(name, i) in categories.slice(1)" :key="name" :value="i + 1">{{ name }}</option>
          </select>
        </label>
        <label class="pf-label">
          Taille
          <select v-model="fields.size" class="pf-input">
            <option value="" disabled>Taille</option>
            <option v-for="size in styleSizes" :key="size">{{ size }}</option>
          </select>
        </label>
      </div>

      <div class="pf-two-col">
        <label class="pf-label">
          Couleur
          <select v-model="fields.color" class="pf-input">
            <option value="" disabled>Couleur</option>
            <option v-for="(_, name) in styleColors" :key="name">{{ name }}</option>
          </select>
        </label>
        <label class="pf-label">
          État
          <select v-model="fields.condition" class="pf-input">
            <option value="occasion">Occasion</option>
            <option value="neuf">Neuf importé</option>
          </select>
        </label>
      </div>

      <label class="pf-label">
        Prix (Ar)
        <span class="price">
          <input v-model.number="fields.price" class="pf-input" type="number" min="1" step="100" inputmode="numeric" placeholder="25000" />
          <span>Ar</span>
        </span>
      </label>

      <label v-if="showStatus" class="pf-label">
        Statut
        <select v-model="fields.status" class="pf-input">
          <option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
    </div>

    <div class="pf-panel pf-stack">
      <p class="pf-error">{{ error }}</p>
      <div :class="{ 'pf-two-col': showCancel }">
        <button v-if="showCancel" type="button" class="pf-btn ghost" :disabled="saving" @click="emit('cancel')">Annuler</button>
        <button type="submit" class="pf-btn" :disabled="saving">
          <ion-spinner v-if="saving" name="crescent" />
          <span v-else>{{ submitLabel }}</span>
        </button>
      </div>
    </div>
  </form>
</template>

<script setup lang="ts">
import { IonIcon, IonSpinner, actionSheetController } from '@ionic/vue';
import { add, star } from 'ionicons/icons';
import { reactive, ref } from 'vue';

import { usePhotoPicker } from '@/composables/usePhotoPicker';
import { useToast } from '@/composables/useToast';
import { categories } from '@/data/categories';
import { styleColors, styleSizes } from '@/data/profileOptions';
import { MAX_PHOTOS } from '@/services/sellService';
import type { ListingFields } from '@/types/listing';
import { statusLabels } from '@/types/listing';
import { DESCRIPTION_MAX, TITLE_MAX, validateListing } from '@/utils/listingValidation';
import '@/theme/forms.css';

const props = defineProps<{
  initialFields?: ListingFields;
  initialPhotos?: string[];
  submitLabel: string;
  saving?: boolean;
  showStatus?: boolean;
  showCancel?: boolean;
}>();

const emit = defineEmits<{
  submit: [fields: ListingFields, photos: string[]];
  cancel: [];
}>();

const { takePhoto, pickPhotos } = usePhotoPicker();
const { showToast } = useToast();

const emptyFields = (): ListingFields => ({
  title: '', description: '', categoryId: 0, size: '', color: '',
  condition: 'occasion', price: 0, status: 'en_vente',
});

const fields = reactive<ListingFields>({ ...emptyFields(), ...props.initialFields });
const photos = ref<string[]>([...(props.initialPhotos ?? [])]);
const error = ref('');

// Appareil photo ou galerie
async function onAddPhotos() {
  const remaining = MAX_PHOTOS - photos.value.length;
  if (remaining <= 0) return showToast(`${MAX_PHOTOS} photos maximum.`);

  const sheet = await actionSheetController.create({
    header: 'Ajouter des photos',
    buttons: [
      { text: 'Prendre une photo', data: 'camera' },
      { text: `Choisir dans la galerie (${remaining} max)`, data: 'gallery' },
      { text: 'Annuler', role: 'cancel' },
    ],
  });
  await sheet.present();
  const { data } = await sheet.onDidDismiss();

  let added: string[] = [];
  if (data === 'camera') {
    const photo = await takePhoto();
    if (photo) added = [photo];
  } else if (data === 'gallery') {
    added = await pickPhotos(remaining);
  }
  photos.value.push(...added.slice(0, remaining));
  if (added.length) error.value = '';
}

function removePhoto(index: number) {
  photos.value.splice(index, 1);
}

// La photo principale est la première de la liste
function makeMain(index: number) {
  const [photo] = photos.value.splice(index, 1);
  photos.value.unshift(photo);
  showToast('Photo principale modifiée');
}

function onSubmit() {
  const cleaned: ListingFields = {
    ...fields,
    title: fields.title.trim(),
    description: fields.description.trim(),
    price: Number(fields.price) || 0,
  };
  error.value = validateListing(cleaned, photos.value.length);
  if (error.value) return;
  emit('submit', cleaned, [...photos.value]);
}

// Le parent peut afficher une erreur (réseau...) ou vider le formulaire après publication
function setError(message: string) {
  error.value = message;
}
function reset() {
  Object.assign(fields, emptyFields());
  photos.value = [];
  error.value = '';
}

defineExpose({ setError, reset });
</script>

<style scoped>
.upload-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 26px 12px;
  border: 2px dashed rgba(165, 56, 96, 0.35);
  border-radius: 16px;
  background: #fff6f4;
  color: var(--night-bordeaux);
  font: inherit;
}

.upload-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--berry-crush);
  color: white;
  font-size: 1.6rem;
}

.upload-zone small {
  color: rgba(69, 9, 32, 0.55);
}

.photo-strip {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding: 4px 2px 8px;
}

.thumb {
  position: relative;
  flex-shrink: 0;
  width: 92px;
  height: 110px;
  overflow: hidden;
  border-radius: 12px;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.main-label {
  position: absolute;
  bottom: 6px;
  left: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--night-bordeaux);
  color: white;
  font-size: 0.62rem;
  font-weight: 700;
}

.thumb-btn {
  position: absolute;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  color: var(--berry-crush);
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1;
}

.thumb-btn.remove {
  top: 6px;
  right: 6px;
}

.thumb-btn.star {
  bottom: 6px;
  left: 6px;
}

.add-thumb {
  display: grid;
  place-items: center;
  border: 2px dashed rgba(165, 56, 96, 0.35);
  background: #fff6f4;
  color: var(--berry-crush);
  font-size: 1.8rem;
}

.price {
  position: relative;
  display: block;
}

.price .pf-input {
  padding-right: 44px;
}

.price span {
  position: absolute;
  top: 50%;
  right: 14px;
  color: var(--berry-crush);
  font-weight: 700;
  transform: translateY(-50%);
}

select.pf-input {
  appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, var(--berry-crush) 50%),
    linear-gradient(135deg, var(--berry-crush) 50%, transparent 50%);
  background-position: calc(100% - 18px) 55%, calc(100% - 13px) 55%;
  background-repeat: no-repeat;
  background-size: 5px 5px;
}
</style>
