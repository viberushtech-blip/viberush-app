import { Crown, Medal, RefreshCw, Trophy } from 'lucide-react';
import { CoinIcon } from './RewardArtwork';
import { Perfil, RankingEntry, formatPoints } from '../types';

interface LeaderboardSectionProps {
  entries: RankingEntry[];
  profile: Perfil;
  loading: boolean;
  onRefresh: () => void;
}

function maskNameFallback(name: string): string {
  const clean = (name || '').trim();
  if (!clean) return 'Jugador***';
  if (clean.includes('***')) return clean;
  const parts = clean.split(/\s+/);
  if (parts.length > 1) {
    return `${parts[0]} ${parts[1].charAt(0)}***`;
  }
  return clean.length > 3 ? `${clean.slice(0, 3)}***` : 'Jugador***';
}

function getInitials(masked: string): string {
  const clean = masked.replace(/\*/g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (clean.slice(0, 2) || 'VR').toUpperCase();
}

export function LeaderboardSection({
  entries,
  profile,
  loading,
  onRefresh,
}: LeaderboardSectionProps) {
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3, 25);

  const myEntry = entries.find((e) => e.es_usuario_actual || e.user_id === profile.id) ?? null;
  const myPosition = myEntry?.posicion ?? null;
  const myPoints = myEntry?.puntos ?? profile.puntos;

  // Visual podium order: #2 (left), #1 (center, tallest), #3 (right)
  const podiumOrder: { slot: 2 | 1 | 3; entry: RankingEntry | undefined }[] = [
    { slot: 2, entry: top3[1] },
    { slot: 1, entry: top3[0] },
    { slot: 3, entry: top3[2] },
  ];

  return (
    <section
      id="ranking-en-vivo"
      className="scroll-mt-24 overflow-hidden rounded-3xl border border-amber-200/80 bg-white shadow-sm dark:border-amber-900/40 dark:bg-[#131720]"
    >
      {/* Vibrant Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#2E1065] via-[#4F46E5] to-[#E11D48] px-5 py-4 text-white sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 backdrop-blur-sm">
            <Trophy className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-extrabold tracking-tight sm:text-lg">
              🏆 Ranking de Ganadores en Vivo
            </h2>
            <p className="text-xs text-indigo-100/90">
              Actualizado en tiempo real con el total de monedas ganadas.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualizar ranking"
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/25 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Podium Top 3 */}
      {entries.length === 0 ? (
        <div className="p-8 text-center">
          <Trophy className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            {loading ? 'Cargando ranking en vivo...' : 'El ranking se activará al ejecutar supabase/schema.sql'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Asegúrate de tener creada la función RPC <code className="font-mono">obtener_ranking_usuarios()</code>.
          </p>
        </div>
      ) : (
        <>
          <div className="bg-gradient-to-b from-indigo-50/70 via-white to-white px-3 pb-4 pt-6 dark:from-indigo-950/25 dark:via-[#131720] dark:to-[#131720] sm:px-6">
            <div className="mx-auto grid max-w-md grid-cols-3 items-end gap-2 sm:gap-3">
              {podiumOrder.map(({ slot, entry }) => {
                if (!entry) {
                  return <div key={slot} className="h-28" aria-hidden="true" />;
                }
                const isFirst = slot === 1;
                const isSecond = slot === 2;
                const displayName = maskNameFallback(entry.nombre_publico);
                const isMe = entry.es_usuario_actual || entry.user_id === profile.id;

                return (
                  <div key={entry.user_id} className="flex flex-col items-center text-center">
                    {isFirst && (
                      <Crown
                        className="mb-1 h-5 w-5 fill-amber-400 text-amber-500"
                        aria-hidden="true"
                      />
                    )}
                    <div
                      className={`relative flex items-center justify-center rounded-full font-extrabold text-white shadow-md ${
                        isFirst
                          ? 'h-14 w-14 bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 text-base ring-4 ring-amber-200 dark:ring-amber-900/60'
                          : isSecond
                            ? 'h-12 w-12 bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 text-sm ring-2 ring-slate-200 dark:ring-slate-700'
                            : 'h-12 w-12 bg-gradient-to-br from-orange-300 via-amber-600 to-amber-800 text-sm ring-2 ring-orange-200 dark:ring-amber-900/60'
                      }`}
                    >
                      {getInitials(displayName)}
                      <span
                        className={`absolute -bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-extrabold text-white ring-2 ring-white dark:ring-[#131720] ${
                          isFirst ? 'bg-amber-500' : isSecond ? 'bg-slate-500' : 'bg-amber-700'
                        }`}
                      >
                        {slot}
                      </span>
                    </div>

                    <p
                      className={`mt-2.5 max-w-full truncate text-xs font-extrabold ${
                        isMe
                          ? 'text-[#E11D48] dark:text-rose-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {isMe ? 'Tú' : displayName}
                    </p>

                    <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums text-amber-600 dark:text-amber-400">
                      <CoinIcon className="h-3.5 w-3.5" />
                      {formatPoints(entry.puntos)}
                    </div>

                    <div
                      className={`mt-2 flex w-full items-center justify-center rounded-t-2xl font-mono text-xs font-extrabold text-white ${
                        isFirst
                          ? 'h-16 bg-gradient-to-b from-amber-400 to-orange-500'
                          : isSecond
                            ? 'h-12 bg-gradient-to-b from-slate-400 to-slate-500'
                            : 'h-9 bg-gradient-to-b from-amber-600 to-amber-700'
                      }`}
                    >
                      <Medal className="mr-1 h-3.5 w-3.5" />#{slot}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Remaining players list */}
          {rest.length > 0 && (
            <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto px-4 pb-2 dark:divide-slate-800 sm:px-6">
              {rest.map((entry) => {
                const isMe = entry.es_usuario_actual || entry.user_id === profile.id;
                const displayName = maskNameFallback(entry.nombre_publico);

                return (
                  <li
                    key={entry.user_id}
                    className={`flex items-center justify-between gap-3 py-3 ${
                      isMe
                        ? '-mx-2 rounded-xl bg-rose-50/90 px-2 dark:bg-rose-950/35'
                        : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`w-7 shrink-0 text-center font-mono text-xs font-extrabold tabular-nums ${
                          isMe
                            ? 'text-[#E11D48] dark:text-rose-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        #{entry.posicion}
                      </span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {getInitials(displayName)}
                      </span>
                      <span
                        className={`truncate text-xs font-bold sm:text-sm ${
                          isMe
                            ? 'text-[#E11D48] dark:text-rose-300'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {displayName}
                        {isMe ? ' (Tú)' : ''}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 font-mono text-xs font-extrabold tabular-nums text-slate-900 dark:text-amber-300">
                      <CoinIcon className="h-4 w-4" />
                      {formatPoints(entry.puntos)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {/* Highlighted Pinned Current User Position Bar */}
      <div className="flex items-center justify-between gap-3 border-t border-rose-200/70 bg-gradient-to-r from-rose-50 via-amber-50/80 to-rose-50 px-5 py-3.5 dark:border-rose-900/50 dark:from-rose-950/40 dark:via-[#1B1726] dark:to-rose-950/40">
        <div className="flex min-w-0 items-center gap-2.5">
          <Trophy className="h-4 w-4 shrink-0 text-[#E11D48] dark:text-rose-400" />
          <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white sm:text-sm">
            Tu posición actual:{' '}
            <span className="font-mono text-[#E11D48] dark:text-rose-400">
              {myPosition ? `#${myPosition}` : '#—'}
            </span>
            <span className="mx-1.5 text-slate-400">—</span>
            <span className="font-mono tabular-nums text-amber-700 dark:text-amber-300">
              {formatPoints(myPoints)} pts
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
