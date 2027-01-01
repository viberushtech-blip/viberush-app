import { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Phone,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { LegalDocType, LegalModal } from './LegalModal';
import { supabase } from '../lib/supabase';
import { PAYPAL_LOGO_SRC } from '../types';

type AuthMethod = 'email' | 'phone';
type AuthMode = 'login' | 'register';

interface AuthScreenProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onAuthSuccess: (referralCode?: string) => void;
}

const COUNTRY_CODES = [
  { code: '+1', label: 'US / CA (+1)' },
  { code: '+52', label: 'MX (+52)' },
  { code: '+34', label: 'ES (+34)' },
  { code: '+57', label: 'CO (+57)' },
  { code: '+54', label: 'AR (+54)' },
  { code: '+51', label: 'PE (+51)' },
  { code: '+56', label: 'CL (+56)' },
];

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (lower.includes('email not confirmed')) return 'Confirma tu correo electrónico antes de iniciar sesión.';
  if (lower.includes('already registered')) return 'Este correo ya está registrado.';
  if (lower.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.';
  if (lower.includes('phone') && lower.includes('not enabled')) {
    return 'El acceso por SMS no está activado aún en Supabase Auth. Activa un proveedor SMS (Twilio/MessageBird) en el panel de Supabase.';
  }
  if (lower.includes('unsupported phone provider')) {
    return 'Configura un proveedor SMS en Supabase Auth para recibir códigos OTP.';
  }
  if (lower.includes('token has expired') || lower.includes('invalid')) {
    return 'El código OTP es inválido o ha expirado.';
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return 'El inicio de sesión con Google aún no está activado en Supabase Auth. Activa el proveedor Google en Authentication > Providers.';
  }
  if (lower.includes('rate limit')) {
    return 'Demasiados intentos seguidos. Espera un momento antes de volver a intentar.';
  }
  return message;
}

