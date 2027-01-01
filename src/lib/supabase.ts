import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const GOOGLE_NATIVE_REDIRECT_URL = 'org.dpdns.viberushtech.app://login-callback';

const DEFAULT_SUPABASE_URL = 'https://awsrdhiufmptjyqshwsg.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_OxHLQtZy941VgxcbHeTKtQ_kEMlZ6dB';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim() || DEFAULT_SUPABASE_URL;
const rawKey =
  (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env.VITE_SUPABASE_ANON_KEY ??
    ''
  ).trim() || DEFAULT_SUPABASE_PUBLISHABLE_KEY;

/** Validates that a URL uses http: or https: and returns the normalized string, or null. */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/** Validates that a URL strictly uses https: (used for embedded Offerwall iframes). */
export function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const validatedUrl = safeHttpsUrl(rawUrl) ?? safeHttpUrl(rawUrl);

export const isSupabaseConfigured = Boolean(validatedUrl && rawKey);

export const supabase: SupabaseClient | null =
  isSupabaseConfigured && validatedUrl
    ? createClient(validatedUrl, rawKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

export function isAndroidAppEnvironment(): boolean {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  return Capacitor.isNativePlatform() || /wv|Android.*Version\/[\d.]+/i.test(ua);
}

/**
 * Starts Google OAuth flow:
 * - On native Android APK / Android WebView: uses custom scheme deep link + Chrome Custom Tab
 *   (with _system fallback) so Google shows saved device accounts without disallowed_useragent.
 * - On PC / regular web browser: redirects to https://viberushtech.dpdns.org.
 */
export async function iniciarConGoogle() {
  if (!supabase) {
    return {
      data: null,
      error: new Error('No se pudo inicializar el servicio de autenticación.'),
      isNative: false,
    };
  }

  const isNative = isAndroidAppEnvironment();
  const redirectTo = isNative
    ? GOOGLE_NATIVE_REDIRECT_URL
    : 'https://viberushtech.dpdns.org';

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: isNative,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (!error && isNative && data?.url) {
    try {
      await Browser.open({ url: data.url, presentationStyle: 'popover' });
    } catch {
      window.open(data.url, '_system');
    }
  }

  return { data, error, isNative };
}

export const signInWithGoogle = iniciarConGoogle;
