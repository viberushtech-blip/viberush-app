import { useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2, X } from 'lucide-react';
import { openExternalUrl } from '../lib/external';
import { safeHttpUrl, supabase } from '../lib/supabase';
import { Tarea, formatPoints } from '../types';

interface AdminTasksTabProps {
  tasks: Tarea[];
  onReload: () => Promise<void>;
  onTasksChanged: () => void;
  onToast: (msg: string) => void;
}

function slugifyKey(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 32);
  const suffix = Math.floor(Date.now() % 100000);
  return `${base || 'tarea'}_${suffix}`;
}

export function AdminTasksTab({
  tasks,
  onReload,
  onTasksChanged,
  onToast,
}: AdminTasksTabProps) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [urlExterna, setUrlExterna] = useState('');
  const [recompensa, setRecompensa] = useState('100');
  const [tiempo, setTiempo] = useState('2 min');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    titulo: string;
    descripcion: string;
    url_externa: string;
    recompensa_puntos: string;
    tiempo_estimado: string;
  }>({
    titulo: '',
    descripcion: '',
    url_externa: '',
    recompensa_puntos: '',
    tiempo_estimado: '',
  });
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const cleanTitle = titulo.trim();
    const cleanDesc = descripcion.trim();
    const cleanTime = tiempo.trim() || '2 min';
    const points = Math.floor(Number(recompensa));

    if (cleanTitle.length < 3) {
      onToast('El título debe tener al menos 3 caracteres');
      return;
    }
    if (!Number.isFinite(points) || points <= 0) {
      onToast('La recompensa debe ser mayor a 0 puntos');
      return;
    }

    let validUrl: string | null = null;
    if (urlExterna.trim()) {
      validUrl = safeHttpUrl(urlExterna);
      if (!validUrl) {
        onToast('La URL externa debe empezar con https:// o http://');
        return;
      }
    }

    setCreating(true);
    try {
      const nextOrder = tasks.length > 0 ? Math.max(...tasks.map((t) => t.orden)) + 1 : 1;
      const { error } = await supabase.from('tareas').insert({
        tarea_key: slugifyKey(cleanTitle),
        titulo: cleanTitle,
        descripcion: cleanDesc,
        url_externa: validUrl,
        recompensa_puntos: points,
        tiempo_estimado: cleanTime,
        activa: true,
        orden: nextOrder,
      });
      if (error) {
        onToast(error.message);
        return;
      }
      setTitulo('');
      setDescripcion('');
      setUrlExterna('');
      setRecompensa('100');
      setTiempo('2 min');
      onToast('Tarea creada y publicada');
      await onReload();
      onTasksChanged();
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (task: Tarea) => {
    if (!supabase) return;
    const key = String(task.id);
    setBusyKey(`toggle-${key}`);
    try {
      const { error } = await supabase
        .from('tareas')
        .update({ activa: !task.activa })
        .eq('id', task.id);
      if (error) {
        onToast(error.message);
        return;
      }
      onToast(!task.activa ? 'Tarea activada' : 'Tarea desactivada');
      await onReload();
      onTasksChanged();
    } finally {
      setBusyKey(null);
    }
  };

  const startEdit = (task: Tarea) => {
    setEditingId(String(task.id));
    setEditDraft({
      titulo: task.titulo,
      descripcion: task.descripcion,
      url_externa: task.url_externa ?? '',
      recompensa_puntos: String(task.recompensa_puntos),
      tiempo_estimado: task.tiempo_estimado,
    });
  };

  const handleSaveEdit = async (task: Tarea) => {
    if (!supabase) return;
    const cleanTitle = editDraft.titulo.trim();
    const points = Math.floor(Number(editDraft.recompensa_puntos));
    if (cleanTitle.length < 3 || !Number.isFinite(points) || points <= 0) {
      onToast('Verifica el título y la recompensa en puntos');
      return;
    }

    let validUrl: string | null = null;
    if (editDraft.url_externa.trim()) {
      validUrl = safeHttpUrl(editDraft.url_externa);
      if (!validUrl) {
        onToast('La URL externa debe empezar con https:// o http://');
        return;
      }
    }

    const key = String(task.id);
    setBusyKey(`save-${key}`);
    try {
      const { error } = await supabase
        .from('tareas')
        .update({
          titulo: cleanTitle,
          descripcion: editDraft.descripcion.trim(),
          url_externa: validUrl,
          recompensa_puntos: points,
          tiempo_estimado: editDraft.tiempo_estimado.trim() || '2 min',
        })
        .eq('id', task.id);
      if (error) {
        onToast(error.message);
        return;
      }
      setEditingId(null);
      onToast('Tarea actualizada en tiempo real');
      await onReload();
      onTasksChanged();
    } finally {
      setBusyKey(null);
    }
  };

  const handleDelete = async (task: Tarea) => {
    if (!supabase) return;
    const key = String(task.id);
    setBusyKey(`del-${key}`);
    try {
      const { error } = await supabase.from('tareas').delete().eq('id', task.id);
      if (error) {
        onToast(error.message);
        return;
      }
      onToast('Tarea eliminada');
      await onReload();
      onTasksChanged();
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section className="space-y-6">
      {/* Create new task form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]"
      >
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <Plus className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          Crear nueva tarea
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Se publicará automáticamente en la pestaña Ganar de todos los usuarios.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="new-task-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Título
            </label>
            <input
              id="new-task-title"
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej. Responder encuesta patrocinada"
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="new-task-url"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              URL externa (opcional)
            </label>
            <input
              id="new-task-url"
              type="url"
              value={urlExterna}
              onChange={(e) => setUrlExterna(e.target.value)}
              placeholder="https://..."
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="new-task-desc"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Descripción
            </label>
            <input
              id="new-task-desc"
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Instrucciones breves para el usuario"
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="new-task-pts"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Recompensa (puntos)
            </label>
            <input
              id="new-task-pts"
              type="number"
              min={1}
              required
              value={recompensa}
              onChange={(e) => setRecompensa(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="new-task-time"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Tiempo estimado
            </label>
            <input
              id="new-task-time"
              type="text"
              value={tiempo}
              onChange={(e) => setTiempo(e.target.value)}
              placeholder="2 min"
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="mt-4 flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {creating ? 'Publicando...' : 'Crear tarea'}
        </button>
      </form>

      {/* Existing tasks list */}
      <div className="space-y-3">
        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131720] dark:text-slate-400">
            No hay tareas registradas. Crea la primera arriba.
          </div>
        ) : (
          tasks.map((task) => {
            const key = String(task.id);
            const isEditing = editingId === key;
            const extUrl = safeHttpUrl(task.url_externa);

            return (
              <div
                key={task.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Editando tarea</span>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancelar edición"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        value={editDraft.titulo}
                        onChange={(e) => setEditDraft((p) => ({ ...p, titulo: e.target.value }))}
                        placeholder="Título"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        type="url"
                        value={editDraft.url_externa}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, url_externa: e.target.value }))
                        }
                        placeholder="URL externa (opcional)"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={editDraft.descripcion}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, descripcion: e.target.value }))
                        }
                        placeholder="Descripción"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:col-span-2"
                      />
                      <input
                        type="number"
                        min={1}
                        value={editDraft.recompensa_puntos}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, recompensa_puntos: e.target.value }))
                        }
                        placeholder="Puntos"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={editDraft.tiempo_estimado}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, tiempo_estimado: e.target.value }))
                        }
                        placeholder="Tiempo estimado"
                        className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyKey === `save-${key}`}
                        onClick={() => void handleSaveEdit(task)}
                        className="h-10 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        Guardar cambios
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {task.titulo}
                        </h3>
                        <span
                          className={`text-xs font-semibold ${
                            task.activa
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {task.activa ? 'Activa' : 'Pausada'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {task.descripcion || 'Sin descripción'} · {task.tiempo_estimado} ·{' '}
                        <span className="font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                          +{formatPoints(task.recompensa_puntos)} pts
                        </span>
                      </p>
                      {extUrl && (
                        <a
                          href={extUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.preventDefault();
                            openExternalUrl(extUrl);
                          }}
                          className="mt-1 inline-flex items-center gap-1 truncate text-xs text-sky-600 hover:underline dark:text-sky-400"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          {extUrl}
                        </a>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyKey === `toggle-${key}`}
                        onClick={() => void handleToggleActive(task)}
                        className={`h-9 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                          task.activa
                            ? 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {task.activa ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        aria-label="Editar tarea"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `del-${key}`}
                        onClick={() => void handleDelete(task)}
                        aria-label="Eliminar tarea"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
