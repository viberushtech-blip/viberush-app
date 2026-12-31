import { useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  LogOut,
  Mail,
  Moon,
  Phone,
  Shield,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { LegalDocType } from './LegalModal';
import { supabase } from '../lib/supabase';
import { Perfil } from '../types';

interface ProfileScreenProps {
  profile: Perfil;
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAdmin: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
  onSignOut: () => void;
  onProfileUpdated: () => void;
  onToast: (msg: string) => void;
}

export function ProfileScreen({
  profile,
  darkMode,
  onToggleTheme,
  onOpenAdmin,
  onOpenLegal,
  onSignOut,
  onProfileUpdated,
  onToast,
}: ProfileScreenProps) {
  const [copiedId, setCopiedId] = useState(false);

  // Edit display name
  const [nombre, setNombre] = useState(profile.nombre);
  const [savingName, setSavingName] = useState(false);

  // Link email
  const [linkEmail, setLinkEmail] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const [linkingEmail, setLinkingEmail] = useState(false);

  // Link phone + OTP
  const [linkPhone, setLinkPhone] = useState('+52');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState('');
  const [linkingPhone, setLinkingPhone] = useState(false);

  const initials = (profile.nombre || 'VR')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const copyUserId = async () => {
    try {
      await navigator.clipboard.writeText(profile.id);
      setCopiedId(true);
      onToast('ID de usuario copiado');
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      onToast('No se pudo copiar el ID');
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const clean = nombre.trim();
    if (clean.length < 2) {
      onToast('Ingresa un nombre válido');
      return;
    }
    setSavingName(true);
    try {
      const { error } = await supabase
        .from('perfiles')
        .update({ nombre: clean })
        .eq('id', profile.id);
      if (error) {
        onToast('No se pudo actualizar el nombre');
        return;
      }
      onProfileUpdated();
      onToast('Perfil actualizado');
    } finally {
      setSavingName(false);
    }
  };

  const handleLinkEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const cleanEmail = linkEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      onToast('Correo electrónico inválido');
      return;
    }
    if (linkPassword.length < 6) {
      onToast('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    setLinkingEmail(true);
    try {
      const { error } = await supabase.auth.updateUser({
        email: cleanEmail,
        password: linkPassword,
      });
      if (error) {
        onToast(error.message);
        return;
      }
      await supabase.from('perfiles').update({ email: cleanEmail }).eq('id', profile.id);
      setLinkEmail('');
      setLinkPassword('');
      onProfileUpdated();
      onToast('Revisa tu correo para confirmar la vinculación');
    } finally {
      setLinkingEmail(false);
    }
  };

  const handleSendPhoneLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const cleanPhone = linkPhone.trim();
    if (!/^\+\d{8,15}$/.test(cleanPhone.replace(/\s+/g, ''))) {
      onToast('Incluye el código de país, ej. +5215512345678');
      return;
    }
    setLinkingPhone(true);
    try {
      const { error } = await supabase.auth.updateUser({
        phone: cleanPhone.replace(/\s+/g, ''),
      });
      if (error) {
        onToast(error.message);
        return;
      }
      setPhoneOtpSent(true);
      onToast('Código SMS enviado para vincular teléfono');
    } finally {
      setLinkingPhone(false);
    }
  };

  const handleVerifyPhoneLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const cleanPhone = linkPhone.replace(/\s+/g, '');
    const token = phoneOtp.replace(/\D/g, '');
    if (token.length < 4) {
      onToast('Ingresa el código recibido por SMS');
      return;
    }
    setLinkingPhone(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: cleanPhone,
        token,
        type: 'phone_change',
      });
      if (error) {
        onToast(error.message);
        return;
      }
      await supabase.from('perfiles').update({ telefono: cleanPhone }).eq('id', profile.id);
      setPhoneOtpSent(false);
      setPhoneOtp('');
      onProfileUpdated();
      onToast('Teléfono vinculado correctamente');
    } finally {
      setLinkingPhone(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-xl font-extrabold text-white dark:bg-rose-600">
            {initials || 'VR'}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {profile.nombre}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span>@{profile.username}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className={profile.rol === 'admin' ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}>
                {profile.rol === 'admin' ? 'Administrador' : 'Usuario'}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131720] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>

      {/* Exclusive Owner Admin Button */}
      {profile.rol === 'admin' && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5 dark:border-rose-900/60 dark:bg-rose-950/30">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-rose-900 dark:text-rose-200">
                <Shield className="h-5 w-5" />
                Acceso de administrador
              </h2>
              <p className="mt-0.5 text-xs text-rose-700 dark:text-rose-300">
                Gestiona retiros PayPal, saldos de usuarios, tickets de soporte y configuración global.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Panel de Administración
            </button>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Account details & appearance */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Datos de cuenta</h2>

          <form onSubmit={handleSaveName} className="space-y-3">
            <label
              htmlFor="profile-nombre"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nombre visible
            </label>
            <div className="flex gap-2">
              <input
                id="profile-nombre"
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={savingName}
                className="h-11 whitespace-nowrap rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-900"
              >
                {savingName ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">ID de usuario</p>
            <div className="mt-1.5 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl bg-slate-50 px-3 py-2.5 font-mono text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {profile.id}
              </code>
              <button
                type="button"
                onClick={() => void copyUserId()}
                aria-label="Copiar ID de usuario"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {copiedId ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Apariencia</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tema actual: {darkMode ? 'Oscuro' : 'Claro'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {darkMode ? 'Modo claro' : 'Modo oscuro'}
            </button>
          </div>
        </section>

        {/* Link both auth methods */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Métodos de acceso vinculados
          </h2>

          {/* Email status / linking */}
          <div className="space-y-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Mail className="h-4 w-4 text-slate-500" />
                Correo electrónico
              </span>
              <span
                className={`text-xs font-semibold ${
                  profile.email
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {profile.email ? 'Vinculado' : 'No vinculado'}
              </span>
            </div>

            {profile.email ? (
              <p className="font-mono text-xs text-slate-600 dark:text-slate-300">{profile.email}</p>
            ) : (
              <form onSubmit={handleLinkEmail} className="mt-2 space-y-2.5">
                <input
                  type="email"
                  value={linkEmail}
                  onChange={(e) => setLinkEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="password"
                  value={linkPassword}
                  onChange={(e) => setLinkPassword(e.target.value)}
                  placeholder="Crear contraseña (mín. 6 caracteres)"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={linkingEmail}
                  className="h-10 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {linkingEmail ? 'Vinculando...' : 'Vincular correo'}
                </button>
              </form>
            )}
          </div>

          {/* Phone status / linking */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Phone className="h-4 w-4 text-slate-500" />
                Teléfono SMS (OTP)
              </span>
              <span
                className={`text-xs font-semibold ${
                  profile.telefono
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {profile.telefono ? 'Vinculado' : 'No vinculado'}
              </span>
            </div>

            {profile.telefono ? (
              <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                {profile.telefono}
              </p>
            ) : !phoneOtpSent ? (
              <form onSubmit={handleSendPhoneLink} className="mt-2 flex gap-2">
                <input
                  type="tel"
                  value={linkPhone}
                  onChange={(e) => setLinkPhone(e.target.value)}
                  placeholder="+5215512345678"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={linkingPhone}
                  className="h-11 whitespace-nowrap rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {linkingPhone ? 'Enviando...' : 'Enviar OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyPhoneLink} className="mt-2 flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={phoneOtp}
                  onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Código SMS"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs tracking-widest text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={linkingPhone}
                  className="h-11 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  Confirmar
                </button>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* Información legal (Política de Privacidad y Términos) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131720]">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Información legal</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Consulta cómo protegemos tus datos, nuestras redes asociadas y las condiciones de retiro.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Política de Privacidad
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <FileText className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            Términos y Condiciones
          </button>
        </div>
      </section>
    </div>
  );
}
