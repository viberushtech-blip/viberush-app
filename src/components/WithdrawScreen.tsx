import { useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import {
  AppConfig,
  PAYPAL_LOGO_SRC,
  Perfil,
  Retiro,
  formatPoints,
  formatUsd,
  pointsToUsd,
} from '../types';

interface WithdrawScreenProps {
  profile: Perfil;
  config: AppConfig;
  withdrawals: Retiro[];
  submitting: boolean;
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
  config,
  withdrawals,
  submitting,
  onSubmitWithdrawal,
}: WithdrawScreenProps) {
  const usdBalance = pointsToUsd(profile.puntos, config.puntos_por_usd);
  const [emailPaypal, setEmailPaypal] = useState(profile.email ?? '');
  const [amountInput, setAmountInput] = useState(
    usdBalance >= config.minimo_retiro_usd
      ? config.minimo_retiro_usd.toFixed(2)
      : config.minimo_retiro_usd.toFixed(2)
  );
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = Number(amountInput);
  const pointsRequired =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? Math.ceil(parsedAmount * config.puntos_por_usd)
      : 0;
  const minPointsRequired = Math.ceil(config.minimo_retiro_usd * config.puntos_por_usd);
  const canMeetMin = usdBalance >= config.minimo_retiro_usd;
  const progress = Math.min(100, (usdBalance / config.minimo_retiro_usd) * 100);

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

    if (!Number.isFinite(parsedAmount) || parsedAmount < config.minimo_retiro_usd) {
      setError(`El retiro mínimo actual es de $${formatUsd(config.minimo_retiro_usd)} USD.`);
      return;
    }

    const roundedAmount = Math.round(parsedAmount * 100) / 100;
    const needed = Math.ceil(roundedAmount * config.puntos_por_usd);
    if (needed > profile.puntos) {
      setError(`Saldo insuficiente. Tienes $${formatUsd(usdBalance)} USD disponibles.`);
      return;
    }

    const ok = await onSubmitWithdrawal(cleanEmail, roundedAmount);
    if (ok) {
      setAmountInput(config.minimo_retiro_usd.toFixed(2));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Retirar fondos
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Canjea tus puntos por dinero real enviado directamente a tu cuenta de PayPal.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Featured PayPal withdrawal card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#131720] lg:col-span-7">
          {/* Branded PayPal header block */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
            <div className="inline-flex h-12 items-center rounded-xl bg-white px-4 shadow-sm ring-1 ring-slate-200">
              <img
                src={PAYPAL_LOGO_SRC}
                alt="Logotipo oficial de PayPal"
                className="h-8 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500 dark:text-slate-400">Disponible para retirar</p>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                ${formatUsd(usdBalance)} <span className="text-xs font-medium text-slate-400">USD</span>
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {formatPoints(profile.puntos)} pts
              </p>
            </div>
          </div>

          {/* Min threshold bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Mínimo: ${formatUsd(config.minimo_retiro_usd)} USD ({formatPoints(minPointsRequired)} pts)</span>
              <span className="font-mono tabular-nums">{Math.round(progress)}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-transform duration-300 ${
                  canMeetMin ? 'bg-[#0070BA]' : 'bg-rose-600'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="withdraw-usd-amount"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Monto a retirar (USD)
                </label>
                {canMeetMin && (
                  <button
                    type="button"
                    onClick={() => setAmountInput((Math.floor(usdBalance * 100) / 100).toFixed(2))}
                    className="text-xs font-semibold text-[#0070BA] hover:underline dark:text-sky-400"
                  >
                    Retirar máximo
                  </button>
                )}
              </div>
              <input
                id="withdraw-usd-amount"
                type="number"
                step="0.01"
                min={config.minimo_retiro_usd}
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-base font-semibold tabular-nums text-slate-900 outline-none transition-colors focus:border-[#0070BA] focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {[config.minimo_retiro_usd, 10, 25].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(preset.toFixed(2))}
                    className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs font-semibold tabular-nums text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    ${preset.toFixed(2)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Se descontarán{' '}
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatPoints(pointsRequired)} pts
                </span>{' '}
                (tasa: {formatPoints(config.puntos_por_usd)} pts = $1.00 USD).
              </p>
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
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#0070BA] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#005EA6] disabled:opacity-60"
            >
              {submitting ? 'Procesando solicitud...' : 'Confirmar retiro por PayPal'}
            </button>

            <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              El saldo se reserva en estado Pendiente. Si una solicitud se rechaza, los puntos se devuelven automáticamente.
            </p>
          </form>
        </section>

        {/* Withdrawal history */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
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
                        -{formatPoints(w.puntos)} pts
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
                          Rechazado (puntos devueltos)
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
