<template>
  <ion-app>
    <ion-router-outlet />
    <BottomNav />
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet } from '@ionic/vue';

import BottomNav from '@/components/BottomNav.vue';
</script>
