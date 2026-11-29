// src/composables/useFavorites.ts
import { ref } from 'vue';
import { useToast } from '@/composables/useToast';

// En dehors de la fonction : la même liste pour toutes les pages
const favorites = ref<string[]>([]);

export function useFavorites() {
  const { showToast } = useToast();

  // Ajoute ou retire un vêtement des favoris
  function toggleFavorite(id: string) {
    if (favorites.value.includes(id)) {
      favorites.value = favorites.value.filter((favId) => favId !== id);
      showToast('Retiré des favoris.');
    } else {
      favorites.value.push(id);
      showToast('Ajouté aux favoris.');
    }
  }

  return { favorites, toggleFavorite };
}
