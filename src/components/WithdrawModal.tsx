import { useState } from 'react';
import { Wallet, X } from 'lucide-react';
import { MIN_WITHDRAWAL_USD, POINTS_PER_USD } from '../types';

interface WithdrawModalProps {
  username: string;
  points: number;
  submitting: boolean;
  onSubmit: (emailPaypal: string, montoUsd: number) => Promise<void>;
  onClose: () => void;
  onConfigureAccount: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function WithdrawModal({
  username,
  points,
  submitting,
  onSubmit,
  onClose,
  onConfigureAccount,
}: WithdrawModalProps) {
  const usdBalance = Math.max(0, Math.floor(points)) / POINTS_PER_USD;
  const defaultAmount = usdBalance >= MIN_WITHDRAWAL_USD ? usdBalance.toFixed(2) : MIN_WITHDRAWAL_USD.toFixed(2);
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState(defaultAmount);
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = Number(amount);
  const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount >= MIN_WITHDRAWAL_USD;
  const pointsCost = isValidAmount ? Math.round(parsedAmount * POINTS_PER_USD) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username) {
      setError('Configura tu nombre de cuenta antes de solicitar un retiro.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Ingresa un correo electrónico de PayPal válido.');
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount < MIN_WITHDRAWAL_USD) {
      setError(`El retiro mínimo es de $${MIN_WITHDRAWAL_USD.toFixed(2)} USD.`);
      return;
    }

    const roundedAmount = Math.round(parsedAmount * 100) / 100;
    if (roundedAmount > usdBalance) {
      setError(`Saldo insuficiente. Tienes $${usdBalance.toFixed(2)} USD disponibles.`);
      return;
    }

    await onSubmit(cleanEmail, roundedAmount);
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-5">
      <div className="animate-fade absolute inset-0 bg-black/75" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative w-full rounded-2xl border border-white/10 bg-neutral-900 p-5 text-white shadow-xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-500/15">
              <Wallet className="h-4 w-4 text-rose-500" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">Retirar por PayPal</h3>
              <p className="text-[11px] text-neutral-400">
                Disponible: ${usdBalance.toFixed(2)} USD
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1">
            <X className="h-5 w-5 text-neutral-400" />
          </button>
        </div>

        {!username && (
          <div className="mt-3 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-300">
            Necesitas un nombre de cuenta para registrar tu retiro.{' '}
            <button
              type="button"
              onClick={() => {
                onClose();
                onConfigureAccount();
              }}
              className="font-bold underline"
            >
              Configurar ahora
            </button>
          </div>
        )}

        <label className="mt-4 block text-xs font-semibold text-neutral-300" htmlFor="paypal-email">
          Correo de PayPal
        </label>
        <input
          id="paypal-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@correo.com"
          className="mt-1.5 w-full rounded-lg border border-white/15 bg-neutral-800 px-3 py-2.5 text-sm text-white outline-none focus:border-rose-500"
        />

        <div className="mt-3 flex items-center justify-between">
          <label className="text-xs font-semibold text-neutral-300" htmlFor="withdraw-amount">
            Monto (USD)
          </label>
          {usdBalance >= MIN_WITHDRAWAL_USD && (
            <button
              type="button"
              onClick={() => setAmount(usdBalance.toFixed(2))}
              className="text-[11px] font-semibold text-rose-400"
            >
              Usar máximo
            </button>
          )}
        </div>
        <input
          id="withdraw-amount"
          type="number"
          step="0.01"
          min={MIN_WITHDRAWAL_USD}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="5.00"
          className="mt-1.5 w-full rounded-lg border border-white/15 bg-neutral-800 px-3 py-2.5 text-sm text-white outline-none focus:border-rose-500"
        />

        <p className="mt-2 text-[11px] text-neutral-400">
          Mínimo $5.00 USD (5,000 pts)
          {isValidAmount ? ` · Equivale a ${pointsCost.toLocaleString('es-ES')} pts` : ''}
        </p>

        {error && <p className="mt-2.5 rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-300">{error}</p>}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 rounded-lg border border-white/15 py-2.5 text-sm font-semibold text-neutral-300 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 rounded-lg bg-rose-500 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? 'Enviando...' : 'Solicitar retiro'}
          </button>
        </div>
      </form>
    </div>
  );
}
