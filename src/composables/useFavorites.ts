import { ref, watch } from 'vue';

import { useCatalog } from '@/composables/useCatalog';
import { useToast } from '@/composables/useToast';
import { currentUser } from '@/data/currentUser';
import { bumpCounter } from '@/services/clothingService';
import { addFavorite, getFavoriteIds, removeFavorite } from '@/services/favoriteService';
import { sendNotification } from '@/services/notificationService';

const favorites = ref<string[]>([]);

watch(
  () => currentUser.id,
  async (userId) => {
    favorites.value = userId ? await getFavoriteIds(userId) : [];
  },
  { immediate: true }
);

export function useFavorites() {
  const { showToast } = useToast();
  const { findById } = useCatalog();

  async function toggleFavorite(id: string) {
    const userId = currentUser.id;
    if (!userId) return;

    try {
      if (favorites.value.includes(id)) {
        await removeFavorite(userId, id);
        favorites.value = favorites.value.filter((favId) => favId !== id);
        showToast('Retiré des favoris.');
        await bumpCounter(id, 'favoritesCount', -1);
      } else {
        await addFavorite(userId, id);
        favorites.value.push(id);
        showToast('Ajouté aux favoris.');
        await bumpCounter(id, 'favoritesCount', 1);

        const item = findById(id);
        if (item) {
          await sendNotification({
            userId: item.sellerId,
            type: 'favorite',
            message: `${currentUser.firstName} a ajouté « ${item.title} » à ses favoris`,
            clothingId: id,
          });
        }
      }
    } catch (error) {
      console.error(error);
      showToast('Favori non enregistré. Vérifie ta connexion.');
    }
  }

  return { favorites, toggleFavorite };
}
