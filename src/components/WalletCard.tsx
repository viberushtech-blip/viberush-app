import { Clock, Coins, Wallet } from 'lucide-react';
import { MIN_WITHDRAWAL_USD, POINTS_PER_USD, Retiro } from '../types';

interface WalletCardProps {
  points: number;
  withdrawals: Retiro[];
  onWithdraw: () => void;
}

function formatUsd(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatEstado(estado: Retiro['estado']): { label: string; className: string } {
  switch (estado) {
    case 'pagado':
      return { label: 'Pagado', className: 'text-emerald-400' };
    case 'aprobado':
      return { label: 'Aprobado', className: 'text-sky-400' };
    case 'rechazado':
      return { label: 'Rechazado', className: 'text-red-400' };
    default:
      return { label: 'Pendiente', className: 'text-amber-400' };
  }
}

export function WalletCard({ points, withdrawals, onWithdraw }: WalletCardProps) {
  const safePoints = Math.max(0, Math.floor(points));
  const usdBalance = safePoints / POINTS_PER_USD;
  const progress = Math.min(100, (usdBalance / MIN_WITHDRAWAL_USD) * 100);
  const canWithdraw = usdBalance >= MIN_WITHDRAWAL_USD;

  return (
    <div className="mt-6 w-full rounded-2xl border border-white/10 bg-neutral-900 p-4 text-left shadow-lg">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-bold text-white">
          <Wallet className="h-4 w-4 text-rose-500" />
          Billetera
        </span>
        <span className="flex items-center gap-1 text-xs text-neutral-400">
          <Coins className="h-3.5 w-3.5 text-amber-400" />
          {safePoints.toLocaleString('es-ES')} pts
        </span>
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <div>
          <p className="text-3xl font-extrabold tracking-tight text-white">
            ${formatUsd(usdBalance)}
            <span className="ml-1.5 text-sm font-semibold text-neutral-400">USD</span>
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-500">1,000 puntos = $1.00 USD</p>
        </div>
      </div>

      {/* Progreso al mínimo de retiro */}
      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] text-neutral-400">
          <span>Mínimo de retiro</span>
          <span className={canWithdraw ? 'font-semibold text-emerald-400' : 'text-neutral-300'}>
            ${formatUsd(Math.min(usdBalance, MIN_WITHDRAWAL_USD))} / ${formatUsd(MIN_WITHDRAWAL_USD)} USD
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              canWithdraw ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <button
        onClick={onWithdraw}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 py-2.5 text-sm font-semibold text-white transition-colors active:bg-rose-600"
      >
        Retirar por PayPal
      </button>

      {withdrawals.length > 0 && (
        <div className="mt-4 border-t border-white/10 pt-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
            <Clock className="h-3 w-3" />
            Solicitudes recientes
          </p>
          <div className="mt-2 flex flex-col gap-1.5">
            {withdrawals.slice(0, 3).map((r, idx) => {
              const status = formatEstado(r.estado);
              return (
                <div
                  key={r.id ?? `${r.email_paypal}-${idx}`}
                  className="flex items-center justify-between rounded-lg bg-neutral-800/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-semibold text-white">
                      ${formatUsd(Number(r.monto_usd))} USD
                    </p>
                    <p className="truncate text-[11px] text-neutral-400">{r.email_paypal}</p>
                  </div>
                  <span className={`shrink-0 font-semibold ${status.className}`}>{status.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
