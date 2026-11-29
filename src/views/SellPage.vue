<!-- src/views/SellPage.vue — Vendre une pièce -->
<template>
  <ion-page>
    <ion-content>
      <div class="pf-page sell">
        <PageHeader
          no-back
          eyebrow="Donne-lui une seconde vie"
          title="Vends ta pièce"
          subtitle="Quelques détails et elle trouvera son prochain dressing."
        />

        <ListingForm
          :key="formKey"
          ref="form"
          submit-label="Publier mon annonce ↗"
          :saving="saving"
          @submit="onPublish"
        />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, useIonRouter } from '@ionic/vue';
import { ref } from 'vue';

import ListingForm from '@/components/ListingForm.vue';
import PageHeader from '@/components/PageHeader.vue';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { createListing } from '@/services/sellService';
import type { ListingFields } from '@/types/listing';
import { sellErrorMessage } from '@/utils/sellErrors';

const ionRouter = useIonRouter();
const { firebaseUser } = useAuth();
const { showToast } = useToast();

const form = ref<InstanceType<typeof ListingForm> | null>(null);
const formKey = ref(0); // changer la clé recrée un formulaire vide
const saving = ref(false);

async function onPublish(fields: ListingFields, photos: string[]) {
  const uid = firebaseUser.value?.uid;
  if (!uid) return;

  saving.value = true;
  try {
    const id = await createListing(uid, fields, photos);
    formKey.value++;
    showToast('Annonce publiée avec succès ✨');
    ionRouter.navigate('/my-clothes/' + id, 'forward', 'push');
  } catch (error) {
    console.error(error);
    form.value?.setError(sellErrorMessage(error)); // le formulaire reste rempli
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.sell {
  padding-bottom: 110px; /* place pour la barre de navigation */
}
</style>
