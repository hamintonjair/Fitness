import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.haminton.monster',
  appName: 'Monster',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
