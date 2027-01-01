const NATIVE_VIDEO_TIMEOUT_MS = 3500;

interface AndroidAdsBridge {
  showRewardedAd?: () => void;
  showAppodealRewarded?: () => void;
  showStartIoRewarded?: () => void;
  showUnityRewarded?: () => void;
}

function getAndroidAdsBridge(): AndroidAdsBridge | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as Record<string, unknown>;
  if (typeof win.AndroidAds === 'object' && win.AndroidAds !== null) {
    return win.AndroidAds as AndroidAdsBridge;
  }
  return null;
}

export function hasNativeRewardedBridge(): boolean {
  const bridge = getAndroidAdsBridge();
  return Boolean(bridge && typeof bridge.showRewardedAd === 'function');
}

/**
 * Safely removes any stray external AdCash nodes OUTSIDE React's #root subtree
 * so nothing leaks onto screens without risking NotFoundError: removeChild.
 */
export function cleanupAdCash(): void {
  if (typeof document === 'undefined') return;
  const rootEl = document.getElementById('root');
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
      document.querySelectorAll(sel).forEach((node) => {
        try {
          if (rootEl && rootEl.contains(node)) return;
          if (node.parentNode) {
            node.parentNode.removeChild(node);
          }
        } catch {
          // Ignore detached node errors
        }
      });
    }
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Plays a 100% in-app native fullscreen rewarded video in waterfall order:
 * Appodeal -> Start.io (200791534) -> Unity Ads (800574141) -> 10s internal Adsterra player.
 * NEVER opens Chrome, Browser.open, window.open, or any external website.
 * Immediately pauses background YouTube Shorts and notifies onRewarded only when
 * the native SDK emits `nativeVideoRewarded` (or legacy `unityAdRewarded`).
 * Calls onUnavailable promptly on `unityAdFallback` / `nativeVideoUnavailable` or on web.
 */
export function playNativeRewardedAd(options: {
  onStarted?: () => void;
  onRewarded: () => void | Promise<void>;
  onUnavailable: () => void;
}): () => void {
  cleanupAdCash();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('vr:pause-shorts'));
  }

  const bridge = getAndroidAdsBridge();
  if (!bridge || typeof bridge.showRewardedAd !== 'function') {
    options.onUnavailable();
    return () => {};
  }

  let handled = false;
  let started = false;

  const cleanup = () => {
    window.removeEventListener('nativeVideoStarted', handleStarted);
    window.removeEventListener('unityAdStarted', handleStarted);
    window.removeEventListener('nativeVideoRewarded', handleRewarded);
    window.removeEventListener('unityAdRewarded', handleRewarded);
    window.removeEventListener('nativeVideoUnavailable', handleUnavailable);
    window.removeEventListener('unityAdFallback', handleUnavailable);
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
    void options.onRewarded();
  };

  const handleUnavailable = () => {
    if (handled) return;
    handled = true;
    cleanup();
    options.onUnavailable();
  };

  const timer = window.setTimeout(() => {
    if (!handled && !started) {
      handleUnavailable();
    }
  }, NATIVE_VIDEO_TIMEOUT_MS);

  window.addEventListener('nativeVideoStarted', handleStarted);
  window.addEventListener('unityAdStarted', handleStarted);
  window.addEventListener('nativeVideoRewarded', handleRewarded);
  window.addEventListener('unityAdRewarded', handleRewarded);
  window.addEventListener('nativeVideoUnavailable', handleUnavailable);
  window.addEventListener('unityAdFallback', handleUnavailable);

  try {
    bridge.showRewardedAd();
  } catch {
    handleUnavailable();
  }

  return () => {
    handled = true;
    cleanup();
  };
}
