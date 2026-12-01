import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fashioneo.app', // même nom de package que l'app Android dans Firebase
  appName: 'Fashioneo',
  webDir: 'dist', // dossier créé par « npm run build »
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
