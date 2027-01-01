import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronsRight,
  ExternalLink,
  HelpCircle,
  Lock,
  ShieldCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { PiggyBankSvg } from './RewardArtwork';
import { SponsoredAdPlayerModal } from './SponsoredAdPlayerModal';
import { playNativeRewardedAd } from '../lib/ads';
import {
  NEW_USER_BONUS_WINDOW_MS,
  PIGGY_BANK_PHASES,
  Perfil,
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
  const [showHelp, setShowHelp] = useState(false);

  // Native in-app rewarded video ad state (Start.io / Unity Ads — never opens Chrome)
  const [adPlaying, setAdPlaying] = useState(false);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const adDisposeRef = useRef<(() => void) | null>(null);
  const resettingRef = useRef(false);
  const tasksSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      adDisposeRef.current?.();
      adDisposeRef.current = null;
    };
  }, []);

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

  const startSponsoredAd = () => {
    if (adPlaying || profile.bloqueado) return;
    setAdPlaying(true);
    adDisposeRef.current?.();
    adDisposeRef.current = playNativeRewardedAd({
      onRewarded: async () => {
        try {
          await onVerifyBonusAd();
        } finally {
          adDisposeRef.current = null;
          setAdPlaying(false);
        }
      },
      onUnavailable: () => {
        adDisposeRef.current = null;
        setFallbackOpen(true);
      },
    });
  };

  const req1Done = shortsCountToday >= activePhase.shortsTarget;
  const req2Done = bonusAdsWatched >= activePhase.adsTarget;
  const req3Done = offersOrReferralsCount >= activePhase.offersOrReferralsTarget;

  const completedCount = (req1Done ? 1 : 0) + (req2Done ? 1 : 0) + (req3Done ? 1 : 0);
  const progressPct = allPhasesDone ? 100 : Math.round((completedCount / 3) * 100);

  const req1Pct = Math.min(100, Math.round((shortsCountToday / activePhase.shortsTarget) * 100));
  const req2Pct = Math.min(100, Math.round((bonusAdsWatched / activePhase.adsTarget) * 100));
  const req3Pct = Math.min(
    100,
    Math.round((offersOrReferralsCount / activePhase.offersOrReferralsTarget) * 100)
  );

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
      className="fixed inset-0 z-50 flex max-w-full items-end justify-center overflow-x-hidden bg-black/75 p-0 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-user-bonus-title"
    >
      {/* Screenshot 1 visual clone: vibrant electric blue-violet fading into soft periwinkle */}
      <div className="animate-slide-up relative max-h-[95vh] w-full max-w-[460px] overflow-x-hidden overflow-y-auto rounded-t-[28px] bg-gradient-to-b from-[#1D2BFF] via-[#7A8BFF] via-[42%] to-[#DBE6FF] pb-[env(safe-area-inset-bottom,0px)] shadow-2xl sm:rounded-[30px]">
        {/* Ambient luminous clouds behind piggy bank */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 top-24 h-44 w-44 rounded-full bg-white/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-20 h-48 w-48 rounded-full bg-indigo-200/35 blur-3xl"
        />

        {/* Top Bar: Back arrow left, Title centered, Help (?) right */}
        <header className="relative flex items-center justify-between px-4 pb-1 pt-[max(1rem,env(safe-area-inset-top,0px))] text-white sm:px-5 sm:pt-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Volver"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <h2
            id="new-user-bonus-title"
            className="truncate px-2 text-center text-[15px] font-extrabold tracking-tight text-white drop-shadow-sm sm:text-base"
          >
            Recompensa Exclusiva Nuevo Usuario
          </h2>

          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            aria-label="Reglas de la alcancía"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <HelpCircle className="h-5 w-5" />
          </button>
        </header>

        {/* Inline help card toggled by (?) */}
        {showHelp && (
          <div className="relative mx-4 mt-2 rounded-2xl border border-white/40 bg-white/95 p-3.5 text-xs leading-relaxed text-slate-700 shadow-lg backdrop-blur-md">
            <div className="flex items-start justify-between gap-2">
              <p className="font-extrabold text-indigo-700">¿Cómo funciona la Alcancía?</p>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                aria-label="Cerrar ayuda"
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1">
              Completa las 3 tareas de cada fase antes de que el reloj llegue a{' '}
              <span className="font-mono font-bold text-rose-600">00:00:00</span>. Al acreditar,
              los puntos se suman directo a tu saldo real para retirar por PayPal al llegar a $5.00
              USD y se desbloquea la siguiente fase ($1 → $3 → $5).
            </p>
          </div>
        )}

        {/* Giant Central Translucent Golden Piggy Bank */}
        <div className="relative flex flex-col items-center px-4 pt-1">
          <div className="animate-bonus-float relative z-10 -mb-7">
            <PiggyBankSvg
              label={allPhasesDone ? '✓' : `$ ${activePhase.usd}`}
              className="h-48 w-64 drop-shadow-[0_14px_24px_rgba(30,27,75,0.28)] sm:h-52 sm:w-72"
            />
          </div>

          {/* White wave arch cradling the wide glossy coral-pink pill CTA */}
          <div className="relative z-20 w-full rounded-t-[36px] bg-gradient-to-b from-white/95 to-white px-4 pb-4 pt-4 shadow-[0_-6px_22px_rgba(99,102,241,0.18)]">
            <button
              type="button"
              disabled={allPhasesDone || submitting || profile.bloqueado}
              onClick={() => void handlePrimaryClick()}
              className="relative flex min-h-[54px] w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-[#FF8C61] via-[#FF3D6E] to-[#F91B62] px-5 py-3 text-center text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(249,27,98,0.38)] ring-2 ring-[#FFE4E6] transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-75"
            >
              {/* Glossy top sheen matching Screenshot 1 */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-1 h-3 rounded-full bg-white/30 blur-[2px]"
              />
              <span className="relative leading-tight">
                {allPhasesDone
                  ? '¡Completaste las 3 fases ($9.00 USD)!'
                  : submitting
                    ? 'Acreditando a tu saldo...'
                    : `Acreditar $${formatUsd(activePhase.usd)} USD (+${formatPoints(activePhase.points)} pts) a mi Saldo`}
              </span>
            </button>
          </div>
        </div>

        {/* Lower Soft Periwinkle Body with Two White Rounded Cards */}
        <div className="space-y-4 px-4 pb-6 pt-3">
          {/* Card 1: 3 Pink Envelope Phase Boxes connected by compact arrows + Live Countdown */}
          <section className="w-full max-w-full overflow-hidden rounded-3xl bg-white p-3 shadow-[0_8px_24px_rgba(79,70,229,0.1)] sm:p-4">
            <div className="grid w-full grid-cols-3 gap-1.5">
              {PIGGY_BANK_PHASES.map((phase, idx) => {
                const isCompleted = currentPhaseNumber > phase.fase;
                const isActive = !allPhasesDone && currentPhaseNumber === phase.fase;
                const isLocked = currentPhaseNumber < phase.fase;

                return (
                  <div
                    key={phase.fase}
                    className={`relative flex min-h-[96px] min-w-0 flex-col items-center justify-between overflow-visible rounded-2xl px-1.5 py-2 text-center transition-all ${
                      isActive
                        ? 'bg-gradient-to-b from-[#FF2A62] via-[#FF4D77] to-[#FF7B93] text-white shadow-md shadow-rose-500/25'
                        : isCompleted
                          ? 'bg-gradient-to-b from-emerald-500 to-teal-500 text-white shadow-sm'
                          : 'bg-gradient-to-b from-[#FF4F79]/90 via-[#FF6F8F]/90 to-[#FF8EA5]/90 text-white/95'
                    }`}
                  >
                    {/* Curved golden ribbon smile across envelope card */}
                    <svg
                      viewBox="0 0 100 18"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-[36%] h-4 w-full"
                    >
                      <path
                        d="M0 2 Q50 18 100 2"
                        fill="none"
                        stroke={isCompleted ? '#A7F3D0' : '#FDE047'}
                        strokeWidth="3.2"
                        strokeOpacity="0.88"
                      />
                    </svg>

                    {/* Top-right red circular padlock badge (green check when done) */}
                    {isLocked && (
                      <span className="absolute -right-1 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF1F5A] text-white shadow-sm ring-2 ring-white sm:h-6 sm:w-6">
                        <Lock className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={2.6} />
                      </span>
                    )}
                    {isCompleted && (
                      <span className="absolute -right-1 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm ring-2 ring-white sm:h-6 sm:w-6">
                        <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={3} />
                      </span>
                    )}

                    {/* Compact connector arrow overlaid across the gap without overflowing */}
                    {idx < PIGGY_BANK_PHASES.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-[10px] top-1/2 z-20 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full bg-white text-rose-500 shadow-sm ring-1 ring-rose-100"
                      >
                        <ChevronsRight className="h-3 w-3" />
                      </span>
                    )}

                    <span className="relative font-mono text-lg font-black leading-none tracking-tight tabular-nums sm:text-[22px]">
                      ${phase.usd}
                    </span>
                    <div className="relative flex w-full min-w-0 flex-col items-center gap-0.5 leading-tight">
                      <span className="max-w-full truncate text-[9.5px] font-bold tracking-tight text-white/95 sm:text-[11px]">
                        {isCompleted
                          ? 'Acreditada'
                          : isActive
                            ? completedCount === 3
                              ? '¡Lista!'
                              : 'En progreso'
                            : `Fase ${phase.fase}`}
                      </span>
                      <span className="max-w-full truncate rounded-full bg-white/20 px-1 py-0.5 font-mono text-[8.5px] font-extrabold leading-none tabular-nums text-white sm:px-1.5 sm:text-[10px]">
                        {formatPoints(phase.points)} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live countdown clock: Tiempo límite: [23] : [57] : [12] */}
            <div className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500">
              <span>{allPhasesDone ? 'Estado:' : 'Tiempo límite:'}</span>
              {allPhasesDone ? (
                <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-700">
                  3 fases acreditadas
                </span>
              ) : (
                <div className="flex items-center gap-1 font-mono text-xs font-extrabold tabular-nums text-[#E11D48]">
                  <span className="min-w-[28px] rounded-md bg-[#FFE7EA] px-1.5 py-1 text-center">
                    {hrs}
                  </span>
                  <span>:</span>
                  <span className="min-w-[28px] rounded-md bg-[#FFE7EA] px-1.5 py-1 text-center">
                    {mins}
                  </span>
                  <span>:</span>
                  <span className="min-w-[28px] rounded-md bg-[#FFE7EA] px-1.5 py-1 text-center">
                    {secs}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Card 2: Tasks checklist with percentage bar and coral-pink "Completar" pills */}
          <section
            ref={tasksSectionRef}
            className="rounded-3xl bg-white p-4 shadow-[0_8px_24px_rgba(79,70,229,0.1)] sm:p-5"
          >
            {/* Soft blush header strip with progress bar + % pill */}
            <div className="rounded-2xl bg-[#FFF6F7] p-3.5">
              <p className="text-[13px] font-extrabold text-slate-900 sm:text-sm">
                {allPhasesDone ? (
                  'Todas las fases completadas'
                ) : (
                  <>
                    Completa todas las tareas para acreditar{' '}
                    <span className="font-mono text-[#E11D48]">${activePhase.usd}</span>
                  </>
                )}
              </p>

              <div className="mt-2.5 flex items-center gap-3">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E5EBF5]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF758F] to-[#FF2E63] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-slate-700">
                  {progressPct}%
                </span>
              </div>
            </div>

            {allPhasesDone ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-5 w-5 shrink-0" />
                Ya acreditaste los 900,000 puntos ($9.00 USD) de las 3 fases. Puedes retirar por
                PayPal en la pestaña Retirar.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {/* Task 1: Shorts */}
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                        req1Done
                          ? 'bg-emerald-50 text-emerald-500'
                          : 'bg-[#EEF6FF] text-[#38BDF8]'
                      }`}
                    >
                      {req1Done ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <Video className="h-5 w-5 fill-current" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-extrabold leading-snug text-slate-900">
                        Ver {activePhase.shortsTarget} videos Shorts
                      </p>
                      <div className="mt-2 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#4F46E5] transition-all duration-300"
                            style={{ width: `${req1Pct}%` }}
                          />
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-slate-600">
                          {Math.min(shortsCountToday, activePhase.shortsTarget)}/
                          {activePhase.shortsTarget}
                        </span>
                      </div>
                    </div>
                  </div>

                  {req1Done ? (
                    <span className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-3.5 text-xs font-extrabold text-emerald-600">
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
                      className="h-9 shrink-0 whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF617B] to-[#FF2E63] px-4 text-xs font-extrabold text-white shadow-sm shadow-rose-500/25 transition-transform hover:brightness-105 active:scale-[0.97]"
                    >
                      Completar
                    </button>
                  )}
                </div>

                {/* Task 2: Sponsored Ads (Monetag) */}
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                        req2Done
                          ? 'bg-emerald-50 text-emerald-500'
                          : 'bg-[#FFF5E8] text-[#F59E0B]'
                      }`}
                    >
                      {req2Done ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <ExternalLink className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-extrabold leading-snug text-slate-900">
                        Ver {activePhase.adsTarget} anuncios patrocinados
                      </p>
                      <div className="mt-2 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#FBBF24] to-[#F97316] transition-all duration-300"
                            style={{ width: `${req2Pct}%` }}
                          />
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-slate-600">
                          {Math.min(bonusAdsWatched, activePhase.adsTarget)}/
                          {activePhase.adsTarget}
                        </span>
                      </div>
                    </div>
                  </div>

                  {req2Done ? (
                    <span className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-3.5 text-xs font-extrabold text-emerald-600">
                      <Check className="h-3.5 w-3.5" />
                      Verificado
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={adPlaying || profile.bloqueado}
                      onClick={startSponsoredAd}
                      className="flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF617B] to-[#FF2E63] px-4 text-xs font-extrabold text-white shadow-sm shadow-rose-500/25 transition-transform hover:brightness-105 active:scale-[0.97] disabled:opacity-60"
                    >
                      {adPlaying ? 'Cargando...' : 'Completar'}
                    </button>
                  )}
                </div>

                {/* Task 3: Offers or Referrals */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 py-3.5 pb-1 sm:flex-nowrap sm:gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                        req3Done
                          ? 'bg-emerald-50 text-emerald-500'
                          : 'bg-[#F0F0FF] text-[#6366F1]'
                      }`}
                    >
                      {req3Done ? <Check className="h-5 w-5" /> : <Users className="h-5 w-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-extrabold leading-snug text-slate-900">
                        {activePhase.offersOrReferralsTarget}{' '}
                        {activePhase.offersOrReferralsTarget === 1
                          ? 'oferta o referido'
                          : 'ofertas o referidos'}
                      </p>
                      <div className="mt-2 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#818CF8] to-[#EC4899] transition-all duration-300"
                            style={{ width: `${req3Pct}%` }}
                          />
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-slate-600">
                          {Math.min(offersOrReferralsCount, activePhase.offersOrReferralsTarget)}/
                          {activePhase.offersOrReferralsTarget}
                        </span>
                      </div>
                    </div>
                  </div>

                  {req3Done ? (
                    <span className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-3.5 text-xs font-extrabold text-emerald-600">
                      <Check className="h-3.5 w-3.5" />
                      Verificado
                    </span>
                  ) : (
                    <div className="flex w-full shrink-0 items-center justify-end gap-1.5 sm:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onGoInvite();
                        }}
                        className="h-9 whitespace-nowrap rounded-full border border-slate-200 px-3 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Invitar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onGoOfferwall();
                        }}
                        className="h-9 whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF617B] to-[#FF2E63] px-3.5 text-xs font-extrabold text-white shadow-sm shadow-rose-500/25 transition-transform hover:brightness-105 active:scale-[0.97]"
                      >
                        Completar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      <SponsoredAdPlayerModal
        open={fallbackOpen}
        title="Anuncio Patrocinado — Alcancía"
        rewardLabel="verificación +1"
        durationSeconds={10}
        onComplete={async () => {
          await onVerifyBonusAd();
          setFallbackOpen(false);
          setAdPlaying(false);
          return true;
        }}
      />
    </div>
  );
}
