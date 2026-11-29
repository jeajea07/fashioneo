// src/utils/profileValidation.ts
// Vérifications du formulaire « Modifier le profil ».
// Renvoie le message d'erreur à afficher, ou '' si tout est correct.

export interface ProfileForm {
  firstName: string;
  lastName: string;
  username: string;
  phone: string;
  city: string;
  bio: string;
}

export const BIO_MAX = 140;

export function validateProfile(form: ProfileForm): string {
  if (!form.firstName.trim()) return 'Le prénom est obligatoire.';
  if (!/^[a-z0-9._]{3,24}$/.test(form.username)) {
    return 'Pseudo : 3 à 24 caractères, minuscules, chiffres, point ou tiret bas.';
  }
  const phone = form.phone.replace(/\s/g, '');
  if (phone && !/^\+?[0-9]{9,15}$/.test(phone)) return 'Numéro de téléphone invalide (ex. +261 34 00 000 00).';
  if (form.bio.length > BIO_MAX) return `La bio ne doit pas dépasser ${BIO_MAX} caractères.`;
  return '';
}
