import { ADMAVEN_SMARTLINK_URL, SPONSORED_DIRECT_URL } from '../types';

export const ADCASH_SCRIPT_SRC = 'https://acscdn.com/script/aclib.js';
export const ADCASH_ZONE_ID = 's5soslfana';

export const ROTATING_SMARTLINKS = [
  SPONSORED_DIRECT_URL, // Monetag: https://uplcm.com/4/12608658
  ADMAVEN_SMARTLINK_URL, // AdMaven: https://dnotknowhate.com?Of3jJ=1744769
] as const;

const SMARTLINK_INDEX_KEY = 'vr_smartlink_idx';
let memorySmartlinkIndex = 0;
let adCashSessionToken = 0;

interface AdCashWindow extends Window {
  aclib?: {
    runAutoTag?: (opts: { zoneId: string }) => void;
  };
}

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

/**
 * Removes dynamically injected AdCash scripts, overlays, and global handle
 * so zero ads leak onto the main app screens after closing the reward modal.
 */
export function cleanupAdCash(): void {
  adCashSessionToken += 1;
  if (typeof document === 'undefined') return;

  const selectors = [
    'script[data-vr-adcash="true"]',
    'script#aclib',
    'script#aclib-reward',
    'script[src*="acscdn.com"]',
    'div[id*="aclib"]',
    'iframe[src*="acscdn"]',
    '.ac-slider',
    '[data-adcash]',
  ];

  try {
    for (const sel of selectors) {
      const nodes = document.querySelectorAll(sel);
      nodes.forEach((node) => node.remove());
    }
  } catch {
    // Ignore DOM cleanup edge cases
  }

  try {
    const win = window as AdCashWindow;
    delete win.aclib;
  } catch {
    (window as AdCashWindow).aclib = undefined;
  }
}

/**
 * Dynamically injects AdCash AutoTag (zoneId: s5soslfana) ONLY while a
 * rewarded ad viewer modal is open.
 */
export function injectAdCashAutoTag(container?: HTMLElement | null): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }

  cleanupAdCash();
  const token = adCashSessionToken;

  const script = document.createElement('script');
  script.id = 'aclib-reward';
  script.type = 'text/javascript';
  script.src = ADCASH_SCRIPT_SRC;
  script.async = true;
  script.dataset.vrAdcash = 'true';

  script.onload = () => {
    if (token !== adCashSessionToken) return;
    try {
      const win = window as AdCashWindow;
      if (win.aclib && typeof win.aclib.runAutoTag === 'function') {
        win.aclib.runAutoTag({ zoneId: ADCASH_ZONE_ID });
      }
    } catch {
      // Ignore third-party ad script runtime errors
    }
  };

  script.onerror = () => {
    // Graceful silent fallback: rotating smartlink iframe still renders
  };

  const target = container && container.isConnected ? container : document.body;
  target.appendChild(script);

  return () => {
    if (token === adCashSessionToken) {
      cleanupAdCash();
    }
  };
}

export function showNativeOrFallbackAd(options: {
  onRewarded: () => void;
  fallbackOpenModal: (smartlinkUrl: string) => void;
}) {
  cleanupAdCash();
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null;
  const androidAds =
    win && typeof win.AndroidAds === 'object' && win.AndroidAds !== null
      ? (win.AndroidAds as Record<string, unknown>)
      : null;

  if (androidAds && typeof androidAds.showRewardedAd === 'function') {
    let handled = false;

    const cleanup = () => {
      window.removeEventListener('unityAdStarted', onStarted);
      window.removeEventListener('unityAdRewarded', onReward);
      window.removeEventListener('unityAdFallback', onFallback);
      window.clearTimeout(safetyTimer);
    };

    const onStarted = () => {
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

    // Safety timeout for Start.io -> Unity Ads native waterfall before opening web fallback
    const safetyTimer = window.setTimeout(() => {
      if (!handled) {
        onFallback();
      }
    }, 12000);

    window.addEventListener('unityAdStarted', onStarted, { once: true });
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
