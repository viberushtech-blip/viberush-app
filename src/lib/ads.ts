export function showNativeOrFallbackAd(options: {
  onRewarded: () => void;
  fallbackOpenModal: () => void;
}) {
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null;
  const androidAds = win && typeof win.AndroidAds === 'object' && win.AndroidAds !== null 
    ? (win.AndroidAds as Record<string, unknown>) 
    : null;

  if (androidAds && typeof androidAds.showRewardedAd === 'function') {
    let handled = false;
    const handler = () => {
      if (handled) return;
      handled = true;
      window.removeEventListener('unityAdRewarded', handler);
      options.onRewarded();
    };
    window.addEventListener('unityAdRewarded', handler, { once: true });
    try {
      (androidAds.showRewardedAd as () => void)();
      return;
    } catch {
      window.removeEventListener('unityAdRewarded', handler);
      handled = true;
    }
  }
  options.fallbackOpenModal();
}
