import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import ClotheDetailPage from '../views/ClotheDetailPage.vue';
import HomePage from '../views/HomePage.vue';
import CheckoutPage from '../views/CheckoutPage.vue';
import ChatPage from '../views/ChatPage.vue';
import DeliveriesPage from '../views/DeliveriesPage.vue';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/home' },
  { path: '/home', name: 'Home', component: HomePage },
  { path: '/clothes/:id', name: 'ClotheDetail', component: ClotheDetailPage },
  { path: '/checkout/:id', name: 'Checkout', component: CheckoutPage },
  { path: '/chat/:clothingId/:buyerId', name: 'Chat', component: ChatPage },
  { path: '/deliveries', name: 'Deliveries', component: DeliveriesPage },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
