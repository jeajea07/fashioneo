// src/utils/listingValidation.ts
// Vérifications du formulaire de vente.
// Renvoie le message d'erreur à afficher, ou '' si tout est correct.
import type { ListingFields } from '@/types/listing';

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 500;
export const PRICE_MAX = 100_000_000; // 100 millions Ar

export function validateListing(fields: ListingFields, photoCount: number): string {
  if (photoCount < 1) return 'Ajoute au moins une photo.';
  if (photoCount > 6) return '6 photos maximum.';
  if (fields.title.trim().length < 3) return 'Le titre doit contenir au moins 3 caractères.';
  if (fields.title.length > TITLE_MAX) return `Le titre ne doit pas dépasser ${TITLE_MAX} caractères.`;
  if (fields.description.trim().length < 10) return 'Décris la pièce en quelques mots (10 caractères minimum).';
  if (fields.description.length > DESCRIPTION_MAX) return `La description ne doit pas dépasser ${DESCRIPTION_MAX} caractères.`;
  if (fields.categoryId < 1 || fields.categoryId > 5) return 'Choisis une catégorie.';
  if (!fields.size) return 'Choisis une taille.';
  if (!fields.color) return 'Choisis une couleur.';
  if (!Number.isInteger(fields.price) || fields.price <= 0) return 'Le prix doit être un nombre entier supérieur à zéro.';
  if (fields.price > PRICE_MAX) return 'Le prix est trop élevé.';
  return '';
}
