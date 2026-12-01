<!-- src/components/ProfileHeader.vue — couverture, avatar, nom, pseudo, bio -->
<template>
  <div class="profile-cover">
    <!-- Barre du haut : retour + logo à gauche, actions à droite -->
    <div class="cover-bar">
      <div class="cover-left">
        <button v-if="showBack" class="round" aria-label="Retour" @click="emit('back')">
          <ion-icon :icon="arrowBackOutline" />
        </button>
        <img src="/logo.png" alt="fashioneo" class="logo" />
      </div>
      <slot name="actions" />
    </div>
  </div>
  <section class="profile-head">
    <div class="avatar-row">
      <div class="profile-avatar">
        <img v-if="user.imageUrl" :src="user.imageUrl" alt="Photo de profil" />
        <span v-else>{{ initial }}</span>
      </div>
      <span v-if="user.verified" class="verified">
        <ion-icon :icon="checkmarkCircle" /> Vendeur vérifié
      </span>
    </div>

    <h1>{{ fullName }}</h1>
    <p class="username">
      @{{ user.username || 'utilisateur' }}<template v-if="user.city"> · {{ user.city }}</template>
    </p>
    <p v-if="user.bio" class="bio">{{ user.bio }}</p>
    <p v-if="user.reviewCount > 0" class="stars">
      <ion-icon :icon="star" /> {{ user.rating.toFixed(1) }} <small>· {{ user.reviewCount }} avis</small>
    </p>

    <slot />
  </section>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { arrowBackOutline, checkmarkCircle, star } from 'ionicons/icons';
import { computed } from 'vue';

import type { User } from '@/types/user';

const props = defineProps<{ user: User; showBack?: boolean }>();
const emit = defineEmits<{ back: [] }>();

const fullName = computed(() => `${props.user.firstName} ${props.user.lastName}`.trim());
const initial = computed(() => (props.user.firstName || '?').charAt(0).toUpperCase());
</script>

<style scoped>
.profile-cover {
  height: calc(150px + env(safe-area-inset-top, 0px));
  background: var(--gradient-header);
}

.cover-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(16px + env(safe-area-inset-top, 0px)) 18px 0;
}

.cover-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo {
  height: 34px;
}

.round {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.22);
  color: white;
  font-size: 1.3rem;
}

.profile-head {
  position: relative;
  margin-top: -32px;
  padding: 0 18px 18px;
  border-radius: 22px 22px 0 0;
  background: var(--surface);
}

.avatar-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.profile-avatar {
  display: grid;
  place-items: center;
  overflow: hidden;
  width: 86px;
  height: 86px;
  margin-top: -42px;
  border: 4px solid white;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--cotton-candy), var(--berry-crush));
  box-shadow: 0 3px 12px rgba(69, 9, 32, 0.15);
  color: white;
  font-size: 2rem;
  font-weight: 800;
}

.profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.verified {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border-radius: 20px;
  background: #e1f6ed;
  color: #228b66;
  font-size: 0.7rem;
  font-weight: 700;
}

h1 {
  margin: 10px 0 2px;
  color: var(--night-bordeaux);
  font-size: 1.4rem;
  font-weight: 800;
}

.username {
  margin: 0;
  color: var(--berry-crush);
  font-size: 0.82rem;
}

.bio {
  margin: 10px 0 0;
  color: rgba(69, 9, 32, 0.7);
  font-size: 0.85rem;
  line-height: 1.6;
}

.stars {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 8px 0 0;
  color: #e0a100;
  font-weight: 700;
}

.stars small {
  color: rgba(69, 9, 32, 0.6);
}
</style>
