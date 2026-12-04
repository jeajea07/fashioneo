import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fashioneo.app',
  appName: 'Fashioneo',
  webDir: 'dist',
  plugins: {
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
