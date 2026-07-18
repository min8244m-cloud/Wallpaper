import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pixelwalls.app',
  appName: 'PixelWalls',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
