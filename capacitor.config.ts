import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.phosao.game',
  appName: 'Phố Sao',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    scrollEnabled: false,
    backgroundColor: '#1b1636',
  },
  android: { allowMixedContent: false },
  server: { androidScheme: 'https' },
};

export default config;
