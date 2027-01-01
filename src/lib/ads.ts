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
      options.fallbackOpenModal();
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

  options.fallbackOpenModal();
}
