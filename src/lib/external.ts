import { safeHttpUrl } from './supabase';

/**
 * Safely opens external URLs (Monetag ads, offerwalls, tasks, legal pages)
 * in a new browser/system tab so they work reliably inside Android Capacitor WebView.
 */
export function openExternalUrl(rawUrl: string | null | undefined): boolean {
  const safe = safeHttpUrl(rawUrl);
  if (!safe) return false;
  window.open(safe, '_blank', 'noopener,noreferrer');
  return true;
}
