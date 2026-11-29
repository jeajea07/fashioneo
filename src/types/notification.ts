import { Timestamp } from 'firebase/firestore';

export interface AppNotification {
    id: number;
    userId: number; 
    message: string;
    read: boolean;
    createdAt: Timestamp;
}