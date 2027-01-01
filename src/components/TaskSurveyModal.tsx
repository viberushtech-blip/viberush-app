import { useState } from 'react';
import { Check, ClipboardList, ShieldCheck, X } from 'lucide-react';
import { Perfil, formatPoints } from '../types';

interface SurveyQuestion {
  id: string;
  question: string;
  options: string[];
}

const SURVEY_QUESTIONS: SurveyQuestion[] = [
  {
    id: 'contenido',
    question: '1. ¿Qué tipo de contenido Shorts disfrutas más en VibeRush?',
    options: ['Humor y comedia', 'Música y virales', 'Tecnología y autos', 'Gaming y deportes'],
  },
  {
    id: 'tareas',
    question: '2. ¿Qué forma de ganar puntos prefieres en tu tiempo libre?',
    options: [
      'Ver YouTube Shorts diarios',
      'Responder encuestas cortas',
      'Ofertas de alto pago (Offerwall)',
      'Invitar amigos con mi enlace',
    ],
  },
  {
    id: 'retiro',
    question: '3. ¿Con qué frecuencia te gustaría retirar tus ganancias por PayPal?',
    options: ['Cada semana ($5 USD)', 'Cada 15 días', 'Una vez al mes', 'Cuando acumule más de $25 USD'],
  },
];

interface SurveyModalProps {
  rewardPoints: number;
  submitting: boolean;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}

export function SurveyModal({ rewardPoints, submitting, onClose, onSubmit }: SurveyModalProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const answeredCount = SURVEY_QUESTIONS.filter((q) => Boolean(answers[q.id])).length;
  const allAnswered = answeredCount === SURVEY_QUESTIONS.length;

  return (
    <div
      className="fixed inset-0 z-50 flex max-w-full items-end justify-center overflow-x-hidden bg-black/75 p-0 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Encuesta rápida del día"
    >
      <div className="animate-slide-up max-h-[88dvh] w-full max-w-lg overflow-x-hidden overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#131720] sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
              <ClipboardList className="h-3.5 w-3.5" />
              Encuesta rápida ({answeredCount}/{SURVEY_QUESTIONS.length})
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
              Cuéntanos tus preferencias
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Responde las 3 preguntas para habilitar tu recompensa de{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                +{formatPoints(rewardPoints)} pts
              </span>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar encuesta"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress bar */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-rose-600 transition-all duration-300"
            style={{ width: `${(answeredCount / SURVEY_QUESTIONS.length) * 100}%` }}
          />
        </div>

        <div className="mt-5 space-y-5">
          {SURVEY_QUESTIONS.map((q) => {
            const selected = answers[q.id];
            return (
              <fieldset key={q.id} className="space-y-2">
                <legend className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {q.question}
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const active = selected === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'border-rose-500 bg-rose-50 text-rose-700 dark:border-rose-500 dark:bg-rose-950/40 dark:text-rose-200'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <span>{opt}</span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="h-11 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={() => void onSubmit()}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
          >
            {submitting
              ? 'Acreditando...'
              : allAnswered
                ? `Reclamar puntos (+${formatPoints(rewardPoints)} pts)`
                : `Responde ${SURVEY_QUESTIONS.length - answeredCount} pregunta(s) más`}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ProfileVerifyModalProps {
  profile: Perfil;
  rewardPoints: number;
  submitting: boolean;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}

export function ProfileVerifyModal({
  profile,
  rewardPoints,
  submitting,
  onClose,
  onSubmit,
}: ProfileVerifyModalProps) {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex max-w-full items-center justify-center overflow-x-hidden bg-black/75 px-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Verificar seguridad de tu perfil"
    >
      <div className="animate-slide-up w-full max-w-md overflow-x-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#131720]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              Revisión de seguridad
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
              Estado de tu cuenta
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-700 dark:bg-slate-900">
          <li className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-400">Nombre</span>
            <span className="truncate font-semibold text-slate-900 dark:text-white">
              {profile.nombre || 'Sin nombre'}
            </span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-400">Correo electrónico</span>
            <span className="truncate font-semibold text-slate-900 dark:text-white">
              {profile.email ? profile.email : 'Pendiente de vincular'}
            </span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-400">Teléfono SMS</span>
            <span className="truncate font-semibold text-slate-900 dark:text-white">
              {profile.telefono ? profile.telefono : 'Opcional (puedes vincularlo en Perfil)'}
            </span>
          </li>
        </ul>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-rose-600"
          />
          <span>Confirmo que revisé los datos de seguridad de mi cuenta VibeRush.</span>
        </label>

        <button
          type="button"
          disabled={!confirmed || submitting}
          onClick={() => void onSubmit()}
          className="mt-5 flex h-11 w-full items-center justify-center rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          {submitting
            ? 'Acreditando...'
            : `Reclamar puntos (+${formatPoints(rewardPoints)} pts)`}
        </button>
      </div>
    </div>
  );
}
