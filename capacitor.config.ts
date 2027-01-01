import type { CapacitorConfig } from '@capacitor/cli';

const runtimeEnv = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env;
const googleWebClientId =
  runtimeEnv?.GOOGLE_WEB_CLIENT_ID?.trim() ||
  runtimeEnv?.VITE_GOOGLE_WEB_CLIENT_ID?.trim() ||
  '';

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
  plugins: {
    GoogleAuth: {
      scopes: ['profile', 'email'],
      serverClientId: googleWebClientId,
      forceCodeForRefreshToken: true,
    },
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
