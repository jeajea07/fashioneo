// src/data/mockClothes.ts
import { reactive } from 'vue';
import { Timestamp } from 'firebase/firestore';
import { Clothes } from '@/types/clothes';

const now = Timestamp.now();

// categoryId : 1 = Robes, 2 = Hauts, 3 = Pantalons, 4 = Chaussures, 5 = Accessoires
// sellerId '1' = l'utilisateur de test (donc "Mon annonce")
export const mockClothes: Clothes[] = reactive([
  { id: '1', title: 'Robe fleurie romantique', description: '', size: 'S', color: 'bleu', price: 45000, imageUrls: ['https://picsum.photos/seed/robe1/400/500'], categoryId: 1, condition: 'occasion', sellerId: '2', createdAt: now },
  { id: '2', title: 'Blazer oversize beige', description: '', size: 'M', color: 'beige', price: 85000, imageUrls: ['https://picsum.photos/seed/blazer/400/500'], categoryId: 2, condition: 'neuf', sellerId: '1', createdAt: now },
  { id: '3', title: 'Jean brodé vintage', description: '', size: 'L', color: 'bleu', price: 60000, imageUrls: ['https://picsum.photos/seed/jean/400/500'], categoryId: 3, condition: 'occasion', sellerId: '3', createdAt: now },
  { id: '4', title: 'Baskets rouges', description: '', size: '40', color: 'rouge', price: 120000, imageUrls: ['https://picsum.photos/seed/baskets/400/500'], categoryId: 4, condition: 'neuf', sellerId: '2', createdAt: now },
  { id: '5', title: 'Robe longue noire', description: '', size: 'M', color: 'noir', price: 70000, imageUrls: ['https://picsum.photos/seed/robe2/400/500'], categoryId: 1, condition: 'neuf', sellerId: '3', createdAt: now },
  { id: '6', title: 'Chemise en lin blanche', description: '', size: 'M', color: 'blanc', price: 35000, imageUrls: ['https://picsum.photos/seed/chemise/400/500'], categoryId: 2, condition: 'occasion', sellerId: '2', createdAt: now },
  { id: '7', title: 'Sac en cuir marron', description: '', size: 'U', color: 'marron', price: 95000, imageUrls: ['https://picsum.photos/seed/sac/400/500'], categoryId: 5, condition: 'occasion', sellerId: '1', createdAt: now },
  { id: '8', title: 'Pantalon large beige', description: '', size: 'S', color: 'beige', price: 55000, imageUrls: ['https://picsum.photos/seed/pantalon/400/500'], categoryId: 3, condition: 'neuf', sellerId: '3', createdAt: now },
  { id: '9', title: 'Bottines noires', description: '', size: '38', color: 'noir', price: 80000, imageUrls: ['https://picsum.photos/seed/bottines/400/500'], categoryId: 4, condition: 'occasion', sellerId: '2', createdAt: now },
  { id: '10', title: 'Foulard en soie', description: '', size: 'U', color: 'rose', price: 25000, imageUrls: ['https://picsum.photos/seed/foulard/400/500'], categoryId: 5, condition: 'neuf', sellerId: '3', createdAt: now },
]);
