import type { Timestamp } from 'firebase/firestore';

export interface NotificationSettings {
  messages: boolean;
  colorMatches: boolean;
  priceDrops: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  city: string;
  bio: string;
  imageUrl: string;
  preferredColor: string[];
  preferredSizes: string[];
  preferredCategories: number[];
  verified: boolean;
  rating: number;
  reviewCount: number;
  language: string;
  notificationSettings: NotificationSettings;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type UserChanges = Partial<Omit<User, 'id' | 'email' | 'createdAt' | 'updatedAt'>>;
