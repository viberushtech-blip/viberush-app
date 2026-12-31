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
  NEW_USER_BONUS_WINDOW_MS,
  PIGGY_BANK_PHASES,
  Perfil,
  SPONSORED_DIRECT_URL,
  formatPoints,
  formatUsd,
} from '../types';

interface NewUserBonusModalProps {
  profile: Perfil;
  currentPhaseNumber: number; // 1, 2, 3, or 4 (all completed)
  deadlineMs: number;
  shortsCountToday: number;
  bonusAdsWatched: number;
  offersOrReferralsCount: number;
  submitting: boolean;
  onClose: () => void;
  onGoShorts: () => void;
  onGoOfferwall: () => void;
  onGoInvite: () => void;
  onVerifyBonusAd: () => Promise<void>;
  onResetCycle: () => Promise<void>;
  onClaimPiggyPhase: () => Promise<boolean>;
}

function getRemainingParts(deadlineMs: number, nowMs: number) {
  const diffSec = Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return { hrs, mins, secs, diffSec };
}

export function NewUserBonusModal({
  profile,
  currentPhaseNumber,
  deadlineMs,
  shortsCountToday,
  bonusAdsWatched,
  offersOrReferralsCount,
  submitting,
  onClose,
  onGoShorts,
  onGoOfferwall,
  onGoInvite,
  onVerifyBonusAd,
  onResetCycle,
  onClaimPiggyPhase,
}: NewUserBonusModalProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Mandatory 15-second Monetag verification timer inside modal
  const [adTimerActive, setAdTimerActive] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(AD_DURATION_SECONDS);
  const [adVerifying, setAdVerifying] = useState(false);
  const finishedRef = useRef(false);
  const resettingRef = useRef(false);
  const tasksSectionRef = useRef<HTMLDivElement | null>(null);

  const allPhasesDone = currentPhaseNumber > 3;
  const activePhase =
    PIGGY_BANK_PHASES.find((p) => p.fase === Math.min(3, Math.max(1, currentPhaseNumber))) ??
    PIGGY_BANK_PHASES[0];

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const effectiveDeadline =
    deadlineMs > 0 ? deadlineMs : nowMs + NEW_USER_BONUS_WINDOW_MS;
  const { hrs, mins, secs, diffSec } = getRemainingParts(effectiveDeadline, nowMs);

  // Automatically restart 24-hour cycle when countdown reaches 00:00:00
  useEffect(() => {
    if (allPhasesDone) return;
    if (diffSec === 0 && !resettingRef.current) {
      resettingRef.current = true;
      void onResetCycle().finally(() => {
        resettingRef.current = false;
      });
    }
  }, [diffSec, allPhasesDone, onResetCycle]);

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

  const req1Done = shortsCountToday >= activePhase.shortsTarget;
  const req2Done = bonusAdsWatched >= activePhase.adsTarget;
  const req3Done = offersOrReferralsCount >= activePhase.offersOrReferralsTarget;

  const completedCount = (req1Done ? 1 : 0) + (req2Done ? 1 : 0) + (req3Done ? 1 : 0);
  const allComplete = allPhasesDone || completedCount === 3;
  const progressPct = allPhasesDone ? 100 : Math.round((completedCount / 3) * 100);

  const handlePrimaryClick = async () => {
    if (allPhasesDone || submitting || profile.bloqueado) return;
    if (completedCount < 3) {
      tasksSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    await onClaimPiggyPhase();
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
                {allPhasesDone
                  ? '3 fases completadas'
                  : `Fase ${activePhase.fase} de 3 · Recompensa progresiva`}
              </p>
              <h2
                id="new-user-bonus-title"
                className="mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl"
              >
                Alcancía de Recompensas
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar alcancía"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Central Golden Piggy Bank Illustration */}
          <div className="relative mt-2 flex flex-col items-center">
            <div className="animate-bonus-float">
              <PiggyBankSvg
                label={allPhasesDone ? '✓' : `$${activePhase.usd}`}
                className="h-36 w-52 drop-shadow-xl sm:h-40 sm:w-56"
              />
            </div>

            {/* Wide Coral-Pink Main Action Button: Crediting Directly to Balance */}
            <button
              type="button"
              disabled={allPhasesDone || submitting || profile.bloqueado}
              onClick={() => void handlePrimaryClick()}
              className="mt-2 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF5F6D] via-[#FF2E63] to-[#E11D48] px-5 py-3.5 text-center text-sm font-extrabold text-white shadow-lg shadow-rose-950/30 transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-70"
            >
              <Gift className="h-4 w-4 shrink-0" />
              {allPhasesDone
                ? '¡Completaste las 3 fases ($9.00 USD)!'
                : submitting
                  ? 'Acreditando a tu saldo...'
                  : `Acreditar $${formatUsd(activePhase.usd)} USD (+${formatPoints(activePhase.points)} pts) a mi Saldo`}
            </button>

            {!allPhasesDone && (
              <p className="mt-2 text-center text-[11px] font-medium text-indigo-100/90">
                {allComplete
                  ? '¡Fase lista! Toca el botón para sumar los puntos directo a tu saldo.'
                  : `Suma puntos a tu saldo y retira por PayPal al llegar a $5.00 USD.`}
              </p>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5 sm:p-6">
          {/* 2. Row of 3 Progressive Phase Cards Connected with Arrows */}
          <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
            {PIGGY_BANK_PHASES.map((phase, idx) => {
              const isCompleted = currentPhaseNumber > phase.fase;
              const isActive = !allPhasesDone && currentPhaseNumber === phase.fase;
              const isLocked = currentPhaseNumber < phase.fase;

              return (
                <div key={phase.fase} className="contents">
                  <div
                    className={`relative flex flex-col items-center justify-center rounded-2xl px-2 py-3 text-center transition-all ${
                      isActive
                        ? 'bg-gradient-to-br from-[#FF5F6D] via-[#FF2E63] to-[#E11D48] text-white shadow-md'
                        : isCompleted
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-[#161B2B] dark:text-slate-500'
                    }`}
                  >
                    {isLocked && (
                      <Lock
                        className="absolute right-2 top-2 h-3 w-3 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                    {isCompleted && (
                      <Check
                        className="absolute right-2 top-2 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-mono text-2xl font-extrabold leading-none tabular-nums">
                      ${phase.usd}
                    </span>
                    <span
                      className={`mt-1.5 whitespace-nowrap text-[10px] font-bold sm:text-[11px] ${
                        isActive
                          ? 'text-rose-50'
                          : isCompleted
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isCompleted
                        ? 'Acreditada'
                        : isActive
                          ? allComplete
                            ? '¡Lista!'
                            : 'En progreso'
                          : `Fase ${phase.fase}`}
                    </span>
                    <span
                      className={`mt-0.5 font-mono text-[9px] tabular-nums ${
                        isActive ? 'text-white/85' : 'opacity-75'
                      }`}
                    >
                      +{formatPoints(phase.points)}
                    </span>
                  </div>

                  {idx < PIGGY_BANK_PHASES.length - 1 && (
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* 3. Live 24h Countdown Clock */}
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-indigo-50 px-4 py-2.5 text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-100">
            <Clock className="h-4 w-4 shrink-0 text-rose-500" />
            <span className="text-xs font-bold">
              {allPhasesDone ? 'Estado:' : 'Tiempo límite:'}
            </span>
            {allPhasesDone ? (
              <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                Todas acreditadas
              </span>
            ) : (
              <span className="font-mono text-sm font-extrabold tracking-wider tabular-nums text-rose-600 dark:text-rose-400">
                {hrs} : {mins} : {secs}
              </span>
            )}
          </div>

          {/* 4. Clean Lower Card: Progress % + 3 Unlock Tasks for Active Phase */}
          <div
            ref={tasksSectionRef}
            className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#161B2B] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {allPhasesDone
                  ? 'Resumen de fases'
                  : `Requisitos Fase ${activePhase.fase} (+${formatPoints(activePhase.points)} pts)`}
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

            {allPhasesDone ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <ShieldCheck className="h-5 w-5 shrink-0" />
                Ya acreditaste los 90,000 puntos ($9.00 USD) de las 3 fases. Puedes solicitar tu
                retiro por PayPal en la pestaña Retirar.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {/* Task 1: Shorts */}
                <div className="flex items-center justify-between gap-3 py-3.5 first:pt-1">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        req1Done
                          ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                      }`}
                    >
                      {req1Done ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                        Ver {activePhase.shortsTarget} videos Shorts
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {Math.min(shortsCountToday, activePhase.shortsTarget)}/
                        {activePhase.shortsTarget} completados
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

                {/* Task 2: Monetag Sponsored Ads */}
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        req2Done
                          ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                      }`}
                    >
                      {req2Done ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <ExternalLink className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                        Ver {activePhase.adsTarget} anuncios patrocinados
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {Math.min(bonusAdsWatched, activePhase.adsTarget)}/
                        {activePhase.adsTarget} verificados (Monetag · {AD_DURATION_SECONDS}s)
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

                {/* Task 3: Offers or Referrals */}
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
                        {activePhase.offersOrReferralsTarget}{' '}
                        {activePhase.offersOrReferralsTarget === 1
                          ? 'oferta o referido'
                          : 'ofertas o referidos'}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {Math.min(offersOrReferralsCount, activePhase.offersOrReferralsTarget)}/
                        {activePhase.offersOrReferralsTarget} completados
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
