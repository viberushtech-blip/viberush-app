import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, ExternalLink, Loader2, Pause, Sparkles } from 'lucide-react';
import { safeHttpUrl } from '../lib/supabase';
import { openExternalUrl } from '../lib/external';
import {
  MANDATORY_AD_SEQUENCE,
  NATIVE_INVENTORY_TIMEOUT_MS,
  buildAdCashIframeSrcDoc,
  cleanupAdCash,
  tryNativeAdStep,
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

type StepPhase = 'checking_native' | 'native_playing' | 'web_countdown' | 'all_done';

export function InAppAdModal({
  open,
  title,
  rewardText,
  submitting = false,
  onCancel,
  onClaim,
}: InAppAdModalProps) {
  const [stepIndex, setStepIndex] = useState(0); // 0..3 => Anuncio 1..4
  const [phase, setPhase] = useState<StepPhase>('checking_native');
  const [secondsLeft, setSecondsLeft] = useState(MANDATORY_AD_SEQUENCE[0].durationSeconds);
  const [isHidden, setIsHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const adCashSrcDoc = useMemo(() => buildAdCashIframeSrcDoc(), []);
  const nativeDisposeRef = useRef<(() => void) | null>(null);
  const stepIndexRef = useRef(0);
  const claimingRef = useRef(false);

  const currentStep = MANDATORY_AD_SEQUENCE[Math.min(stepIndex, MANDATORY_AD_SEQUENCE.length - 1)];
  const pasoActual = currentStep.number;
  const allCompleted = phase === 'all_done';
  const safeUrl = currentStep.iframeUrl ? safeHttpUrl(currentStep.iframeUrl) : null;

  const advanceToNextStep = useCallback(() => {
    cleanupAdCash();
    if (nativeDisposeRef.current) {
      nativeDisposeRef.current();
      nativeDisposeRef.current = null;
    }

    const current = stepIndexRef.current;
    if (current < MANDATORY_AD_SEQUENCE.length - 1) {
      const next = current + 1;
      stepIndexRef.current = next;
      setStepIndex(next);
      setSecondsLeft(MANDATORY_AD_SEQUENCE[next].durationSeconds);
      setClaimError(null);
      setPhase(MANDATORY_AD_SEQUENCE[next].nativeSource ? 'checking_native' : 'web_countdown');
    } else {
      setSecondsLeft(0);
      setPhase('all_done');
      cleanupAdCash();
    }
  }, []);

  // Reset full 4-step sequence cleanly whenever modal opens/closes
  useEffect(() => {
    if (!open) {
      if (nativeDisposeRef.current) {
        nativeDisposeRef.current();
        nativeDisposeRef.current = null;
      }
      cleanupAdCash();
      document.body.classList.remove('vr-ad-modal-open');
      stepIndexRef.current = 0;
      claimingRef.current = false;
      setStepIndex(0);
      setPhase('checking_native');
      setSecondsLeft(MANDATORY_AD_SEQUENCE[0].durationSeconds);
      setIsClaiming(false);
      setClaimError(null);
      return;
    }

    stepIndexRef.current = 0;
    claimingRef.current = false;
    setStepIndex(0);
    setSecondsLeft(MANDATORY_AD_SEQUENCE[0].durationSeconds);
    setIsHidden(document.hidden);
    setIsClaiming(false);
    setClaimError(null);
    setPhase(MANDATORY_AD_SEQUENCE[0].nativeSource ? 'checking_native' : 'web_countdown');
    document.body.classList.add('vr-ad-modal-open');
    window.dispatchEvent(new CustomEvent('vr:pause-shorts'));

    return () => {
      if (nativeDisposeRef.current) {
        nativeDisposeRef.current();
        nativeDisposeRef.current = null;
      }
      cleanupAdCash();
      document.body.classList.remove('vr-ad-modal-open');
    };
  }, [open]);

  // Step 1 (Start.io) and Step 2 (Unity Ads): try native SDK with 3s inventory timeout
  useEffect(() => {
    if (!open || phase !== 'checking_native') return;
    const step = MANDATORY_AD_SEQUENCE[stepIndex];
    if (!step?.nativeSource) {
      setSecondsLeft(step.durationSeconds);
      setPhase('web_countdown');
      return;
    }

    let active = true;
    const dispose = tryNativeAdStep({
      source: step.nativeSource,
      timeoutMs: NATIVE_INVENTORY_TIMEOUT_MS,
      onStarted: () => {
        if (!active) return;
        setPhase('native_playing');
      },
      onCompleted: () => {
        if (!active) return;
        advanceToNextStep();
      },
      onFallback: () => {
        if (!active) return;
        setSecondsLeft(step.durationSeconds);
        setPhase('web_countdown');
      },
    });
    nativeDisposeRef.current = dispose;

    return () => {
      active = false;
      if (nativeDisposeRef.current === dispose) {
        dispose();
        nativeDisposeRef.current = null;
      }
    };
  }, [open, phase, stepIndex, advanceToNextStep]);

  // Keep any stray external AdCash nodes outside #root cleaned up when changing steps
  useEffect(() => {
    if (!open || phase !== 'web_countdown' || !currentStep.useAdCash) {
      cleanupAdCash();
    }
  }, [open, phase, stepIndex, currentStep.useAdCash]);

  // Pause countdown automatically whenever the app/tab goes to background
  useEffect(() => {
    if (!open) return;
    const handleVisibility = () => {
      setIsHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [open]);

  // Mandatory 1-second countdown for web steps; auto-advances on 00s
  useEffect(() => {
    if (!open || phase !== 'web_countdown' || isHidden) return;
    if (secondsLeft <= 0) {
      advanceToNextStep();
      return;
    }

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [open, phase, isHidden, secondsLeft, advanceToNextStep]);

  // Block Android hardware back button until all 4 ads finish
  useEffect(() => {
    if (!open) return;
    const handleBack = (e: Event) => {
      if (!allCompleted) {
        e.preventDefault();
      }
    };
    window.addEventListener('vr:android-back', handleBack);
    window.addEventListener('androidBack', handleBack);
    return () => {
      window.removeEventListener('vr:android-back', handleBack);
      window.removeEventListener('androidBack', handleBack);
    };
  }, [open, allCompleted]);

  if (!open) return null;

  const busyClaiming = isClaiming || submitting;
  const formattedSeconds = `${String(Math.max(0, secondsLeft)).padStart(2, '0')}s`;
  const stepProgressPct =
    phase === 'all_done'
      ? 100
      : phase === 'checking_native'
        ? 8
        : phase === 'native_playing'
          ? 50
          : Math.min(
              100,
              ((currentStep.durationSeconds - secondsLeft) / Math.max(1, currentStep.durationSeconds)) *
                100
            );

  const handleClaimClick = async () => {
    if (!allCompleted || claimingRef.current || busyClaiming) return;
    claimingRef.current = true;
    setIsClaiming(true);
    setClaimError(null);
    cleanupAdCash();
    try {
      const result = await onClaim();
      if (result === false) {
        setClaimError('No se pudo acreditar la recompensa. Revisa tu conexión e inténtalo de nuevo.');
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
      className="fixed inset-0 z-[2147483640] flex max-w-full items-center justify-center overflow-x-hidden bg-black/95 px-2 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-slide-up relative z-10 flex h-full max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0F131C] text-white shadow-2xl">
        {/* Header: zero close button during 1/4..4/4 sequence */}
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#131720] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
              {allCompleted ? (
                <Check className="h-4 w-4 text-emerald-300" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white">
                {allCompleted ? `¡Completado 4 de 4! · ${title}` : `${currentStep.label} · ${title}`}
              </p>
              <p className="truncate text-[10px] font-medium text-slate-400">
                {allCompleted
                  ? `Listo para acreditar ${rewardText}`
                  : isHidden
                    ? 'Temporizador pausado · vuelve aquí'
                    : phase === 'checking_native'
                      ? `Cargando ${currentStep.networkName}...`
                      : phase === 'native_playing'
                        ? `Reproduciendo video · ${currentStep.networkName}`
                        : `${currentStep.networkName} · ${rewardText}`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {phase === 'web_countdown' && safeUrl && (
              <button
                type="button"
                onClick={() => openExternalUrl(safeUrl)}
                aria-label="Abrir anuncio en pestaña externa"
                title="Abrir en navegador"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            )}
            <span
              className={`flex h-8 min-w-[54px] items-center justify-center gap-1 rounded-full px-2.5 font-mono text-xs font-extrabold tabular-nums ${
                allCompleted
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : isHidden
                    ? 'bg-slate-600/40 text-slate-200'
                    : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {allCompleted ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  4/4
                </>
              ) : phase === 'checking_native' || phase === 'native_playing' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isHidden ? (
                <>
                  <Pause className="h-3 w-3" />
                  {formattedSeconds}
                </>
              ) : (
                formattedSeconds
              )}
            </span>
          </div>
        </header>

        {/* 4-stage mandatory sequence progress bar */}
        <div className="relative z-20 shrink-0 bg-[#131720] px-4 pb-2.5 pt-2">
          <div className="grid grid-cols-4 gap-1.5">
            {MANDATORY_AD_SEQUENCE.map((step, idx) => {
              const done = allCompleted || idx < stepIndex;
              const active = !allCompleted && idx === stepIndex;
              return (
                <div key={step.number} className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full transition-all duration-500 ease-linear ${
                        done
                          ? 'w-full bg-emerald-400'
                          : active
                            ? isHidden
                              ? 'bg-slate-400'
                              : 'bg-gradient-to-r from-amber-400 to-rose-500'
                            : 'w-0'
                      }`}
                      style={active ? { width: `${stepProgressPct}%` } : undefined}
                    />
                  </div>
                  <p
                    className={`truncate text-center text-[9px] font-bold ${
                      done
                        ? 'text-emerald-300'
                        : active
                          ? 'text-amber-300'
                          : 'text-slate-500'
                    }`}
                  >
                    {done ? `✓ ${step.number}/4` : `${step.number}/4`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Isolated ad canvas: every web ad & AdCash step lives in its own keyed iframe */}
        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#090B10]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            {allCompleted ? (
              <>
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-400/40">
                  <Check className="h-8 w-8" />
                </span>
                <p className="mt-4 text-xl font-extrabold tracking-tight text-white">
                  ¡4 de 4 completados!
                </p>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-300">
                  Pulsa el botón verde de abajo para acreditar{' '}
                  <span className="font-bold text-emerald-300">{rewardText}</span> en tu saldo.
                </p>
              </>
            ) : (
              <>
                <p className="text-xl font-extrabold tracking-tight text-white">
                  Vibe<span className="text-rose-500">Rush</span> · {currentStep.label}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-300">
                  {currentStep.networkName}
                </p>
                <p className="mt-3 font-mono text-4xl font-black tabular-nums text-white">
                  {phase === 'checking_native'
                    ? '...'
                    : phase === 'native_playing'
                      ? 'VIDEO'
                      : formattedSeconds}
                </p>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
                  {phase === 'checking_native'
                    ? 'Verificando video recompensado nativo...'
                    : phase === 'native_playing'
                      ? 'Completa el video para avanzar al siguiente paso.'
                      : isHidden
                        ? 'Temporizador pausado mientras saliste de la pantalla.'
                        : `Mantén esta pantalla visible ${formattedSeconds} para continuar.`}
                </p>
              </>
            )}
          </div>

          {!allCompleted && phase === 'web_countdown' && (
            <div key={`stage-${pasoActual}`} className="relative z-10 h-full w-full">
              {safeUrl && (
                <iframe
                  key={`web-${pasoActual}`}
                  src={safeUrl}
                  title={`${currentStep.label} - ${title}`}
                  className="h-full w-full border-0 bg-transparent"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              )}
              {currentStep.useAdCash && (
                <iframe
                  key={`adcash-${pasoActual}`}
                  srcDoc={adCashSrcDoc}
                  title={`${currentStep.label} - AdCash`}
                  className={`border-0 bg-transparent ${
                    safeUrl
                      ? 'absolute inset-x-0 bottom-0 h-28 w-full'
                      : 'h-full w-full'
                  }`}
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                />
              )}
            </div>
          )}
        </div>

        {/* Footer CTA: Claim button lives at high z-index and activates ONLY after 4/4 */}
        <footer className="relative z-30 shrink-0 border-t border-white/10 bg-[#131720] px-4 py-3">
          {claimError && (
            <div className="mb-2 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-[11px] font-medium text-rose-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{claimError}</span>
            </div>
          )}

          {allCompleted ? (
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
          ) : (
            <div className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white/10 px-5 font-mono text-xs font-bold tabular-nums text-slate-300">
              {phase === 'checking_native' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
                  <span>{`Iniciando ${currentStep.label}...`}</span>
                </>
              ) : phase === 'native_playing' ? (
                <span>{`Reproduciendo ${currentStep.label}...`}</span>
              ) : isHidden ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-300" />
                  <span>{`Pausado · ${currentStep.label} (${formattedSeconds})`}</span>
                </>
              ) : (
                <span>{`${currentStep.label} · Espera ${formattedSeconds}`}</span>
              )}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
