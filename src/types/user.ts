import { Timestamp } from 'firebase/firestore';

export interface User {
  id: string;                       // uid de Firebase Auth
  firstName: string;
  lastName: string;
  email: string;
  imageUrl: string;
  preferredColor: string[];
  createdAt: Timestamp;
}