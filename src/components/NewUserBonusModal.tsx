import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  Gift,
  Lock,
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

function getRemainingParts(deadlineMs: number, nowMs: number) {
  const diffSec = Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return { hrs, mins, secs, expired: diffSec === 0 };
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
  const [showEmailStep, setShowEmailStep] = useState(false);

  // Mandatory 15-second Monetag verification timer inside modal
  const [adTimerActive, setAdTimerActive] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(AD_DURATION_SECONDS);
  const [adVerifying, setAdVerifying] = useState(false);
  const finishedRef = useRef(false);
  const tasksSectionRef = useRef<HTMLDivElement | null>(null);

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
  const { hrs, mins, secs, expired: timeExpired } = getRemainingParts(deadlineMs, nowMs);
  const expired = timeExpired && !alreadyClaimed;

  const handlePrimaryWithdrawClick = () => {
    if (alreadyClaimed || expired) return;
    if (!allComplete) {
      tasksSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setShowEmailStep(true);
  };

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
      <div className="animate-slide-up max-h-[93vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#F4F3FA] shadow-2xl dark:bg-[#0E111B] sm:rounded-3xl">
        {/* 1. Vibrant Blue-Violet Header with Golden Piggy Bank */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#2E1065] via-[#4F46E5] to-[#7C3AED] px-5 pb-6 pt-5 text-white sm:px-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-fuchsia-400/25 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-12 bottom-6 h-40 w-40 rounded-full bg-sky-400/20 blur-2xl"
          />

          <div className="relative flex items-start justify-between gap-3">
            <div className="w-10 shrink-0" aria-hidden="true" />
            <div className="min-w-0 text-center">
              <p className="text-[11px] font-semibold tracking-wide text-indigo-100/90">
                Recompensa de bienvenida
              </p>
              <h2
                id="new-user-bonus-title"
                className="mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl"
              >
                Bono Exclusivo Nuevo Usuario
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar bono"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Central Golden Piggy Bank Illustration */}
          <div className="relative mt-2 flex flex-col items-center">
            <div className="animate-bonus-float">
              <PiggyBankSvg className="h-36 w-52 drop-shadow-xl sm:h-40 sm:w-56" />
            </div>

            {/* Wide Coral-Pink Main Withdraw Button */}
            <button
              type="button"
              disabled={alreadyClaimed || expired || submitting || profile.bloqueado}
              onClick={handlePrimaryWithdrawClick}
              className="mt-2 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF5F6D] via-[#FF2E63] to-[#E11D48] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-rose-950/30 transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-70"
            >
              <Gift className="h-4 w-4 shrink-0" />
              {alreadyClaimed
                ? 'Retiro de $1.00 USD solicitado'
                : expired
                  ? 'Plazo de 24 horas expirado'
                  : `Retirar $${formatUsd(NEW_USER_BONUS_USD)} USD a PayPal`}
            </button>

            {!allComplete && !alreadyClaimed && !expired && (
              <p className="mt-2 text-center text-[11px] font-medium text-indigo-100/90">
                Completa las {3 - completedCount} tareas de abajo para desbloquear el retiro.
              </p>
            )}
          </div>

          {/* PayPal Email confirmation panel (shown once unlocked & user clicks Retirar) */}
          {allComplete && showEmailStep && !alreadyClaimed && !expired && (
            <form
              onSubmit={handleSubmitClaim}
              className="relative mt-4 space-y-3 rounded-2xl bg-white/15 p-4 backdrop-blur-md"
            >
              <label
                htmlFor="bonus-paypal-email"
                className="block text-xs font-bold text-white"
              >
                Tu correo electrónico de PayPal para recibir $1.00 USD
              </label>
              <input
                id="bonus-paypal-email"
                type="email"
                required
                value={paypalEmail}
                onChange={(e) => setPaypalEmail(e.target.value)}
                placeholder="tucuenta@paypal.com"
                className="h-11 w-full rounded-xl border border-white/25 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-amber-300"
              />
              {formError && (
                <p className="text-xs font-semibold text-amber-200">{formError}</p>
              )}
              <button
                type="submit"
                disabled={submitting || profile.bloqueado}
                className="flex h-11 w-full items-center justify-center rounded-full bg-emerald-500 px-5 text-sm font-extrabold text-white transition-colors hover:bg-emerald-600 disabled:opacity-60"
              >
                {submitting ? 'Enviando solicitud...' : 'Confirmar envío a PayPal'}
              </button>
            </form>
          )}
        </div>

        {/* Body */}
        <div className="space-y-4 p-5 sm:p-6">
          {/* 2. Row of 3 Phase Cards Connected with Arrows */}
          <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
            {/* Phase 1: Active Pink Gradient */}
            <div className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF5F6D] via-[#FF2E63] to-[#E11D48] px-2 py-3 text-center text-white shadow-md">
              <span className="font-mono text-2xl font-extrabold leading-none tabular-nums">
                $1
              </span>
              <span className="mt-1.5 whitespace-nowrap text-[10px] font-bold text-rose-50 sm:text-[11px]">
                {alreadyClaimed
                  ? 'Solicitado'
                  : allComplete
                    ? 'Desbloqueado'
                    : 'En progreso'}
              </span>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />

            {/* Phase 2: Locked */}
            <div className="relative flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-2 py-3 text-center dark:border-slate-800 dark:bg-[#161B2B]">
              <Lock className="absolute right-2 top-2 h-3 w-3 text-slate-400" aria-hidden="true" />
              <span className="font-mono text-2xl font-extrabold leading-none tabular-nums text-slate-400 dark:text-slate-500">
                $3
              </span>
              <span className="mt-1.5 whitespace-nowrap text-[10px] font-semibold text-slate-500 dark:text-slate-400 sm:text-[11px]">
                Fase 2
              </span>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />

            {/* Phase 3: Locked */}
            <div className="relative flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-2 py-3 text-center dark:border-slate-800 dark:bg-[#161B2B]">
              <Lock className="absolute right-2 top-2 h-3 w-3 text-slate-400" aria-hidden="true" />
              <span className="font-mono text-2xl font-extrabold leading-none tabular-nums text-slate-400 dark:text-slate-500">
                $5
              </span>
              <span className="mt-1.5 whitespace-nowrap text-[10px] font-semibold text-slate-500 dark:text-slate-400 sm:text-[11px]">
                Fase 3
              </span>
            </div>
          </div>

          {/* 3. Live Countdown Clock */}
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-indigo-50 px-4 py-2.5 text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-100">
            <Clock className="h-4 w-4 shrink-0 text-rose-500" />
            <span className="text-xs font-bold">
              {alreadyClaimed ? 'Estado:' : 'Tiempo límite:'}
            </span>
            {alreadyClaimed ? (
              <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                En revisión
              </span>
            ) : (
              <span className="font-mono text-sm font-extrabold tracking-wider tabular-nums text-rose-600 dark:text-rose-400">
                {hrs} : {mins} : {secs}
              </span>
            )}
          </div>

          {/* 4. Clean Lower Card: Total % Progress + 3 Unlock Tasks */}
          <div
            ref={tasksSectionRef}
            className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#161B2B] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                Tareas de desbloqueo
              </p>
              <span className="font-mono text-sm font-extrabold tabular-nums text-[#E11D48] dark:text-rose-400">
                {progressPct}%
              </span>
            </div>

            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF5F6D] via-[#FF2E63] to-[#F59E0B] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {/* Task 1: 10 Shorts */}
              <div className="flex items-center justify-between gap-3 py-3.5 first:pt-1">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      req1Done
                        ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                    }`}
                  >
                    {req1Done ? <Check className="h-5 w-5" /> : <Play className="h-4 w-4 fill-current" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                      Ver 10 videos Shorts hoy
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {Math.min(shortsCountToday, NEW_USER_BONUS_SHORTS_TARGET)}/
                      {NEW_USER_BONUS_SHORTS_TARGET} completados
                    </p>
                  </div>
                </div>

                {req1Done ? (
                  <span className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-3.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    Verificado
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoShorts();
                    }}
                    className="h-9 shrink-0 whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 text-xs font-extrabold text-white shadow-sm transition-transform hover:brightness-105 active:scale-[0.97]"
                  >
                    Completar
                  </button>
                )}
              </div>

              {/* Task 2: 3 Sponsored Monetag Ads */}
              <div className="flex items-center justify-between gap-3 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      req2Done
                        ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                    }`}
                  >
                    {req2Done ? <Check className="h-5 w-5" /> : <ExternalLink className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                      Ver 3 anuncios patrocinados
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {Math.min(bonusAdsWatched, NEW_USER_BONUS_ADS_TARGET)}/
                      {NEW_USER_BONUS_ADS_TARGET} verificados ({AD_DURATION_SECONDS}s c/u)
                    </p>
                  </div>
                </div>

                {req2Done ? (
                  <span className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-3.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    Verificado
                  </span>
                ) : adTimerActive ? (
                  <span className="flex h-9 shrink-0 items-center rounded-full bg-slate-900 px-3.5 font-mono text-xs font-bold tabular-nums text-amber-300 dark:bg-slate-800">
                    {adVerifying ? 'Validando...' : `${adSecondsLeft}s`}
                  </span>
                ) : (
                  <a
                    href={SPONSORED_DIRECT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={startSponsoredAd}
                    className="flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 text-xs font-extrabold text-white shadow-sm transition-transform hover:brightness-105 active:scale-[0.97]"
                  >
                    Completar
                  </a>
                )}
              </div>

              {/* Task 3: Offerwall task OR 1 friend invite */}
              <div className="flex items-center justify-between gap-3 py-3.5 last:pb-1">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      req3Done
                        ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                    }`}
                  >
                    {req3Done ? <Check className="h-5 w-5" /> : <Users className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                      1 oferta del muro o 1 amigo
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {req3Done
                        ? 'Requisito verificado'
                        : `Invitados: ${referralsCount}/1`}
                    </p>
                  </div>
                </div>

                {req3Done ? (
                  <span className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-3.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    Verificado
                  </span>
                ) : (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoInvite();
                      }}
                      className="h-9 whitespace-nowrap rounded-full border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Invitar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoOfferwall();
                      }}
                      className="h-9 whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 text-xs font-extrabold text-white shadow-sm transition-transform hover:brightness-105 active:scale-[0.97]"
                    >
                      Completar
                    </button>
                  </div>
                )}
              </div>
            </div>

            {alreadyClaimed && (
              <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Tu retiro especial de $1.00 USD está en revisión en la pestaña Retirar.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
