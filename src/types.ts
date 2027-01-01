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
  limite_anuncios_diario: number;
  youtube_api_key?: string | null;
  timewall_oid?: string | null;
  bitlabs_token?: string | null;
  mostrar_bitlabs?: boolean;
  mostrar_timewall?: boolean;
}

export type ShortCategoryId =
  | 'para_ti'
  | 'humor'
  | 'musica'
  | 'autos'
  | 'tecnologia'
  | 'deportes'
  | 'gaming';

export interface ShortCategoryDef {
  id: ShortCategoryId;
  label: string;
  query: string;
}

export interface ShortDestacado {
  id: number | string;
  video_id: string;
  titulo: string;
  canal: string;
  categoria: ShortCategoryId;
  url_original: string | null;
  activo: boolean;
  orden: number;
  created_at?: string;
}

export interface YouTubeShortItem {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  category: ShortCategoryId;
  featured?: boolean;
}

export interface Tarea {
  id: number | string;
  tarea_key: string;
  titulo: string;
  descripcion: string;
  url_externa: string | null;
  recompensa_puntos: number;
  tiempo_estimado: string;
  activa: boolean;
  orden: number;
  created_at?: string;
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
  bono_nuevo_reclamado?: boolean;
  fase_alcancia?: number | null;
  alcancia_expira_at?: string | null;
  created_at?: string;
}

