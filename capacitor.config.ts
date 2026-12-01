import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fashioneo.app', // même nom de package que l'app Android dans Firebase
  appName: 'Fashioneo',
  webDir: 'dist', // dossier créé par « npm run build »
  plugins: {
    // App ouverte : l'app affiche sa propre bannière, donc pas de notification système en double
    PushNotifications: {
      presentationOptions: [],
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_fashioneo',
      iconColor: '#A53860',
    },
  },
};

export default config;
