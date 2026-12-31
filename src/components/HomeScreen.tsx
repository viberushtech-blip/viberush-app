import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Gift,
  History,
  Wallet,
} from 'lucide-react';
import {
  AppConfig,
  HistorialPunto,
  Perfil,
  Retiro,
  formatPoints,
  formatUsd,
  pointsToUsd,
} from '../types';

interface HomeScreenProps {
  profile: Perfil;
  config: AppConfig;
  history: HistorialPunto[];
  withdrawals: Retiro[];
  completedTodayCount: number;
  onGoEarn: () => void;
  onGoWithdraw: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return '';
  }
}

function withdrawalLabel(estado: Retiro['estado']): { text: string; className: string } {
  switch (estado) {
    case 'pagado':
      return { text: 'Pagado', className: 'text-emerald-600 dark:text-emerald-400' };
    case 'rechazado':
      return { text: 'Rechazado', className: 'text-red-600 dark:text-red-400' };
    default:
      return { text: 'Pendiente', className: 'text-amber-600 dark:text-amber-400' };
  }
}

export function HomeScreen({
  profile,
  config,
  history,
  withdrawals,
  completedTodayCount,
  onGoEarn,
  onGoWithdraw,
}: HomeScreenProps) {
  const usdBalance = pointsToUsd(profile.puntos, config.puntos_por_usd);
  const progress = Math.min(100, (usdBalance / config.minimo_retiro_usd) * 100);
  const pendingCount = withdrawals.filter((w) => w.estado === 'pendiente').length;
  const canWithdraw = usdBalance >= config.minimo_retiro_usd;

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Hola, {profile.nombre || 'Usuario'}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Resumen de tus puntos, actividades y retiros en PayPal.
        </p>
      </div>

      {/* Primary Balance Anchor */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#131720]">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Saldo disponible
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-4xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-white">
                {formatPoints(profile.puntos)}
              </span>
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">pts</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Equivalente a{' '}
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                ${formatUsd(usdBalance)} USD
              </span>
              <span className="mx-2 text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {formatPoints(config.puntos_por_usd)} pts = $1.00 USD
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 sm:shrink-0">
            <button
              type="button"
              onClick={onGoEarn}
              className="flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 sm:flex-none"
            >
              <Gift className="h-4 w-4" />
              Ganar puntos
            </button>
            <button
              type="button"
              onClick={onGoWithdraw}
              className="flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 sm:flex-none"
            >
              <Wallet className="h-4 w-4" />
              Retirar
            </button>
          </div>
        </div>

        {/* Withdrawal goal bar */}
        <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Progreso para retiro mínimo</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                canWithdraw
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              ${formatUsd(Math.min(usdBalance, config.minimo_retiro_usd))} / $
              {formatUsd(config.minimo_retiro_usd)} USD
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-transform duration-300 ${
                canWithdraw ? 'bg-emerald-500' : 'bg-rose-600'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </section>

      {/* Quiet metrics row */}
      <section className="grid grid-cols-3 divide-x divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#131720]">
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Racha</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {profile.racha_dias} d
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tareas hoy</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {completedTodayCount}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pendientes</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {pendingCount}
          </p>
        </div>
      </section>

      {/* Two-column activity & withdrawals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Points history */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <History className="h-4 w-4 text-slate-500" />
              Historial de puntos
            </h2>
            <button
              type="button"
              onClick={onGoEarn}
              className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400"
            >
              Ver tareas
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {history.length === 0 ? (
            <div className="py-10 text-center">
              <CalendarCheck className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Aún no tienes movimientos registrados.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
              {history.slice(0, 8).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.descripcion}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="capitalize">{item.tipo}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{formatDate(item.created_at)}</span>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                      item.puntos >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.puntos >= 0 ? '+' : ''}
                    {formatPoints(item.puntos)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent withdrawals */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ArrowUpRight className="h-4 w-4 text-slate-500" />
              Estado de retiros
            </h2>
            <button
              type="button"
              onClick={onGoWithdraw}
              className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400"
            >
              Nuevo retiro
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {withdrawals.length === 0 ? (
            <div className="py-10 text-center">
              <Wallet className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Todavía no has solicitado retiros por PayPal.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
              {withdrawals.slice(0, 6).map((w) => {
                const st = withdrawalLabel(w.estado);
                return (
                  <li key={w.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {w.email_paypal}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{formatDate(w.created_at)}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className={`font-semibold ${st.className}`}>{st.text}</span>
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        ${formatUsd(Number(w.monto_usd))}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {formatPoints(w.puntos)} pts
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
