// src/composables/useFavorites.ts
// Favoris de l'utilisateur connecté, enregistrés dans Firestore (collection "favorites")
import { ref, watch } from 'vue';

import { useCatalog } from '@/composables/useCatalog';
import { useToast } from '@/composables/useToast';
import { currentUser } from '@/data/currentUser';
import { bumpCounter } from '@/services/clothingService';
import { addFavorite, getFavoriteIds, removeFavorite } from '@/services/favoriteService';
import { sendNotification } from '@/services/notificationService';

// En dehors de la fonction : la même liste pour toutes les pages
const favorites = ref<string[]>([]);

// Recharge la liste à chaque connexion / déconnexion
watch(
  () => currentUser.id,
  async (userId) => {
    favorites.value = [];
    if (!userId) return;
    try {
      favorites.value = await getFavoriteIds(userId);
    } catch (error) {
      console.error('Favoris non chargés :', error);
    }
  },
  { immediate: true }
);

export function useFavorites() {
  const { showToast } = useToast();

  // Ajoute ou retire un vêtement des favoris (l'écran change tout de suite, Firestore suit)
  async function toggleFavorite(id: string) {
    const userId = currentUser.id;
    if (!userId) return;

    const wasFavorite = favorites.value.includes(id);
    favorites.value = wasFavorite
      ? favorites.value.filter((favId) => favId !== id)
      : [...favorites.value, id];
    showToast(wasFavorite ? 'Retiré des favoris.' : 'Ajouté aux favoris.');

    try {
      if (wasFavorite) await removeFavorite(userId, id);
      else await addFavorite(userId, id);
      bumpCounter(id, 'favoritesCount', wasFavorite ? -1 : 1).catch(() => {});

      // Nouveau favori : on prévient le vendeur
      const item = useCatalog().findById(id);
      if (!wasFavorite && item) {
        sendNotification({
          userId: item.sellerId,
          type: 'favorite',
          message: `${currentUser.firstName || 'Quelqu\'un'} a ajouté « ${item.title} » à ses favoris`,
          clothingId: id,
        }).catch(() => {});
      }
    } catch (error) {
      console.error(error);
      // Échec : on remet comme avant
      favorites.value = wasFavorite
        ? [...favorites.value, id]
        : favorites.value.filter((favId) => favId !== id);
      showToast('Favori non enregistré. Vérifie ta connexion.');
    }
  }

  return { favorites, toggleFavorite };
}
