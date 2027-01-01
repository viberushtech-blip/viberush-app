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

export const AD_SEQUENCE_DURATION_SECONDS = 12;
export const NATIVE_INVENTORY_TIMEOUT_MS = 3000;

export interface AdSequenceStep {
  number: 1 | 2 | 3 | 4;
  label: string;
  networkName: string;
  nativeSource: 'startio' | 'unity' | null;
  useAdCash: boolean;
  iframeUrl: string | null;
  durationSeconds: number;
}

export const MANDATORY_AD_SEQUENCE: readonly AdSequenceStep[] = [
  {
    number: 1,
    label: 'Anuncio 1 de 4',
    networkName: 'Start.io · AdCash',
    nativeSource: 'startio',
    useAdCash: true,
    iframeUrl: null,
    durationSeconds: AD_SEQUENCE_DURATION_SECONDS,
  },
  {
    number: 2,
    label: 'Anuncio 2 de 4',
    networkName: 'Unity Ads · Monetag',
    nativeSource: 'unity',
    useAdCash: false,
    iframeUrl: SPONSORED_DIRECT_URL, // Monetag: https://uplcm.com/4/12608658
    durationSeconds: AD_SEQUENCE_DURATION_SECONDS,
  },
  {
    number: 3,
    label: 'Anuncio 3 de 4',
    networkName: 'AdCash + Monetag',
    nativeSource: null,
    useAdCash: true,
    iframeUrl: SPONSORED_DIRECT_URL, // Monetag: https://uplcm.com/4/12608658
    durationSeconds: AD_SEQUENCE_DURATION_SECONDS,
  },
  {
    number: 4,
    label: 'Anuncio 4 de 4',
    networkName: 'AdMaven',
    nativeSource: null,
    useAdCash: false,
    iframeUrl: ADMAVEN_SMARTLINK_URL, // AdMaven: https://dnotknowhate.com?Of3jJ=1744769
    durationSeconds: AD_SEQUENCE_DURATION_SECONDS,
  },
] as const;

function getAndroidAdsBridge(): Record<string, unknown> | null {
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null;
  return win && typeof win.AndroidAds === 'object' && win.AndroidAds !== null
    ? (win.AndroidAds as Record<string, unknown>)
    : null;
}

/**
 * Attempts a single native rewarded ad step (Start.io or Unity Ads) with a strict
 * inventory timeout (default 3s). Calls onFallback immediately if not in APK,
 * if no inventory arrives in time, or if the ad fails/closes early.
 */
export function tryNativeAdStep(options: {
  source: 'startio' | 'unity';
  timeoutMs?: number;
  onStarted?: () => void;
  onCompleted: () => void;
  onFallback: () => void;
}): () => void {
  cleanupAdCash();
  const androidAds = getAndroidAdsBridge();
  const timeoutMs = options.timeoutMs ?? NATIVE_INVENTORY_TIMEOUT_MS;

  const invokeFn =
    options.source === 'startio'
      ? (androidAds?.showStartIoRewarded ?? androidAds?.showRewardedAd)
      : androidAds?.showUnityRewarded;

  if (!androidAds || typeof invokeFn !== 'function') {
    options.onFallback();
    return () => {};
  }

  let handled = false;
  let started = false;

  const cleanup = () => {
    window.removeEventListener('unityAdStarted', handleStarted);
    window.removeEventListener('unityAdRewarded', handleRewarded);
    window.removeEventListener('unityAdFallback', handleFallback);
    window.clearTimeout(timer);
  };

  const handleStarted = () => {
    if (handled || started) return;
    started = true;
    window.clearTimeout(timer);
    options.onStarted?.();
  };

  const handleRewarded = () => {
    if (handled) return;
    handled = true;
    cleanup();
    options.onCompleted();
  };

  const handleFallback = () => {
    if (handled) return;
    handled = true;
    cleanup();
    options.onFallback();
  };

  const timer = window.setTimeout(() => {
    if (!handled && !started) {
      handleFallback();
    }
  }, timeoutMs);

  window.addEventListener('unityAdStarted', handleStarted);
  window.addEventListener('unityAdRewarded', handleRewarded);
  window.addEventListener('unityAdFallback', handleFallback);

  try {
    (invokeFn as () => void).call(androidAds);
  } catch {
    handleFallback();
  }

  return () => {
    handled = true;
    cleanup();
  };
}

export function showNativeOrFallbackAd(options: {
  onRewarded: () => void;
  fallbackOpenModal: (smartlinkUrl: string) => void;
}) {
  cleanupAdCash();
  options.fallbackOpenModal(getNextSmartlinkUrl());
}
