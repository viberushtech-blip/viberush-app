import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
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

/**
 * Opens a real sponsored ad URL via Chrome Custom Tabs (Browser.open) on native
 * Android APKs or window.open on web — never inside a blocked iframe.
 */
export async function openSponsorAdUrl(rawUrl: string | null | undefined): Promise<boolean> {
  const safe = safeHttpUrl(rawUrl);
  if (!safe) return false;

  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({ url: safe, presentationStyle: 'popover' });
      return true;
    } catch {
      // Fallback below if Custom Tabs unavailable
    }
  }

  try {
    const win = window.open(safe, '_blank', 'noopener,noreferrer');
    return Boolean(win);
  } catch {
    return false;
  }
}
