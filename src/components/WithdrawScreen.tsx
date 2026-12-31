import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Gift,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { CoinIcon } from './RewardArtwork';
import {
  COINS_PER_USD,
  PAYPAL_LOGO_SRC,
  PAYPAL_WITHDRAW_AMOUNTS,
  Perfil,
  Retiro,
  formatPoints,
  formatUsd,
  pointsToUsd,
} from '../types';

interface WithdrawScreenProps {
  profile: Perfil;
  withdrawals: Retiro[];
  submitting: boolean;
  bonusCompletedCount: number;
  currentPhaseNumber: number;
  activePhaseUsd: number;
  onOpenNewUserBonus: () => void;
  onSubmitWithdrawal: (emailPaypal: string, montoUsd: number) => Promise<boolean>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-ES', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function WithdrawScreen({
  profile,
  withdrawals,
  submitting,
  bonusCompletedCount,
  currentPhaseNumber,
  activePhaseUsd,
  onOpenNewUserBonus,
  onSubmitWithdrawal,
}: WithdrawScreenProps) {
  const allPhasesDone = currentPhaseNumber > 3;
  const usdBalance = pointsToUsd(profile.puntos, COINS_PER_USD);
  const [emailPaypal, setEmailPaypal] = useState(profile.email ?? '');
  const [selectedAmount, setSelectedAmount] = useState<number>(PAYPAL_WITHDRAW_AMOUNTS[0]);
  const [error, setError] = useState<string | null>(null);

  const selectedCoins = selectedAmount * COINS_PER_USD;
  const hasEnoughForSelected = profile.puntos >= selectedCoins;
  const minCoins = PAYPAL_WITHDRAW_AMOUNTS[0] * COINS_PER_USD;
  const minProgress = Math.min(100, (profile.puntos / minCoins) * 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (profile.bloqueado) {
      setError('Tu cuenta se encuentra bloqueada y no puede solicitar retiros.');
      return;
    }

    const cleanEmail = emailPaypal.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Ingresa un correo electrónico de PayPal válido.');
      return;
    }

    if (!hasEnoughForSelected) {
      setError(
        `Necesitas ${formatPoints(selectedCoins)} monedas para retirar $${formatUsd(selectedAmount)} USD. Tienes ${formatPoints(profile.puntos)}.`
      );
      return;
    }

    await onSubmitWithdrawal(cleanEmail, selectedAmount);
  };

  return (
    <div className="space-y-6">
      {/* Vibrant PayPal balance hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#003087] via-[#0070BA] to-[#00A8E8] p-5 text-white shadow-lg sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/15 blur-2xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex h-10 items-center rounded-xl bg-white px-3.5 shadow-sm">
              <img
                src={PAYPAL_LOGO_SRC}
                alt="Logotipo oficial de PayPal"
                className="h-6 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="mt-4 flex items-center gap-3">
              <CoinIcon className="h-10 w-10 shrink-0" />
              <div>
                <p className="font-mono text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
                  ${formatUsd(usdBalance)} <span className="text-sm font-semibold text-sky-100">USD</span>
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-sky-100">
                  {formatPoints(profile.puntos)} monedas · {formatPoints(COINS_PER_USD)} monedas = $1.00 USD
                </p>
              </div>
            </div>
          </div>

          <div className="w-full sm:w-64">
            <div className="flex items-center justify-between text-xs font-semibold text-sky-100">
              <span>Progreso al retiro mínimo ($5)</span>
              <span className="font-mono tabular-nums">{Math.round(minProgress)}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-black/25">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  minProgress >= 100 ? 'bg-emerald-300' : 'bg-amber-300'
                }`}
                style={{ width: `${minProgress}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-[11px] tabular-nums text-sky-100/90">
              {formatPoints(Math.min(profile.puntos, minCoins))} / {formatPoints(minCoins)} monedas
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Selectable PayPal cards + Exclusive $1 bonus */}
        <section className="space-y-5 lg:col-span-7">
          {/* Exclusive $1 USD New User Bonus card */}
          <button
            type="button"
            onClick={onOpenNewUserBonus}
            className="flex w-full items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 p-4 text-left transition-all hover:border-amber-400 active:scale-[0.99] dark:border-amber-700/60 dark:from-amber-950/35 dark:via-orange-950/25 dark:to-rose-950/30 sm:p-5"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-sm">
                <Gift className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {allPhasesDone
                    ? 'Alcancía Progresiva ($9.00 USD completados)'
                    : `Alcancía Progresiva · Fase ${currentPhaseNumber}: $${formatUsd(activePhaseUsd)} USD`}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {allPhasesDone
                    ? 'Ya acreditaste las 3 fases a tu saldo.'
                    : bonusCompletedCount === 3
                      ? `Lista para acreditar +${formatPoints(activePhaseUsd * COINS_PER_USD)} pts directo a tu saldo.`
                      : `Completa los 3 requisitos (${bonusCompletedCount}/3) para sumar +${formatPoints(activePhaseUsd * COINS_PER_USD)} pts directo a tu saldo.`}
                </p>
              </div>
            </div>

            <span
              className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 font-mono text-xs font-extrabold tabular-nums ${
                allPhasesDone
                  ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                  : bonusCompletedCount === 3
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              }`}
            >
              {allPhasesDone ? 'Listo' : `${bonusCompletedCount}/3`}
            </span>
          </button>

          {/* Selectable standard PayPal tier cards */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Selecciona tu retiro por PayPal
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {formatPoints(COINS_PER_USD)} monedas = $1 USD
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {PAYPAL_WITHDRAW_AMOUNTS.map((usd) => {
                const coinsNeeded = usd * COINS_PER_USD;
                const isSelected = selectedAmount === usd;
                const unlocked = profile.puntos >= coinsNeeded;

                return (
                  <button
                    key={usd}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(usd);
                      setError(null);
                    }}
                    className={`relative flex min-h-[108px] flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all active:scale-[0.98] ${
                      isSelected
                        ? 'border-[#0070BA] bg-sky-50/70 ring-1 ring-[#0070BA] dark:border-sky-500 dark:bg-sky-950/35 dark:ring-sky-500'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xs font-bold text-[#0070BA] dark:text-sky-400">
                        PayPal
                      </span>
                      {unlocked ? (
                        <Check
                          className={`h-4 w-4 ${
                            isSelected ? 'text-[#0070BA] dark:text-sky-400' : 'text-emerald-500'
                          }`}
                        />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </div>

                    <div className="mt-3">
                      <p className="font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                        ${usd}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                        {formatPoints(coinsNeeded)} monedas
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div>
                <label
                  htmlFor="withdraw-paypal-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Correo electrónico de PayPal
                </label>
                <input
                  id="withdraw-paypal-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={emailPaypal}
                  onChange={(e) => setEmailPaypal(e.target.value)}
                  placeholder="tucuenta@paypal.com"
                  className="mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition-colors focus:border-[#0070BA] focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-900">
                <span className="text-slate-600 dark:text-slate-400">Resumen del retiro</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  ${formatUsd(selectedAmount)} USD · {formatPoints(selectedCoins)} monedas
                </span>
              </div>

              {error && (
                <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || profile.bloqueado}
                className={`flex h-12 w-full items-center justify-center rounded-xl px-4 text-sm font-bold text-white transition-colors disabled:opacity-60 ${
                  hasEnoughForSelected
                    ? 'bg-[#0070BA] hover:bg-[#005EA6]'
                    : 'bg-slate-400 hover:bg-slate-500 dark:bg-slate-700 dark:hover:bg-slate-600'
                }`}
              >
                {submitting
                  ? 'Procesando solicitud...'
                  : hasEnoughForSelected
                    ? `Retirar $${formatUsd(selectedAmount)} USD a PayPal`
                    : `Te faltan ${formatPoints(selectedCoins - profile.puntos)} monedas`}
              </button>

              <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                Las solicitudes quedan en estado Pendiente mientras se procesa el pago. Si una solicitud se rechaza, las monedas se devuelven automáticamente.
              </p>
            </form>
          </div>
        </section>

        {/* Withdrawal history */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] lg:col-span-5">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Tus solicitudes de retiro
          </h2>

          {withdrawals.length === 0 ? (
            <div className="py-12 text-center">
              <Clock className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Aún no has realizado retiros.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {withdrawals.map((w) => (
                <li key={w.id} className="py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {w.email_paypal}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(w.created_at)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        ${formatUsd(Number(w.monto_usd))} USD
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        -{formatPoints(w.puntos)} monedas
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold">
                    {w.estado === 'pagado' && (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-600 dark:text-emerald-400">Pagado</span>
                      </>
                    )}
                    {w.estado === 'pendiente' && (
                      <>
                        <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                        <span className="text-amber-600 dark:text-amber-400">Pendiente</span>
                      </>
                    )}
                    {w.estado === 'rechazado' && (
                      <>
                        <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                        <span className="text-red-600 dark:text-red-400">
                          Rechazado (monedas devueltas)
                        </span>
                      </>
                    )}
                  </div>
                  {w.nota_admin && (
                    <p className="mt-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                      Nota: {w.nota_admin}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
