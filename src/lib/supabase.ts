import { createClient, SupabaseClient } from '@supabase/supabase-js';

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
