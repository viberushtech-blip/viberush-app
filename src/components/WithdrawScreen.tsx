import { useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  Gift,
  ShieldCheck,
} from 'lucide-react';
import { CoinIcon, HeroGoldCoinSvg } from './RewardArtwork';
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

function formatCompactCoins(points: number): string {
  if (points >= 1_000_000) return `${(points / 1_000_000).toFixed(points % 1_000_000 === 0 ? 0 : 1)}M`;
  if (points >= 1_000) return `${(points / 1_000).toFixed(points % 1_000 === 0 ? 0 : 1)}K`;
  return formatPoints(points);
}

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

  const scrollToHistory = () => {
    document.getElementById('historial-retiros')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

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
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Main Screenshot 3 visual clone container: dark header + overlapping white rounded sheet */}
      <div className="overflow-hidden rounded-[28px] bg-[#1B1F29] shadow-xl">
        {/* Dark Charcoal Hero Header */}
        <header className="relative px-5 pb-10 pt-4 text-white sm:px-8 sm:pb-12 sm:pt-5">
          {/* Top row: Title left & history icon right */}
          <div className="flex items-center justify-between">
            <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
              Retirar
            </h1>
            <button
              type="button"
              onClick={scrollToHistory}
              aria-label="Ver historial de retiros"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15"
            >
              <FileText className="h-4 w-4" />
            </button>
          </div>

          {/* Large Compact Balance + Big Overlapping Golden Coin */}
          <div className="mt-5 flex items-center justify-between gap-4 sm:mt-6">
            <div>
              <button
                type="button"
                onClick={scrollToHistory}
                className="group flex items-center gap-1.5 text-left"
              >
                <span className="font-mono text-4xl font-black tracking-tight tabular-nums text-white sm:text-5xl">
                  {formatCompactCoins(profile.puntos)}
                </span>
                <ChevronRight className="h-6 w-6 text-slate-400 transition-transform group-hover:translate-x-0.5" />
              </button>
              <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-300">
                ≈ ${formatUsd(usdBalance)} USD · {formatPoints(profile.puntos)} monedas
              </p>
            </div>

            {/* Large glossy golden coin overlapping the curve */}
            <div className="relative z-20 -mb-12 shrink-0 sm:-mb-14">
              <HeroGoldCoinSvg className="h-24 w-24 sm:h-28 sm:w-28" />
            </div>
          </div>
        </header>

        {/* Clean White Rounded Sheet overlapping the dark header */}
        <div className="relative z-10 -mt-3 rounded-t-[28px] bg-white px-5 pb-6 pt-6 dark:bg-[#131720] sm:px-8 sm:pb-8 sm:pt-8">
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
            {/* Left column: Amount Grid + Method */}
            <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-12">
              {/* Select Amount Grid */}
              <section>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                  Selecciona el monto
                  <Banknote className="h-5 w-5 text-emerald-500" />
                </h2>

                <div className="mt-3.5 grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3">
                  {PAYPAL_WITHDRAW_AMOUNTS.map((usd) => {
                    const coinsNeeded = usd * COINS_PER_USD;
                    const isSelected = selectedAmount === usd;
                    return (
                      <button
                        key={usd}
                        type="button"
                        onClick={() => {
                          setSelectedAmount(usd);
                          setError(null);
                        }}
                        className={`flex min-h-[82px] flex-col items-center justify-center rounded-2xl border-[1.5px] px-2 py-3 text-center transition-all active:scale-[0.97] ${
                          isSelected
                            ? 'border-[#FF2E63] bg-[#FFF0F4] shadow-sm shadow-rose-500/10 dark:border-rose-500 dark:bg-rose-950/35'
                            : 'border-slate-100 bg-[#F7F8FA] hover:border-slate-200 dark:border-slate-800 dark:bg-slate-900/70'
                        }`}
                      >
                        <span
                          className={`font-mono text-lg font-extrabold leading-none tabular-nums sm:text-xl ${
                            isSelected
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          $ {usd}
                        </span>
                        <span className="mt-2 flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums text-amber-600 dark:text-amber-400">
                          <CoinIcon className="h-3.5 w-3.5 shrink-0" />
                          {formatCompactCoins(coinsNeeded)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Withdrawal Method: PayPal + Piggy Bank shortcut */}
              <section>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                  Método de retiro
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-blue-50 text-[#0070BA] dark:bg-blue-950/50 dark:text-sky-400">
                    <CreditCard className="h-3.5 w-3.5" />
                  </span>
                </h2>

                <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-[150px_1fr]">
                  {/* Selected PayPal card mirroring Screenshot 3 */}
                  <div className="flex h-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-[#FF2E63] bg-[#FFF0F4] px-4 shadow-sm shadow-rose-500/10 dark:border-rose-500 dark:bg-rose-950/35">
                    <img
                      src={PAYPAL_LOGO_SRC}
                      alt="Logotipo oficial de PayPal"
                      className="h-6 w-auto object-contain"
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      PayPal
                    </span>
                  </div>

                  {/* PayPal email input right beside it on desktop / below on mobile */}
                  <div className="flex flex-col justify-center">
                    <label
                      htmlFor="withdraw-paypal-email"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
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
                      className="mt-1.5 h-12 w-full rounded-2xl border border-slate-200 bg-[#F7F8FA] px-4 text-sm text-slate-900 outline-none transition-colors focus:border-[#FF2E63] focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </section>

              {/* Summary strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7F8FA] px-4 py-3 text-xs dark:bg-slate-900">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  {formatPoints(COINS_PER_USD)} monedas = $1.00 USD
                </span>
                <span className="font-mono font-extrabold tabular-nums text-slate-900 dark:text-white">
                  ${formatUsd(selectedAmount)} USD · {formatPoints(selectedCoins)} monedas
                </span>
              </div>

              {error && (
                <p className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </p>
              )}

              {/* Wide Glossy Coral-Pink Withdraw Button matching Screenshot 3 */}
              <button
                type="submit"
                disabled={submitting || profile.bloqueado}
                className="flex h-[52px] w-full items-center justify-center rounded-full bg-gradient-to-r from-[#FF4B77] to-[#FF225B] px-6 text-base font-extrabold text-white shadow-lg shadow-rose-500/30 transition-transform hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                {submitting
                  ? 'Procesando solicitud...'
                  : hasEnoughForSelected
                    ? `Retirar $${formatUsd(selectedAmount)} USD`
                    : 'Retirar'}
              </button>

              {!hasEnoughForSelected && (
                <p className="text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                  Te faltan{' '}
                  <span className="font-mono font-bold text-[#E11D48] dark:text-rose-400">
                    {formatPoints(selectedCoins - profile.puntos)}
                  </span>{' '}
                  monedas para retirar ${formatUsd(selectedAmount)} USD.
                </p>
              )}

              <p className="flex items-center justify-center gap-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                Si una solicitud se rechaza, las monedas se devuelven automáticamente a tu saldo.
              </p>
            </form>
          </div>
        </div>
      </div>

      {/* Progressive Piggy Bank Promo Card */}
      <button
        type="button"
        onClick={onOpenNewUserBonus}
        className="flex w-full items-center justify-between gap-4 rounded-3xl border border-rose-200/80 bg-gradient-to-r from-[#FFF0F4] via-[#F7F3FF] to-[#EEF4FF] p-4 text-left shadow-sm transition-transform hover:brightness-[0.99] active:scale-[0.99] dark:border-rose-900/40 dark:from-rose-950/30 dark:via-indigo-950/30 dark:to-slate-900 sm:p-5"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF4B77] to-[#6366F1] text-white shadow-sm">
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
                ? 'Ya acreditaste las 3 fases directo a tu saldo.'
                : bonusCompletedCount === 3
                  ? `Lista para acreditar +${formatPoints(activePhaseUsd * COINS_PER_USD)} pts directo a tu saldo.`
                  : `Completa los 3 requisitos (${bonusCompletedCount}/3) para sumar +${formatPoints(activePhaseUsd * COINS_PER_USD)} pts a tu saldo.`}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 font-mono text-xs font-extrabold tabular-nums ${
            allPhasesDone
              ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
              : bonusCompletedCount === 3
                ? 'bg-emerald-600 text-white'
                : 'bg-gradient-to-r from-[#FF4B77] to-[#FF225B] text-white'
          }`}
        >
          {allPhasesDone ? 'Listo' : `${bonusCompletedCount}/3`}
        </span>
      </button>

      {/* Withdrawal History */}
      <section
        id="historial-retiros"
        className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131720] sm:p-6"
      >
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
          Tus solicitudes de retiro
        </h2>

        {withdrawals.length === 0 ? (
          <div className="py-10 text-center">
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
  );
}
