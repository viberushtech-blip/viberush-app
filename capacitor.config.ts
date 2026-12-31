import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'org.dpdns.viberushtech.app',
  appName: 'VibeRush',
  webDir: 'dist',
  server: {
    url: 'https://viberushtech.dpdns.org',
    androidScheme: 'https',
    cleartext: false,
    allowNavigation: [
      'viberushtech.dpdns.org',
      '*.supabase.co',
      'accounts.google.com',
    ],
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
