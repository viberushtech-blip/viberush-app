import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Loader2,
  Play,
  Sparkles,
} from 'lucide-react';
import { openSponsorAdUrl } from '../lib/external';
import {
  AD_1_MONETAG_URL,
  AD_2_ADMAVEN_URL,
  AD_VERIFY_SECONDS,
  NATIVE_INVENTORY_TIMEOUT_MS,
  cleanupAdCash,
  hasNativeRewardedBridge,
  runNativeRewardedStep1,
} from '../lib/ads';

export interface InAppAdModalProps {
  open: boolean;
  url?: string;
  title: string;
  rewardText: string;
  durationSeconds?: number;
  submitting?: boolean;
  onCancel?: () => void;
  onClaim: () => Promise<boolean | void> | boolean | void;
}

type ModalPhase =
  | 'ad1_native_loading'
  | 'ad1_native_playing'
  | 'ad1_web_ready'
  | 'ad1_web_verifying'
  | 'ad2_ready'
  | 'ad2_verifying'
  | 'all_done';

export function InAppAdModal({
  open,
  title,
  rewardText,
  submitting = false,
  onCancel,
  onClaim,
}: InAppAdModalProps) {
  const [phase, setPhase] = useState<ModalPhase>('ad1_web_ready');
  const [secondsLeft, setSecondsLeft] = useState(AD_VERIFY_SECONDS);
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [popupNotice, setPopupNotice] = useState<string | null>(null);

  const startedAtRef = useRef<number | null>(null);
  const nativeDisposeRef = useRef<(() => void) | null>(null);
  const claimingRef = useRef(false);

  const step1Done =
    phase === 'ad2_ready' || phase === 'ad2_verifying' || phase === 'all_done';
  const step2Done = phase === 'all_done';
  const isVerifying = phase === 'ad1_web_verifying' || phase === 'ad2_verifying';
  const busyClaiming = isClaiming || submitting;

  const stopNativeListener = useCallback(() => {
    if (nativeDisposeRef.current) {
      nativeDisposeRef.current();
      nativeDisposeRef.current = null;
    }
  }, []);

  const beginRealCountdown = useCallback((nextPhase: 'ad1_web_verifying' | 'ad2_verifying') => {
    startedAtRef.current = Date.now();
    setSecondsLeft(AD_VERIFY_SECONDS);
    setPopupNotice(null);
    setPhase(nextPhase);
  }, []);

  const openAd1External = useCallback(async () => {
    const opened = await openSponsorAdUrl(AD_1_MONETAG_URL);
    if (!opened) {
      setPopupNotice('Toca el botón de abajo para permitir abrir el anuncio patrocinado.');
    }
    beginRealCountdown('ad1_web_verifying');
  }, [beginRealCountdown]);

  const openAd2External = useCallback(async () => {
    const opened = await openSponsorAdUrl(AD_2_ADMAVEN_URL);
    if (!opened) {
      setPopupNotice('Toca el botón de abajo para permitir abrir el anuncio 2 de 2.');
    }
    beginRealCountdown('ad2_verifying');
  }, [beginRealCountdown]);

  // Initialize cleanly on open / tear down cleanly on close
  useEffect(() => {
    if (!open) {
      stopNativeListener();
      cleanupAdCash();
      document.body.classList.remove('vr-ad-modal-open');
      startedAtRef.current = null;
      claimingRef.current = false;
      setIsClaiming(false);
      setClaimError(null);
      setPopupNotice(null);
      setSecondsLeft(AD_VERIFY_SECONDS);
      setPhase('ad1_web_ready');
      return;
    }

    cleanupAdCash();
    document.body.classList.add('vr-ad-modal-open');
    window.dispatchEvent(new CustomEvent('vr:pause-shorts'));
    startedAtRef.current = null;
    claimingRef.current = false;
    setIsClaiming(false);
    setClaimError(null);
    setPopupNotice(null);
    setSecondsLeft(AD_VERIFY_SECONDS);

    // Step 1: On APK try real native Start.io / Unity Ads fullscreen video first
    if (hasNativeRewardedBridge()) {
      setPhase('ad1_native_loading');
      const dispose = runNativeRewardedStep1({
        timeoutMs: NATIVE_INVENTORY_TIMEOUT_MS,
        onStarted: () => {
          setPhase('ad1_native_playing');
        },
        onCompleted: () => {
          stopNativeListener();
          setPhase('ad2_ready');
        },
        onFallback: () => {
          stopNativeListener();
          setPhase('ad1_web_ready');
        },
      });
      nativeDisposeRef.current = dispose;
    } else {
      setPhase('ad1_web_ready');
    }

    return () => {
      stopNativeListener();
      cleanupAdCash();
      document.body.classList.remove('vr-ad-modal-open');
    };
  }, [open, stopNativeListener]);

  // Real wall-clock 10-second verification (continues accurately while user views the external ad tab/Custom Tab)
  useEffect(() => {
    if (!open || !isVerifying) return;

    const updateTimer = () => {
      if (startedAtRef.current === null) {
        startedAtRef.current = Date.now();
      }
      const elapsedSec = Math.floor((Date.now() - startedAtRef.current) / 1000);
      const remaining = Math.max(0, AD_VERIFY_SECONDS - elapsedSec);
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        startedAtRef.current = null;
        if (phase === 'ad1_web_verifying') {
          setPopupNotice(null);
          setPhase('ad2_ready');
        } else if (phase === 'ad2_verifying') {
          setPopupNotice(null);
          setPhase('all_done');
        }
      }
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 250);
    document.addEventListener('visibilitychange', updateTimer);
    window.addEventListener('focus', updateTimer);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', updateTimer);
      window.removeEventListener('focus', updateTimer);
    };
  }, [open, isVerifying, phase]);

  // Block Android hardware back while incomplete so user completes both real ads
  useEffect(() => {
    if (!open) return;
    const handleBack = (e: Event) => {
      if (phase !== 'all_done') {
        e.preventDefault();
      }
    };
    window.addEventListener('vr:android-back', handleBack);
    window.addEventListener('androidBack', handleBack);
    return () => {
      window.removeEventListener('vr:android-back', handleBack);
      window.removeEventListener('androidBack', handleBack);
    };
  }, [open, phase]);

  if (!open) return null;

  const formattedSeconds = `${String(Math.max(0, secondsLeft)).padStart(2, '0')}s`;
  const verifyProgress = Math.min(
    100,
    ((AD_VERIFY_SECONDS - secondsLeft) / AD_VERIFY_SECONDS) * 100
  );

  const handleClaimClick = async () => {
    if (phase !== 'all_done' || claimingRef.current || busyClaiming) return;
    claimingRef.current = true;
    setIsClaiming(true);
    setClaimError(null);
    cleanupAdCash();
    try {
      const result = await onClaim();
      if (result === false) {
        setClaimError(
          'No se pudo acreditar la recompensa. Revisa tu conexión e inténtalo de nuevo.'
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Ocurrió un error al acreditar la recompensa.';
      setClaimError(msg);
    } finally {
      cleanupAdCash();
      claimingRef.current = false;
      setIsClaiming(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[2147483640] flex max-w-full items-center justify-center overflow-x-hidden bg-black/90 px-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-slide-up relative z-10 w-full max-w-sm overflow-hidden rounded-3xl border border-white/15 bg-[#0F131C] text-white shadow-2xl">
        {/* Header */}
        <header className="border-b border-white/10 bg-[#131720] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
              {step2Done ? (
                <Check className="h-5 w-5 text-emerald-300" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-white">{title}</p>
              <p className="truncate text-xs font-semibold text-amber-300">
                {step2Done
                  ? `¡Listo! Reclama ${rewardText}`
                  : step1Done
                    ? `Anuncio 2 de 2 · ${rewardText}`
                    : `Anuncio 1 de 2 · ${rewardText}`}
              </p>
            </div>
          </div>

          {/* Clean 2-step progress bar */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-all duration-300 ${
                    step1Done
                      ? 'w-full bg-emerald-400'
                      : phase === 'ad1_web_verifying'
                        ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                        : phase === 'ad1_native_playing'
                          ? 'w-2/3 bg-amber-400'
                          : phase === 'ad1_native_loading'
                            ? 'w-1/4 bg-amber-400'
                            : 'w-0'
                  }`}
                  style={
                    phase === 'ad1_web_verifying' ? { width: `${verifyProgress}%` } : undefined
                  }
                />
              </div>
              <p
                className={`text-center text-[11px] font-bold ${
                  step1Done ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {step1Done ? '✓ Anuncio 1 de 2' : 'Anuncio 1 de 2'}
              </p>
            </div>

            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-all duration-300 ${
                    step2Done
                      ? 'w-full bg-emerald-400'
                      : phase === 'ad2_verifying'
                        ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                        : 'w-0'
                  }`}
                  style={phase === 'ad2_verifying' ? { width: `${verifyProgress}%` } : undefined}
                />
              </div>
              <p
                className={`text-center text-[11px] font-bold ${
                  step2Done
                    ? 'text-emerald-300'
                    : step1Done
                      ? 'text-amber-300'
                      : 'text-slate-500'
                }`}
              >
                {step2Done ? '✓ Anuncio 2 de 2' : 'Anuncio 2 de 2'}
              </p>
            </div>
          </div>
        </header>

        {/* Body */}
        <div className="px-5 py-6 text-center">
          {(phase === 'ad1_native_loading' || phase === 'ad1_native_playing') && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/15 text-amber-300">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
              <h3 className="mt-4 text-base font-extrabold text-white">
                {phase === 'ad1_native_loading'
                  ? 'Abriendo video 1 de 2...'
                  : 'Reproduciendo video 1 de 2'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Start.io / Unity Ads a pantalla completa. Si no hay video disponible, pasarás
                automáticamente al anuncio patrocinado.
              </p>
            </>
          )}

          {phase === 'ad1_web_ready' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                <Play className="ml-0.5 h-8 w-8 fill-rose-400" />
              </div>
              <h3 className="mt-4 text-base font-extrabold text-white">
                Anuncio 1 de 2 listo
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Abre el anuncio patrocinado real (Monetag) y míralo durante 10 segundos para
                desbloquear el segundo anuncio.
              </p>
            </>
          )}

          {phase === 'ad1_web_verifying' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-400/50 bg-amber-500/10 font-mono text-2xl font-black tabular-nums text-amber-300">
                {formattedSeconds}
              </div>
              <h3 className="mt-4 text-base font-extrabold text-white">
                Validando Anuncio 1 de 2
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Mantén abierto el anuncio patrocinado hasta que el contador llegue a 00s.
              </p>
              <button
                type="button"
                onClick={() => void openSponsorAdUrl(AD_1_MONETAG_URL)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
              >
                <ExternalLink className="h-3 w-3" />
                Volver a abrir Anuncio 1
              </button>
            </>
          )}

          {phase === 'ad2_ready' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300 ring-2 ring-emerald-400/30">
                <Check className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-base font-extrabold text-white">
                ¡Anuncio 1 completado!
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Ahora abre el <strong className="text-white">Anuncio 2 de 2</strong> (AdMaven) y
                míralo 10 segundos para reclamar{' '}
                <strong className="text-emerald-300">{rewardText}</strong>.
              </p>
            </>
          )}

          {phase === 'ad2_verifying' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-400/50 bg-amber-500/10 font-mono text-2xl font-black tabular-nums text-amber-300">
                {formattedSeconds}
              </div>
              <h3 className="mt-4 text-base font-extrabold text-white">
                Validando Anuncio 2 de 2
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Mantén abierto el anuncio patrocinado hasta llegar a 00s para habilitar tu
                recompensa.
              </p>
              <button
                type="button"
                onClick={() => void openSponsorAdUrl(AD_2_ADMAVEN_URL)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
              >
                <ExternalLink className="h-3 w-3" />
                Volver a abrir Anuncio 2
              </button>
            </>
          )}

          {phase === 'all_done' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-400/40">
                <Check className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-white">
                ¡2 de 2 completados!
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                Pulsa el botón verde de abajo para acreditar{' '}
                <strong className="text-emerald-300">{rewardText}</strong> en tu saldo real.
              </p>
            </>
          )}

          {popupNotice && (
            <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-200">
              {popupNotice}
            </p>
          )}

          {claimError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-left text-[11px] font-medium text-rose-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{claimError}</span>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <footer className="relative z-30 border-t border-white/10 bg-[#131720] px-5 py-4">
          {phase === 'ad1_web_ready' && (
            <button
              type="button"
              onClick={() => void openAd1External()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-5 text-sm font-extrabold text-white shadow-lg shadow-rose-500/25 transition-transform hover:brightness-105 active:scale-[0.98]"
            >
              <ExternalLink className="h-4 w-4" />
              Ver Anuncio 1 de 2
            </button>
          )}

          {phase === 'ad2_ready' && (
            <button
              type="button"
              onClick={() => void openAd2External()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/25 transition-transform hover:brightness-105 active:scale-[0.98]"
            >
              <ExternalLink className="h-4 w-4" />
              Ver Anuncio 2 de 2
            </button>
          )}

          {(phase === 'ad1_native_loading' ||
            phase === 'ad1_native_playing' ||
            phase === 'ad1_web_verifying' ||
            phase === 'ad2_verifying') && (
            <div className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white/10 px-5 font-mono text-xs font-bold tabular-nums text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
              {phase === 'ad1_native_loading'
                ? 'Cargando video nativo...'
                : phase === 'ad1_native_playing'
                  ? 'Completa el video 1 de 2...'
                  : phase === 'ad1_web_verifying'
                    ? `Verificando 1/2 · ${formattedSeconds}`
                    : `Verificando 2/2 · ${formattedSeconds}`}
            </div>
          )}

          {phase === 'all_done' && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={busyClaiming}
                onClick={() => void handleClaimClick()}
                className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-5 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/25 transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                {busyClaiming ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Acreditando...
                  </>
                ) : (
                  `✓ Reclamar Recompensa (${rewardText})`
                )}
              </button>
              {claimError && onCancel && !busyClaiming && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="flex h-9 w-full items-center justify-center rounded-full border border-white/15 bg-white/5 text-xs font-semibold text-slate-300 hover:bg-white/10"
                >
                  Cerrar
                </button>
              )}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
