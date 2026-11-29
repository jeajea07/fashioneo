import { Timestamp } from 'firebase/firestore';

export interface User{
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    imageUrl: string;
    createdAt: Timestamp;
    preferredColor: string[];
    favoriteClothesId: number[];
}