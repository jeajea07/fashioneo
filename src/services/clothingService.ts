import { doc, increment, updateDoc } from 'firebase/firestore';

import { db } from './firebase';

// Compteurs affichés au vendeur sur son annonce : +1 ou -1
export async function bumpCounter(
  id: string,
  field: 'views' | 'favoritesCount' | 'messagesCount',
  delta: 1 | -1
): Promise<void> {
  await updateDoc(doc(db, 'clothings', id), { [field]: increment(delta) });
}
