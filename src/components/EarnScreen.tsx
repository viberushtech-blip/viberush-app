import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Gift,
  Layers,
  Maximize2,
  Play,
  RefreshCw,
  Share2,
  Timer,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { AdsterraNativeBanner } from './AdsterraNativeBanner';
import { CoinIcon, TreasureChestSvg } from './RewardArtwork';
import { ProfileVerifyModal, SurveyModal } from './TaskSurveyModal';
import { safeHttpUrl, safeHttpsUrl } from '../lib/supabase';
import {
  ACTIVE_TIME_CHESTS,
  AD_DURATION_SECONDS,
  AD_REWARD_POINTS,
  ActiveTimeChest,
  AppConfig,
  COINS_PER_USD,
  DEFAULT_TIMEWALL_OID,
  NEW_USER_BONUS_ADS_TARGET,
  NEW_USER_BONUS_SHORTS_TARGET,
  Perfil,
  REFERRAL_REWARD_POINTS,
  SPONSORED_DIRECT_URL,
  STREAK_MULTIPLIERS,
  STREAK_REWARDS,
  Tarea,
  formatPoints,
  formatUsd,
  pointsToUsd,
} from '../types';

const ENV_OFFERWALL_URL = (import.meta.env.VITE_OFFERWALL_URL ?? '').trim();
const EXTERNAL_TASK_VERIFY_SECONDS = 30;
const INTERNAL_TASK_VERIFY_SECONDS = 10;

