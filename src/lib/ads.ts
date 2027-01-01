import { ADMAVEN_SMARTLINK_URL, SPONSORED_DIRECT_URL } from '../types';

export const ROTATING_SMARTLINKS = [
  SPONSORED_DIRECT_URL, // Monetag: https://uplcm.com/4/12608658
  ADMAVEN_SMARTLINK_URL, // AdMaven: https://dnotknowhate.com?Of3jJ=1744769
] as const;

const SMARTLINK_INDEX_KEY = 'vr_smartlink_idx';
let memorySmartlinkIndex = 0;

/**
 * Alternates between Monetag and AdMaven smartlinks on every click
 * to maximize unique-click eCPM. Persists index in localStorage.
 */
export function getNextSmartlinkUrl(): string {
  let idx = memorySmartlinkIndex;
  try {
    const stored = Number(window.localStorage.getItem(SMARTLINK_INDEX_KEY));
    if (Number.isInteger(stored) && stored >= 0) {
      idx = stored;
    }
    const nextIdx = (idx + 1) % ROTATING_SMARTLINKS.length;
    memorySmartlinkIndex = nextIdx;
    window.localStorage.setItem(SMARTLINK_INDEX_KEY, String(nextIdx));
  } catch {
    memorySmartlinkIndex = (idx + 1) % ROTATING_SMARTLINKS.length;
  }
  return ROTATING_SMARTLINKS[idx % ROTATING_SMARTLINKS.length];
}

export function showNativeOrFallbackAd(options: {
  onRewarded: () => void;
  fallbackOpenModal: (smartlinkUrl: string) => void;
}) {
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null;
  const androidAds =
    win && typeof win.AndroidAds === 'object' && win.AndroidAds !== null
      ? (win.AndroidAds as Record<string, unknown>)
      : null;

  if (androidAds && typeof androidAds.showRewardedAd === 'function') {
    let handled = false;

    const cleanup = () => {
      window.removeEventListener('unityAdRewarded', onReward);
      window.removeEventListener('unityAdFallback', onFallback);
      window.clearTimeout(safetyTimer);
    };

    const onReward = () => {
      if (handled) return;
      handled = true;
      cleanup();
      options.onRewarded();
    };

    const onFallback = () => {
      if (handled) return;
      handled = true;
      cleanup();
      options.fallbackOpenModal(getNextSmartlinkUrl());
    };

    // Safety timeout in case native ads neither loads nor responds within 5 seconds
    const safetyTimer = window.setTimeout(() => {
      if (!handled) {
        onFallback();
      }
    }, 5000);

    window.addEventListener('unityAdRewarded', onReward, { once: true });
    window.addEventListener('unityAdFallback', onFallback, { once: true });

    try {
      (androidAds.showRewardedAd as () => void)();
      return;
    } catch {
      cleanup();
      handled = true;
    }
  }

  options.fallbackOpenModal(getNextSmartlinkUrl());
}
