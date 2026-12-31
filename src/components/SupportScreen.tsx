import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  Send,
} from 'lucide-react';
import {
  Perfil,
  SUPPORT_EMAIL,
  TicketCategoria,
  TicketSoporte,
} from '../types';

interface SupportScreenProps {
  profile: Perfil;
  tickets: TicketSoporte[];
  submitting: boolean;
  onCreateTicket: (categoria: TicketCategoria, asunto: string, mensaje: string) => Promise<boolean>;
}

const CATEGORIES: TicketCategoria[] = ['Pagos', 'Cuenta', 'Error técnico'];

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

export function SupportScreen({
  profile,
  tickets,
  submitting,
  onCreateTicket,
}: SupportScreenProps) {
  const [categoria, setCategoria] = useState<TicketCategoria>('Pagos');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mailtoSubject = encodeURIComponent(`[VibeRush] Ayuda - ID: ${profile.id}`);
  const mailtoBody = encodeURIComponent(
    `Hola equipo de VibeRush,\n\nMi usuario: ${profile.nombre} (ID: ${profile.id})\n\nConsulta:\n`
  );
  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (asunto.trim().length < 4) {
      setError('Escribe un asunto breve (mínimo 4 caracteres).');
      return;
    }
    if (mensaje.trim().length < 10) {
      setError('Describe tu consulta con al menos 10 caracteres.');
      return;
    }

    const ok = await onCreateTicket(categoria, asunto.trim(), mensaje.trim());
    if (ok) {
      setAsunto('');
      setMensaje('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Ayuda y Soporte
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Envía un ticket dentro de la app o escríbenos directamente por Gmail.
          </p>
        </div>

        <a
          href={mailtoHref}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131720] dark:text-white dark:hover:bg-slate-800"
        >
          <Mail className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          Contactar por Gmail
        </a>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* New ticket form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Nuevo ticket</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            El administrador responderá directamente en esta misma pantalla.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Categoría
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoria(cat)}
                    className={`min-h-[40px] whitespace-nowrap rounded-xl border px-2 text-xs font-semibold transition-colors ${
                      categoria === cat
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="ticket-asunto"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Asunto
              </label>
              <input
                id="ticket-asunto"
                type="text"
                maxLength={120}
                value={asunto}
                onChange={(e) => setAsunto(e.target.value)}
                placeholder="Ej. Consulta sobre mi retiro"
                required
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="ticket-mensaje"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Mensaje
              </label>
              <textarea
                id="ticket-mensaje"
                rows={4}
                maxLength={1500}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                placeholder="Explícanos con detalle cómo podemos ayudarte..."
                required
                className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Enviando ticket...' : 'Enviar consulta'}
            </button>
          </form>

          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Correo directo:{' '}
            <span className="font-mono text-slate-700 dark:text-slate-300">{SUPPORT_EMAIL}</span>
          </p>
        </section>

        {/* User tickets list */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720] lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <MessageSquare className="h-4 w-4 text-slate-500" />
            Mis tickets de soporte
          </h2>

          {tickets.length === 0 ? (
            <div className="py-12 text-center">
              <MessageSquare className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                No tienes consultas abiertas todavía.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-4">
              {tickets.map((t) => (
                <li
                  key={t.id}
                  className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.asunto}</h3>
                    <span className="flex items-center gap-1 text-xs font-semibold">
                      {t.estado === 'respondido' || t.estado === 'cerrado' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="capitalize text-emerald-600 dark:text-emerald-400">
                            {t.estado}
                          </span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                          <span className="text-amber-600 dark:text-amber-400">Abierto</span>
                        </>
                      )}
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>{t.categoria}</span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>{formatDate(t.created_at)}</span>
                  </p>

                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {t.mensaje}
                  </p>

                  {t.respuesta_admin && (
                    <div className="mt-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900">
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        Respuesta de soporte VibeRush
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                        {t.respuesta_admin}
                      </p>
                    </div>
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
