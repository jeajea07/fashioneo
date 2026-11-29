<!-- src/components/FilterChips.vue -->
<template>
  <div class="chips">
    <button
      v-for="option in options"
      :key="option"
      class="fo-chip"
      :class="{ 'fo-chip--active': option === selected }"
      @click="emit('select', option)"
    >
      {{ option }}
    </button>
  </div>
</template>

<script setup lang="ts">
// La liste des choix et le choix actuel viennent de la page
defineProps<{
  options: string[];
  selected: string;
}>();

// Quand on clique sur un chip, on prévient la page
const emit = defineEmits(['select']);
</script>

<style scoped>
.chips {
  display: flex;
  gap: 8px;
  padding: 0 18px;
  overflow-x: auto;          /* défilement horizontal */
  scrollbar-width: none;     /* cache la barre de défilement (Firefox) */
}

.chips::-webkit-scrollbar {
  display: none;             /* cache la barre de défilement (Chrome, Android) */
}

.chips .fo-chip {
  flex-shrink: 0;            /* les chips gardent leur taille et ne s'écrasent pas */
  font-family: inherit;
}
</style>