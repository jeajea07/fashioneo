// src/utils/authValidation.ts
// Vérifications des formulaires avant d'appeler Firebase.
// Renvoie le message d'erreur à afficher, ou '' si tout est correct.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(email: string, password: string): string {
  if (!EMAIL_PATTERN.test(email.trim())) return 'Adresse email invalide.';
  if (!password) return 'Entre ton mot de passe.';
  return '';
}

export function validateSignup(
  fullName: string,
  email: string,
  password: string,
  confirm: string
): string {
  if (fullName.trim().length < 2) return 'Entre ton nom complet.';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Adresse email invalide.';
  if (password.length < 6) return 'Le mot de passe doit contenir au moins 6 caractères.';
  if (password !== confirm) return 'Les mots de passe ne correspondent pas.';
  return '';
}
