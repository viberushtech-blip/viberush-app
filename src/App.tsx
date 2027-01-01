import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  Check,
  Gift,
  HelpCircle,
  Home,
  Moon,
  Shield,
  Sun,
  User,
  Wallet,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AuthScreen } from './components/AuthScreen';
import { EarnScreen } from './components/EarnScreen';
import { LegalDocType, LegalModal } from './components/LegalModal';
import { NewUserBonusModal } from './components/NewUserBonusModal';
import { ProfileScreen } from './components/ProfileScreen';
import { ShortsFeed } from './components/ShortsFeed';
import { SplashScreen } from './components/SplashScreen';
import { SupportScreen } from './components/SupportScreen';
import { WithdrawScreen } from './components/WithdrawScreen';
import { supabase } from './lib/supabase';

declare global {
  interface Window {
    __vrHandleAndroidBack?: () => boolean;
  }
}
import {
  AD_REWARD_POINTS,
  ActiveTimeChest,
  AppConfig,
  DEFAULT_CONFIG,
  DEFAULT_FALLBACK_TASKS,
  HistorialPunto,
  NEW_USER_BONUS_WINDOW_MS,
  PIGGY_BANK_PHASES,
  Perfil,
  REFERRAL_REWARD_POINTS,
  RankingEntry,
  Retiro,
  STREAK_REWARDS,
  ShortDestacado,
  Tab,
  Tarea,
  TicketCategoria,
  TicketSoporte,
  formatPoints,
} from './types';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function resolveBalanceAndEarned(
  rawData: unknown,
  prevPuntos: number,
  expectedEarned: number
): { earned: number; nextBalance: number } {
  let rawNumeric: unknown = rawData;
  if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
    const obj = rawData as Record<string, unknown>;
    rawNumeric =
      obj.nuevo_saldo ?? obj.saldo ?? obj.puntos ?? obj.recompensa ?? obj.total ?? obj.points;
  }
  const numeric = Number(rawNumeric);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return { earned: expectedEarned, nextBalance: prevPuntos + expectedEarned };
  }
  // If Supabase RPC returns the new total balance (e.g. perfil.puntos after increment)
  if (
    prevPuntos > 0 &&
    numeric > prevPuntos &&
    (numeric >= prevPuntos + expectedEarned || numeric !== expectedEarned)
  ) {
    const diff = numeric - prevPuntos;
    return {
      earned: diff > 0 ? diff : expectedEarned,
      nextBalance: numeric,
    };
  }
  // Otherwise Supabase RPC returned the delta earned
  return {
    earned: numeric,
    nextBalance: prevPuntos + numeric,
  };
}

type ToastVariant = 'default' | 'success' | 'error';

interface ToastState {
  message: string;
  variant: ToastVariant;
}

function loadInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem('vr_theme');
    if (saved === 'light') return false;
    if (saved === 'dark') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

