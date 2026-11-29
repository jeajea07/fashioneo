// src/data/currentUser.ts
// Utilisateur connecté, rempli automatiquement par src/composables/useAuth.ts
// (même forme qu'avant : id = uid Firebase, prénom et photo)
import { reactive } from 'vue';

export const currentUser = reactive({ id: '', firstName: '', imageUrl: '' });
