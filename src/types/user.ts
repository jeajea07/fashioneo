import { Timestamp } from 'firebase/firestore';

// Réglages de notification (écran Paramètres)
export interface NotificationSettings {
  messages: boolean;      // nouveaux messages
  colorMatches: boolean;  // nouveaux articles dans mes couleurs
  priceDrops: boolean;    // baisses de prix
}

// Document Firestore users/{uid}
export interface User {
  id: string;                       // uid de Firebase Auth
  firstName: string;
  lastName: string;
  username: string;                 // pseudo unique, ex. "jeannie.r"
  email: string;
  phone: string;
  city: string;
  bio: string;                      // 140 caractères max
  imageUrl: string;                 // photo de profil ('' = initiale)
  preferredColor: string[];
  preferredSizes: string[];
  preferredCategories: number[];    // 1 = Robes, 2 = Hauts...
  verified: boolean;
  rating: number;
  reviewCount: number;
  language: string;
  notificationSettings: NotificationSettings;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Les champs que l'utilisateur peut modifier lui-même
export type UserChanges = Partial<Omit<User, 'id' | 'email' | 'createdAt' | 'updatedAt'>>;
