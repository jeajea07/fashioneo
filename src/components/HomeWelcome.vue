<!-- src/components/HomeWelcome.vue -->
<template>
  <section class="welcome">
    <div>
      <p class="welcome-hello">Bonjour {{ firstName }} 👋</p>
      <h1 class="welcome-title">
        Une trouvaille<br />
        <span class="welcome-accent">t'attend.</span>
      </h1>
    </div>

    <!-- Si l'utilisateur a une photo on l'affiche, sinon on met son initiale -->
    <button class="avatar" @click="emit('avatar')">
      <img v-if="imageUrl" :src="imageUrl" alt="Avatar" />
      <span v-else>{{ firstName.charAt(0) }}</span>
    </button>
  </section>
</template>

<script setup lang="ts">

// Les infos viennent de la page qui utilise ce composant
defineProps<{
  firstName: string;
  imageUrl?: string;
}>();

// Quand on clique sur l'avatar, on prévient la page
const emit = defineEmits(['avatar']);
</script>

<style scoped>
.welcome {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 24px 18px 0;
}

.welcome-hello {
  margin: 0 0 6px;
  color: var(--berry-crush);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.welcome-title {
  margin: 0;
  color: var(--night-bordeaux);
  font-size: 2rem;
  font-weight: 800;
  line-height: 1.1;
}

.welcome-accent {
  color: var(--berry-crush);
}

.avatar {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  overflow: hidden;
  border: 2px solid white;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--cotton-candy), var(--berry-crush));
  color: white;
  font-weight: 700;
  text-transform: uppercase; /* met l'initiale en majuscule */
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>