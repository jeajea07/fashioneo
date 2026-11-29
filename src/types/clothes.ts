import { Timestamp } from "firebase/firestore";

export interface Clothes{
    id: number;
    title: string;
    description: string;
    size: string;
    color: string;
    price: number;
    imageUrl: string;
    categoryId: number;
    sellerId: number;
    createdAt: Timestamp;
}