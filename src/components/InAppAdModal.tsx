import { useEffect, useRef, useState } from 'react';
import { Check, ExternalLink, Pause, Sparkles } from 'lucide-react';
import { safeHttpUrl } from '../lib/supabase';
import { openExternalUrl } from '../lib/external';
import { cleanupAdCash, injectAdCashAutoTag } from '../lib/ads';

export interface InAppAdModalProps {
  open: boolean;
  url: string;
  title: string;
  rewardText: string;
  durationSeconds?: number;
  submitting?: boolean;
  onCancel?: () => void;
  onClaim: () => Promise<void> | void;
}

export function InAppAdModal({
  open,
  url,
  title,
  rewardText,
  durationSeconds = 15,
  submitting = false,
  onClaim,
}: InAppAdModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);
  const [isHidden, setIsHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const adCanvasRef = useRef<HTMLDivElement>(null);
  const safeUrl = safeHttpUrl(url);

  // Reset timer cleanly whenever the modal opens
  useEffect(() => {
    if (!open) return;
    setSecondsLeft(durationSeconds);
    setIsHidden(document.hidden);
  }, [open, durationSeconds, url]);

  // Mark body while rewarded ad modal is open & dynamically inject AdCash (s5soslfana)
  // only for the lifetime of this modal, cleaning it up completely on close/claim.
  useEffect(() => {
    if (!open) {
      cleanupAdCash();
      document.body.classList.remove('vr-ad-modal-open');
      return;
    }

    document.body.classList.add('vr-ad-modal-open');
    const disposeAdCash = injectAdCashAutoTag(adCanvasRef.current);

    return () => {
      disposeAdCash();
      cleanupAdCash();
      document.body.classList.remove('vr-ad-modal-open');
    };
  }, [open, url]);

  // Track tab/app visibility so the timer strictly pauses when minimized or switched away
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

  // Real 1-second countdown that pauses automatically while document.hidden is true
  useEffect(() => {
    if (!open || isHidden || secondsLeft <= 0) return;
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
  }, [open, isHidden, secondsLeft]);

  // Strictly block Android hardware back button while the ad countdown is running
  useEffect(() => {
    if (!open) return;
    const handleBack = (e: Event) => {
      e.preventDefault();
    };
    window.addEventListener('vr:android-back', handleBack);
    return () => window.removeEventListener('vr:android-back', handleBack);
  }, [open]);

  if (!open) return null;

  const ready = secondsLeft <= 0;
  const formattedSeconds = `${String(Math.max(0, secondsLeft)).padStart(2, '0')}s`;
  const progressPct = Math.min(
    100,
    ((durationSeconds - secondsLeft) / Math.max(1, durationSeconds)) * 100
  );

  const handleClaimClick = async () => {
    if (!ready || submitting) return;
    cleanupAdCash();
    await onClaim();
    cleanupAdCash();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex max-w-full items-center justify-center overflow-x-hidden bg-black/90 px-2 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-slide-up flex h-full max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0F131C] text-white shadow-2xl">
        {/* Top bar: sponsor badge + mandatory countdown (NO close X button during countdown) */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#131720] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white">{title}</p>
              <p className="truncate text-[10px] font-medium text-slate-400">
                {ready
                  ? `Tiempo completado · ${rewardText}`
                  : isHidden
                    ? 'Temporizador pausado · vuelve aquí'
                    : `Anuncio obligatorio · ${rewardText}`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {safeUrl && (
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
              className={`flex h-8 min-w-[52px] items-center justify-center gap-1 rounded-full px-2.5 font-mono text-xs font-extrabold tabular-nums ${
                ready
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : isHidden
                    ? 'bg-slate-600/40 text-slate-200'
                    : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {ready ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  00s
                </>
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

        {/* Progress bar */}
        <div className="h-1 w-full shrink-0 bg-white/10">
          <div
            className={`h-full transition-all duration-1000 ease-linear ${
              ready
                ? 'bg-emerald-400'
                : isHidden
                  ? 'bg-slate-400'
                  : 'bg-gradient-to-r from-amber-400 to-rose-500'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Embedded ad canvas with AdCash AutoTag mount + rotating Monetag/AdMaven iframe */}
        <div ref={adCanvasRef} className="relative min-h-0 flex-1 bg-[#090B10]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            <p className="text-xl font-extrabold tracking-tight text-white">
              Vibe<span className="text-rose-500">Rush</span> Sponsor
            </p>
            <p className="mt-2 font-mono text-4xl font-black tabular-nums text-amber-300">
              {ready ? '00s' : formattedSeconds}
            </p>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
              {ready
                ? `¡Listo! Pulsa el botón verde abajo para reclamar ${rewardText}.`
                : isHidden
                  ? 'Temporizador pausado mientras saliste de la pantalla.'
                  : `Mantén esta pantalla visible ${formattedSeconds} para desbloquear ${rewardText}.`}
            </p>
          </div>

          {safeUrl && (
            <iframe
              src={safeUrl}
              title={title}
              className="relative z-10 h-full w-full border-0 bg-transparent"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer-when-downgrade"
            />
          )}
        </div>

        {/* Footer CTA: Claim button appears ONLY when countdown hits exact 00s */}
        <footer className="shrink-0 border-t border-white/10 bg-[#131720] px-4 py-3">
          {ready ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleClaimClick()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-5 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/25 transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? 'Acreditando...' : `✓ Reclamar ${rewardText}`}
            </button>
          ) : (
            <div className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white/10 px-5 font-mono text-xs font-bold tabular-nums text-slate-300">
              {isHidden ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-300" />
                  <span>{`Pausado (${formattedSeconds} restantes)`}</span>
                </>
              ) : (
                <span>{`Espera ${formattedSeconds} para reclamar ${rewardText}`}</span>
              )}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
