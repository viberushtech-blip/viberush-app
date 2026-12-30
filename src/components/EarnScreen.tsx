import { useMemo } from 'react';
import { Coins, ExternalLink, Gift, RefreshCw, Sparkles, UserCheck } from 'lucide-react';
import { POINTS_PER_USD } from '../types';
import { safeHttpsUrl } from '../lib/supabase';

// Puedes definir VITE_OFFERWALL_URL en tu archivo .env.local o reemplazar esta constante por tu enlace HTTPS.
const DEFAULT_OFFERWALL_URL = (import.meta.env.VITE_OFFERWALL_URL ?? '').trim();

interface EarnScreenProps {
  username: string;
  points: number;
  loadingPoints: boolean;
  onRefreshPoints: () => void;
  onConfigureAccount: () => void;
}

function formatUsd(points: number): string {
  return (points / POINTS_PER_USD).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatPoints(points: number): string {
  return Math.max(0, Math.floor(points)).toLocaleString('es-ES');
}

const SAMPLE_CATEGORIES = [
  {
    id: 'apps',
    title: 'Probar apps y juegos',
    detail: 'Completa niveles o regístrate en apps asociadas',
    range: '+250 a 2,500 pts',
  },
  {
    id: 'encuestas',
    title: 'Encuestas rápidas',
    detail: 'Responde encuestas breves de 3 a 8 minutos',
    range: '+150 a 900 pts',
  },
  {
    id: 'ofertas',
    title: 'Ofertas especiales',
    detail: 'Desbloquea bonos de patrocinadores verificados',
    range: '+500 a 5,000 pts',
  },
];

export function EarnScreen({
  username,
  points,
  loadingPoints,
  onRefreshPoints,
  onConfigureAccount,
}: EarnScreenProps) {
  const offerwallSrc = useMemo(() => {
    const validBase = safeHttpsUrl(DEFAULT_OFFERWALL_URL);
    if (!validBase) return null;
    try {
      const url = new URL(validBase);
      if (username) {
        url.searchParams.set('user_id', username);
      }
      return url.toString();
    } catch {
      return null;
    }
  }, [username]);

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto overscroll-contain px-4 pb-20 pt-16 text-white">
      {/* Saldo de puntos desde tabla perfiles */}
      <div className="rounded-2xl border border-white/10 bg-neutral-900 p-4 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-400">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              Saldo de puntos
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-white">
                {formatPoints(points)}
              </span>
              <span className="text-sm font-semibold text-amber-400">pts</span>
            </div>
            <p className="mt-1 text-xs text-neutral-400">
              Equivale a <span className="font-semibold text-white">${formatUsd(points)} USD</span> · 1,000 pts = $1.00
            </p>
          </div>

          <button
            onClick={onRefreshPoints}
            disabled={loadingPoints}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-neutral-800 text-neutral-300 transition-colors active:bg-neutral-700 disabled:opacity-50"
            aria-label="Actualizar puntos"
          >
            <RefreshCw className={`h-4 w-4 ${loadingPoints ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {!username && (
          <button
            onClick={onConfigureAccount}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400 transition-colors active:bg-rose-500/25"
          >
            <UserCheck className="h-4 w-4" />
            Configura tu cuenta para sincronizar tus puntos
          </button>
        )}
      </div>

      {/* Título de sección */}
      <div className="mt-5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold text-white">
          <Gift className="h-5 w-5 text-rose-500" />
          Tareas y Ofertas
        </h2>
        <span className="text-xs text-neutral-500">Offerwall</span>
      </div>

      {/* Contenedor listo para el iframe del Offerwall */}
      {offerwallSrc ? (
        <div className="mt-3 flex-1 overflow-hidden rounded-2xl border border-white/10 bg-neutral-900">
          <iframe
            src={offerwallSrc}
            title="Offerwall de Tareas y Ofertas"
            className="h-full min-h-[420px] w-full border-0 bg-neutral-950"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer-when-downgrade"
            loading="lazy"
          />
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <div className="rounded-2xl border border-dashed border-white/20 bg-neutral-900/80 p-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15">
              <Sparkles className="h-6 w-6 text-rose-400" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-white">Espacio listo para tu Offerwall</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
              Agrega tu enlace HTTPS de Offerwall en{' '}
              <code className="rounded bg-neutral-800 px-1.5 py-0.5 text-[11px] text-neutral-200">
                VITE_OFFERWALL_URL
              </code>{' '}
              para cargar las tareas y ofertas directamente aquí dentro de un iframe seguro.
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-neutral-800 px-3 py-1.5 text-[11px] font-medium text-neutral-300">
              <ExternalLink className="h-3 w-3 text-rose-400" />
              Compatible con enlaces HTTPS (CPX, BitLabs, Lootably, etc.)
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {SAMPLE_CATEGORIES.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-neutral-900 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 truncate text-xs text-neutral-400">{item.detail}</p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-amber-400">{item.range}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
