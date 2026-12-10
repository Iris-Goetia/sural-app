import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mn.sural.study',
  appName: 'Sural',
  webDir: 'dist',
  ios: { contentInset: 'automatic' },
  android: { backgroundColor: '#f6f7f2' }
};

export default config;
