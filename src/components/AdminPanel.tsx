import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ListChecks,
  Lock,
  MessageSquare,
  PlaySquare,
  RefreshCw,
  Search,
  Settings,
  Unlock,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AdminShortsTab } from './AdminShortsTab';
import { AdminTasksTab } from './AdminTasksTab';
import { supabase } from '../lib/supabase';
import {
  AppConfig,
  DEFAULT_BITLABS_TOKEN,
  DEFAULT_TIMEWALL_OID,
  Perfil,
  Retiro,
  RetiroEstado,
  ShortDestacado,
  Tarea,
  TicketSoporte,
  formatPoints,
  formatUsd,
  pointsToUsd,
} from '../types';

type AdminTab = 'retiros' | 'shorts' | 'tareas' | 'usuarios' | 'config' | 'soporte';

interface AdminPanelProps {
  config: AppConfig;
  onConfigUpdated: (next: AppConfig) => void;
  onBack: () => void;
  onToast: (msg: string) => void;
  onAdminDataChanged: () => void;
}

export function AdminPanel({
  config,
  onConfigUpdated,
  onBack,
  onToast,
  onAdminDataChanged,
}: AdminPanelProps) {
  const [section, setSection] = useState<AdminTab>('retiros');
  const [loading, setLoading] = useState(false);

  // Data
  const [retiros, setRetiros] = useState<Retiro[]>([]);
  const [usuarios, setUsuarios] = useState<Perfil[]>([]);
  const [tickets, setTickets] = useState<TicketSoporte[]>([]);
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [shorts, setShorts] = useState<ShortDestacado[]>([]);

  // Filters / drafts
  const [retiroFilter, setRetiroFilter] = useState<'todos' | RetiroEstado>('pendiente');
  const [userSearch, setUserSearch] = useState('');
  const [noteByRetiro, setNoteByRetiro] = useState<Record<string, string>>({});
  const [balanceDrafts, setBalanceDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Config drafts
  const [minUsdInput, setMinUsdInput] = useState(String(config.minimo_retiro_usd));
  const [rateInput, setRateInput] = useState(String(config.puntos_por_usd));
  const [adLimitInput, setAdLimitInput] = useState(String(config.limite_anuncios_diario));
  const [timewallOidInput, setTimewallOidInput] = useState(
    config.timewall_oid ?? DEFAULT_TIMEWALL_OID
  );
  const [bitlabsTokenInput, setBitlabsTokenInput] = useState(
    config.bitlabs_token ?? DEFAULT_BITLABS_TOKEN
  );
  const [mostrarBitlabs, setMostrarBitlabs] = useState(Boolean(config.mostrar_bitlabs));
  const [mostrarTimewall, setMostrarTimewall] = useState(Boolean(config.mostrar_timewall));
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    setMinUsdInput(String(config.minimo_retiro_usd));
    setRateInput(String(config.puntos_por_usd));
    setAdLimitInput(String(config.limite_anuncios_diario));
    setTimewallOidInput(config.timewall_oid ?? DEFAULT_TIMEWALL_OID);
    setBitlabsTokenInput(config.bitlabs_token ?? DEFAULT_BITLABS_TOKEN);
    setMostrarBitlabs(Boolean(config.mostrar_bitlabs));
    setMostrarTimewall(Boolean(config.mostrar_timewall));
  }, [config]);

  const loadAll = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [rRes, uRes, tRes, tasksRes, shortsRes] = await Promise.all([
        supabase.from('retiros').select('*').order('created_at', { ascending: false }),
        supabase.from('perfiles').select('*').order('created_at', { ascending: false }),
        supabase.from('tickets_soporte').select('*').order('created_at', { ascending: false }),
        supabase.from('tareas').select('*').order('orden', { ascending: true }),
        supabase.from('shorts_destacados').select('*').order('orden', { ascending: true }),
      ]);

      if (!rRes.error && Array.isArray(rRes.data)) setRetiros(rRes.data as Retiro[]);
      if (!uRes.error && Array.isArray(uRes.data)) setUsuarios(uRes.data as Perfil[]);
      if (!tRes.error && Array.isArray(tRes.data)) setTickets(tRes.data as TicketSoporte[]);
      if (!tasksRes.error && Array.isArray(tasksRes.data)) setTareas(tasksRes.data as Tarea[]);
      if (!shortsRes.error && Array.isArray(shortsRes.data)) {
        setShorts(shortsRes.data as ShortDestacado[]);
      }
    } catch {
      onToast('No se pudieron cargar los datos de administración');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredRetiros = useMemo(() => {
    if (retiroFilter === 'todos') return retiros;
    return retiros.filter((r) => r.estado === retiroFilter);
  }, [retiros, retiroFilter]);

  const filteredUsuarios = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return usuarios;
    return usuarios.filter(
      (u) =>
        u.nombre.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        (u.telefono ?? '').toLowerCase().includes(q)
    );
  }, [usuarios, userSearch]);

  const pendingRetirosCount = retiros.filter((r) => r.estado === 'pendiente').length;
  const openTicketsCount = tickets.filter((t) => t.estado === 'abierto').length;

  const handleProcessRetiro = async (retiro: Retiro, estado: 'pagado' | 'rechazado') => {
    if (!supabase) return;
    const key = String(retiro.id);
    setBusyId(`retiro-${key}`);
    try {
      const { error } = await supabase.rpc('procesar_retiro', {
        p_retiro_id: retiro.id,
        p_estado: estado,
        p_nota: noteByRetiro[key] ?? null,
      });
      if (error) {
        onToast(error.message);
        return;
      }
      onToast(
        estado === 'pagado'
          ? 'Retiro marcado como pagado'
          : 'Retiro rechazado y puntos devueltos al usuario'
      );
      await loadAll();
      onAdminDataChanged();
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveBalance = async (user: Perfil) => {
    if (!supabase) return;
    const raw = balanceDrafts[user.id];
    const parsed = Math.floor(Number(raw));
    if (!Number.isFinite(parsed) || parsed < 0) {
      onToast('Ingresa un saldo entero válido (>= 0)');
      return;
    }
    setBusyId(`bal-${user.id}`);
    try {
      const { error } = await supabase.rpc('admin_ajustar_saldo', {
        p_user_id: user.id,
        p_nuevo_saldo: parsed,
        p_motivo: 'Ajuste manual por administrador',
      });
      if (error) {
        onToast(error.message);
        return;
      }
      setBalanceDrafts((prev) => {
        const next = { ...prev };
        delete next[user.id];
        return next;
      });
      onToast('Saldo actualizado');
      await loadAll();
      onAdminDataChanged();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBlock = async (user: Perfil) => {
    if (!supabase) return;
    setBusyId(`blk-${user.id}`);
    try {
      const { error } = await supabase
        .from('perfiles')
        .update({ bloqueado: !user.bloqueado })
        .eq('id', user.id);
      if (error) {
        onToast(error.message);
        return;
      }
      onToast(!user.bloqueado ? 'Cuenta bloqueada' : 'Cuenta desbloqueada');
      await loadAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const minUsd = Number(minUsdInput);
    const rate = Math.floor(Number(rateInput));
    const adLimit = Math.floor(Number(adLimitInput));
    const cleanOid = timewallOidInput.trim();
    const cleanBitlabsToken = bitlabsTokenInput.trim();
    if (!Number.isFinite(minUsd) || minUsd < 0.5) {
      onToast('El mínimo de retiro debe ser al menos $0.50 USD');
      return;
    }
    if (!Number.isFinite(rate) || rate < 10) {
      onToast('La tasa debe ser al menos 10 puntos por USD');
      return;
    }
    if (!Number.isFinite(adLimit) || adLimit < 1) {
      onToast('El límite diario de anuncios debe ser al menos 1');
      return;
    }
    if (cleanOid && !/^[a-zA-Z0-9_-]{6,64}$/.test(cleanOid)) {
      onToast('El TimeWall Placement ID solo puede contener letras, números, guiones o guión bajo');
      return;
    }
    if (cleanBitlabsToken && !/^[a-zA-Z0-9-]{8,64}$/.test(cleanBitlabsToken)) {
      onToast('El BitLabs App Token solo puede contener letras, números y guiones');
      return;
    }
    setSavingConfig(true);
    try {
      const { data, error } = await supabase
        .from('configuracion')
        .update({
          minimo_retiro_usd: Math.round(minUsd * 100) / 100,
          puntos_por_usd: rate,
          limite_anuncios_diario: adLimit,
          timewall_oid: cleanOid || null,
          bitlabs_token: cleanBitlabsToken || null,
          mostrar_bitlabs: mostrarBitlabs,
          mostrar_timewall: mostrarTimewall,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1)
        .select('*')
        .single();
      if (error || !data) {
        onToast(
          error?.message ??
            'No se pudo guardar la configuración. Ejecuta supabase/schema.sql para agregar las columnas nuevas.'
        );
        return;
      }
      onConfigUpdated({
        id: 1,
        minimo_retiro_usd: Number(data.minimo_retiro_usd),
        puntos_por_usd: Number(data.puntos_por_usd),
        limite_anuncios_diario: Number(data.limite_anuncios_diario ?? adLimit),
        youtube_api_key: data.youtube_api_key ?? config.youtube_api_key ?? null,
        timewall_oid: data.timewall_oid ?? null,
        bitlabs_token: data.bitlabs_token ?? null,
        mostrar_bitlabs: Boolean(data.mostrar_bitlabs),
        mostrar_timewall: Boolean(data.mostrar_timewall),
      });
      onToast('Configuración guardada');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleWall = async (field: 'mostrar_bitlabs' | 'mostrar_timewall') => {
    if (!supabase) return;
    const nextValue = field === 'mostrar_bitlabs' ? !mostrarBitlabs : !mostrarTimewall;
    if (field === 'mostrar_bitlabs') {
      setMostrarBitlabs(nextValue);
    } else {
      setMostrarTimewall(nextValue);
    }
    setBusyId(`toggle-${field}`);
    try {
      const { data, error } = await supabase
        .from('configuracion')
        .update({
          [field]: nextValue,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1)
        .select('*')
        .single();
      if (error || !data) {
        // Revert optimistic state on error
        if (field === 'mostrar_bitlabs') {
          setMostrarBitlabs(!nextValue);
        } else {
          setMostrarTimewall(!nextValue);
        }
        onToast(
          error?.message ??
            'Ejecuta supabase/schema.sql en Supabase para agregar mostrar_bitlabs y mostrar_timewall.'
        );
        return;
      }
      onConfigUpdated({
        id: 1,
        minimo_retiro_usd: Number(data.minimo_retiro_usd),
        puntos_por_usd: Number(data.puntos_por_usd),
        limite_anuncios_diario: Number(data.limite_anuncios_diario ?? config.limite_anuncios_diario),
        youtube_api_key: data.youtube_api_key ?? config.youtube_api_key ?? null,
        timewall_oid: data.timewall_oid ?? null,
        bitlabs_token: data.bitlabs_token ?? null,
        mostrar_bitlabs: Boolean(data.mostrar_bitlabs),
        mostrar_timewall: Boolean(data.mostrar_timewall),
      });
      onToast(
        field === 'mostrar_bitlabs'
          ? nextValue
            ? 'Muro BitLabs visible para usuarios'
            : 'Muro BitLabs oculto para usuarios'
          : nextValue
            ? 'Muro TimeWall visible para usuarios'
            : 'Muro TimeWall oculto para usuarios'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReplyTicket = async (ticket: TicketSoporte) => {
    if (!supabase) return;
    const key = String(ticket.id);
    const reply = (replyDrafts[key] ?? '').trim();
    if (reply.length < 3) {
      onToast('Escribe una respuesta para el usuario');
      return;
    }
    setBusyId(`tkt-${key}`);
    try {
      const { error } = await supabase
        .from('tickets_soporte')
        .update({
          respuesta_admin: reply,
          estado: 'respondido',
          updated_at: new Date().toISOString(),
        })
        .eq('id', ticket.id);
      if (error) {
        onToast(error.message);
        return;
      }
      setReplyDrafts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      onToast('Respuesta enviada al usuario');
      await loadAll();
      onAdminDataChanged();
    } finally {
      setBusyId(null);
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('Copiado al portapapeles');
    } catch {
      onToast('No se pudo copiar');
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'retiros', label: 'Retiros', icon: <Wallet className="h-4 w-4" />, count: pendingRetirosCount },
    { id: 'shorts', label: 'Videos y Shorts', icon: <PlaySquare className="h-4 w-4" />, count: shorts.length },
    { id: 'tareas', label: 'Gestionar Tareas', icon: <ListChecks className="h-4 w-4" />, count: tareas.length },
    { id: 'usuarios', label: 'Usuarios', icon: <Users className="h-4 w-4" /> },
    { id: 'config', label: 'Configuración', icon: <Settings className="h-4 w-4" /> },
    { id: 'soporte', label: 'Soporte', icon: <MessageSquare className="h-4 w-4" />, count: openTicketsCount },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver al perfil"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131720] dark:text-slate-200"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Panel de Administración
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {pendingRetirosCount} retiros pendientes · {usuarios.length} usuarios ·{' '}
              {openTicketsCount} tickets abiertos
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131720] dark:text-slate-200"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Section tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-900">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors ${
              section === t.id
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E2433] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {t.icon}
            {t.label}
            {t.count ? (
              <span className="font-mono text-[11px] font-bold text-rose-600 dark:text-rose-400">
                ({t.count})
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* A) Gestión de Retiros */}
      {section === 'retiros' && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['pendiente', 'pagado', 'rechazado', 'todos'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setRetiroFilter(f)}
                className={`h-9 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold capitalize transition-colors ${
                  retiroFilter === f
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#131720] dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {filteredRetiros.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131720] dark:text-slate-400">
              No hay solicitudes en esta categoría.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRetiros.map((r) => {
                const key = String(r.id);
                const isBusy = busyId === `retiro-${key}`;
                return (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-mono text-sm font-semibold text-slate-900 dark:text-white">
                            {r.email_paypal}
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyText(r.email_paypal)}
                            aria-label="Copiar correo PayPal"
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          @{r.username} · {new Date(r.created_at).toLocaleString('es-ES')} ·{' '}
                          <span className="font-semibold capitalize text-slate-700 dark:text-slate-200">
                            {r.estado}
                          </span>
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                          ${formatUsd(Number(r.monto_usd))} USD
                        </p>
                        <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {formatPoints(r.puntos)} pts
                        </p>
                      </div>
                    </div>

                    {r.estado === 'pendiente' ? (
                      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                        <input
                          type="text"
                          value={noteByRetiro[key] ?? ''}
                          onChange={(e) =>
                            setNoteByRetiro((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder="Nota opcional (ej. ID transacción o motivo)"
                          className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleProcessRetiro(r, 'pagado')}
                            className="flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 sm:flex-none"
                          >
                            <Check className="h-4 w-4" />
                            Pagado
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleProcessRetiro(r, 'rechazado')}
                            className="flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 sm:flex-none"
                          >
                            <X className="h-4 w-4" />
                            Rechazar
                          </button>
                        </div>
                      </div>
                    ) : r.nota_admin ? (
                      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                        Nota: {r.nota_admin}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* B) Control de Usuarios */}
      {section === 'usuarios' && (
        <section className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Buscar por nombre, correo o teléfono..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-800 dark:bg-[#131720] dark:text-white"
            />
          </div>

          <div className="space-y-3">
            {filteredUsuarios.map((u) => {
              const draft = balanceDrafts[u.id] ?? String(u.puntos);
              return (
                <div
                  key={u.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {u.nombre}{' '}
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          @{u.username}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {u.email || u.telefono || u.id} ·{' '}
                        <span className="font-semibold capitalize">{u.rol}</span> ·{' '}
                        <span
                          className={
                            u.bloqueado
                              ? 'font-semibold text-red-600 dark:text-red-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          {u.bloqueado ? 'Bloqueado' : 'Activo'}
                        </span>
                      </p>
                    </div>
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatPoints(u.puntos)} pts ($
                      {formatUsd(pointsToUsd(u.puntos, config.puntos_por_usd))})
                    </p>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="flex flex-1 gap-2">
                      <input
                        type="number"
                        min={0}
                        aria-label={`Nuevo saldo en puntos para ${u.nombre}`}
                        value={draft}
                        onChange={(e) =>
                          setBalanceDrafts((prev) => ({ ...prev, [u.id]: e.target.value }))
                        }
                        className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        disabled={busyId === `bal-${u.id}`}
                        onClick={() => void handleSaveBalance(u)}
                        className="h-10 whitespace-nowrap rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900"
                      >
                        Actualizar saldo
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === `blk-${u.id}` || u.rol === 'admin'}
                      onClick={() => void handleToggleBlock(u)}
                      className={`flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors disabled:opacity-40 ${
                        u.bloqueado
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                      }`}
                    >
                      {u.bloqueado ? (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          Desbloquear
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Bloquear
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Videos y Shorts */}
      {section === 'shorts' && (
        <AdminShortsTab
          config={config}
          shorts={shorts}
          onConfigUpdated={onConfigUpdated}
          onReload={loadAll}
          onShortsChanged={onAdminDataChanged}
          onToast={onToast}
        />
      )}

      {/* B) Gestionar Tareas */}
      {section === 'tareas' && (
        <AdminTasksTab
          tasks={tareas}
          onReload={loadAll}
          onTasksChanged={onAdminDataChanged}
          onToast={onToast}
        />
      )}

      {/* C) Configuración Global */}
      {section === 'config' && (
        <section className="max-w-lg rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131720]">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Parámetros de recompensa y retiros
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Los cambios se aplican inmediatamente a todos los usuarios.
          </p>

          <form onSubmit={handleSaveConfig} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="cfg-min-usd"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Mínimo de retiro (USD)
              </label>
              <input
                id="cfg-min-usd"
                type="number"
                step="0.50"
                min="0.50"
                required
                value={minUsdInput}
                onChange={(e) => setMinUsdInput(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-rate"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Tasa de conversión (puntos por $1.00 USD)
              </label>
              <input
                id="cfg-rate"
                type="number"
                step="10"
                min="10"
                required
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Con esta configuración, el mínimo equivale a{' '}
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatPoints(Math.ceil((Number(minUsdInput) || 0) * (Number(rateInput) || 0)))}{' '}
                  pts
                </span>
                .
              </p>
            </div>

            <div>
              <label
                htmlFor="cfg-ad-limit"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Límite diario de videos y anuncios
              </label>
              <input
                id="cfg-ad-limit"
                type="number"
                step="1"
                min="1"
                required
                value={adLimitInput}
                onChange={(e) => setAdLimitInput(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm tabular-nums text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            {/* Visibilidad de Muros de Ofertas (un solo clic) */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Visibilidad de Muros en la pestaña Ganar
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Mantén apagado cualquier muro cuya cuenta siga en revisión.
                </p>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Mostrar Muro BitLabs
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {mostrarBitlabs ? 'Visible para usuarios' : 'Oculto (en espera de aprobación)'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mostrarBitlabs}
                  aria-label="Mostrar Muro BitLabs"
                  disabled={busyId === 'toggle-mostrar_bitlabs'}
                  onClick={() => void handleToggleWall('mostrar_bitlabs')}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-60 ${
                    mostrarBitlabs ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      mostrarBitlabs ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Mostrar Muro TimeWall
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {mostrarTimewall ? 'Visible para usuarios' : 'Oculto (en espera de aprobación)'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mostrarTimewall}
                  aria-label="Mostrar Muro TimeWall"
                  disabled={busyId === 'toggle-mostrar_timewall'}
                  onClick={() => void handleToggleWall('mostrar_timewall')}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-60 ${
                    mostrarTimewall ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      mostrarTimewall ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="cfg-bitlabs-token"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                BitLabs App Token
              </label>
              <input
                id="cfg-bitlabs-token"
                type="text"
                value={bitlabsTokenInput}
                onChange={(e) => setBitlabsTokenInput(e.target.value)}
                placeholder={DEFAULT_BITLABS_TOKEN}
                autoComplete="off"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Por defecto: <code className="font-mono break-all">{DEFAULT_BITLABS_TOKEN}</code>. Se usa en
                la pestaña BitLabs del Muro de Ofertas en Ganar.
              </p>
            </div>

            <div>
              <label
                htmlFor="cfg-timewall-oid"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                TimeWall Placement ID
              </label>
              <input
                id="cfg-timewall-oid"
                type="text"
                value={timewallOidInput}
                onChange={(e) => setTimewallOidInput(e.target.value)}
                placeholder={DEFAULT_TIMEWALL_OID}
                autoComplete="off"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Por defecto: <code className="font-mono">{DEFAULT_TIMEWALL_OID}</code>. Se usa en
                la pestaña TimeWall del Muro de Ofertas en Ganar.
              </p>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {savingConfig ? 'Guardando...' : 'Guardar configuración'}
            </button>
          </form>
        </section>
      )}

      {/* D) Tickets de Soporte */}
      {section === 'soporte' && (
        <section className="space-y-3">
          {tickets.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131720] dark:text-slate-400">
              No hay tickets de soporte todavía.
            </div>
          ) : (
            tickets.map((t) => {
              const key = String(t.id);
              return (
                <div
                  key={t.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.asunto}</h3>
                    <span className="text-xs font-semibold capitalize text-rose-600 dark:text-rose-400">
                      {t.estado}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t.categoria} · {t.user_email || t.user_id} ·{' '}
                    {new Date(t.created_at).toLocaleString('es-ES')}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {t.mensaje}
                  </p>

                  {t.respuesta_admin && (
                    <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        Respuesta enviada:{' '}
                      </span>
                      {t.respuesta_admin}
                    </div>
                  )}

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={replyDrafts[key] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      placeholder="Escribir respuesta al usuario..."
                      className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={busyId === `tkt-${key}`}
                      onClick={() => void handleReplyTicket(t)}
                      className="h-10 whitespace-nowrap rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      Responder
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}