interface EarnScreenProps {
  profile: Perfil;
  config: AppConfig;
  tasks: Tarea[];
  completedTaskKeys: string[];
  adsWatchedToday: number;
  referralsCount: number;
  activeSecondsToday: number;
  shortsCountToday: number;
  bonusAdsWatched: number;
  bonusCompletedCount: number;
  bonusAlreadyClaimed: boolean;
  busyKey: string | null;
  onClaimStreak: (multiplier?: 1 | 2) => Promise<void>;
  onClaimTimeChest: (chest: ActiveTimeChest) => Promise<void>;
  onCompleteAd: () => Promise<void>;
  onCompleteTask: (taskKey: string, title: string) => Promise<void>;
  onRedeemReferral: (code: string) => Promise<boolean>;
  onGoShorts: () => void;
  onGoWithdraw: () => void;
  onOpenNewUserBonus: () => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatCountdownToMidnight(nowMs: number): string {
  const now = new Date(nowMs);
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

function formatActiveClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function EarnScreen({
  profile,
  config,
  tasks,
  completedTaskKeys,
  adsWatchedToday,
  referralsCount,
  activeSecondsToday,
  shortsCountToday,
  bonusAdsWatched,
  bonusCompletedCount,
  bonusAlreadyClaimed,
  busyKey,
  onClaimStreak,
  onClaimTimeChest,
  onCompleteAd,
  onCompleteTask,
  onRedeemReferral,
  onGoShorts,
  onGoWithdraw,
  onOpenNewUserBonus,
  onRefresh,
  onToast,
}: EarnScreenProps) {
  const [referralInput, setReferralInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Real-time countdown ticker
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // 15-second rewarded ad modal with automatic credit on completion
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(AD_DURATION_SECONDS);
  const [adCrediting, setAdCrediting] = useState(false);
  const [adMode, setAdMode] = useState<'anuncio' | 'streak_x2'>('anuncio');
  const adCompletedRef = useRef(false);

  // Mandatory verification countdown end timestamps (ms) per task_key
  const [taskTimerEnds, setTaskTimerEnds] = useState<Record<string, number>>({});
  const [verifiedActionKeys, setVerifiedActionKeys] = useState<string[]>([]);
  const [activeSurveyTask, setActiveSurveyTask] = useState<Tarea | null>(null);
  const [activeProfileTask, setActiveProfileTask] = useState<Tarea | null>(null);

  // Secondary Offerwall selector
  const [offerwallProvider, setOfferwallProvider] = useState<'bitlabs' | 'adgate' | 'custom'>('bitlabs');
  const [customOfferwallInput, setCustomOfferwallInput] = useState('');
  const [activeOfferwallUrl, setActiveOfferwallUrl] = useState<string>(ENV_OFFERWALL_URL);

  const today = getTodayIso();
  const streakClaimedToday = profile.ultimo_checkin === today;
  const activeDayIndex = streakClaimedToday
    ? (Math.max(1, profile.racha_dias) - 1) % 7
    : profile.racha_dias % 7;
  const currentMultiplier = STREAK_MULTIPLIERS[activeDayIndex] ?? 1;
  const nextClaimCountdown = formatCountdownToMidnight(nowMs);

  const dailyAdLimit = Math.max(1, config.limite_anuncios_diario || 10);
  const adsRemaining = Math.max(0, dailyAdLimit - adsWatchedToday);

  const usdBalance = pointsToUsd(profile.puntos, COINS_PER_USD);
  const minWithdrawUsd = Math.max(5, config.minimo_retiro_usd);
  const withdrawalProgress = Math.min(100, (usdBalance / minWithdrawUsd) * 100);
  const canWithdraw = usdBalance >= minWithdrawUsd;

  // Next locked active-time chest calculation
  const nextChest = ACTIVE_TIME_CHESTS.find((c) => activeSecondsToday < c.seconds) ?? null;
  const maxChestSeconds = ACTIVE_TIME_CHESTS[ACTIVE_TIME_CHESTS.length - 1].seconds;
  const activeTimeBarPct = Math.min(100, (activeSecondsToday / maxChestSeconds) * 100);

  const referralLink = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/?ref=${encodeURIComponent(profile.codigo_referido)}`;
  }, [profile.codigo_referido]);

  const sortedTasks = useMemo(
    () =>
      [...tasks]
        .filter((t) => t.activa)
        .sort((a, b) => a.orden - b.orden || a.recompensa_puntos - b.recompensa_puntos),
    [tasks]
  );

  const timewallOid = useMemo(() => {
    const raw = (config.timewall_oid ?? '').trim();
    return /^[a-zA-Z0-9_-]{6,64}$/.test(raw) ? raw : DEFAULT_TIMEWALL_OID;
  }, [config.timewall_oid]);

  const timewallUrl = useMemo(() => {
    const url = new URL('https://timewall.io/users/login');
    url.searchParams.set('oid', timewallOid);
    url.searchParams.set('uid', profile.id);
    return url.toString();
  }, [timewallOid, profile.id]);

  const offerwallSrc = useMemo(() => {
    const validBase = safeHttpsUrl(activeOfferwallUrl);
    if (!validBase) return null;
    try {
      const url = new URL(validBase);
      url.searchParams.set('user_id', profile.id);
      return url.toString();
    } catch {
      return null;
    }
  }, [activeOfferwallUrl, profile.id]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Auto-credit rewarded ad or doubled daily streak bonus when 15s countdown completes
  const finishAdAutomatically = useCallback(async () => {
    if (adCompletedRef.current) return;
    adCompletedRef.current = true;
    setAdCrediting(true);
    try {
      if (adMode === 'streak_x2') {
        await onClaimStreak(2);
      } else {
        await onCompleteAd();
      }
    } finally {
      setAdCrediting(false);
      setAdModalOpen(false);
    }
  }, [adMode, onClaimStreak, onCompleteAd]);

  useEffect(() => {
    if (!adModalOpen) return;
    if (adSecondsLeft <= 0) {
      void finishAdAutomatically();
      return;
    }
    const timer = window.setTimeout(() => setAdSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [adModalOpen, adSecondsLeft, finishAdAutomatically]);

  const handleStartAd = () => {
    if (profile.bloqueado) {
      onToast('Tu cuenta está bloqueada');
      return;
    }
    if (adsRemaining <= 0) {
      onToast('Alcanzaste el límite diario de videos y anuncios');
      return;
    }
    adCompletedRef.current = false;
    setAdMode('anuncio');
    setAdSecondsLeft(AD_DURATION_SECONDS);
    setAdModalOpen(true);
  };

  const handleStartStreakX2 = () => {
    if (profile.bloqueado || streakClaimedToday) return;
    adCompletedRef.current = false;
    setAdMode('streak_x2');
    setAdSecondsLeft(AD_DURATION_SECONDS);
    setAdModalOpen(true);
  };

  const handleCloseAd = () => {
    if (adCrediting) return;
    adCompletedRef.current = true;
    setAdModalOpen(false);
    if (adSecondsLeft > 0) {
      onToast('Cerraste el anuncio antes de terminar');
    }
  };

  const handleCopyText = async (value: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      if (type === 'code') {
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 1800);
        onToast('Código de invitación copiado');
      } else {
        setCopiedLink(true);
        setVerifiedActionKeys((prev) =>
          prev.includes('compartir_codigo') ? prev : [...prev, 'compartir_codigo']
        );
        window.setTimeout(() => setCopiedLink(false), 1800);
        onToast('Enlace único de referido copiado');
      }
    } catch {
      onToast('No se pudo copiar al portapapeles');
    }
  };

  const handleShareReferral = () => {
    const text = `Únete a VibeRush con mi enlace y gana ${REFERRAL_REWARD_POINTS} puntos de bienvenida.`;
    setVerifiedActionKeys((prev) =>
      prev.includes('compartir_codigo') ? prev : [...prev, 'compartir_codigo']
    );
    if (navigator.share) {
      navigator.share({ title: 'VibeRush', text, url: referralLink }).catch(() => {});
    } else {
      void handleCopyText(referralLink, 'link');
    }
  };

  const startTaskTimer = (taskKey: string, durationSeconds: number) => {
    setTaskTimerEnds((prev) => ({
      ...prev,
      [taskKey]: Date.now() + durationSeconds * 1000,
    }));
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = referralInput.trim().toUpperCase();
    if (!code) return;
    const ok = await onRedeemReferral(code);
    if (ok) setReferralInput('');
  };

  const handleConnectOfferwall = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = safeHttpsUrl(customOfferwallInput);
    if (!valid) {
      onToast('Ingresa una URL válida que empiece con https://');
      return;
    }
    setActiveOfferwallUrl(valid);
    onToast('Muro de ofertas conectado');
  };

  const adProgressPct = Math.min(
    100,
    ((AD_DURATION_SECONDS - adSecondsLeft) / AD_DURATION_SECONDS) * 100
  );

  return (
    <div className="space-y-6">
      {/* 1. ENCABEZADO VIBRANTE ESTILO REEL RUSH */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FF2E63] via-[#E11D48] to-[#FF7A18] p-5 text-white shadow-lg sm:p-7">
        {/* Soft decorative ambient arcs (compositor-friendly, no clutter) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-300/20 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-rose-950/25 blur-2xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white/85">Saldo de monedas</p>
            <div className="mt-1 flex items-center gap-3">
              <CoinIcon className="h-10 w-10 shrink-0 drop-shadow-sm sm:h-11 sm:w-11" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span className="font-mono text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
                    {formatPoints(profile.puntos)}
                  </span>
                  <span className="text-sm font-semibold text-white/90">monedas</span>
                </div>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-amber-100">
                  ≈ ${formatUsd(usdBalance)} USD · {formatPoints(COINS_PER_USD)} monedas = $1.00 USD
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <div className="h-2 w-40 overflow-hidden rounded-full bg-black/25 sm:w-56">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    canWithdraw ? 'bg-emerald-300' : 'bg-amber-300'
                  }`}
                  style={{ width: `${withdrawalProgress}%` }}
                />
              </div>
              <span className="whitespace-nowrap font-mono text-[11px] font-semibold tabular-nums text-white/90">
                Meta ${formatUsd(minWithdrawUsd)} ({Math.round(withdrawalProgress)}%)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:shrink-0">
            <button
              type="button"
              onClick={onGoWithdraw}
              className="flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-white px-6 text-sm font-extrabold text-[#E11D48] shadow-sm transition-transform hover:bg-rose-50 active:scale-[0.98] sm:flex-none"
            >
              Retirar
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Actualizar ganancias"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. BARRA DE 4 ACCESOS RÁPIDOS CON INSIGNIAS DE MONEDAS */}
      <nav aria-label="Accesos rápidos de recompensas" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={onGoShorts}
          className="group flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-center transition-all hover:border-rose-300 active:scale-[0.98] dark:border-slate-800 dark:bg-[#131720] dark:hover:border-rose-800"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition-transform group-hover:scale-105 dark:bg-rose-950/50 dark:text-rose-400">
            <Play className="h-5 w-5 fill-current" />
          </span>
          <span className="whitespace-nowrap text-xs font-bold text-slate-900 dark:text-white">
            Ver Videos
          </span>
          <span className="font-mono text-[11px] font-semibold tabular-nums text-rose-600 dark:text-rose-400">
            +20
          </span>
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('invita-gana')}
          className="group flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-center transition-all hover:border-amber-300 active:scale-[0.98] dark:border-slate-800 dark:bg-[#131720] dark:hover:border-amber-800"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-transform group-hover:scale-105 dark:bg-amber-950/50 dark:text-amber-400">
            <Users className="h-5 w-5" />
          </span>
          <span className="whitespace-nowrap text-xs font-bold text-slate-900 dark:text-white">
            Invitar
          </span>
          <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-600 dark:text-amber-400">
            +5,000
          </span>
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('muro-ofertas')}
          className="group flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-center transition-all hover:border-emerald-300 active:scale-[0.98] dark:border-slate-800 dark:bg-[#131720] dark:hover:border-emerald-800"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-transform group-hover:scale-105 dark:bg-emerald-950/50 dark:text-emerald-400">
            <TrendingUp className="h-5 w-5" />
          </span>
          <span className="whitespace-nowrap text-xs font-bold text-slate-900 dark:text-white">
            Muro Ofertas
          </span>
          <span className="font-mono text-[11px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            +50K
          </span>
        </button>

