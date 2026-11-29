import { Timestamp } from 'firebase/firestore';
import { Clothes } from './clothes';

export interface ClothesHistory{
  id: number;
  sellerId: number; // id de l'utilisateur
  clothingId: number; 
  modifiedAt: Timestamp;
  changes: Partial<Omit<Clothes, 'id'>>;   // les champs modifiés (nouvelles valeurs)
  previous?: Partial<Omit<Clothes, 'id'>>; // anciennes valeurs, si tu veux les garder
}