const NAV_ITEMS: { id: Exclude<Tab, 'admin'>; label: string; icon: typeof Home }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'ganar', label: 'Ganar', icon: Gift },
  { id: 'retirar', label: 'Retirar', icon: Wallet },
  { id: 'soporte', label: 'Soporte', icon: HelpCircle },
  { id: 'perfil', label: 'Perfil', icon: User },
];

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => loadInitialDarkMode());
  const [tab, setTab] = useState<Tab>('inicio');

  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [profile, setProfile] = useState<Perfil | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistorialPunto[]>([]);
  const [withdrawals, setWithdrawals] = useState<Retiro[]>([]);
  const [tickets, setTickets] = useState<TicketSoporte[]>([]);
  const [tasks, setTasks] = useState<Tarea[]>(DEFAULT_FALLBACK_TASKS);
  const [featuredShorts, setFeaturedShorts] = useState<ShortDestacado[]>([]);
  const [completedTaskKeys, setCompletedTaskKeys] = useState<string[]>([]);
  const [adsWatchedToday, setAdsWatchedToday] = useState(0);
  const [referralsCount, setReferralsCount] = useState(0);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);
  const [submittingPiggy, setSubmittingPiggy] = useState(false);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [bonusModalOpen, setBonusModalOpen] = useState(false);
  const [activeSecondsToday, setActiveSecondsToday] = useState(0);
  const [localShortsToday, setLocalShortsToday] = useState(0);
  const [bonusAdsVerified, setBonusAdsVerified] = useState(0);
  const [bonusDeadlineMs, setBonusDeadlineMs] = useState(() => Date.now() + NEW_USER_BONUS_WINDOW_MS);
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [rankingLoading, setRankingLoading] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const pendingReferralRef = useRef<string | undefined>(undefined);
  const activeSecondsRef = useRef(0);
  const backStateRef = useRef<{ tab: Tab; legalDoc: LegalDocType | null; bonusModalOpen: boolean }>({
    tab: 'inicio',
    legalDoc: null,
    bonusModalOpen: false,
  });
  const lastBackPressRef = useRef(0);

  const showToast = useCallback((msg: string, variant: ToastVariant = 'default') => {
    setToast({ message: msg, variant });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Show clean white VibeRush SplashScreen for 1.8s on startup (web & Android APK)
  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setSplashFading(true), 1520);
    const hideTimer = window.setTimeout(() => setSplashVisible(false), 1820);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  // Sync Tailwind dark class & browser theme-color
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', darkMode ? '#0B0D12' : '#F5F6F8');
    try {
      localStorage.setItem('vr_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Keep latest navigation/modal state in a ref for Android hardware back button
  useEffect(() => {
    backStateRef.current = { tab, legalDoc, bonusModalOpen };
  }, [tab, legalDoc, bonusModalOpen]);

  // Toggle body classes so CSS hides AdCash floating overlays on Videos tab or over modals
  useEffect(() => {
    document.body.classList.toggle('vr-videos-active', tab === 'inicio');
    document.body.classList.toggle('vr-modal-open', Boolean(legalDoc || bonusModalOpen));
    return () => {
      document.body.classList.remove('vr-videos-active');
      document.body.classList.remove('vr-modal-open');
    };
  }, [tab, legalDoc, bonusModalOpen]);

  // Smart Android hardware back button + Chrome Custom Tabs OAuth deep-link return handler
  useEffect(() => {
    const handleBackAction = (): boolean => {
      // Allow nested modals (InAppAdModal, Surveys, Shorts drawers) to intercept first
      const backEvent = new CustomEvent('vr:android-back', { cancelable: true });
      const notPrevented = window.dispatchEvent(backEvent);
      if (!notPrevented) return true;

      const { tab: currentTab, legalDoc: currentLegal, bonusModalOpen: currentBonus } =
        backStateRef.current;

      if (currentLegal) {
        setLegalDoc(null);
        return true;
      }
      if (currentBonus) {
        setBonusModalOpen(false);
        return true;
      }
      if (currentTab === 'admin') {
        setTab('perfil');
        return true;
      }
      if (currentTab !== 'inicio') {
        setTab('inicio');
        return true;
      }

      return false;
    };

    // Exposed so MainActivity.java OnBackPressedCallback can close modals / return to Videos
    // via either window.dispatchEvent(new Event('androidBack')) or window.__vrHandleAndroidBack().
    window.__vrHandleAndroidBack = handleBackAction;
    const onAndroidBackEvent = (e: Event) => {
      if (handleBackAction()) {
        e.preventDefault();
      }
    };
    window.addEventListener('androidBack', onAndroidBackEvent);

    if (!Capacitor.isNativePlatform()) {
      return () => {
        delete window.__vrHandleAndroidBack;
        window.removeEventListener('androidBack', onAndroidBackEvent);
      };
    }

    const handleOAuthDeepLink = async (rawUrl: string) => {
      if (!rawUrl) return;
      const isCallback = rawUrl.includes('login-callback') || rawUrl.startsWith('org.dpdns.viberushtech.app://');
      if (isCallback) {
        try {
          await Browser.close();
        } catch {
          // ignore if no custom tab open
        }
      }
      if (!supabase) return;
      try {
        const parsed = new URL(rawUrl);
        const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
        const oauthErrorDesc =
          parsed.searchParams.get('error_description') ?? hashParams.get('error_description');
        if (oauthErrorDesc) {
          showToast(decodeURIComponent(oauthErrorDesc.replace(/\+/g, ' ')), 'error');
          return;
        }

        const code = parsed.searchParams.get('code');
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error) {
            showToast('Sesión iniciada con Google', 'success');
          } else {
            showToast('No se pudo completar el inicio de sesión con Google', 'error');
          }
          return;
        }

        const accessToken = hashParams.get('access_token') ?? parsed.searchParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token') ?? parsed.searchParams.get('refresh_token');
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!error) {
            showToast('Sesión iniciada con Google', 'success');
          } else {
            showToast('No se pudo activar tu sesión de Google', 'error');
          }
        }
      } catch {
        // ignore malformed URLs
      }
    };

    const backPromise = CapacitorApp.addListener('backButton', () => {
      if (handleBackAction()) return;

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        void CapacitorApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        showToast('Presiona atrás otra vez para salir');
      }
    });

    const urlPromise = CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      void handleOAuthDeepLink(url);
    });

    // Also handle cold-start launch URL if Android recreated the activity after OAuth
    void CapacitorApp.getLaunchUrl()
      .then((launch) => {
        if (launch?.url) {
          void handleOAuthDeepLink(launch.url);
        }
      })
      .catch(() => {});

    return () => {
      delete window.__vrHandleAndroidBack;
      window.removeEventListener('androidBack', onAndroidBackEvent);
      void backPromise.then((handle) => handle.remove()).catch(() => {});
      void urlPromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, [showToast]);

  // Listen to Supabase Auth session
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setHistory([]);
        setWithdrawals([]);
        setTickets([]);
        setTasks(DEFAULT_FALLBACK_TASKS);
        setFeaturedShorts([]);
        setCompletedTaskKeys([]);
        setAdsWatchedToday(0);
        setReferralsCount(0);
        setActiveSecondsToday(0);
        setLocalShortsToday(0);
        setBonusAdsVerified(0);
        setRanking([]);
        setBonusModalOpen(false);
        setProfileError(null);
        setTab('inicio');
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load global configuration (supports databases with or without youtube_api_key column)
  const loadConfig = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('configuracion')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (!error && data) {
        setConfig({
          id: 1,
          minimo_retiro_usd: Number(data.minimo_retiro_usd) || DEFAULT_CONFIG.minimo_retiro_usd,
          puntos_por_usd: Number(data.puntos_por_usd) || DEFAULT_CONFIG.puntos_por_usd,
          limite_anuncios_diario:
            Number(data.limite_anuncios_diario) || DEFAULT_CONFIG.limite_anuncios_diario,
          youtube_api_key:
            typeof data.youtube_api_key === 'string' && data.youtube_api_key.trim()
              ? data.youtube_api_key.trim()
              : null,
          timewall_oid:
            typeof data.timewall_oid === 'string' && data.timewall_oid.trim()
              ? data.timewall_oid.trim()
              : null,
          bitlabs_token:
            typeof data.bitlabs_token === 'string' && data.bitlabs_token.trim()
              ? data.bitlabs_token.trim()
              : null,
          mostrar_bitlabs: Boolean(data.mostrar_bitlabs),
          mostrar_timewall: Boolean(data.mostrar_timewall),
        });
      }
    } catch {
      // keep default config
    }
  }, []);

  // Load real-time leaderboard via SECURITY DEFINER RPC
  const loadRanking = useCallback(async () => {
    if (!supabase) return;
    setRankingLoading(true);
    try {
      const { data, error } = await supabase.rpc('obtener_ranking_usuarios', { p_limit: 50 });
      if (!error && Array.isArray(data)) {
        setRanking(
          data.map((row) => ({
            posicion: Number(row.posicion) || 0,
            user_id: String(row.user_id ?? ''),
            nombre_publico: String(row.nombre_publico ?? 'Jugador***'),
            puntos: Number(row.puntos) || 0,
            es_usuario_actual: Boolean(row.es_usuario_actual),
          }))
        );
      }
    } catch {
      // ignore ranking fetch errors if migration not applied yet
    } finally {
      setRankingLoading(false);
    }
  }, []);

  // Focused real-time reloaders for immediate balance & history sync after rewards
  const recargarPerfil = useCallback(async (userId: string) => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('perfiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (!error && data) {
        setProfile(data as Perfil);
      }
    } catch {
      // ignore transient errors; optimistic balance already applied
    }
  }, []);

  const recargarHistorial = useCallback(async (userId: string) => {
    if (!supabase) return;
    try {
      const today = getTodayIso();
      const { data, error } = await supabase
        .from('historial_puntos')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(30);
      if (!error && Array.isArray(data)) {
        const list = data as HistorialPunto[];
        setHistory(list);
        const adsToday = list.filter(
          (item) => item.tipo === 'anuncio' && item.created_at.slice(0, 10) === today
        ).length;
        setAdsWatchedToday(adsToday);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  // Load authenticated user's full dashboard data
  const loadUserWorkspace = useCallback(async (userId: string) => {
    if (!supabase) return;
    setProfileError(null);
    const today = getTodayIso();

    try {
      await loadConfig();

      const [pRes, hRes, wRes, tRes, tasksRes, catalogRes, refRes, shortsRes] = await Promise.all([
        supabase.from('perfiles').select('*').eq('id', userId).maybeSingle(),
        supabase
          .from('historial_puntos')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(30),
        supabase
          .from('retiros')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('tickets_soporte')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('tareas_completadas')
          .select('tarea_key, fecha')
          .eq('user_id', userId)
          .eq('fecha', today),
        supabase
          .from('tareas')
          .select('*')
          .eq('activa', true)
          .order('orden', { ascending: true }),
        supabase.rpc('contar_referidos'),
        supabase
          .from('shorts_destacados')
          .select('*')
          .eq('activo', true)
          .order('orden', { ascending: true }),
      ]);

      if (pRes.error) {
        setProfileError(
          'No se pudo cargar tu perfil en este momento. Inténtalo de nuevo en unos segundos.'
        );
        return;
      }

      if (!pRes.data) {
        setProfileError(
          'Estamos preparando tu perfil. Pulsa Reintentar en unos segundos.'
        );
        return;
      }

      setProfile(pRes.data as Perfil);

      if (!hRes.error && Array.isArray(hRes.data)) {
        const list = hRes.data as HistorialPunto[];
        setHistory(list);
        const adsToday = list.filter(
          (item) => item.tipo === 'anuncio' && item.created_at.slice(0, 10) === today
        ).length;
        setAdsWatchedToday(adsToday);
      }

      if (!wRes.error && Array.isArray(wRes.data)) {
        setWithdrawals(wRes.data as Retiro[]);
      }

      if (!tRes.error && Array.isArray(tRes.data)) {
        setTickets(tRes.data as TicketSoporte[]);
      }

      if (!tasksRes.error && Array.isArray(tasksRes.data)) {
        setCompletedTaskKeys(tasksRes.data.map((r) => String(r.tarea_key)));
      }

      if (!catalogRes.error && Array.isArray(catalogRes.data)) {
        setTasks(catalogRes.data as Tarea[]);
      } else {
        setTasks(DEFAULT_FALLBACK_TASKS);
      }

      if (!refRes.error && typeof refRes.data === 'number') {
        setReferralsCount(refRes.data);
      }

      if (!shortsRes.error && Array.isArray(shortsRes.data)) {
        setFeaturedShorts(shortsRes.data as ShortDestacado[]);
      }

      void loadRanking();
    } catch {
      setProfileError('Error de conexión con Supabase. Revisa tu conexión e inténtalo de nuevo.');
    }
  }, [loadConfig, loadRanking]);

  useEffect(() => {
    if (!session?.user.id) return;
    void loadUserWorkspace(session.user.id);
  }, [session?.user.id, loadUserWorkspace]);

  // Restore & track active time today (persisted per user/day) + bonus requirements state
  useEffect(() => {
    const userId = profile?.id;
    if (!userId) return;
    const today = getTodayIso();
    const activeKey = `vr_active_sec_${userId}_${today}`;
    const shortsKey = `vr_shorts_today_${userId}_${today}`;
    const bonusAdsKey = `vr_bonus_ads_${userId}`;
    const bonusStartKey = `vr_bonus_start_${userId}`;

    let initialActive = 0;
    try {
      initialActive = Math.max(0, Number(localStorage.getItem(activeKey) ?? 0) || 0);
      setLocalShortsToday(Math.max(0, Number(localStorage.getItem(shortsKey) ?? 0) || 0));
      setBonusAdsVerified(Math.max(0, Number(localStorage.getItem(bonusAdsKey) ?? 0) || 0));

      const savedStart = Number(localStorage.getItem(bonusStartKey) ?? 0);
      if (savedStart > 0) {
        setBonusDeadlineMs(savedStart + NEW_USER_BONUS_WINDOW_MS);
      } else {
        const now = Date.now();
        localStorage.setItem(bonusStartKey, String(now));
        setBonusDeadlineMs(now + NEW_USER_BONUS_WINDOW_MS);
      }
    } catch {
      // ignore storage errors
    }

    activeSecondsRef.current = initialActive;
    setActiveSecondsToday(initialActive);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      activeSecondsRef.current += 1;
      setActiveSecondsToday(activeSecondsRef.current);
      if (activeSecondsRef.current % 5 === 0) {
        try {
          localStorage.setItem(activeKey, String(activeSecondsRef.current));
        } catch {
          // ignore storage errors
        }
      }
    }, 1000);

    const persistNow = () => {
      try {
        localStorage.setItem(activeKey, String(activeSecondsRef.current));
      } catch {
        // ignore storage errors
      }
    };
    window.addEventListener('beforeunload', persistNow);
    document.addEventListener('visibilitychange', persistNow);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('beforeunload', persistNow);
      document.removeEventListener('visibilitychange', persistNow);
      persistNow();
    };
  }, [profile?.id]);

  // Suscripción en tiempo real a cambios en perfil, configuración, tareas y tickets
  useEffect(() => {
    const userId = session?.user.id;
    const client = supabase;
    if (!client || !userId) return;

    const channel = client
      .channel(`viberush-realtime-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'perfiles', filter: `id=eq.${userId}` },
        () => {
          void loadUserWorkspace(userId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'perfiles' },
        () => {
          void loadRanking();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'configuracion' },
        () => {
          void loadConfig();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tareas' },
        () => {
          void loadUserWorkspace(userId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tickets_soporte', filter: `user_id=eq.${userId}` },
        () => {
          void loadUserWorkspace(userId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shorts_destacados' },
        () => {
          void loadUserWorkspace(userId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'historial_puntos', filter: `user_id=eq.${userId}` },
        () => {
          void loadUserWorkspace(userId);
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [session?.user.id, loadConfig, loadRanking, loadUserWorkspace]);

  // Redeem referral code captured on registration (including after Google OAuth redirect) once profile is ready
  useEffect(() => {
    if (!profile || !supabase || profile.referido_por) return;
    let code = pendingReferralRef.current;
    if (!code) {
      try {
        code = sessionStorage.getItem('vr_pending_ref') ?? undefined;
        if (code) sessionStorage.removeItem('vr_pending_ref');
      } catch {
        // ignore storage errors
      }
    }
    if (!code) return;
    pendingReferralRef.current = undefined;
    (async () => {
      const { error } = await supabase.rpc('canjear_referido', { p_codigo: code });
      if (!error) {
        showToast(`Código de invitación aplicado (+${formatPoints(REFERRAL_REWARD_POINTS)} pts)`);
        void loadUserWorkspace(profile.id);
      }
    })();
  }, [profile, showToast, loadUserWorkspace]);

  const handleAuthSuccess = (referralCode?: string) => {
    if (referralCode) pendingReferralRef.current = referralCode;
    showToast('Bienvenido a VibeRush');
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    showToast('Sesión cerrada');
  };

  const handleClaimStreak = async (multiplier: 1 | 2 = 1): Promise<boolean> => {
    if (!supabase || !session?.user.id) {
      setSession(null);
      showToast('Inicia sesión para reclamar tu bono diario', 'error');
      return false;
    }
    if (!profile) {
      showToast('Cargando tu perfil, intenta de nuevo en un momento', 'error');
      void loadUserWorkspace(session.user.id);
      return false;
    }
    setBusyKey('racha');
    try {
      const today = getTodayIso();
      const dayIndex = profile.racha_dias % 7;
      const baseReward = STREAK_REWARDS[dayIndex] ?? STREAK_REWARDS[0];
      const expectedReward = baseReward * multiplier;
      const descripcion =
        multiplier === 2
          ? `Racha diaria duplicada x2 (+${formatPoints(expectedReward)})`
          : `Racha diaria de inicio de sesión (+${formatPoints(expectedReward)})`;

      const primaryPayload =
        multiplier === 2
          ? {
              p_tipo: 'racha',
              p_tarea_key: 'racha_diaria',
              p_descripcion: descripcion,
              p_multiplicador: 2,
              p_puntos: expectedReward,
            }
          : {
              p_tipo: 'racha',
              p_tarea_key: 'racha_diaria',
              p_descripcion: descripcion,
              p_puntos: expectedReward,
            };

      let { data, error } = await supabase.rpc('reclamar_recompensa', primaryPayload);
      if (error && error.message.toLowerCase().includes('reclamar_recompensa')) {
        const retryPayload =
          multiplier === 2
            ? {
                p_tipo: 'racha',
                p_tarea_key: 'racha_diaria',
                p_descripcion: descripcion,
                p_multiplicador: 2,
              }
            : {
                p_tipo: 'racha',
                p_tarea_key: 'racha_diaria',
                p_descripcion: descripcion,
              };
        const retry = await supabase.rpc('reclamar_recompensa', retryPayload);
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        showToast(error.message, 'error');
        return false;
      }

      const { earned, nextBalance } = resolveBalanceAndEarned(
        data,
        profile.puntos,
        expectedReward
      );
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              puntos: nextBalance,
              ultimo_checkin: today,
              racha_dias: prev.ultimo_checkin === today ? prev.racha_dias : prev.racha_dias + 1,
            }
          : prev
      );
      setHistory((prev) => [
        {
          id: `temp-racha-${Date.now()}`,
          user_id: profile.id,
          tipo: 'racha',
          descripcion,
          puntos: earned,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(
        multiplier === 2
          ? `¡+${formatPoints(earned)} monedas acreditadas! (Bono diario x2)`
          : `¡+${formatPoints(earned)} monedas acreditadas! (Bono diario)`,
        'success'
      );
      void Promise.all([
        recargarPerfil(profile.id),
        recargarHistorial(profile.id),
        loadRanking(),
      ]);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo acreditar el bono', 'error');
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const handleCompleteAd = async (): Promise<boolean> => {
    if (!supabase || !session?.user.id) {
      setSession(null);
      showToast('Inicia sesión para reclamar tus monedas', 'error');
      return false;
    }
    if (!profile) {
      showToast('Cargando tu perfil, intenta de nuevo en un momento', 'error');
      void loadUserWorkspace(session.user.id);
      return false;
    }
    setBusyKey('anuncio');
    try {
      const descripcion = `Anuncio recompensado completado (+${formatPoints(AD_REWARD_POINTS)})`;
      let { data, error } = await supabase.rpc('reclamar_recompensa', {
        p_tipo: 'anuncio',
        p_tarea_key: 'anuncio_recompensado',
        p_descripcion: descripcion,
        p_multiplicador: 1,
        p_puntos: AD_REWARD_POINTS,
      });
      if (error && error.message.toLowerCase().includes('reclamar_recompensa')) {
        const retry = await supabase.rpc('reclamar_recompensa', {
          p_tipo: 'anuncio',
          p_descripcion: descripcion,
          p_puntos: AD_REWARD_POINTS,
        });
        data = retry.data;
        error = retry.error;
      }
      if (error && error.message.toLowerCase().includes('reclamar_recompensa')) {
        const retry2 = await supabase.rpc('reclamar_recompensa', {
          p_tipo: 'anuncio',
          p_tarea_key: 'anuncio_recompensado',
          p_descripcion: descripcion,
        });
        data = retry2.data;
        error = retry2.error;
      }
      if (error) {
        showToast(error.message, 'error');
        return false;
      }

      const { earned, nextBalance } = resolveBalanceAndEarned(
        data,
        profile.puntos,
        AD_REWARD_POINTS
      );
      setProfile((prev) => (prev ? { ...prev, puntos: nextBalance } : prev));
      setAdsWatchedToday((prev) => prev + 1);
      setHistory((prev) => [
        {
          id: `temp-ad-${Date.now()}`,
          user_id: profile.id,
          tipo: 'anuncio',
          descripcion,
          puntos: earned,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(`¡+${formatPoints(earned)} monedas acreditadas!`, 'success');
      void Promise.all([
        recargarPerfil(profile.id),
        recargarHistorial(profile.id),
        loadRanking(),
      ]);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo acreditar el anuncio', 'error');
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimShortReward = useCallback(
    async (videoId: string, _title: string, multiplier: 1 | 2 | 4 = 1): Promise<boolean> => {
      if (!supabase || !session?.user.id) {
        setSession(null);
        showToast('Inicia sesión para reclamar tus monedas', 'error');
        return false;
      }
      if (!profile) {
        showToast('Cargando tu perfil, intenta de nuevo en un momento', 'error');
        void loadUserWorkspace(session.user.id);
        return false;
      }
      try {
        const expectedPoints =
          multiplier === 4 ? 4000 : multiplier === 2 ? 2000 : 1000;
        const rpcMultiplier = multiplier === 4 ? 2 : multiplier;
        const descripcion =
          multiplier === 4
            ? 'Video Short + Cofre x4 (+4,000)'
            : multiplier === 2
              ? 'Video Short + Anuncio x2 (+2,000)'
              : 'Video Short completado (+1,000)';

        let { data, error } = await supabase.rpc('reclamar_recompensa', {
          p_tipo: 'anuncio',
          p_tarea_key: `short_${videoId}`,
          p_descripcion: descripcion,
          p_multiplicador: rpcMultiplier,
          p_puntos: expectedPoints,
        });

        // Fallback if live RPC uses the 3-arg signature (p_tipo, p_descripcion, p_puntos)
        if (error && error.message.toLowerCase().includes('reclamar_recompensa')) {
          const retry = await supabase.rpc('reclamar_recompensa', {
            p_tipo: 'anuncio',
            p_descripcion: descripcion,
            p_puntos: expectedPoints,
          });
          data = retry.data;
          error = retry.error;
        }
        if (error && error.message.toLowerCase().includes('reclamar_recompensa')) {
          const fallbackPayload =
            rpcMultiplier === 2
              ? {
                  p_tipo: 'anuncio',
                  p_tarea_key: `short_${videoId}`,
                  p_descripcion: descripcion,
                  p_multiplicador: 2,
                }
              : {
                  p_tipo: 'anuncio',
                  p_tarea_key: `short_${videoId}`,
                  p_descripcion: descripcion,
                };
          const retry2 = await supabase.rpc('reclamar_recompensa', fallbackPayload);
          data = retry2.data;
          error = retry2.error;
        }

        if (error) {
          showToast(error.message, 'error');
          return false;
        }

        const { earned, nextBalance } = resolveBalanceAndEarned(
          data,
          profile.puntos,
          expectedPoints
        );
        // Actualización instantánea global de saldo en toda la app
        setProfile((prev) => (prev ? { ...prev, puntos: nextBalance } : prev));
        setAdsWatchedToday((prev) => prev + 1);
        setLocalShortsToday((prev) => {
          const next = prev + 1;
          try {
            localStorage.setItem(
              `vr_shorts_today_${profile.id}_${getTodayIso()}`,
              String(next)
            );
          } catch {
            // ignore storage errors
          }
          return next;
        });
        setHistory((prev) => [
          {
            id: `temp-${Date.now()}`,
            user_id: profile.id,
            tipo: 'anuncio',
            descripcion,
            puntos: earned,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        showToast(`¡+${formatPoints(earned)} monedas acreditadas!`, 'success');
        void Promise.all([
          recargarPerfil(profile.id),
          recargarHistorial(profile.id),
          loadRanking(),
        ]);
        return true;
      } catch {
        return false;
      }
    },
    [session?.user.id, profile, showToast, recargarPerfil, recargarHistorial, loadRanking, loadUserWorkspace]
  );

  const handleGoOfferwall = useCallback(() => {
    setTab('ganar');
    showToast('Completa 1 oferta rápida en TimeWall y gana hasta x4 o más pts');
    window.setTimeout(() => {
      const el = document.getElementById('muro-ofertas');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }, [showToast]);

  const handleGoInvite = useCallback(() => {
    setTab('ganar');
    window.setTimeout(() => {
      const el = document.getElementById('invita-gana');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }, []);

  const handleGoRanking = useCallback(() => {
    setTab('ganar');
    window.setTimeout(() => {
      const el = document.getElementById('ranking-en-vivo');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }, []);

  const handleClaimTimeChest = async (chest: ActiveTimeChest) => {
    if (!supabase || !profile) return;
    setBusyKey(chest.key);
    try {
      const { data, error } = await supabase.rpc('reclamar_cofre_tiempo', {
        p_nivel: chest.nivel,
      });
      if (error) {
        if (error.message.toLowerCase().includes('reclamar_cofre_tiempo')) {
          showToast('Este cofre estará disponible muy pronto.', 'error');
        } else {
          showToast(error.message, 'error');
        }
        return;
      }
      const { earned, nextBalance } = resolveBalanceAndEarned(
        data,
        profile.puntos,
        chest.points
      );
      setProfile((prev) => (prev ? { ...prev, puntos: nextBalance } : prev));
      setCompletedTaskKeys((prev) =>
        prev.includes(chest.key) ? prev : [...prev, chest.key]
      );
      setHistory((prev) => [
        {
          id: `temp-chest-${Date.now()}`,
          user_id: profile.id,
          tipo: 'tarea',
          descripcion: `Cofre tiempo activo (${chest.label})`,
          puntos: earned,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(
        `¡Cofre ${chest.label} abierto! +${formatPoints(earned)} monedas sumadas`,
        'success'
      );
      await Promise.all([
        recargarPerfil(profile.id),
        recargarHistorial(profile.id),
        loadRanking(),
      ]);
    } finally {
      setBusyKey(null);
    }
  };

  const handleVerifyBonusAd = async () => {
    if (!profile) return;
    setBonusAdsVerified((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(`vr_bonus_ads_${profile.id}`, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    if (supabase) {
      await handleCompleteAd();
    } else {
      showToast('Anuncio patrocinado verificado para tu Bono de $1.00 USD', 'success');
    }
  };

  const handleResetPiggyCycle = useCallback(async () => {
    if (!profile) return;
    const now = Date.now();
    const nextIso = new Date(now + NEW_USER_BONUS_WINDOW_MS).toISOString();
    setBonusDeadlineMs(now + NEW_USER_BONUS_WINDOW_MS);
    try {
      localStorage.setItem(`vr_bonus_start_${profile.id}`, String(now));
    } catch {
      // ignore storage errors
    }
    setProfile((prev) => (prev ? { ...prev, alcancia_expira_at: nextIso } : prev));
    if (supabase) {
      try {
        await supabase
          .from('perfiles')
          .update({ alcancia_expira_at: nextIso })
          .eq('id', profile.id);
      } catch {
        // ignore if column migration not applied yet
      }
    }
  }, [profile]);

  const handleClaimPiggyPhase = async (): Promise<boolean> => {
    if (!supabase || !profile) return false;
    setSubmittingPiggy(true);
    try {
      const { data, error } = await supabase.rpc('reclamar_fase_alcancia');
      if (error) {
        if (error.message.toLowerCase().includes('reclamar_fase_alcancia')) {
          showToast('La Alcancía estará disponible muy pronto.', 'error');
        } else {
          showToast(error.message, 'error');
        }
        return false;
      }

      const payload = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
      const faseCompletada = Number(payload.fase_completada ?? profile.fase_alcancia ?? 1);
      const puntosAcreditados = Number(
        payload.puntos_acreditados ??
          payload.puntos ??
          PIGGY_BANK_PHASES.find((p) => p.fase === faseCompletada)?.points ??
          100000
      );
      const nuevaFase = Number(
        payload.nueva_fase ?? payload.siguiente_fase ?? Math.min(4, faseCompletada + 1)
      );
      const nuevoSaldo = Number(payload.nuevo_saldo ?? profile.puntos + puntosAcreditados);
      const now = Date.now();
      const nuevoExpiraIso =
        typeof payload.alcancia_expira_at === 'string' && payload.alcancia_expira_at
          ? payload.alcancia_expira_at
          : new Date(now + NEW_USER_BONUS_WINDOW_MS).toISOString();

      try {
        localStorage.setItem(`vr_bonus_start_${profile.id}`, String(now));
      } catch {
        // ignore storage errors
      }
      setBonusDeadlineMs(Date.parse(nuevoExpiraIso) || now + NEW_USER_BONUS_WINDOW_MS);

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              puntos: nuevoSaldo,
              fase_alcancia: nuevaFase,
              alcancia_expira_at: nuevoExpiraIso,
            }
          : prev
      );
      setHistory((prev) => [
        {
          id: `temp-piggy-${now}`,
          user_id: profile.id,
          tipo: 'tarea',
          descripcion: `Alcancía Fase ${faseCompletada} acreditada`,
          puntos: puntosAcreditados,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(
        `¡Fase ${faseCompletada} acreditada! +${formatPoints(puntosAcreditados)} monedas sumadas`,
        'success'
      );
      await Promise.all([
        recargarPerfil(profile.id),
        recargarHistorial(profile.id),
        loadRanking(),
      ]);
      return true;
    } finally {
      setSubmittingPiggy(false);
    }
  };

  const handleCompleteTask = async (
    taskKey: string,
    title: string,
    expectedPoints?: number
  ): Promise<boolean> => {
    if (!supabase || !session?.user.id) {
      setSession(null);
      showToast('Inicia sesión para reclamar esta tarea', 'error');
      return false;
    }
    if (!profile) {
      showToast('Cargando tu perfil, intenta de nuevo en un momento', 'error');
      void loadUserWorkspace(session.user.id);
      return false;
    }
    setBusyKey(taskKey);
    try {
      const taskDef = tasks.find((t) => t.tarea_key === taskKey);
      const fallbackPoints = expectedPoints ?? taskDef?.recompensa_puntos ?? 0;
      const descripcion = `Tarea completada: ${title}`;

      let { data, error } = await supabase.rpc('reclamar_recompensa', {
        p_tipo: 'tarea',
        p_tarea_key: taskKey,
        p_descripcion: descripcion,
        p_multiplicador: 1,
        p_puntos: fallbackPoints > 0 ? fallbackPoints : null,
      });
      if (error && error.message.toLowerCase().includes('reclamar_recompensa')) {
        const retry = await supabase.rpc('reclamar_recompensa', {
          p_tipo: 'tarea',
          p_tarea_key: taskKey,
          p_descripcion: descripcion,
        });
        data = retry.data;
        error = retry.error;
      }
      if (error) {
        showToast(error.message, 'error');
        return false;
      }

      const { earned, nextBalance } = resolveBalanceAndEarned(
        data,
        profile.puntos,
        fallbackPoints
      );
      setProfile((prev) => (prev ? { ...prev, puntos: nextBalance } : prev));
      setCompletedTaskKeys((prev) => (prev.includes(taskKey) ? prev : [...prev, taskKey]));
      setHistory((prev) => [
        {
          id: `temp-task-${Date.now()}`,
          user_id: profile.id,
          tipo: 'tarea',
          descripcion,
          puntos: earned,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(`¡+${formatPoints(earned)} monedas acreditadas!`, 'success');
      void Promise.all([
        recargarPerfil(profile.id),
        recargarHistorial(profile.id),
        loadRanking(),
      ]);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo acreditar la tarea', 'error');
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const handleRedeemReferral = async (code: string): Promise<boolean> => {
    if (!supabase || !profile) return false;
    setBusyKey('referido');
    try {
      const { data, error } = await supabase.rpc('canjear_referido', { p_codigo: code });
      if (error) {
        showToast(error.message, 'error');
        return false;
      }
      const { earned, nextBalance } = resolveBalanceAndEarned(
        data,
        profile.puntos,
        REFERRAL_REWARD_POINTS
      );
      setProfile((prev) => (prev ? { ...prev, puntos: nextBalance } : prev));
      showToast(
        `¡Código canjeado! +${formatPoints(earned)} monedas sumadas`,
        'success'
      );
      await Promise.all([
        recargarPerfil(profile.id),
        recargarHistorial(profile.id),
        loadRanking(),
      ]);
      return true;
    } finally {
      setBusyKey(null);
    }
  };

  const handleSubmitWithdrawal = async (
    emailPaypal: string,
    montoUsd: number
  ): Promise<boolean> => {
    if (!supabase || !profile) return false;
    setSubmittingWithdraw(true);
    try {
      const { error } = await supabase.rpc('crear_retiro', {
        p_email_paypal: emailPaypal,
        p_monto_usd: montoUsd,
      });
      if (error) {
        showToast(error.message);
        return false;
      }
      showToast('Solicitud de retiro enviada (Pendiente)');
      await loadUserWorkspace(profile.id);
      return true;
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  const handleCreateTicket = async (
    categoria: TicketCategoria,
    asunto: string,
    mensaje: string
  ): Promise<boolean> => {
    if (!supabase || !profile) return false;
    setSubmittingTicket(true);
    try {
      const { error } = await supabase.from('tickets_soporte').insert({
        user_id: profile.id,
        user_email: profile.email ?? profile.telefono,
        categoria,
        asunto,
        mensaje,
        estado: 'abierto',
      });
      if (error) {
        showToast(error.message);
        return false;
      }
      showToast('Ticket enviado a soporte');
      await loadUserWorkspace(profile.id);
      return true;
    } finally {
      setSubmittingTicket(false);
    }
  };

  const splashOverlay = splashVisible ? <SplashScreen fadingOut={splashFading} /> : null;

  // Loading auth state
  if (!authReady) {
    return (
      <>
        <div className="pt-safe pb-safe flex min-h-screen max-w-full items-center justify-center overflow-x-hidden bg-[#F5F6F8] dark:bg-[#0B0D12]">
          <div className="text-center">
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Vibe<span className="text-rose-600 dark:text-rose-500">Rush</span>
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Cargando tu cuenta...</p>
          </div>
        </div>
        {splashOverlay}
      </>
    );
  }

  // Unauthenticated view
  if (!session) {
    return (
      <>
        <AuthScreen
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onAuthSuccess={handleAuthSuccess}
        />
        {toast && (
          <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg dark:bg-white dark:text-slate-900">
            {toast}
          </div>
        )}
        {splashOverlay}
      </>
    );
  }

  // Authenticated, loading/error profile
  if (!profile) {
    return (
      <>
        <div className="pt-safe pb-safe flex min-h-screen max-w-full items-center justify-center overflow-x-hidden bg-[#F5F6F8] p-6 dark:bg-[#0B0D12]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-[#131720]">
            <p className="text-xl font-extrabold text-slate-900 dark:text-white">
              Vibe<span className="text-rose-600 dark:text-rose-500">Rush</span>
            </p>
            {profileError ? (
              <>
                <AlertTriangle className="mx-auto mt-5 h-8 w-8 text-amber-500" />
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{profileError}</p>
                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => void loadUserWorkspace(session.user.id)}
                    className="h-11 flex-1 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Reintentar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="h-11 flex-1 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Salir
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                Sincronizando tu perfil...
              </p>
            )}
          </div>
        </div>
        {splashOverlay}
      </>
    );
  }

  const activeNavTab: Tab = tab === 'admin' ? 'perfil' : tab;
  const todayIso = getTodayIso();
  const historyShortsToday = history.filter(
    (item) =>
      item.tipo === 'anuncio' &&
      item.created_at.slice(0, 10) === todayIso &&
      item.descripcion.toLowerCase().includes('short')
  ).length;
  const historyBonusAdsToday = history.filter(
    (item) =>
      item.tipo === 'anuncio' &&
      item.created_at.slice(0, 10) === todayIso &&
      item.descripcion.toLowerCase().includes('anuncio recompensado')
  ).length;
  const shortsCountToday = Math.max(historyShortsToday, localShortsToday);
  const bonusAdsWatched = Math.max(historyBonusAdsToday, bonusAdsVerified);
  const currentPhaseNumber = Math.min(4, Math.max(1, Number(profile.fase_alcancia ?? 1)));
  const allPhasesDone = currentPhaseNumber > 3;
  const activePiggyPhase =
    PIGGY_BANK_PHASES.find((p) => p.fase === Math.min(3, currentPhaseNumber)) ??
    PIGGY_BANK_PHASES[0];
  const parsedExpiry = profile.alcancia_expira_at ? Date.parse(profile.alcancia_expira_at) : NaN;
  const piggyDeadlineMs =
    Number.isFinite(parsedExpiry) && parsedExpiry > 0 ? parsedExpiry : bonusDeadlineMs;

  const offersOrReferralsCount =
    referralsCount + completedTaskKeys.filter((key) => !key.startsWith('cofre_')).length;
  const bonusCompletedCount = allPhasesDone
    ? 3
    : (shortsCountToday >= activePiggyPhase.shortsTarget ? 1 : 0) +
      (bonusAdsWatched >= activePiggyPhase.adsTarget ? 1 : 0) +
      (offersOrReferralsCount >= activePiggyPhase.offersOrReferralsTarget ? 1 : 0);

  return (
    <div className="min-h-screen max-w-full overflow-x-hidden bg-[#F5F6F8] text-slate-900 dark:bg-[#0B0D12] dark:text-slate-50 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white lg:p-5 dark:lg:border-slate-800 dark:lg:bg-[#131720]">
        <div className="flex items-center justify-between px-2">
          <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Vibe<span className="text-rose-600 dark:text-rose-500">Rush</span>
          </span>
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Navegación principal">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeNavTab === id && tab !== 'admin';
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {label}
              </button>
            );
          })}

          {profile.rol === 'admin' && (
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={`mt-3 flex h-11 items-center gap-3 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                tab === 'admin'
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300'
              }`}
            >
              <Shield className="h-5 w-5 shrink-0" />
              Panel Admin
            </button>
          )}
        </nav>

        <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {darkMode ? 'Modo claro' : 'Modo oscuro'}
          </button>
          <div className="flex flex-col gap-1 px-3 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="w-fit text-left hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Política de Privacidad
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="w-fit text-left hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Términos y Condiciones
            </button>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact mobile top bar (hidden on Inicio because ShortsFeed has its own top header) */}
        {tab !== 'inicio' && (
          <header className="sticky top-0 z-30 flex min-h-[3.5rem] items-center justify-between border-b border-slate-200 bg-white/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-slate-800 dark:bg-[#131720]/90 lg:hidden">
            <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Vibe<span className="text-rose-600 dark:text-rose-500">Rush</span>
            </span>
            <div className="flex items-center gap-1.5">
              {profile.rol === 'admin' && (
                <button
                  type="button"
                  onClick={() => setTab('admin')}
                  aria-label="Panel de Administración"
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                    tab === 'admin'
                      ? 'bg-rose-600 text-white'
                      : 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
                  }`}
                >
                  <Shield className="h-5 w-5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? 'Modo claro' : 'Modo oscuro'}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
            </div>
          </header>
        )}

        {/* Full-screen Infinite YouTube Shorts Feed on Inicio */}
        {tab === 'inicio' ? (
          <ShortsFeed
            profile={profile}
            config={config}
            featuredShorts={featuredShorts}
            history={history}
            withdrawals={withdrawals}
            adsWatchedToday={adsWatchedToday}
            onGoEarn={() => setTab('ganar')}
            onGoOfferwall={handleGoOfferwall}
            onGoRanking={handleGoRanking}
            onGoWithdraw={() => setTab('retirar')}
            onClaimShortReward={handleClaimShortReward}
            onToast={showToast}
          />
        ) : (
        /* Scrollable page canvas for all other tabs */
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-[calc(6rem+max(0.5rem,env(safe-area-inset-bottom)))] pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
          {profile.bloqueado && (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                Tu cuenta está bloqueada temporalmente. Puedes comunicarte con nuestro equipo desde
                la sección de Soporte.
              </p>
            </div>
          )}

          {tab === 'ganar' && (
            <EarnScreen
              profile={profile}
              config={config}
              tasks={tasks}
              completedTaskKeys={completedTaskKeys}
              adsWatchedToday={adsWatchedToday}
              referralsCount={referralsCount}
              activeSecondsToday={activeSecondsToday}
              shortsCountToday={shortsCountToday}
              bonusAdsWatched={bonusAdsWatched}
              bonusCompletedCount={bonusCompletedCount}
              currentPhaseNumber={currentPhaseNumber}
              activePhaseUsd={activePiggyPhase.usd}
              ranking={ranking}
              rankingLoading={rankingLoading}
              busyKey={busyKey}
              onClaimStreak={handleClaimStreak}
              onClaimTimeChest={handleClaimTimeChest}
              onCompleteAd={handleCompleteAd}
              onCompleteTask={handleCompleteTask}
              onRedeemReferral={handleRedeemReferral}
              onGoShorts={() => setTab('inicio')}
              onGoWithdraw={() => setTab('retirar')}
              onOpenNewUserBonus={() => setBonusModalOpen(true)}
              onRefresh={() => void loadUserWorkspace(profile.id)}
              onRefreshRanking={() => void loadRanking()}
              onToast={showToast}
            />
          )}

          {tab === 'retirar' && (
            <WithdrawScreen
              profile={profile}
              withdrawals={withdrawals}
              submitting={submittingWithdraw}
              bonusCompletedCount={bonusCompletedCount}
              currentPhaseNumber={currentPhaseNumber}
              activePhaseUsd={activePiggyPhase.usd}
              onOpenNewUserBonus={() => setBonusModalOpen(true)}
              onSubmitWithdrawal={handleSubmitWithdrawal}
            />
          )}

          {tab === 'soporte' && (
            <SupportScreen
              profile={profile}
              tickets={tickets}
              submitting={submittingTicket}
              onCreateTicket={handleCreateTicket}
            />
          )}

          {tab === 'perfil' && (
            <ProfileScreen
              profile={profile}
              darkMode={darkMode}
              onToggleTheme={() => setDarkMode((d) => !d)}
              onOpenAdmin={() => setTab('admin')}
              onOpenLegal={setLegalDoc}
              onSignOut={() => void handleSignOut()}
              onProfileUpdated={() => void loadUserWorkspace(profile.id)}
              onToast={showToast}
            />
          )}

          {tab === 'admin' && profile.rol === 'admin' && (
            <AdminPanel
              config={config}
              onConfigUpdated={setConfig}
              onBack={() => setTab('perfil')}
              onToast={showToast}
              onAdminDataChanged={() => void loadUserWorkspace(profile.id)}
            />
          )}

          <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>© {new Date().getFullYear()} VibeRush · viberushtech.dpdns.org</span>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="font-medium underline-offset-2 hover:text-slate-900 hover:underline dark:hover:text-white"
              >
                Política de Privacidad
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="font-medium underline-offset-2 hover:text-slate-900 hover:underline dark:hover:text-white"
              >
                Términos y Condiciones
              </button>
            </div>
          </footer>
        </main>
        )}

        {/* Mobile bottom navigation bar (5 tabs: Inicio, Ganar, Retirar, Soporte, Perfil) */}
        <nav
          aria-label="Navegación inferior"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-slate-800 dark:bg-[#131720]/95 lg:hidden"
        >
          <div className="grid h-16 grid-cols-5 items-center">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeNavTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-label={label}
                  className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-tight transition-colors ${
                    active
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Legal documents modal */}
      {legalDoc && (
        <LegalModal
          doc={legalDoc}
          onSwitchDoc={setLegalDoc}
          onClose={() => setLegalDoc(null)}
        />
      )}

      {/* Progressive 3-phase Piggy Bank modal */}
      {bonusModalOpen && (
        <NewUserBonusModal
          profile={profile}
          currentPhaseNumber={currentPhaseNumber}
          deadlineMs={piggyDeadlineMs}
          shortsCountToday={shortsCountToday}
          bonusAdsWatched={bonusAdsWatched}
          offersOrReferralsCount={offersOrReferralsCount}
          submitting={submittingPiggy}
          onClose={() => setBonusModalOpen(false)}
          onGoShorts={() => setTab('inicio')}
          onGoOfferwall={handleGoOfferwall}
          onGoInvite={handleGoInvite}
          onVerifyBonusAd={handleVerifyBonusAd}
          onResetCycle={handleResetPiggyCycle}
          onClaimPiggyPhase={handleClaimPiggyPhase}
        />
      )}

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className={`animate-fade pointer-events-none fixed bottom-[calc(5.25rem+max(0.5rem,env(safe-area-inset-bottom)))] left-1/2 z-50 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold shadow-lg lg:bottom-6 ${
            toast.variant === 'success'
              ? 'bg-emerald-600 text-white shadow-emerald-600/35 ring-1 ring-emerald-400/50'
              : toast.variant === 'error'
                ? 'bg-red-600 text-white shadow-red-600/35'
                : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
          }`}
        >
          {toast.variant === 'success' && <Check className="h-4 w-4 shrink-0" />}
          <span className="truncate">{toast.message}</span>
        </div>
      )}

      {splashOverlay}
    </div>
  );
}