export function AuthScreen({ darkMode, onToggleTheme, onAuthSuccess }: AuthScreenProps) {
  const initialRef = (() => {
    try {
      const code = new URLSearchParams(window.location.search).get('ref');
      return code ? code.trim().toUpperCase().slice(0, 24) : '';
    } catch {
      return '';
    }
  })();

  const [method, setMethod] = useState<AuthMethod>('email');
  const [mode, setMode] = useState<AuthMode>(initialRef ? 'register' : 'login');

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [referralCode, setReferralCode] = useState(initialRef);

  const [countryCode, setCountryCode] = useState('+52');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

  const normalizedPhone = `${countryCode}${phoneDigits.replace(/\D/g, '')}`;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!supabase) {
      setError('No se pudo inicializar el servicio de autenticación.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const cleanName = nombre.trim() || cleanEmail.split('@')[0];
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { nombre: cleanName },
          },
        });
        if (signUpError) {
          setError(translateAuthError(signUpError.message));
          return;
        }
        if (data.session) {
          onAuthSuccess(referralCode.trim() || undefined);
        } else {
          setInfo(
            'Cuenta creada. Revisa tu bandeja de entrada para confirmar tu correo e inicia sesión.'
          );
          setMode('login');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError(translateAuthError(signInError.message));
          return;
        }
        onAuthSuccess();
      }
    } catch {
      setError('No se pudo conectar con el servidor de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!supabase) {
      setError('No se pudo inicializar el servicio de autenticación.');
      return;
    }

    const digits = phoneDigits.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setError('Ingresa un número de teléfono válido.');
      return;
    }

    setLoading(true);
    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        phone: normalizedPhone,
        options: {
          shouldCreateUser: true,
          data: nombre.trim() ? { nombre: nombre.trim() } : undefined,
        },
      });
      if (otpError) {
        setError(translateAuthError(otpError.message));
        return;
      }
      setOtpSent(true);
      setInfo(`Enviamos un código de verificación SMS a ${normalizedPhone}.`);
    } catch {
      setError('No se pudo enviar el código SMS.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!supabase) {
      setError('No se pudo inicializar el servicio de autenticación.');
      return;
    }

    const token = otpCode.replace(/\D/g, '');
    if (token.length < 4) {
      setError('Ingresa el código de verificación recibido por SMS.');
      return;
    }

    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone: normalizedPhone,
        token,
        type: 'sms',
      });
      if (verifyError) {
        setError(translateAuthError(verifyError.message));
        return;
      }
      onAuthSuccess(referralCode.trim() || undefined);
    } catch {
      setError('No se pudo verificar el código.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);

    if (!supabase) {
      setError('No se pudo inicializar el servicio de autenticación.');
      return;
    }

    const cleanRef = referralCode.trim();
    if (cleanRef) {
      try {
        sessionStorage.setItem('vr_pending_ref', cleanRef);
      } catch {
        // ignore storage errors
      }
    }

    setLoading(true);
    try {
      const isNative = Capacitor.isNativePlatform();
      const redirectTo = isNative ? 'https://viberushtech.dpdns.org' : window.location.origin;

      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: isNative,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (oauthError) {
        setError(translateAuthError(oauthError.message));
        setLoading(false);
        return;
      }

      if (isNative && data?.url) {
        await Browser.open({
          url: data.url,
          presentationStyle: 'popover',
        });
        setLoading(false);
      }
    } catch {
      setError('No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
      setLoading(false);
    }
  };

  return (
    <div className="pt-safe pb-safe flex min-h-screen flex-col bg-[#F5F6F8] text-slate-900 dark:bg-[#0B0D12] dark:text-slate-50">
      {/* Top minimal bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <span className="whitespace-nowrap text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Vibe<span className="text-rose-600 dark:text-rose-500">Rush</span>
        </span>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-slate-800 dark:bg-[#131720] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-5 pb-12 pt-4 lg:grid-cols-12 lg:gap-12 lg:px-6">
        {/* Left editorial pitch on desktop */}
        <section className="flex flex-col justify-center lg:col-span-6">
          <h1 className="max-w-xl text-3xl font-extrabold leading-tight tracking-tight text-slate-900 [text-wrap:balance] dark:text-white sm:text-4xl lg:text-5xl">
            Convierte tu tiempo diario en saldo real para PayPal.
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
            Completa tareas rápidas, mantén tu racha diaria e invita amigos para sumar puntos
            canjeables directamente a tu cuenta de PayPal.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 dark:border-slate-800 sm:grid-cols-3">
            <div>
              <p className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                $5.00
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Retiro mínimo configurable
              </p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                1,000 pts
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Equivalen a $1.00 USD
              </p>
            </div>
            <div className="flex items-center">
              <div className="inline-flex h-10 items-center rounded-lg bg-white px-3 shadow-sm ring-1 ring-slate-200">
                <img
                  src={PAYPAL_LOGO_SRC}
                  alt="PayPal"
                  className="h-6 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Auth Card */}
        <section className="w-full lg:col-span-6 lg:flex lg:justify-end">
          <div className="animate-slide-up w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#131720] sm:p-7">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
              </h2>
              {method === 'email' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setError(null);
                    setInfo(null);
                  }}
                  className="whitespace-nowrap text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400"
                >
                  {mode === 'login' ? 'Registrarse' : 'Ya tengo cuenta'}
                </button>
              )}
            </div>

            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={loading}
              className="mt-5 flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60 dark:border-slate-700 dark:bg-[#1A202E] dark:text-slate-100 dark:hover:bg-[#232B3D]"
            >
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Continuar con Google</span>
            </button>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                o continúa con
              </span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            {/* Method switcher: Email vs Phone OTP */}
            <div
              role="tablist"
              aria-label="Método de acceso"
              className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900"
            >
              <button
                type="button"
                role="tab"
                aria-selected={method === 'email'}
                onClick={() => {
                  setMethod('email');
                  setError(null);
                  setInfo(null);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                  method === 'email'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E2433] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Mail className="h-4 w-4 shrink-0" />
                Correo
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={method === 'phone'}
                onClick={() => {
                  setMethod('phone');
                  setError(null);
                  setInfo(null);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                  method === 'phone'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1E2433] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Phone className="h-4 w-4 shrink-0" />
                Teléfono SMS
              </button>
            </div>

            {method === 'email' ? (
              <form onSubmit={handleEmailSubmit} className="mt-5 space-y-4">
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-nombre"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Nombre completo
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-nombre"
                        type="text"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        placeholder="Tu nombre"
                        autoComplete="name"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-900 outline-none transition-colors focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-rose-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nombre@correo.com"
                      required
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-900 outline-none transition-colors focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-rose-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Contraseña
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      required
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 text-sm text-slate-900 outline-none transition-colors focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-rose-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-ref"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Código de invitación (opcional)
                    </label>
                    <input
                      id="auth-ref"
                      type="text"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      placeholder="VR-XXXXXX"
                      className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm uppercase text-slate-900 outline-none transition-colors focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-rose-500"
                    />
                  </div>
                )}

                {error && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                    {error}
                  </p>
                )}

                {info && (
                  <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    {info}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60"
                >
                  {loading
                    ? 'Procesando...'
                    : mode === 'login'
                      ? 'Entrar a VibeRush'
                      : 'Crear mi cuenta'}
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            ) : !otpSent ? (
              <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="auth-phone-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Nombre (si es cuenta nueva)
                  </label>
                  <input
                    id="auth-phone-name"
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Tu nombre"
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition-colors focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-rose-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-phone"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Número de teléfono
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <select
                      aria-label="Código de país"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      id="auth-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={phoneDigits}
                      onChange={(e) => setPhoneDigits(e.target.value)}
                      placeholder="55 1234 5678"
                      required
                      className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 outline-none transition-colors focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-rose-500"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60"
                >
                  {loading ? 'Enviando código...' : 'Enviar código por SMS'}
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="auth-otp"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Código OTP enviado a {normalizedPhone}
                  </label>
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    required
                    className="mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-center font-mono text-lg font-semibold tracking-[0.35em] text-slate-900 outline-none transition-colors focus:border-rose-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-rose-500"
                  />
                </div>

                {error && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                    {error}
                  </p>
                )}

                {info && (
                  <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    {info}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                >
                  {loading ? 'Verificando...' : 'Verificar y entrar'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setError(null);
                    setInfo(null);
                  }}
                  className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                >
                  Cambiar número de teléfono
                </button>
              </form>
            )}

            <p className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              Podrás vincular tu correo y teléfono desde tu Perfil.
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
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

      {legalDoc && (
        <LegalModal
          doc={legalDoc}
          onSwitchDoc={setLegalDoc}
          onClose={() => setLegalDoc(null)}
        />
      )}
    </div>
  );
}
