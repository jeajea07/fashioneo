import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import AuthPage from '../views/AuthPage.vue';
import ChatPage from '../views/ChatPage.vue';
import CheckoutPage from '../views/CheckoutPage.vue';
import ClotheDetailPage from '../views/ClotheDetailPage.vue';
import DeliveriesPage from '../views/DeliveriesPage.vue';
import DeliveryDetailPage from '../views/DeliveryDetailPage.vue';
import EditProfilePage from '../views/EditProfilePage.vue';
import HomePage from '../views/HomePage.vue';
import MessagesPage from '../views/MessagesPage.vue';
import MyListingPage from '../views/MyListingPage.vue';
import NotificationsPage from '../views/NotificationsPage.vue';
import OrdersPage from '../views/OrdersPage.vue';
import ProfilePage from '../views/ProfilePage.vue';
import PublicProfilePage from '../views/PublicProfilePage.vue';
import SellPage from '../views/SellPage.vue';
import SettingsPage from '../views/SettingsPage.vue';

import { useAuth, waitForAuth } from '@/composables/useAuth';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/home' },
  { path: '/home', name: 'Home', component: HomePage },
  { path: '/clothes/:id', name: 'ClotheDetail', component: ClotheDetailPage },
  { path: '/checkout/:id', name: 'Checkout', component: CheckoutPage },
  { path: '/chat/:clothingId/:buyerId', name: 'Chat', component: ChatPage },
  { path: '/deliveries', name: 'Deliveries', component: DeliveriesPage },
  { path: '/deliveries/:id', name: 'DeliveryDetail', component: DeliveryDetailPage },
  { path: '/messages', name: 'Messages', component: MessagesPage },
  { path: '/orders', name: 'Orders', component: OrdersPage },

  { path: '/auth', name: 'Auth', component: AuthPage, meta: { public: true } },
  { path: '/profile', name: 'Profile', component: ProfilePage },
  { path: '/profile/edit', name: 'EditProfile', component: EditProfilePage },
  { path: '/settings', name: 'Settings', component: SettingsPage },
  { path: '/sellers/:id', name: 'PublicProfile', component: PublicProfilePage },

  { path: '/sell', name: 'Sell', component: SellPage },
  { path: '/my-clothes/:id', name: 'MyListing', component: MyListingPage },

  { path: '/notifications', name: 'Notifications', component: NotificationsPage },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to) => {
  await waitForAuth();
  const { isLoggedIn } = useAuth();

  if (!to.meta.public && !isLoggedIn.value) return '/auth';
  if (to.name === 'Auth' && isLoggedIn.value) return '/home';
  return true;
});

export default router;
