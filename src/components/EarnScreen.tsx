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
import { LeaderboardSection } from './LeaderboardSection';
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
  DEFAULT_BITLABS_TOKEN,
  DEFAULT_TIMEWALL_OID,
  Perfil,
  REFERRAL_REWARD_POINTS,
  RankingEntry,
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
  currentPhaseNumber: number;
  activePhaseUsd: number;
  ranking: RankingEntry[];
  rankingLoading: boolean;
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
  onRefreshRanking: () => void;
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
  bonusCompletedCount,
  currentPhaseNumber,
  activePhaseUsd,
  ranking,
  rankingLoading,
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
  onRefreshRanking,
  onToast,
}: EarnScreenProps) {
  const [referralInput, setReferralInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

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

  // Primary Offerwall selector (BitLabs vs TimeWall)
  const [primaryWallTab, setPrimaryWallTab] = useState<'bitlabs' | 'timewall'>('bitlabs');
  // Secondary Offerwall selector
  const [offerwallProvider, setOfferwallProvider] = useState<'adgate' | 'custom'>('adgate');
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

  const bitlabsToken = useMemo(() => {
    const raw = (config.bitlabs_token ?? '').trim();
    return /^[a-zA-Z0-9-]{8,64}$/.test(raw) ? raw : DEFAULT_BITLABS_TOKEN;
  }, [config.bitlabs_token]);

  const bitlabsUrl = useMemo(() => {
    const url = new URL('https://web.bitlabs.ai/');
    url.searchParams.set('uid', profile.id);
    url.searchParams.set('token', bitlabsToken);
    return url.toString();
  }, [profile.id, bitlabsToken]);

  const showBitlabs = Boolean(config.mostrar_bitlabs);
  const showTimewall = Boolean(config.mostrar_timewall);
  const anyPrimaryWallVisible = showBitlabs || showTimewall;
  const effectivePrimaryWall: 'bitlabs' | 'timewall' =
    primaryWallTab === 'bitlabs' && showBitlabs
      ? 'bitlabs'
      : primaryWallTab === 'timewall' && showTimewall
        ? 'timewall'
        : showBitlabs
          ? 'bitlabs'
          : 'timewall';
  const activePrimaryWallUrl = effectivePrimaryWall === 'bitlabs' ? bitlabsUrl : timewallUrl;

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
      {/* 1. TARJETA SUPERIOR CON DEGRADADO VIBRANTE ROSADO-NARANJA */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FF2E63] via-[#F43F5E] to-[#FF7A18] p-5 text-white shadow-xl shadow-rose-500/20 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-14 h-52 w-52 rounded-full bg-amber-300/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-rose-950/25 blur-2xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white/85">Saldo de monedas</p>
            <div className="mt-1.5 flex items-center gap-3">
              <CoinIcon className="h-11 w-11 shrink-0 drop-shadow-md sm:h-12 sm:w-12" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="font-mono text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
                    {formatPoints(profile.puntos)}
                  </span>
                  <span className="text-sm font-bold text-white/90">monedas</span>
                </div>
                <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-amber-100">
                  ≈ ${formatUsd(usdBalance)} USD · {formatPoints(COINS_PER_USD)} = $1.00 USD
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
              className="flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-7 text-sm font-extrabold text-[#E11D48] shadow-md transition-transform hover:bg-rose-50 active:scale-[0.97] sm:flex-none"
            >
              Retirar
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Actualizar ganancias"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. FILA DE 4 ICONOS CIRCULARES CON INSIGNIAS ROJAS */}
      <nav aria-label="Accesos rápidos de recompensas" className="grid grid-cols-4 gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onGoShorts}
          className="group flex flex-col items-center gap-2 rounded-2xl py-2 transition-transform active:scale-95"
        >
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-md shadow-rose-500/20 transition-transform group-hover:scale-105 sm:h-16 sm:w-16">
            <Play className="h-6 w-6 fill-current" />
            <span className="absolute -bottom-1.5 rounded-full bg-[#E11D48] px-2 py-0.5 font-mono text-[10px] font-extrabold leading-none text-white ring-2 ring-[#F5F6F8] dark:ring-[#0B0D12]">
              +10
            </span>
          </span>
          <span className="mt-0.5 text-center text-[11px] font-bold leading-tight text-slate-800 dark:text-slate-100 sm:text-xs">
            Ver Videos
          </span>
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('invita-gana')}
          className="group flex flex-col items-center gap-2 rounded-2xl py-2 transition-transform active:scale-95"
        >
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md shadow-amber-500/20 transition-transform group-hover:scale-105 sm:h-16 sm:w-16">
            <Users className="h-6 w-6" />
            <span className="absolute -bottom-1.5 rounded-full bg-[#E11D48] px-2 py-0.5 font-mono text-[10px] font-extrabold leading-none text-white ring-2 ring-[#F5F6F8] dark:ring-[#0B0D12]">
              +500
            </span>
          </span>
          <span className="mt-0.5 text-center text-[11px] font-bold leading-tight text-slate-800 dark:text-slate-100 sm:text-xs">
            Invitar
          </span>
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('muro-ofertas')}
          className="group flex flex-col items-center gap-2 rounded-2xl py-2 transition-transform active:scale-95"
        >
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-md shadow-emerald-500/20 transition-transform group-hover:scale-105 sm:h-16 sm:w-16">
            <TrendingUp className="h-6 w-6" />
            <span className="absolute -bottom-1.5 rounded-full bg-[#E11D48] px-2 py-0.5 font-mono text-[10px] font-extrabold leading-none text-white ring-2 ring-[#F5F6F8] dark:ring-[#0B0D12]">
              +50K
            </span>
          </span>
          <span className="mt-0.5 text-center text-[11px] font-bold leading-tight text-slate-800 dark:text-slate-100 sm:text-xs">
            Muro Ofertas
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenNewUserBonus}
          className="animate-bonus-float group flex flex-col items-center gap-2 rounded-2xl py-2 transition-transform active:scale-95"
        >
          <span className="relative flex h-14 w-14 items-center justify-center overflow-visible rounded-full bg-gradient-to-br from-[#6366F1] via-[#8B5CF6] to-[#EC4899] text-white shadow-md shadow-violet-500/30 transition-transform group-hover:scale-105 sm:h-16 sm:w-16">
            <Gift className="h-6 w-6" />
            <span className="absolute -bottom-1.5 rounded-full bg-[#E11D48] px-2 py-0.5 font-mono text-[10px] font-extrabold leading-none text-white ring-2 ring-[#F5F6F8] dark:ring-[#0B0D12]">
              {currentPhaseNumber > 3 ? 'Listo' : `$${activePhaseUsd} · ${bonusCompletedCount}/3`}
            </span>
          </span>
          <span className="mt-0.5 text-center text-[11px] font-extrabold leading-tight text-[#E11D48] dark:text-rose-400 sm:text-xs">
            {currentPhaseNumber > 3 ? 'Alcancía' : `Alcancía $${activePhaseUsd}`}
          </span>
        </button>
      </nav>

      {/* 3. TARJETA "BONO POR TIEMPO ACTIVO" CON FILA HORIZONTAL DE 5 COFRES DORADOS */}
      <section className="rounded-3xl border border-amber-200/80 bg-white p-4 shadow-sm dark:border-amber-900/40 dark:bg-[#131720] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              <Timer className="h-5 w-5 text-amber-500" />
              Bono por Tiempo Activo
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {nextChest
                ? `Siguiente cofre en ${formatActiveClock(Math.max(0, nextChest.seconds - activeSecondsToday))}`
                : 'Todos los cofres desbloqueados hoy'}
            </p>
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1 font-mono text-xs font-extrabold tabular-nums text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
            {formatActiveClock(activeSecondsToday)}
          </span>
        </div>

        {/* Continuous golden progress bar */}
        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-500"
            style={{ width: `${activeTimeBarPct}%` }}
          />
        </div>

        {/* Horizontal row of 5 golden chests */}
        <div className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-3">
          {ACTIVE_TIME_CHESTS.map((chest) => {
            const isClaimed = completedTaskKeys.includes(chest.key);
            const isUnlocked = activeSecondsToday >= chest.seconds;
            const isBusy = busyKey === chest.key;
            const visualState = isClaimed ? 'claimed' : isUnlocked ? 'ready' : 'locked';

            return (
              <button
                key={chest.key}
                type="button"
                disabled={!isUnlocked || isClaimed || isBusy || profile.bloqueado}
                onClick={() => {
                  if (isUnlocked && !isClaimed) void onClaimTimeChest(chest);
                }}
                aria-label={`Cofre ${chest.label} (+${chest.points} puntos)`}
                className={`flex flex-col items-center justify-between rounded-2xl border px-1 py-2.5 text-center transition-all sm:px-2 sm:py-3 ${
                  isClaimed
                    ? 'cursor-default border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/25'
                    : isUnlocked
                      ? 'animate-bonus-float cursor-pointer border-amber-400 bg-gradient-to-b from-amber-50 to-orange-50 shadow-sm hover:brightness-105 active:scale-95 dark:border-amber-600/80 dark:from-amber-950/40 dark:to-orange-950/30'
                      : 'cursor-default border-slate-100 bg-slate-50/70 dark:border-slate-800/80 dark:bg-slate-900/50'
                }`}
              >
                {/* Top points label */}
                <span
                  className={`font-mono text-[11px] font-extrabold tabular-nums sm:text-xs ${
                    isClaimed
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : isUnlocked
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  +{chest.points}
                </span>

                {/* Golden chest SVG */}
                <TreasureChestSvg
                  state={visualState}
                  className="my-1.5 h-10 w-11 sm:h-12 sm:w-14"
                />

                {/* Bottom time / claim label */}
                <span
                  className={`whitespace-nowrap font-mono text-[10px] font-bold tabular-nums sm:text-[11px] ${
                    isClaimed
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : isUnlocked
                        ? 'rounded-full bg-[#E11D48] px-2 py-0.5 text-white'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isClaimed ? 'Abierto' : isBusy ? '...' : isUnlocked ? 'Abrir' : chest.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. BONO DIARIO + ANUNCIOS CORTOS */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Bono Diario y Racha */}
        <section className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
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
              <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-rose-600 dark:text-rose-400">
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
                    <span className="mt-0.5 font-mono text-[11px] font-bold tabular-nums">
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
              className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition-colors ${
                streakClaimedToday
                  ? 'cursor-default bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  : 'bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] text-white shadow-sm hover:brightness-105 disabled:opacity-60'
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
                className="flex h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-4 text-xs font-extrabold text-slate-950 shadow-sm transition-transform hover:brightness-105 active:scale-[0.98]"
              >
                <Flame className="h-4 w-4" />
                {`Duplicar x2 (+${STREAK_REWARDS[activeDayIndex] * 2})`}
              </a>
            )}
          </div>
        </section>

        {/* Videos y Anuncios Cortos (15s) */}
        <section className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                  <Play className="h-5 w-5 text-rose-500" />
                  Videos y Anuncios Cortos
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Mira un anuncio patrocinado de {AD_DURATION_SECONDS}s y recibe{' '}
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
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
                  className="h-full rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] transition-all duration-300"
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
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-5 text-sm font-bold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Play className="h-4 w-4" />
              {`Ver anuncio ${AD_DURATION_SECONDS}s (+${AD_REWARD_POINTS} pts)`}
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-5 text-sm font-bold text-white opacity-50 dark:bg-white dark:text-slate-900"
            >
              <Play className="h-4 w-4" />
              {busyKey === 'anuncio' ? 'Acreditando...' : 'Límite diario alcanzado'}
            </button>
          )}
        </section>
      </div>

      {/* 5. LISTA "TAREAS DE PRINCIPIANTE" CON BOTONES REDONDEADOS ROSADO VIBRANTE */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131720] sm:p-6">
        <div className="flex items-end justify-between gap-2 pb-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Tareas de Principiante
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Completa actividades rápidas y reclama tus monedas.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
            {sortedTasks.length} activas
          </span>
        </div>

        {sortedTasks.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No hay tareas activas en este momento. Vuelve pronto.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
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
              const rewardBadge = `+${formatPoints(task.recompensa_puntos)}`;

              return (
                <article
                  key={task.id}
                  className="flex items-center justify-between gap-3 py-4 first:pt-2 last:pb-1 sm:gap-4"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                        done
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                      }`}
                    >
                      {done ? (
                        <Check className="h-5 w-5" />
                      ) : isShareTask ? (
                        <Share2 className="h-4 w-4" />
                      ) : externalUrl ? (
                        <ExternalLink className="h-4 w-4" />
                      ) : (
                        <Gift className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {task.titulo}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {task.descripcion}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        <Clock className="h-3 w-3" />
                        {task.tiempo_estimado || '2 min'}
                        {!done && isSurveyTask && ' · 3 preguntas rápidas'}
                        {!done && externalUrl && !timerStarted && ` · Verificación ${EXTERNAL_TASK_VERIFY_SECONDS}s`}
                      </p>

                      {!done && timerStarted && !timerFinished && (
                        <div className="mt-2 max-w-[220px] space-y-1">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] transition-all duration-300"
                              style={{ width: `${timerProgress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right vibrant rounded pink action button */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {done ? (
                      <span className="flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-4 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        Lista
                      </span>
                    ) : isSurveyTask ? (
                      <button
                        type="button"
                        disabled={isBusy || profile.bloqueado}
                        onClick={() => setActiveSurveyTask(task)}
                        className="flex h-10 min-w-[78px] items-center justify-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 font-mono text-xs font-extrabold tabular-nums text-white shadow-sm transition-transform hover:brightness-105 active:scale-95 disabled:opacity-60"
                      >
                        {rewardBadge}
                      </button>
                    ) : isProfileTask ? (
                      <button
                        type="button"
                        disabled={isBusy || profile.bloqueado}
                        onClick={() => setActiveProfileTask(task)}
                        className="flex h-10 min-w-[78px] items-center justify-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 font-mono text-xs font-extrabold tabular-nums text-white shadow-sm transition-transform hover:brightness-105 active:scale-95 disabled:opacity-60"
                      >
                        {rewardBadge}
                      </button>
                    ) : isShareTask && !externalUrl ? (
                      shareVerified ? (
                        <button
                          type="button"
                          disabled={isBusy || profile.bloqueado}
                          onClick={() => void onCompleteTask(task.tarea_key, task.titulo)}
                          className="flex h-10 min-w-[88px] items-center justify-center whitespace-nowrap rounded-full bg-emerald-600 px-4 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {isBusy ? '...' : `Reclamar`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={profile.bloqueado}
                          onClick={handleShareReferral}
                          className="flex h-10 min-w-[78px] items-center justify-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 font-mono text-xs font-extrabold tabular-nums text-white shadow-sm transition-transform hover:brightness-105 active:scale-95 disabled:opacity-60"
                        >
                          {rewardBadge}
                        </button>
                      )
                    ) : externalUrl ? (
                      !timerStarted ? (
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => startTaskTimer(task.tarea_key, EXTERNAL_TASK_VERIFY_SECONDS)}
                          className="flex h-10 min-w-[78px] items-center justify-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 font-mono text-xs font-extrabold tabular-nums text-white shadow-sm transition-transform hover:brightness-105 active:scale-95"
                        >
                          {rewardBadge}
                        </a>
                      ) : !timerFinished ? (
                        <>
                          <a
                            href={externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            aria-label="Reabrir enlace"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            disabled
                            className="flex h-10 min-w-[66px] cursor-not-allowed items-center justify-center rounded-full bg-slate-100 px-3 font-mono text-xs font-bold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                          >
                            {secondsLeft}s
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy || profile.bloqueado}
                          onClick={() => void onCompleteTask(task.tarea_key, task.titulo)}
                          className="flex h-10 min-w-[88px] items-center justify-center whitespace-nowrap rounded-full bg-emerald-600 px-4 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {isBusy ? '...' : 'Reclamar'}
                        </button>
                      )
                    ) : !timerStarted ? (
                      <button
                        type="button"
                        disabled={profile.bloqueado}
                        onClick={() => startTaskTimer(task.tarea_key, INTERNAL_TASK_VERIFY_SECONDS)}
                        className="flex h-10 min-w-[78px] items-center justify-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 font-mono text-xs font-extrabold tabular-nums text-white shadow-sm transition-transform hover:brightness-105 active:scale-95 disabled:opacity-60"
                      >
                        {rewardBadge}
                      </button>
                    ) : !timerFinished ? (
                      <button
                        type="button"
                        disabled
                        className="flex h-10 min-w-[66px] cursor-not-allowed items-center justify-center rounded-full bg-slate-100 px-3 font-mono text-xs font-bold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      >
                        {secondsLeft}s
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy || profile.bloqueado}
                        onClick={() => void onCompleteTask(task.tarea_key, task.titulo)}
                        className="flex h-10 min-w-[88px] items-center justify-center whitespace-nowrap rounded-full bg-emerald-600 px-4 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {isBusy ? '...' : 'Reclamar'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Banner Nativo de Adsterra (estrictamente fuera del reproductor Shorts) */}
      <AdsterraNativeBanner />

      {/* Muro de Ofertas Integrado: Selector BitLabs / TimeWall controlado por Admin */}
      <section className="space-y-4">
        <div
          id="muro-ofertas"
          className="scroll-mt-24 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131720]"
        >
          {!anyPrimaryWallVisible ? (
            <div className="p-6 text-center sm:p-8">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <Clock className="h-6 w-6" />
              </span>
              <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                Muros de Ofertas y Encuestas en preparación
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Estamos finalizando la activación de BitLabs y TimeWall para ofrecerte campañas
                verificadas. Mientras tanto, sigue sumando monedas con Videos Shorts, Cofres de
                Tiempo Activo, Bono Diario y Tareas de Principiante.
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-50/80 via-white to-emerald-50/80 px-5 py-4 dark:border-slate-800 dark:from-indigo-950/35 dark:via-[#131720] dark:to-emerald-950/30">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition-colors ${
                        effectivePrimaryWall === 'bitlabs' ? 'bg-indigo-600' : 'bg-emerald-600'
                      }`}
                    >
                      <TrendingUp className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {effectivePrimaryWall === 'bitlabs'
                          ? 'Encuestas y Ofertas (BitLabs)'
                          : 'Juegos y Tareas (TimeWall)'}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {effectivePrimaryWall === 'bitlabs'
                          ? 'Completa encuestas y ofertas verificadas en BitLabs para sumar monedas rápido.'
                          : 'Completa juegos, ofertas y tareas de +1,000 a +50,000 monedas con TimeWall.'}
                      </p>
                    </div>
                  </div>

                  <a
                    href={activePrimaryWallUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-xs font-bold text-white transition-colors ${
                      effectivePrimaryWall === 'bitlabs'
                        ? 'bg-indigo-600 hover:bg-indigo-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Abrir en pantalla completa
                  </a>
                </div>

                {/* Show clean two-tab selector when both walls are active */}
                {showBitlabs && showTimewall && (
                  <div
                    role="tablist"
                    aria-label="Seleccionar muro de ofertas"
                    className="mt-4 grid grid-cols-1 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-900 sm:grid-cols-2"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectivePrimaryWall === 'bitlabs'}
                      onClick={() => setPrimaryWallTab('bitlabs')}
                      className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-extrabold transition-all sm:text-sm ${
                        effectivePrimaryWall === 'bitlabs'
                          ? 'bg-white text-indigo-700 shadow-sm dark:bg-[#1E2433] dark:text-indigo-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      📊 Encuestas y Ofertas (BitLabs)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectivePrimaryWall === 'timewall'}
                      onClick={() => setPrimaryWallTab('timewall')}
                      className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-extrabold transition-all sm:text-sm ${
                        effectivePrimaryWall === 'timewall'
                          ? 'bg-white text-emerald-700 shadow-sm dark:bg-[#1E2433] dark:text-emerald-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      🎮 Juegos y Tareas (TimeWall)
                    </button>
                  </div>
                )}
              </div>

              <iframe
                key={effectivePrimaryWall}
                src={activePrimaryWallUrl}
                title={
                  effectivePrimaryWall === 'bitlabs'
                    ? 'BitLabs — Encuestas y Ofertas'
                    : 'TimeWall — Muro de Ofertas y Juegos'
                }
                className="h-[620px] w-full border-0 bg-white sm:h-[700px]"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer-when-downgrade"
                loading="lazy"
              />
            </>
          )}
        </div>

        {/* Otros muros de ofertas (AdGate Media / Otro) */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131720]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Layers className="h-4 w-4 text-slate-500" />
              Otros muros de ofertas (AdGate Media)
            </h3>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {(
                [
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
                {offerwallProvider === 'adgate' ? 'AdGate Media' : 'tu muro de ofertas HTTPS'}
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
                    offerwallProvider === 'adgate'
                      ? 'https://wall.adgaterewards.com/...'
                      : 'https://tu-offerwall.com/...'
                  }
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="h-11 whitespace-nowrap rounded-full bg-slate-900 px-5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                >
                  Cargar muro
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* 6. RANKING DE GANADORES EN VIVO */}
      <LeaderboardSection
        entries={ranking}
        profile={profile}
        loading={rankingLoading}
        onRefresh={onRefreshRanking}
      />

      {/* 7. INVITA Y GANA */}
      <section
        id="invita-gana"
        className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] sm:p-6"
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
              al registrarse y te ayuda a desbloquear la Alcancía de Recompensas.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 px-4 py-2.5 text-right dark:bg-slate-900">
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
                className="flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-[#FF5F6D] to-[#E11D48] px-4 text-xs font-bold text-white hover:brightness-105"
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
                  className="h-11 whitespace-nowrap rounded-full bg-slate-900 px-5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900"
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
          <div className="animate-slide-up w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl dark:bg-[#131720]">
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

            <div className="mt-4 flex h-48 flex-col items-center justify-center rounded-2xl bg-slate-900 p-6 text-white">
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
