import { useEffect, useState } from 'react';
import { Check, ExternalLink, Sparkles, X } from 'lucide-react';
import { safeHttpUrl } from '../lib/supabase';
import { openExternalUrl } from '../lib/external';

export interface InAppAdModalProps {
  open: boolean;
  url: string;
  title: string;
  rewardText: string;
  durationSeconds?: number;
  submitting?: boolean;
  onCancel: () => void;
  onClaim: () => Promise<void> | void;
}

export function InAppAdModal({
  open,
  url,
  title,
  rewardText,
  durationSeconds = 10,
  submitting = false,
  onCancel,
  onClaim,
}: InAppAdModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);
  const safeUrl = safeHttpUrl(url);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(durationSeconds);
  }, [open, durationSeconds, url]);

  useEffect(() => {
    if (!open || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, secondsLeft]);

  // Allow Android hardware back button to close cleanly when not submitting
  useEffect(() => {
    if (!open) return;
    const handleBack = (e: Event) => {
      e.preventDefault();
      if (!submitting) onCancel();
    };
    window.addEventListener('vr:android-back', handleBack);
    return () => window.removeEventListener('vr:android-back', handleBack);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const ready = secondsLeft <= 0;
  const progressPct = Math.min(
    100,
    ((durationSeconds - secondsLeft) / Math.max(1, durationSeconds)) * 100
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex max-w-full items-center justify-center overflow-x-hidden bg-black/85 px-2 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-slide-up flex h-full max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0F131C] text-white shadow-2xl">
        {/* Top bar: sponsor badge + countdown + safe close */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#131720] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white">{title}</p>
              <p className="truncate text-[10px] font-medium text-slate-400">
                Anuncio integrado · {rewardText}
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
              className={`flex h-8 min-w-[44px] items-center justify-center rounded-full px-2.5 font-mono text-xs font-extrabold tabular-nums ${
                ready
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {ready ? <Check className="h-4 w-4" /> : `${secondsLeft}s`}
            </span>
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              aria-label="Cerrar anuncio"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20 disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Progress bar */}
        <div className="h-1 w-full shrink-0 bg-white/10">
          <div
            className={`h-full transition-all duration-1000 ease-linear ${
              ready ? 'bg-emerald-400' : 'bg-gradient-to-r from-amber-400 to-rose-500'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Embedded ad canvas with graceful dark branded backdrop */}
        <div className="relative min-h-0 flex-1 bg-[#090B10]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            <p className="text-xl font-extrabold tracking-tight text-white">
              Vibe<span className="text-rose-500">Rush</span> Sponsor
            </p>
            <p className="mt-2 font-mono text-4xl font-black tabular-nums text-amber-300">
              {ready ? '¡Listo!' : `${secondsLeft}s`}
            </p>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
              {ready
                ? `Ya puedes cerrar y reclamar ${rewardText}.`
                : `Mantén esta pantalla abierta ${secondsLeft}s para desbloquear ${rewardText}.`}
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

        {/* Footer CTA */}
        <footer className="shrink-0 border-t border-white/10 bg-[#131720] px-4 py-3">
          {ready ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void onClaim()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-5 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/25 transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? 'Acreditando...' : `✕ Cerrar y reclamar ${rewardText}`}
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="flex h-12 w-full cursor-not-allowed items-center justify-center rounded-full bg-white/10 px-5 font-mono text-xs font-bold tabular-nums text-slate-300"
            >
              {`Espera ${secondsLeft}s para reclamar ${rewardText}`}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
