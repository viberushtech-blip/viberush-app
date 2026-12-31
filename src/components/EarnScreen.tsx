import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Play,
  RefreshCw,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { safeHttpsUrl } from '../lib/supabase';
import {
  AD_REWARD_POINTS,
  AppConfig,
  DAILY_AD_LIMIT,
  DAILY_TASKS,
  Perfil,
  REFERRAL_REWARD_POINTS,
  STREAK_REWARDS,
  formatPoints,
  formatUsd,
  pointsToUsd,
} from '../types';

const DEFAULT_OFFERWALL_URL = (import.meta.env.VITE_OFFERWALL_URL ?? '').trim();

interface EarnScreenProps {
  profile: Perfil;
  config: AppConfig;
  completedTaskKeys: string[];
  adsWatchedToday: number;
  busyKey: string | null;
  onClaimStreak: () => Promise<void>;
  onCompleteAd: () => Promise<void>;
  onCompleteTask: (taskKey: string, title: string) => Promise<void>;
  onRedeemReferral: (code: string) => Promise<boolean>;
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

export function EarnScreen({
  profile,
  config,
  completedTaskKeys,
  adsWatchedToday,
  busyKey,
  onClaimStreak,
  onCompleteAd,
  onCompleteTask,
  onRedeemReferral,
  onRefresh,
  onToast,
}: EarnScreenProps) {
  const [referralInput, setReferralInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(5);

  const today = getTodayIso();
  const streakClaimedToday = profile.ultimo_checkin === today;
  const activeDayIndex = streakClaimedToday
    ? ((Math.max(1, profile.racha_dias) - 1) % 7)
    : profile.racha_dias % 7;

  const adsRemaining = Math.max(0, DAILY_AD_LIMIT - adsWatchedToday);
  const usdBalance = pointsToUsd(profile.puntos, config.puntos_por_usd);

  const offerwallSrc = useMemo(() => {
    const validBase = safeHttpsUrl(DEFAULT_OFFERWALL_URL);
    if (!validBase) return null;
    try {
      const url = new URL(validBase);
      url.searchParams.set('user_id', profile.id);
      return url.toString();
    } catch {
      return null;
    }
  }, [profile.id]);

  useEffect(() => {
    if (!adModalOpen) return;
    if (adSecondsLeft <= 0) return;
    const timer = window.setTimeout(() => setAdSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [adModalOpen, adSecondsLeft]);

  const handleOpenAd = () => {
    if (adsRemaining <= 0) {
      onToast('Ya alcanzaste el límite diario de anuncios');
      return;
    }
    setAdSecondsLeft(5);
    setAdModalOpen(true);
  };

  const handleClaimAd = async () => {
    setAdModalOpen(false);
    await onCompleteAd();
  };

  const copyReferral = async () => {
    try {
      await navigator.clipboard.writeText(profile.codigo_referido);
      setCopiedCode(true);
      onToast('Código de invitación copiado');
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onToast('No se pudo copiar el código');
    }
  };

  const shareReferral = () => {
    const text = `Únete a VibeRush con mi código ${profile.codigo_referido} y gana ${REFERRAL_REWARD_POINTS} puntos de bienvenida.`;
    if (navigator.share) {
      navigator.share({ title: 'VibeRush', text }).catch(() => {});
    } else {
      void copyReferral();
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = referralInput.trim().toUpperCase();
    if (!code) return;
    const ok = await onRedeemReferral(code);
    if (ok) setReferralInput('');
  };

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Ganar puntos
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Saldo actual:{' '}
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatPoints(profile.puntos)} pts
            </span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums">${formatUsd(usdBalance)} USD</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          aria-label="Actualizar saldo y tareas"
          className="flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#131720] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-4 w-4" />
          Actualizar
        </button>
      </div>

      {/* Daily Streak */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Flame className="h-5 w-5 text-amber-500" />
              Racha de inicio de sesión
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {profile.racha_dias} {profile.racha_dias === 1 ? 'día seguido' : 'días seguidos'}
            </p>
          </div>
          <button
            type="button"
            disabled={streakClaimedToday || busyKey === 'racha'}
            onClick={() => void onClaimStreak()}
            className={`flex h-11 items-center justify-center whitespace-nowrap rounded-xl px-5 text-xs font-semibold transition-colors ${
              streakClaimedToday
                ? 'cursor-default bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                : 'bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60'
            }`}
          >
            {streakClaimedToday
              ? 'Reclamada hoy'
              : busyKey === 'racha'
                ? 'Reclamando...'
                : `Reclamar +${STREAK_REWARDS[activeDayIndex]} pts`}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
          {STREAK_REWARDS.map((pts, idx) => {
            const isPast = streakClaimedToday ? idx <= activeDayIndex : idx < activeDayIndex;
            const isToday = idx === activeDayIndex;
            return (
              <div
                key={idx}
                className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-center ${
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
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Rewarded Ads */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Anuncios recompensados
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Mira un anuncio breve de 5 segundos y suma{' '}
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  +{AD_REWARD_POINTS} pts
                </span>{' '}
                por vista.
              </p>
            </div>
            <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
              {adsWatchedToday}/{DAILY_AD_LIMIT}
            </span>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-rose-600 transition-transform duration-300"
              style={{ width: `${Math.min(100, (adsWatchedToday / DAILY_AD_LIMIT) * 100)}%` }}
            />
          </div>

          <button
            type="button"
            disabled={adsRemaining <= 0 || busyKey === 'anuncio'}
            onClick={handleOpenAd}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Play className="h-4 w-4" />
            {adsRemaining > 0
              ? `Ver anuncio (+${AD_REWARD_POINTS} pts)`
              : 'Límite diario completado'}
          </button>
        </section>

        {/* Referrals */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Users className="h-5 w-5 text-slate-500" />
            Sistema de referidos
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Comparte tu código y ambos reciben{' '}
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              +{REFERRAL_REWARD_POINTS} pts
            </span>
            .
          </p>

          <div className="mt-4 flex items-center gap-2">
            <div className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm font-semibold tracking-wider text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
              {profile.codigo_referido}
            </div>
            <button
              type="button"
              onClick={() => void copyReferral()}
              aria-label="Copiar código"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copiedCode ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={shareReferral}
              aria-label="Compartir código"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>

          {!profile.referido_por ? (
            <form onSubmit={handleRedeem} className="mt-3 flex gap-2">
              <input
                type="text"
                value={referralInput}
                onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                placeholder="Ingresar código de amigo"
                className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs uppercase text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!referralInput.trim() || busyKey === 'referido'}
                className="h-11 whitespace-nowrap rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Canjear
              </button>
            </form>
          ) : (
            <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">
              Código canjeado: <span className="font-mono font-semibold">{profile.referido_por}</span>
            </p>
          )}
        </section>
      </div>

      {/* Daily Tasks */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Tareas diarias</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Completa cada actividad una vez al día para acumular puntos.
        </p>

        <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {DAILY_TASKS.map((task) => {
            const done = completedTaskKeys.includes(task.key);
            const isBusy = busyKey === task.key;
            return (
              <li
                key={task.key}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {task.description}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                      +{task.points} pts
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={done || isBusy}
                  onClick={() => void onCompleteTask(task.key, task.title)}
                  className={`flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
                    done
                      ? 'cursor-default bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60'
                  }`}
                >
                  {done ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Completada
                    </>
                  ) : isBusy ? (
                    'Guardando...'
                  ) : (
                    'Completar'
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Optional Offerwall iframe slot */}
      {offerwallSrc && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131720]">
          <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Muro de ofertas externo
            </h2>
          </div>
          <iframe
            src={offerwallSrc}
            title="Offerwall de VibeRush"
            className="h-[460px] w-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer-when-downgrade"
            loading="lazy"
          />
        </section>
      )}

      {/* Rewarded ad modal */}
      {adModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-slide-up w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl dark:bg-[#131720]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Anuncio patrocinado
              </span>
              <button
                type="button"
                onClick={() => setAdModalOpen(false)}
                aria-label="Cerrar anuncio"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex h-44 flex-col items-center justify-center rounded-xl bg-slate-900 p-6 text-white">
              <p className="text-lg font-extrabold tracking-tight">
                Vibe<span className="text-rose-500">Rush</span> Rewards
              </p>
              <p className="mt-2 text-xs text-slate-300">
                {adSecondsLeft > 0
                  ? `Mantén abierta esta ventana (${adSecondsLeft}s)`
                  : 'Recompensa lista para acreditar'}
              </p>
              <p className="mt-4 font-mono text-2xl font-semibold tabular-nums text-amber-400">
                +{AD_REWARD_POINTS} pts
              </p>
            </div>

            <button
              type="button"
              disabled={adSecondsLeft > 0}
              onClick={() => void handleClaimAd()}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-rose-600 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-400"
            >
              {adSecondsLeft > 0
                ? `Espera ${adSecondsLeft} segundos...`
                : `Reclamar +${AD_REWARD_POINTS} puntos`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
