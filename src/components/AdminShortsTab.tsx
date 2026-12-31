import { useState } from 'react';
import {
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Plus,
  Power,
  Trash2,
} from 'lucide-react';
import { openExternalUrl } from '../lib/external';
import { safeHttpsUrl, supabase } from '../lib/supabase';
import {
  clearYouTubeShortsCache,
  extractYouTubeVideoId,
  getYouTubeThumbnail,
} from '../lib/youtube';
import {
  AppConfig,
  DEFAULT_YOUTUBE_API_KEY,
  SHORT_CATEGORIES,
  ShortCategoryId,
  ShortDestacado,
} from '../types';

interface AdminShortsTabProps {
  config: AppConfig;
  shorts: ShortDestacado[];
  onConfigUpdated: (next: AppConfig) => void;
  onReload: () => Promise<void>;
  onShortsChanged: () => void;
  onToast: (msg: string) => void;
}

export function AdminShortsTab({
  config,
  shorts,
  onConfigUpdated,
  onReload,
  onShortsChanged,
  onToast,
}: AdminShortsTabProps) {
  const [apiKeyInput, setApiKeyInput] = useState(config.youtube_api_key ?? '');
  const [showKey, setShowKey] = useState(false);
  const [savingKey, setSavingKey] = useState(false);

  const [urlInput, setUrlInput] = useState('');
  const [titulo, setTitulo] = useState('');
  const [canal, setCanal] = useState('VibeRush');
  const [categoria, setCategoria] = useState<ShortCategoryId>('para_ti');
  const [orden, setOrden] = useState('0');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const previewVideoId = extractYouTubeVideoId(urlInput);

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const trimmed = apiKeyInput.trim();
    if (trimmed && trimmed.length < 15) {
      onToast('La API Key de YouTube parece demasiado corta.');
      return;
    }

    setSavingKey(true);
    try {
      const { data, error } = await supabase
        .from('configuracion')
        .update({
          youtube_api_key: trimmed || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1)
        .select('*')
        .single();

      if (error || !data) {
        onToast(
          error?.message ??
            'No se pudo guardar la API Key. Ejecuta la versión actualizada de supabase/schema.sql.'
        );
        return;
      }

      clearYouTubeShortsCache();
      onConfigUpdated({
        ...config,
        youtube_api_key: data.youtube_api_key ?? null,
      });
      onToast(
        trimmed
          ? 'API Key de YouTube actualizada en tiempo real'
          : 'Se restableció la API Key por defecto'
      );
    } finally {
      setSavingKey(false);
    }
  };

  const handleCreateShort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const videoId = extractYouTubeVideoId(urlInput);
    if (!videoId) {
      onToast('Ingresa un enlace válido de YouTube Shorts o ID de video de 11 caracteres.');
      return;
    }

    const cleanTitle = titulo.trim();
    if (cleanTitle.length < 3) {
      onToast('Ingresa un título para el Short destacado.');
      return;
    }

    const safeUrl =
      safeHttpsUrl(urlInput.trim()) ?? `https://www.youtube.com/shorts/${videoId}`;

    setCreating(true);
    try {
      const { error } = await supabase.from('shorts_destacados').insert({
        video_id: videoId,
        titulo: cleanTitle,
        canal: canal.trim() || 'VibeRush',
        categoria,
        url_original: safeUrl,
        activo: true,
        orden: Number.isFinite(Number(orden)) ? Math.floor(Number(orden)) : 0,
      });

      if (error) {
        onToast(error.message);
        return;
      }

      setUrlInput('');
      setTitulo('');
      setOrden('0');
      onToast('Short destacado agregado al feed');
      await onReload();
      onShortsChanged();
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (short: ShortDestacado) => {
    if (!supabase) return;
    const key = String(short.id);
    setBusyId(`toggle-${key}`);
    try {
      const { error } = await supabase
        .from('shorts_destacados')
        .update({ activo: !short.activo })
        .eq('id', short.id);
      if (error) {
        onToast(error.message);
        return;
      }
      onToast(!short.activo ? 'Short activado' : 'Short ocultado');
      await onReload();
      onShortsChanged();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (short: ShortDestacado) => {
    if (!supabase) return;
    const key = String(short.id);
    setBusyId(`del-${key}`);
    try {
      const { error } = await supabase
        .from('shorts_destacados')
        .delete()
        .eq('id', short.id);
      if (error) {
        onToast(error.message);
        return;
      }
      onToast('Short eliminado');
      await onReload();
      onShortsChanged();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. YouTube Data API v3 Key */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <KeyRound className="h-4 w-4 text-rose-500" />
          YouTube Data API v3 Key
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Si dejas este campo vacío se utilizará la clave configurada por defecto. Al guardar se
          limpia la caché local para cargar Shorts frescos al instante.
        </p>

        <form onSubmit={handleSaveApiKey} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder={`Por defecto: ${DEFAULT_YOUTUBE_API_KEY.slice(0, 10)}••••••••`}
              autoComplete="off"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-11 font-mono text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? 'Ocultar clave' : 'Mostrar clave'}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <button
            type="submit"
            disabled={savingKey}
            className="h-11 shrink-0 whitespace-nowrap rounded-xl bg-rose-600 px-5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {savingKey ? 'Guardando...' : 'Guardar API Key'}
          </button>
        </form>
      </section>

      {/* 2. Add Featured YouTube Short */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <Plus className="h-4 w-4 text-rose-500" />
          Agregar YouTube Short destacado
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Los Shorts destacados aparecen al principio del feed de Inicio en su categoría sin
          consumir cuota de la API.
        </p>

        <form onSubmit={handleCreateShort} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label
              htmlFor="short-url"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Enlace de YouTube Shorts o ID de video
            </label>
            <input
              id="short-url"
              type="text"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://www.youtube.com/shorts/XXXXXXXXXXX"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {previewVideoId && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30 md:col-span-2">
              <img
                src={getYouTubeThumbnail(previewVideoId)}
                alt="Vista previa del Short"
                className="h-14 w-10 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Video detectado correctamente
                </p>
                <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  ID: {previewVideoId}
                </p>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="short-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Título
            </label>
            <input
              id="short-title"
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej. Golazo viral del día"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="short-channel"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Canal
            </label>
            <input
              id="short-channel"
              type="text"
              value={canal}
              onChange={(e) => setCanal(e.target.value)}
              placeholder="Nombre del canal"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="short-cat"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Categoría
            </label>
            <select
              id="short-cat"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as ShortCategoryId)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {SHORT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="short-order"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Orden (menor sale primero)
            </label>
            <input
              id="short-order"
              type="number"
              value={orden}
              onChange={(e) => setOrden(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Agregando...' : 'Agregar Short destacado'}
            </button>
          </div>
        </form>
      </section>

      {/* 3. List of Featured Shorts */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Shorts destacados ({shorts.length})
        </h3>
        {shorts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131720] dark:text-slate-400">
            Aún no hay Shorts destacados. Agrega un enlace de YouTube arriba para fijarlo al inicio
            del feed.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {shorts.map((s) => {
              const key = String(s.id);
              const catLabel =
                SHORT_CATEGORIES.find((c) => c.id === s.categoria)?.label ?? s.categoria;
              const external =
                safeHttpsUrl(s.url_original) ?? `https://www.youtube.com/shorts/${s.video_id}`;
              return (
                <div
                  key={s.id}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#131720]"
                >
                  <img
                    src={getYouTubeThumbnail(s.video_id)}
                    alt={s.titulo}
                    className="h-20 w-14 shrink-0 rounded-xl bg-black object-cover"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {s.titulo}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      @{s.canal} · {catLabel} · Orden {s.orden}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === `toggle-${key}`}
                        onClick={() => void handleToggleActive(s)}
                        className={`flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                          s.activo
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <Power className="h-3 w-3" />
                        {s.activo ? 'Activo' : 'Oculto'}
                      </button>

                      <a
                        href={external}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.preventDefault();
                          openExternalUrl(external);
                        }}
                        className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Ver
                      </a>

                      <button
                        type="button"
                        disabled={busyId === `del-${key}`}
                        onClick={() => void handleDelete(s)}
                        aria-label={`Eliminar ${s.titulo}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
