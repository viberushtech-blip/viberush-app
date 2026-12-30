export type Tab = 'inicio' | 'explorar' | 'ganar' | 'perfil';

export interface VibeVideo {
  id: number;
  src: string;
  poster: string | null;
  likes: number;
}

export interface Perfil {
  id: string | number;
  username: string;
  puntos: number;
}

export interface Retiro {
  id?: string | number;
  username: string;
  email_paypal: string;
  monto_usd: number;
  puntos: number;
  estado: 'pendiente' | 'aprobado' | 'pagado' | 'rechazado';
  created_at?: string;
}

export const POINTS_PER_USD = 1000;
export const MIN_WITHDRAWAL_USD = 5;
export const MIN_WITHDRAWAL_POINTS = MIN_WITHDRAWAL_USD * POINTS_PER_USD;