        {/* Special animated button: Bono $1 Nuevo */}
        <button
          type="button"
          onClick={onOpenNewUserBonus}
          className="animate-bonus-float relative flex min-h-[88px] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 px-3 py-3 text-center text-white shadow-md transition-transform hover:brightness-105 active:scale-[0.97]"
        >
          <span
            aria-hidden="true"
            className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
            <Gift className="h-5 w-5" />
          </span>
          <span className="relative whitespace-nowrap text-xs font-extrabold">
            Bono $1 Nuevo
          </span>
          <span className="relative font-mono text-[11px] font-bold tabular-nums text-amber-100">
            {bonusAlreadyClaimed
              ? 'Solicitado'
              : `${bonusCompletedCount}/3 · ${shortsCountToday}/${NEW_USER_BONUS_SHORTS_TARGET} · ${bonusAdsWatched}/${NEW_USER_BONUS_ADS_TARGET}`}
          </span>
        </button>
      </nav>

      {/* 3. TARJETA "BONO POR TIEMPO ACTIVO" CON 5 COFRES PROGRESIVOS */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
              <Timer className="h-5 w-5 text-amber-500" />
              Bono por Tiempo Activo
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Navega o mira Shorts para desbloquear cofres diarios progresivos.
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {formatActiveClock(activeSecondsToday)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {nextChest
                ? `Próximo cofre en ${formatActiveClock(Math.max(0, nextChest.seconds - activeSecondsToday))}`
                : 'Todos desbloqueados hoy'}
            </p>
          </div>
        </div>

        {/* Continuous progress rail */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-500"
            style={{ width: `${activeTimeBarPct}%` }}
          />
        </div>

        {/* 5 progressive chests grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ACTIVE_TIME_CHESTS.map((chest) => {
            const isClaimed = completedTaskKeys.includes(chest.key);
            const isUnlocked = activeSecondsToday >= chest.seconds;
            const isBusy = busyKey === chest.key;
            const visualState = isClaimed ? 'claimed' : isUnlocked ? 'ready' : 'locked';
            const remainingSec = Math.max(0, chest.seconds - activeSecondsToday);

            return (
              <div
                key={chest.key}
                className={`flex flex-col items-center justify-between rounded-2xl border p-3 text-center transition-colors ${
                  isClaimed
                    ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                    : isUnlocked
                      ? 'border-amber-300 bg-amber-50/90 dark:border-amber-700/70 dark:bg-amber-950/30'
                      : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
                }`}
              >
                <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                  {chest.label}
                </span>
                <div className={`my-2 ${isUnlocked && !isClaimed ? 'animate-bonus-float' : ''}`}>
                  <TreasureChestSvg state={visualState} className="h-12 w-14" />
                </div>
                <span
                  className={`font-mono text-xs font-extrabold tabular-nums ${
                    isClaimed
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : isUnlocked
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  +{chest.points} pts
                </span>

                <div className="mt-2.5 w-full">
                  {isClaimed ? (
                    <span className="flex h-9 w-full items-center justify-center gap-1 rounded-xl bg-emerald-600/15 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      <Check className="h-3.5 w-3.5" />
                      Abierto
                    </span>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      disabled={isBusy || profile.bloqueado}
                      onClick={() => void onClaimTimeChest(chest)}
                      className="flex h-9 w-full items-center justify-center rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-[11px] font-extrabold text-slate-950 transition-transform hover:brightness-105 active:scale-[0.97] disabled:opacity-60"
                    >
                      {isBusy ? 'Abriendo...' : 'Abrir'}
                    </button>
                  ) : (
                    <span className="flex h-9 w-full items-center justify-center rounded-xl bg-slate-200/70 font-mono text-[11px] font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {formatActiveClock(remainingSec)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. BONO DIARIO + ANUNCIOS CORTOS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bono Diario y Racha */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <Flame className="h-5 w-5 text-amber-500" />
                  Bono Diario y Racha
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {profile.racha_dias} {profile.racha_dias === 1 ? 'día seguido' : 'días seguidos'}
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  {streakClaimedToday ? (
                    <span>
                      Próximo en{' '}
                      <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {nextClaimCountdown}
                      </span>
                    </span>
                  ) : (
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Disponible hoy
                    </span>
                  )}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                ×{currentMultiplier}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {STREAK_REWARDS.map((pts, idx) => {
                const isPast = streakClaimedToday ? idx <= activeDayIndex : idx < activeDayIndex;
                const isToday = idx === activeDayIndex;
                return (
                  <div
                    key={idx}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 text-center ${
                      isPast
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : isToday
                          ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300'
                          : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400'
                    }`}
                  >
                    <span className="text-[10px] font-medium">D{idx + 1}</span>
                    <span className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums">
                      {pts}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={streakClaimedToday || busyKey === 'racha' || profile.bloqueado}
              onClick={() => void onClaimStreak(1)}
              className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${
                streakClaimedToday
                  ? 'cursor-default bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  : 'bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60'
              }`}
            >
              {streakClaimedToday ? (
                <>
                  <Clock className="h-4 w-4" />
                  Vuelve en {nextClaimCountdown}
                </>
              ) : busyKey === 'racha' ? (
                'Reclamando...'
              ) : (
                `Reclamar +${STREAK_REWARDS[activeDayIndex]} pts`
              )}
            </button>

            {!streakClaimedToday && !profile.bloqueado && busyKey !== 'racha' && (
              <a
                href={SPONSORED_DIRECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleStartStreakX2}
                className="flex h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 text-xs font-extrabold text-slate-950 shadow-sm transition-transform hover:brightness-110 active:scale-[0.98]"
              >
                <Flame className="h-4 w-4" />
                {`Duplicar Bono x2 (+${STREAK_REWARDS[activeDayIndex] * 2} pts)`}
              </a>
            )}
          </div>
        </section>

        {/* Videos y Anuncios Cortos (15s) */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <Play className="h-5 w-5 text-rose-500" />
                  Videos y Anuncios Cortos
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Mira un anuncio patrocinado de {AD_DURATION_SECONDS}s y recibe{' '}
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    +{AD_REWARD_POINTS} pts
                  </span>{' '}
                  automáticamente.
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {adsWatchedToday}/{dailyAdLimit} hoy
              </span>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Disponibles hoy</span>
                <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                  {adsRemaining} restantes
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-rose-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, (adsWatchedToday / dailyAdLimit) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {adsRemaining > 0 && busyKey !== 'anuncio' && !profile.bloqueado ? (
            <a
              href={SPONSORED_DIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleStartAd}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Play className="h-4 w-4" />
              {`Ver anuncio ${AD_DURATION_SECONDS}s (+${AD_REWARD_POINTS} pts)`}
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white opacity-50 dark:bg-white dark:text-slate-900"
            >
              <Play className="h-4 w-4" />
              {busyKey === 'anuncio' ? 'Acreditando...' : 'Límite diario alcanzado'}
            </button>
          )}
        </section>
      </div>

      {/* Banner Nativo de Adsterra (estrictamente fuera del reproductor Shorts) */}
      <AdsterraNativeBanner />

      {/* 5. TAREAS DE PRINCIPIANTE + MURO DE OFERTAS TIMEWALL */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Tareas de Principiante
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Completa actividades verificadas y reclama tus monedas al instante.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {sortedTasks.length} activas
          </span>
        </div>

        {sortedTasks.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131720] dark:text-slate-400">
            No hay tareas activas en este momento. Vuelve pronto.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sortedTasks.map((task) => {
              const done = completedTaskKeys.includes(task.tarea_key);
              const isBusy = busyKey === task.tarea_key;
              const isSurveyTask = task.tarea_key === 'encuesta_rapida';
              const isProfileTask = task.tarea_key === 'verificar_perfil';
              const isShareTask = task.tarea_key === 'compartir_codigo';
              const isSponsoredTask = task.tarea_key === 'explorar_ofertas';

              const externalUrl = isSponsoredTask
                ? safeHttpUrl(task.url_externa) ?? SPONSORED_DIRECT_URL
                : safeHttpUrl(task.url_externa);

              const timerEnd = taskTimerEnds[task.tarea_key];
              const timerStarted = typeof timerEnd === 'number';
              const secondsLeft = timerStarted
                ? Math.max(0, Math.ceil((timerEnd - nowMs) / 1000))
                : 0;
              const timerTotal = externalUrl
                ? EXTERNAL_TASK_VERIFY_SECONDS
                : INTERNAL_TASK_VERIFY_SECONDS;
              const timerFinished = timerStarted && secondsLeft === 0;
              const timerProgress = timerStarted
                ? Math.min(100, ((timerTotal - secondsLeft) / timerTotal) * 100)
                : 0;

              const shareVerified = verifiedActionKeys.includes('compartir_codigo');

              return (
                <article
                  key={task.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#131720] dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        {task.tiempo_estimado || '2 min'}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                        +{formatPoints(task.recompensa_puntos)} pts
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                      {task.titulo}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {task.descripcion}
                    </p>

                    {!done && (
                      <div className="mt-2.5">
                        {isSurveyTask && (
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Requiere responder 3 preguntas rápidas.
                          </p>
                        )}
                        {isProfileTask && (
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Revisa y confirma el estado de tu cuenta.
                          </p>
                        )}
                        {isShareTask && !shareVerified && (
                          <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                            Comparte o copia tu enlace de invitación para desbloquear.
                          </p>
                        )}
                        {externalUrl && !timerStarted && (
                          <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                            Abre el enlace patrocinado y espera {EXTERNAL_TASK_VERIFY_SECONDS}s para reclamar.
                          </p>
                        )}
                        {timerStarted && !timerFinished && (
                          <div className="space-y-1.5">
                            <p className="flex items-center justify-between text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              <span>Verificando tarea...</span>
                              <span className="font-mono tabular-nums">{secondsLeft}s</span>
                            </p>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-rose-600 transition-all duration-300"
                                style={{ width: `${timerProgress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    {done ? (
                      <div className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        Completada
                      </div>
                    ) : isSurveyTask ? (
                      <button
                        type="button"
                        disabled={isBusy || profile.bloqueado}
                        onClick={() => setActiveSurveyTask(task)}
                        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                      >
                        Responder encuesta
                      </button>
                    ) : isProfileTask ? (
                      <button
                        type="button"
                        disabled={isBusy || profile.bloqueado}
                        onClick={() => setActiveProfileTask(task)}
                        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                      >
                        Revisar perfil
                      </button>
                    ) : isShareTask && !externalUrl ? (
                      shareVerified ? (
                        <button
                          type="button"
                          disabled={isBusy || profile.bloqueado}
                          onClick={() => void onCompleteTask(task.tarea_key, task.titulo)}
                          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {isBusy ? 'Acreditando...' : 'Reclamar recompensa'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={profile.bloqueado}
                          onClick={handleShareReferral}
                          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          Compartir enlace
                        </button>
                      )
                    ) : externalUrl ? (
                      !timerStarted ? (
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => startTaskTimer(task.tarea_key, EXTERNAL_TASK_VERIFY_SECONDS)}
                          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Iniciar tarea
                        </a>
                      ) : !timerFinished ? (
                        <>
                          <a
                            href={externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            aria-label="Reabrir enlace"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                          <button
                            type="button"
                            disabled
                            className="flex h-11 flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-4 font-mono text-xs font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                          >
                            Espera {secondsLeft}s
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy || profile.bloqueado}
                          onClick={() => void onCompleteTask(task.tarea_key, task.titulo)}
                          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {isBusy ? 'Acreditando...' : 'Reclamar recompensa'}
                        </button>
                      )
                    ) : !timerStarted ? (
                      <button
                        type="button"
                        disabled={profile.bloqueado}
                        onClick={() => startTaskTimer(task.tarea_key, INTERNAL_TASK_VERIFY_SECONDS)}
                        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                      >
                        Iniciar tarea ({INTERNAL_TASK_VERIFY_SECONDS}s)
                      </button>
                    ) : !timerFinished ? (
                      <button
                        type="button"
                        disabled
                        className="flex h-11 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-4 font-mono text-xs font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      >
                        Verificando {secondsLeft}s...
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy || profile.bloqueado}
                        onClick={() => void onCompleteTask(task.tarea_key, task.titulo)}
                        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {isBusy ? 'Acreditando...' : 'Reclamar recompensa'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Muro de Ofertas y Juegos Integrado (TimeWall) */}
        <div
          id="muro-ofertas"
          className="scroll-mt-24 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm dark:border-emerald-900/60 dark:bg-[#131720]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/80 bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-4 dark:border-emerald-900/50 dark:from-emerald-950/50 dark:to-teal-950/30">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <TrendingUp className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-emerald-950 dark:text-emerald-100">
                  Juega y Gana Puntos (Muro de Ofertas)
                </h3>
                <p className="mt-0.5 text-xs text-emerald-800/85 dark:text-emerald-300/85">
                  Completa juegos, ofertas y encuestas de{' '}
                  <span className="font-mono font-bold">+1,000 a +50,000 monedas</span> con TimeWall.
                </p>
              </div>
            </div>

            <a
              href={timewallUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Abrir muro en pantalla completa
            </a>
          </div>

          <iframe
            src={timewallUrl}
            title="TimeWall — Muro de Ofertas y Juegos"
            className="h-[620px] w-full border-0 bg-white sm:h-[700px]"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer-when-downgrade"
            loading="lazy"
          />
        </div>

        {/* Otros muros de ofertas (BitLabs / AdGate Media) */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131720]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Layers className="h-4 w-4 text-slate-500" />
              Otros muros de ofertas (BitLabs / AdGate Media)
            </h3>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {(
                [
                  { id: 'bitlabs', label: 'BitLabs' },
                  { id: 'adgate', label: 'AdGate' },
                  { id: 'custom', label: 'Otro' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setOfferwallProvider(p.id)}
                  className={`h-8 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                    offerwallProvider === p.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E2433] dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {offerwallSrc ? (
            <iframe
              src={offerwallSrc}
              title={`Muro de ofertas ${offerwallProvider}`}
              className="h-[460px] w-full border-0 bg-white dark:bg-slate-950"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              referrerPolicy="no-referrer-when-downgrade"
              loading="lazy"
            />
          ) : (
            <div className="p-5 sm:p-6">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Espacio seguro listo para integrar{' '}
                {offerwallProvider === 'bitlabs'
                  ? 'BitLabs'
                  : offerwallProvider === 'adgate'
                    ? 'AdGate Media'
                    : 'tu muro de ofertas HTTPS'}
              </p>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Configura{' '}
                <code className="font-mono text-slate-700 dark:text-slate-300">
                  VITE_OFFERWALL_URL
                </code>{' '}
                en tu entorno para cargarlo automáticamente, o pega aquí una URL HTTPS de Offerwall.
              </p>
              <form onSubmit={handleConnectOfferwall} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="url"
                  value={customOfferwallInput}
                  onChange={(e) => setCustomOfferwallInput(e.target.value)}
                  placeholder={
                    offerwallProvider === 'bitlabs'
                      ? 'https://web.bitlabs.ai/?token=...'
                      : offerwallProvider === 'adgate'
                        ? 'https://wall.adgaterewards.com/...'
                        : 'https://tu-offerwall.com/...'
                  }
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="h-11 whitespace-nowrap rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                >
                  Cargar muro
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* 6. INVITA Y GANA */}
      <section
        id="invita-gana"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
              <Users className="h-5 w-5 text-rose-500" />
              Invita y Gana
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Comparte tu enlace único. Ambos reciben{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                +{REFERRAL_REWARD_POINTS} pts
              </span>{' '}
              al registrarse y te ayuda a desbloquear el Bono de $1.00 USD.
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 px-4 py-2.5 text-right dark:bg-slate-900">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Amigos invitados</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {referralsCount}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tu enlace único de referido
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={referralLink}
                aria-label="Enlace de referido"
                className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              />
              <button
                type="button"
                onClick={() => void handleCopyText(referralLink, 'link')}
                aria-label="Copiar enlace de referido"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {copiedLink ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={handleShareReferral}
                aria-label="Compartir enlace"
                className="flex h-11 items-center gap-1.5 whitespace-nowrap rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <Share2 className="h-4 w-4" />
                Compartir
              </button>
            </div>
            <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              Código directo:{' '}
              <button
                type="button"
                onClick={() => void handleCopyText(profile.codigo_referido, 'code')}
                className="inline-flex items-center gap-1 font-mono font-semibold text-slate-800 hover:text-rose-600 dark:text-slate-200"
              >
                {profile.codigo_referido}
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Canjear código de un amigo
            </p>
            {!profile.referido_por ? (
              <form onSubmit={handleRedeem} className="flex gap-2">
                <input
                  type="text"
                  value={referralInput}
                  onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                  placeholder="VR-XXXXXX"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs uppercase text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!referralInput.trim() || busyKey === 'referido'}
                  className="h-11 whitespace-nowrap rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900"
                >
                  {busyKey === 'referido' ? 'Aplicando...' : 'Canjear'}
                </button>
              </form>
            ) : (
              <div className="flex h-11 items-center rounded-xl bg-emerald-50 px-4 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                Código aplicado: <span className="ml-1.5 font-mono">{profile.referido_por}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Rewarded ad 15-second auto-credit modal */}
      {adModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="animate-slide-up w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl dark:bg-[#131720]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {adMode === 'streak_x2' ? 'Duplicar Bono Diario x2' : 'Video recompensado'}
              </span>
              <button
                type="button"
                onClick={handleCloseAd}
                aria-label="Cerrar anuncio"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex h-48 flex-col items-center justify-center rounded-xl bg-slate-900 p-6 text-white">
              <p className="text-lg font-extrabold tracking-tight">
                Vibe<span className="text-rose-500">Rush</span> Sponsor
              </p>
              <p className="mt-2 font-mono text-4xl font-semibold tabular-nums text-white">
                {adCrediting ? '✓' : `${adSecondsLeft}s`}
              </p>
              <p className="mt-2 text-xs text-slate-300">
                {adCrediting
                  ? 'Acreditando puntos automáticamente...'
                  : 'Los puntos se sumarán al terminar el contador'}
              </p>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-700">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-1000 ease-linear"
                  style={{ width: `${adProgressPct}%` }}
                />
              </div>
            </div>

            <p className="mt-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {adMode === 'streak_x2'
                ? `Recompensa x2: +${STREAK_REWARDS[activeDayIndex] * 2} puntos`
                : `Recompensa: +${AD_REWARD_POINTS} puntos`}
            </p>
          </div>
        </div>
      )}

      {/* Interactive 3-question survey modal */}
      {activeSurveyTask && (
        <SurveyModal
          rewardPoints={activeSurveyTask.recompensa_puntos}
          submitting={busyKey === activeSurveyTask.tarea_key}
          onClose={() => setActiveSurveyTask(null)}
          onSubmit={async () => {
            await onCompleteTask(activeSurveyTask.tarea_key, activeSurveyTask.titulo);
            setActiveSurveyTask(null);
          }}
        />
      )}

      {/* Profile security review verification modal */}
      {activeProfileTask && (
        <ProfileVerifyModal
          profile={profile}
          rewardPoints={activeProfileTask.recompensa_puntos}
          submitting={busyKey === activeProfileTask.tarea_key}
          onClose={() => setActiveProfileTask(null)}
          onSubmit={async () => {
            await onCompleteTask(activeProfileTask.tarea_key, activeProfileTask.titulo);
            setActiveProfileTask(null);
          }}
        />
      )}
    </div>
  );
}