export interface RankingEntry {
  posicion: number;
  user_id: string;
  nombre_publico: string;
  puntos: number;
  es_usuario_actual?: boolean;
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

export const DEFAULT_YOUTUBE_API_KEY =
  (import.meta.env.VITE_YOUTUBE_API_KEY ?? '').trim() ||
  'AIzaSyCxv9-RIypYV61BoGJvBPLMS1Y912OLcd8';

export const SHORT_REWARD_DURATION_SECONDS = 12;

export const SHORT_CATEGORIES: ShortCategoryDef[] = [
  { id: 'para_ti', label: 'Para ti', query: '#shorts entretenimiento' },
  { id: 'humor', label: 'Humor', query: '#shorts humor comedia' },
  { id: 'musica', label: 'Música', query: '#shorts musica viral' },
  { id: 'autos', label: 'Autos', query: '#shorts autos supercars' },
  { id: 'tecnologia', label: 'Tecnología', query: '#shorts tecnologia gadgets' },
  { id: 'deportes', label: 'Deportes', query: '#shorts deportes goles' },
  { id: 'gaming', label: 'Gaming', query: '#shorts gaming clips' },
];

export const DEFAULT_TIMEWALL_OID = 'ad0818ba7fba9b13';
export const DEFAULT_BITLABS_TOKEN = '87875a6a-de40-45c0-abdc-4d0a37538203';
export const COINS_PER_USD = 1000000;
export const PAYPAL_WITHDRAW_AMOUNTS = [5, 10, 25, 50, 100] as const;

export const NEW_USER_BONUS_USD = 1;
export const NEW_USER_BONUS_SHORTS_TARGET = 15;
export const NEW_USER_BONUS_ADS_TARGET = 5;
export const NEW_USER_BONUS_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface PiggyBankPhase {
  fase: 1 | 2 | 3;
  usd: number;
  points: number;
  shortsTarget: number;
  adsTarget: number;
  offersOrReferralsTarget: number;
}

export const PIGGY_BANK_PHASES: PiggyBankPhase[] = [
  { fase: 1, usd: 1, points: 1000000, shortsTarget: 15, adsTarget: 5, offersOrReferralsTarget: 1 },
  { fase: 2, usd: 3, points: 3000000, shortsTarget: 30, adsTarget: 12, offersOrReferralsTarget: 2 },
  { fase: 3, usd: 5, points: 5000000, shortsTarget: 50, adsTarget: 25, offersOrReferralsTarget: 5 },
];

export interface ActiveTimeChest {
  nivel: 1 | 2 | 3 | 4 | 5;
  key: 'cofre_5m' | 'cofre_10m' | 'cofre_20m' | 'cofre_30m' | 'cofre_45m';
  minutes: number;
  seconds: number;
  label: string;
  points: number;
}

export const ACTIVE_TIME_CHESTS: ActiveTimeChest[] = [
  { nivel: 1, key: 'cofre_5m', minutes: 5, seconds: 5 * 60, label: '5 min', points: 2000 },
  { nivel: 2, key: 'cofre_10m', minutes: 10, seconds: 10 * 60, label: '10 min', points: 4000 },
  { nivel: 3, key: 'cofre_20m', minutes: 20, seconds: 20 * 60, label: '20 min', points: 8000 },
  { nivel: 4, key: 'cofre_30m', minutes: 30, seconds: 30 * 60, label: '30 min', points: 15000 },
  { nivel: 5, key: 'cofre_45m', minutes: 45, seconds: 45 * 60, label: '45 min', points: 30000 },
];

export const DEFAULT_CONFIG: AppConfig = {
  id: 1,
  minimo_retiro_usd: 5,
  puntos_por_usd: COINS_PER_USD,
  limite_anuncios_diario: 10,
  youtube_api_key: null,
  timewall_oid: null,
  bitlabs_token: null,
  mostrar_bitlabs: false,
  mostrar_timewall: false,
};

export const SUPPORT_EMAIL = 'soporte.viberush@gmail.com';
export const PAYPAL_LOGO_SRC = '/assets/aistudio/Paypal_2014_logo__1__679be2a1.png';

export const STREAK_BASE_POINTS = 2000;
export const STREAK_MULTIPLIERS = [1, 1.5, 2, 2.5, 3.25, 4, 5];
export const STREAK_REWARDS = [5000, 7500, 10000, 12500, 16000, 20000, 25000];

export const DEFAULT_FALLBACK_TASKS: Tarea[] = [
  {
    id: 1,
    tarea_key: 'verificar_perfil',
    titulo: 'Revisar seguridad de tu perfil',
    descripcion: 'Verifica que tu correo y teléfono estén vinculados correctamente.',
    url_externa: null,
    recompensa_puntos: 4000,
    tiempo_estimado: '1 min',
    activa: true,
    orden: 1,
  },
  {
    id: 2,
    tarea_key: 'explorar_ofertas',
    titulo: 'Explorar oferta patrocinada premium',
    descripcion: 'Abre la oferta patrocinada y espera 15 segundos para acreditar tu recompensa.',
    url_externa: 'https://dnotknowhate.com?Of3jJ=1744769',
    recompensa_puntos: 6000,
    tiempo_estimado: '15 seg',
    activa: true,
    orden: 2,
  },
  {
    id: 3,
    tarea_key: 'compartir_codigo',
    titulo: 'Compartir tu enlace de invitación',
    descripcion: 'Envía tu enlace único a un amigo en Web o Android.',
    url_externa: null,
    recompensa_puntos: 8000,
    tiempo_estimado: '2 min',
    activa: true,
    orden: 3,
  },
  {
    id: 4,
    tarea_key: 'encuesta_rapida',
    titulo: 'Responder encuesta rápida del día',
    descripcion: 'Cuéntanos qué tipo de recompensas prefieres recibir.',
    url_externa: null,
    recompensa_puntos: 12000,
    tiempo_estimado: '4 min',
    activa: true,
    orden: 4,
  },
];

export const AD_DURATION_SECONDS = 15;
export const AD_REWARD_POINTS = 1000;
export const SHORT_REWARD_POINTS = 1000;
export const REFERRAL_REWARD_POINTS = 50000;
export const SPONSORED_DIRECT_URL = 'https://uplcm.com/4/12608658';
export const ADMAVEN_SMARTLINK_URL = 'https://dnotknowhate.com?Of3jJ=1744769';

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
