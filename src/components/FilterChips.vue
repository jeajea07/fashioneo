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
defineProps<{
  options: string[];
  selected: string;
}>();

const emit = defineEmits(['select']);
</script>

<style scoped>
.chips {
  display: flex;
  gap: 8px;
  padding: 0 18px;
  overflow-x: auto;
  scrollbar-width: none;
}

.chips::-webkit-scrollbar {
  display: none;
}

.chips .fo-chip {
  flex-shrink: 0;
  font-family: inherit;
}
</style>