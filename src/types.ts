export type Tab = 'inicio' | 'ganar' | 'retirar' | 'soporte' | 'perfil' | 'admin';

export type UserRole = 'user' | 'admin';

export type RetiroEstado = 'pendiente' | 'pagado' | 'rechazado';

export type TicketCategoria = 'Pagos' | 'Cuenta' | 'Error técnico';

export type TicketEstado = 'abierto' | 'respondido' | 'cerrado';

export type HistorialTipo =
  | 'anuncio'
  | 'tarea'
  | 'racha'
  | 'referido'
  | 'retiro'
  | 'reembolso'
  | 'admin';

export interface AppConfig {
  id: number;
  minimo_retiro_usd: number;
  puntos_por_usd: number;
}

export interface Perfil {
  id: string;
  email: string | null;
  telefono: string | null;
  nombre: string;
  username: string;
  rol: UserRole;
  puntos: number;
  bloqueado: boolean;
  codigo_referido: string;
  referido_por: string | null;
  racha_dias: number;
  ultimo_checkin: string | null;
  created_at?: string;
}

export interface HistorialPunto {
  id: number | string;
  user_id: string;
  tipo: HistorialTipo;
  descripcion: string;
  puntos: number;
  created_at: string;
}

export interface TareaCompletada {
  tarea_key: string;
  fecha: string;
}

export interface Retiro {
  id: number | string;
  user_id: string;
  username: string;
  email_paypal: string;
  monto_usd: number;
  puntos: number;
  estado: RetiroEstado;
  nota_admin?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface TicketSoporte {
  id: number | string;
  user_id: string;
  user_email: string | null;
  categoria: TicketCategoria;
  asunto: string;
  mensaje: string;
  respuesta_admin: string | null;
  estado: TicketEstado;
  created_at: string;
  updated_at?: string | null;
}

export const DEFAULT_CONFIG: AppConfig = {
  id: 1,
  minimo_retiro_usd: 5,
  puntos_por_usd: 1000,
};

export const SUPPORT_EMAIL = 'soporte.viberush@gmail.com';
export const PAYPAL_LOGO_SRC = '/assets/aistudio/Paypal_2014_logo__1__679be2a1.png';

export const STREAK_REWARDS = [50, 75, 100, 125, 150, 200, 250];

export interface DailyTaskDefinition {
  key: string;
  title: string;
  description: string;
  points: number;
}

export const DAILY_TASKS: DailyTaskDefinition[] = [
  {
    key: 'encuesta_rapida',
    title: 'Responder encuesta del día',
    description: 'Cuéntanos qué tipo de recompensas prefieres.',
    points: 120,
  },
  {
    key: 'explorar_ofertas',
    title: 'Revisar ofertas destacadas',
    description: 'Abre el panel de tareas y descubre nuevas campañas.',
    points: 60,
  },
  {
    key: 'compartir_codigo',
    title: 'Compartir tu código de invitación',
    description: 'Copia o comparte tu código con un amigo.',
    points: 80,
  },
  {
    key: 'verificar_perfil',
    title: 'Revisar seguridad de tu perfil',
    description: 'Verifica que tus datos de contacto estén al día.',
    points: 40,
  },
];

export const DAILY_AD_LIMIT = 5;
export const AD_REWARD_POINTS = 25;
export const REFERRAL_REWARD_POINTS = 500;

export function formatPoints(value: number): string {
  return Math.trunc(value).toLocaleString('es-ES');
}

export function formatUsd(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function pointsToUsd(points: number, puntosPorUsd: number): number {
  const rate = puntosPorUsd > 0 ? puntosPorUsd : DEFAULT_CONFIG.puntos_por_usd;
  return Math.max(0, points) / rate;
}
