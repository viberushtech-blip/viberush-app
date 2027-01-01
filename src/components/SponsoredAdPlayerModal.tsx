import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Gift, Loader2, ShieldCheck, Sparkles } from 'lucide-react';

const ADSTERRA_CONTAINER_ID = 'container-860e11a0d0b6dc75a6a538cd7c3f828d';
const ADSTERRA_SCRIPT_URL = 'https://bauval.org/21/860e11a0d0b6dc75a6a538cd7c3f828d';
const DEFAULT_DURATION_SECONDS = 10;

interface SponsoredAdPlayerModalProps {
  open: boolean;
  title: string;
  rewardLabel: string;
  durationSeconds?: number;
  onComplete: () => Promise<boolean | void> | boolean | void;
}

function buildAdsterraSrcDoc(): string {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 8px;
    min-height: 100%;
    background: transparent;
    color: #e2e8f0;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    overflow-x: hidden;
  }
  #${ADSTERRA_CONTAINER_ID} {
    width: 100%;
    min-height: 140px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  img {
    max-width: 100%;
    height: auto;
    border-radius: 10px;
  }
  a {
    color: #fbbf24;
    text-decoration: none;
  }
</style>
</head>
<body>
  <div id="${ADSTERRA_CONTAINER_ID}"></div>
  <script async data-cfasync="false" fetchpriority="high" src="${ADSTERRA_SCRIPT_URL}"></script>
</body>
</html>`;
}

function formatTwoDigits(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function SponsoredAdPlayerModal({
  open,
  title,
  rewardLabel,
  durationSeconds = DEFAULT_DURATION_SECONDS,
  onComplete,
}: SponsoredAdPlayerModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);
  const [paused, setPaused] = useState(false);
  const [crediting, setCrediting] = useState(false);
  const [needsRetry, setNeedsRetry] = useState(false);

  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const srcDoc = useMemo(() => buildAdsterraSrcDoc(), []);

  // Reset state and pause background Shorts whenever the modal opens
  useEffect(() => {
    if (!open) return;
    completedRef.current = false;
    setSecondsLeft(durationSeconds);
    setPaused(typeof document !== 'undefined' ? document.hidden : false);
    setCrediting(false);
    setNeedsRetry(false);
    window.dispatchEvent(new CustomEvent('vr:pause-shorts'));
  }, [open, durationSeconds]);

  // Prevent Android back button from closing mid-ad
  useEffect(() => {
    if (!open) return;
    const handleBack = (e: Event) => {
      e.preventDefault();
    };
    window.addEventListener('vr:android-back', handleBack);
    return () => window.removeEventListener('vr:android-back', handleBack);
  }, [open]);

  // Pause countdown while the tab/app is hidden or minimized
  useEffect(() => {
    if (!open) return;
    const handleVisibility = () => {
      setPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [open]);

  // Real 1-second countdown
  useEffect(() => {
    if (!open || paused || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, paused, secondsLeft]);

  // Auto-credit reward as soon as countdown reaches 00s
  useEffect(() => {
    if (!open || secondsLeft !== 0 || completedRef.current) return;
    completedRef.current = true;
    setCrediting(true);
    setNeedsRetry(false);
    void Promise.resolve(onCompleteRef.current())
      .then((res) => {
        if (res === false) {
          setNeedsRetry(true);
        }
      })
      .catch(() => {
        setNeedsRetry(true);
      })
      .finally(() => {
        setCrediting(false);
      });
  }, [open, secondsLeft]);

  if (!open) return null;

  const progressPct = Math.min(
    100,
    Math.max(0, ((durationSeconds - secondsLeft) / durationSeconds) * 100)
  );

  const handleRetry = () => {
    if (crediting) return;
    setNeedsRetry(false);
    setCrediting(true);
    void Promise.resolve(onCompleteRef.current())
      .then((res) => {
        if (res === false) setNeedsRetry(true);
      })
      .catch(() => {
        setNeedsRetry(true);
      })
      .finally(() => {
        setCrediting(false);
      });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex max-w-full items-center justify-center overflow-x-hidden bg-black/90 px-3 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-amber-500/30 bg-[#0F131C] text-white shadow-2xl shadow-black/70">
        {/* Top bar (no close button during countdown) */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-[#171C28] to-[#1D1623] px-4 py-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{title}</span>
            </div>
            <p className="mt-0.5 text-xs font-semibold text-slate-300">
              Recompensa:{' '}
              <span className="font-mono font-extrabold text-emerald-400">{rewardLabel}</span>
            </p>
          </div>

          <div
            aria-live="polite"
            className={`flex h-11 min-w-[58px] shrink-0 items-center justify-center gap-1 rounded-2xl border px-2.5 font-mono text-sm font-black tabular-nums ${
              secondsLeft === 0
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : paused
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                  : 'border-white/15 bg-white/10 text-white'
            }`}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>{formatTwoDigits(secondsLeft)}s</span>
          </div>
        </div>

        {/* Progress strip */}
        <div className="h-1.5 w-full bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-orange-500 to-emerald-400 transition-all duration-700 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Visual in-app player frame with isolated Adsterra native block */}
        <div className="p-4">
          <div className="relative min-h-[240px] w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#161B29] via-[#121622] to-[#1A1324]">
            {/* Ambient backing visible while Adsterra native creatives load */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 ring-1 ring-amber-400/30">
                <Gift className="h-6 w-6 text-amber-300" />
              </div>
              <p className="text-xs font-bold tracking-wide text-slate-300">
                Espacio patrocinado en VibeRush
              </p>
              <p className="text-[11px] text-slate-500">
                Permanece en esta pantalla hasta que el contador llegue a 00s
              </p>
            </div>

            <iframe
              title="Anuncio Patrocinado VibeRush"
              srcDoc={srcDoc}
              sandbox="allow-scripts allow-same-origin allow-forms"
              referrerPolicy="no-referrer-when-downgrade"
              className="relative z-10 h-[240px] w-full border-0 bg-transparent"
            />
          </div>

          {/* Status footer */}
          <div className="mt-4">
            {secondsLeft > 0 ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3 text-xs">
                <div className="flex items-center gap-2 text-slate-200">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span className="font-semibold">
                    {paused
                      ? 'Contador en pausa. Vuelve a VibeRush para continuar.'
                      : `Acreditación automática en ${formatTwoDigits(secondsLeft)}s`}
                  </span>
                </div>
              </div>
            ) : crediting ? (
              <div className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500/20 text-sm font-extrabold text-emerald-300 ring-1 ring-emerald-400/40">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Acreditando {rewardLabel}...</span>
              </div>
            ) : needsRetry ? (
              <button
                type="button"
                onClick={handleRetry}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-sm font-extrabold text-slate-950 shadow-lg transition-transform hover:brightness-105 active:scale-[0.98]"
              >
                <Gift className="h-4 w-4" />
                <span>Reintentar acreditación ({rewardLabel})</span>
              </button>
            ) : (
              <div className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500/20 text-sm font-extrabold text-emerald-300 ring-1 ring-emerald-400/40">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Finalizando recompensa...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
