// src/utils/sellErrors.ts
// Message compréhensible pour une erreur pendant la publication / modification

export function sellErrorMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : '';
  const code = (error as { code?: string } | null)?.code ?? '';
  if (text === 'photos-too-large') return 'Les photos sont trop lourdes : retires-en une ou deux.';
  if (code === 'permission-denied') return 'Action refusée (règles Firestore non publiées, ou pas connecté).';
  if (code === 'unavailable') return 'Pas de connexion internet. Réessaie.';
  console.error('Erreur vente :', code || error);
  return `Publication impossible${code ? ` (${code})` : ''}. Vérifie ta connexion et réessaie.`;
}
