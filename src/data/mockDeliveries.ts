// src/data/mockDeliveries.ts
import { reactive } from 'vue';
import { Timestamp } from 'firebase/firestore';
import { Delivery } from '@/types/delivery';

const now = Timestamp.now();

// Données de test (plus tard : collection "deliveries" dans Firestore)
export const mockDeliveries: Delivery[] = reactive([
  {
    id: 'd1',
    clothingId: '2',
    sellerId: '1',
    buyerId: '2',
    buyerName: 'Miora Andria',
    phone: '034 12 345 67',
    city: 'Antananarivo',
    address: 'Analakely, près du marché',
    note: '',
    productTitle: 'Blazer oversize beige',
    productPrice: 85000,
    deliveryFee: 5000,
    paymentReference: 'MV240925.1234.A56789',   // payé
    deliveryStatus: 'termine',
    createdAt: now,
  },
  {
    id: 'd2',
    clothingId: '7',
    sellerId: '1',
    buyerId: '3',
    buyerName: 'Hery Rakoto',
    phone: '032 98 765 43',
    city: 'Toamasina',
    address: 'Tanambao V, rue des Manguiers',
    note: 'Appeler avant de passer',
    productTitle: 'Sac en cuir marron',
    productPrice: 95000,
    deliveryFee: 12000,
    paymentReference: '',                         // pas encore payé
    deliveryStatus: 'en_cours',
    createdAt: now,
  },
  {
    id: 'd3',
    clothingId: '2',
    sellerId: '1',
    buyerId: '3',
    buyerName: 'Hery Rakoto',
    phone: '032 98 765 43',
    city: 'Antananarivo',
    address: 'Ivandry, villa 12',
    note: '',
    productTitle: 'Blazer oversize beige',
    productPrice: 85000,
    deliveryFee: null,                            // frais à définir
    paymentReference: '',
    deliveryStatus: 'en_cours',
    createdAt: now,
  },
]);
