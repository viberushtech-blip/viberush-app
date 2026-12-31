import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Gift,
  Play,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { PiggyBankSvg } from './RewardArtwork';
import {
  AD_DURATION_SECONDS,
  NEW_USER_BONUS_ADS_TARGET,
  NEW_USER_BONUS_SHORTS_TARGET,
  NEW_USER_BONUS_USD,
  Perfil,
  SPONSORED_DIRECT_URL,
  formatUsd,
} from '../types';

interface NewUserBonusModalProps {
  profile: Perfil;
  deadlineMs: number;
  shortsCountToday: number;
  bonusAdsWatched: number;
  referralsCount: number;
  offerwallOrTaskDone: boolean;
  alreadyClaimed: boolean;
  submitting: boolean;
  onClose: () => void;
  onGoShorts: () => void;
  onGoOfferwall: () => void;
  onGoInvite: () => void;
  onVerifyBonusAd: () => Promise<void>;
  onClaimBonusWithdrawal: (emailPaypal: string) => Promise<boolean>;
}

function formatRemainingHms(deadlineMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export function NewUserBonusModal({
  profile,
  deadlineMs,
  shortsCountToday,
  bonusAdsWatched,
  referralsCount,
  offerwallOrTaskDone,
  alreadyClaimed,
  submitting,
  onClose,
  onGoShorts,
  onGoOfferwall,
  onGoInvite,
  onVerifyBonusAd,
  onClaimBonusWithdrawal,
}: NewUserBonusModalProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [paypalEmail, setPaypalEmail] = useState(profile.email ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  // 15-second sponsored Monetag verification inside modal
  const [adTimerActive, setAdTimerActive] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(AD_DURATION_SECONDS);
  const [adVerifying, setAdVerifying] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const completeAdStep = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setAdVerifying(true);
    try {
      await onVerifyBonusAd();
    } finally {
      setAdVerifying(false);
      setAdTimerActive(false);
    }
  }, [onVerifyBonusAd]);

  useEffect(() => {
    if (!adTimerActive) return;
    if (adSecondsLeft <= 0) {
      void completeAdStep();
      return;
    }
    const t = window.setTimeout(() => setAdSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [adTimerActive, adSecondsLeft, completeAdStep]);

  const startSponsoredAd = () => {
    finishedRef.current = false;
    setAdSecondsLeft(AD_DURATION_SECONDS);
    setAdTimerActive(true);
  };

  const req1Done = shortsCountToday >= NEW_USER_BONUS_SHORTS_TARGET;
  const req2Done = bonusAdsWatched >= NEW_USER_BONUS_ADS_TARGET;
  const req3Done = referralsCount >= 1 || offerwallOrTaskDone;

  const completedCount = (req1Done ? 1 : 0) + (req2Done ? 1 : 0) + (req3Done ? 1 : 0);
  const allComplete = completedCount === 3;
  const progressPct = Math.round((completedCount / 3) * 100);
  const expired = nowMs >= deadlineMs && !alreadyClaimed;
  const countdown = formatRemainingHms(deadlineMs, nowMs);

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const clean = paypalEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setFormError('Ingresa un correo electrónico de PayPal válido.');
      return;
    }
    const ok = await onClaimBonusWithdrawal(clean);
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-user-bonus-title"
    >
      <div className="animate-slide-up max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-[#131720] sm:rounded-3xl">
        {/* Vibrant Hero Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#FF2E63] via-[#E11D48] to-[#FF7A18] px-5 pb-6 pt-5 text-white sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-white/90">
                Oferta exclusiva para nuevos usuarios
              </p>
              <h2
                id="new-user-bonus-title"
                className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl"
              >
                Bono Exclusivo de ${formatUsd(NEW_USER_BONUS_USD)} USD
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar bono"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div className="shrink-0">
              <PiggyBankSvg className="h-24 w-24 drop-shadow-md" />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="text-xs text-white/85">Alcancía acumulable</p>
                <p className="font-mono text-3xl font-extrabold tabular-nums">
                  ${formatUsd(NEW_USER_BONUS_USD)}{' '}
                  <span className="text-sm font-semibold text-white/85">USD</span>
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl bg-black/25 px-3 py-1.5 font-mono text-xs font-semibold tabular-nums">
                <Clock className="h-3.5 w-3.5 text-amber-300" />
                {alreadyClaimed
                  ? 'Bono solicitado'
                  : expired
                    ? 'Ventana de 24h finalizada'
                    : `Expira en ${countdown}`}
              </div>
            </div>
          </div>

          {/* 3-step master bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Progreso de desbloqueo</span>
              <span className="font-mono tabular-nums">
                {completedCount}/3 requisitos ({progressPct}%)
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-black/25">
              <div
                className="h-full rounded-full bg-amber-300 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5 sm:p-6">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Completa los 3 requisitos obligatorios para desbloquear el retiro directo de{' '}
            <strong className="font-mono text-slate-900 dark:text-white">$1.00 USD</strong> a tu
            cuenta de PayPal.
          </p>

          {/* Requirement 1: 10 Shorts */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                    req1Done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {req1Done ? <Check className="h-4 w-4" /> : '1'}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Ver al menos 10 videos Shorts hoy
                  </p>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {Math.min(shortsCountToday, NEW_USER_BONUS_SHORTS_TARGET)}/
                    {NEW_USER_BONUS_SHORTS_TARGET} completados
                  </p>
                </div>
              </div>

              {!req1Done && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoShorts();
                  }}
                  className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
                >
                  <Play className="h-3.5 w-3.5" />
                  Ir a Shorts
                </button>
              )}
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  req1Done ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
                style={{
                  width: `${Math.min(100, (shortsCountToday / NEW_USER_BONUS_SHORTS_TARGET) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Requirement 2: 3 Sponsored Monetag Ads */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                    req2Done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {req2Done ? <Check className="h-4 w-4" /> : '2'}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Ver 3 anuncios patrocinados
                  </p>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {Math.min(bonusAdsWatched, NEW_USER_BONUS_ADS_TARGET)}/
                    {NEW_USER_BONUS_ADS_TARGET} verificados (Monetag · {AD_DURATION_SECONDS}s c/u)
                  </p>
                </div>
              </div>

              {!req2Done &&
                (adTimerActive ? (
                  <span className="flex h-10 shrink-0 items-center rounded-xl bg-slate-900 px-3.5 font-mono text-xs font-bold tabular-nums text-amber-300 dark:bg-slate-800">
                    {adVerifying ? 'Validando...' : `${adSecondsLeft}s`}
                  </span>
                ) : (
                  <a
                    href={SPONSORED_DIRECT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={startSponsoredAd}
                    className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 text-xs font-extrabold text-slate-950 transition-transform hover:brightness-110 active:scale-[0.98]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Ver anuncio
                  </a>
                ))}
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  req2Done ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{
                  width: `${Math.min(100, (bonusAdsWatched / NEW_USER_BONUS_ADS_TARGET) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Requirement 3: Offerwall task OR 1 invite */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                  req3Done
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                {req3Done ? <Check className="h-4 w-4" /> : '3'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Completar 1 tarea del Muro de Ofertas o invitar 1 amigo
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {req3Done
                    ? 'Requisito verificado correctamente.'
                    : `Amigos invitados: ${referralsCount}/1 · Oferta/tarea: 0/1`}
                </p>
                {!req3Done && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoOfferwall();
                      }}
                      className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      Muro de Ofertas
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoInvite();
                      }}
                      className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <Users className="h-3.5 w-3.5" />
                      Invitar 1 amigo
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Claim section */}
          {alreadyClaimed ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              <ShieldCheck className="h-5 w-5 shrink-0" />
              Ya enviaste tu solicitud del Bono Exclusivo de $1.00 USD. Revisa su estado en la
              pestaña Retirar.
            </div>
          ) : allComplete && !expired ? (
            <form
              onSubmit={handleSubmitClaim}
              className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30"
            >
              <p className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                ¡Alcancía de $1.00 USD desbloqueada!
              </p>
              <label
                htmlFor="bonus-paypal-email"
                className="block text-xs font-semibold text-emerald-800 dark:text-emerald-300"
              >
                Correo electrónico de PayPal para recibir $1.00 USD
              </label>
              <input
                id="bonus-paypal-email"
                type="email"
                required
                value={paypalEmail}
                onChange={(e) => setPaypalEmail(e.target.value)}
                placeholder="tucuenta@paypal.com"
                className="h-11 w-full rounded-xl border border-emerald-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-emerald-800 dark:bg-slate-950 dark:text-white"
              />
              {formError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400">{formError}</p>
              )}
              <button
                type="submit"
                disabled={submitting || profile.bloqueado}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting ? 'Enviando solicitud...' : 'Retirar $1.00 USD a PayPal'}
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled
              className="flex h-12 w-full cursor-not-allowed items-center justify-center rounded-xl bg-slate-200 px-4 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400"
            >
              {expired
                ? 'Plazo de 24 horas expirado'
                : `Completa los ${3 - completedCount} requisitos restantes para retirar $1.00 USD`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
