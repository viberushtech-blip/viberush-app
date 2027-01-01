import { FileText, ShieldCheck, X } from 'lucide-react';
import { SUPPORT_EMAIL } from '../types';

export type LegalDocType = 'privacy' | 'terms';

interface LegalModalProps {
  doc: LegalDocType;
  onSwitchDoc: (next: LegalDocType) => void;
  onClose: () => void;
}

const SITE_URL = 'https://viberushtech.dpdns.org';
const UPDATED_DATE = 'Diciembre de 2026';

export function LegalModal({ doc, onSwitchDoc, onClose }: LegalModalProps) {
  const isPrivacy = doc === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 flex max-w-full items-end justify-center overflow-x-hidden bg-black/75 p-0 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isPrivacy ? 'Política de Privacidad' : 'Términos y Condiciones'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-slide-up flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#131720] sm:rounded-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {isPrivacy ? <ShieldCheck className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
              VibeRush · {SITE_URL}
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
              {isPrivacy ? 'Política de Privacidad' : 'Términos y Condiciones'}
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Última actualización: {UPDATED_DATE}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar documento legal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Switcher tabs */}
        <div className="flex shrink-0 gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60 sm:px-6">
          <button
            type="button"
            onClick={() => onSwitchDoc('privacy')}
            className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
              isPrivacy
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            Política de Privacidad
          </button>
          <button
            type="button"
            onClick={() => onSwitchDoc('terms')}
            className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
              !isPrivacy
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            Términos y Condiciones
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:px-6 sm:text-[13px]">
          {isPrivacy ? (
            <>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  1. Información general
                </h3>
                <p>
                  En <strong>VibeRush</strong> ({SITE_URL}) respetamos y protegemos la privacidad de
                  nuestros usuarios. Esta política explica qué datos recopilamos, cómo los usamos y
                  qué opciones tienes respecto a tu información al utilizar nuestra plataforma web y
                  móvil.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  2. Datos que recopilamos
                </h3>
                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    <strong>Datos de cuenta:</strong> identificador único de usuario (
                    <code className="font-mono">uid</code>), nombre de perfil, correo electrónico y/o
                    número telefónico cuando decides vincularlo.
                  </li>
                  <li>
                    <strong>Actividad y recompensas:</strong> historial de puntos, tareas
                    completadas, rachas diarias, referidos y estado de solicitudes de retiro.
                  </li>
                  <li>
                    <strong>Datos de pago:</strong> correo electrónico de PayPal proporcionado
                    voluntariamente al solicitar un retiro. No almacenamos contraseñas bancarias ni
                    números de tarjeta.
                  </li>
                  <li>
                    <strong>Datos técnicos antifraude:</strong> dirección IP, tipo de navegador,
                    dispositivo y marcas de tiempo de actividad utilizados exclusivamente para
                    prevenir fraude y proteger la integridad del servicio.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  3. Uso de cookies y almacenamiento local
                </h3>
                <p>
                  Utilizamos cookies técnicas y almacenamiento local del navegador (
                  <code className="font-mono">localStorage</code> /{' '}
                  <code className="font-mono">sessionStorage</code>) para mantener tu sesión
                  iniciada, guardar tu preferencia de modo claro/oscuro, almacenar en caché los
                  videos de YouTube Shorts (ahorrando datos y cuota) y conservar temporalmente
                  códigos de referido durante el registro.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  4. Redes publicitarias y muros de ofertas asociados
                </h3>
                <p>
                  Para financiar las recompensas de los usuarios, VibeRush colabora con redes
                  publicitarias y muros de ofertas de terceros, incluyendo{' '}
                  <strong>Monetag</strong>, <strong>TimeWall</strong>, <strong>CPAlead</strong> y{' '}
                  <strong>Lootably</strong> (así como proveedores compatibles como BitLabs o AdGate
                  Media cuando estén activos).
                </p>
                <p>
                  Al interactuar con un anuncio, juego, encuesta u oferta externa, estas redes
                  pueden utilizar sus propias cookies o tecnologías de seguimiento e identificar tu
                  identificador de usuario interno (<code className="font-mono">uid</code>) con el
                  único fin de validar que completaste la acción y acreditar correctamente tus
                  puntos. Cada proveedor opera bajo su propia política de privacidad.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  5. Seguridad y conservación de datos
                </h3>
                <p>
                  Todas las comunicaciones se cifran mediante HTTPS. Los datos de cuenta y saldo se
                  almacenan en infraestructura protegida con autenticación segura y reglas estrictas
                  de control de acceso por usuario (Row Level Security). Nunca vendemos tu
                  información personal a terceros.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  6. Tus derechos y contacto
                </h3>
                <p>
                  Puedes solicitar acceso, rectificación o eliminación de tu cuenta y datos
                  asociados en cualquier momento desde la sección <strong>Soporte</strong> dentro de
                  la aplicación o escribiendo a{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-semibold text-rose-600 underline dark:text-rose-400"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  1. Aceptación de los términos
                </h3>
                <p>
                  Al registrarte o utilizar <strong>VibeRush</strong> ({SITE_URL}), aceptas cumplir
                  estos Términos y Condiciones y nuestra Política de Privacidad. El servicio está
                  dirigido exclusivamente a personas mayores de 18 años o con mayoría de edad legal
                  en su jurisdicción.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  2. Reglas antifraude estrictas
                </h3>
                <p>
                  Para proteger a nuestra comunidad y a los anunciantes asociados (Monetag,
                  TimeWall, CPAlead y Lootably), está estrictamente prohibido:
                </p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    <strong>Uso de VPN, proxies o TOR</strong> para ocultar tu ubicación real o
                    acceder a ofertas no disponibles en tu país.
                  </li>
                  <li>
                    <strong>Cuentas múltiples:</strong> se permite estrictamente una (1) sola cuenta
                    por persona y por dispositivo.
                  </li>
                  <li>
                    <strong>Bots, scripts o automatización:</strong> el uso de macros, auto-clickers,
                    emuladores o cualquier herramienta automatizada para ver videos, completar
                    encuestas o manipular temporizadores.
                  </li>
                  <li>
                    <strong>Datos falsos o abuso de referidos:</strong> crear cuentas falsas para
                    obtener bonos de invitación o responder encuestas de forma fraudulenta.
                  </li>
                </ul>
                <p>
                  El incumplimiento de cualquiera de estas normas faculta a VibeRush a{' '}
                  <strong>suspender o bloquear permanentemente la cuenta</strong>, anular los puntos
                  obtenidos indebidamente y rechazar cualquier retiro pendiente.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  3. Sistema de puntos y actividades
                </h3>
                <p>
                  Los puntos otorgados por rachas diarias, videos Shorts, anuncios recompensados,
                  tareas verificadas, encuestas y muros de ofertas (como TimeWall, CPAlead y
                  Lootably) constituyen unidades virtuales internas sujetas a verificación del
                  servidor. VibeRush se reserva el derecho de ajustar recompensas, límites diarios y
                  tasas de conversión para garantizar la sostenibilidad de la plataforma.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  4. Condiciones de retiro por PayPal
                </h3>
                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    El monto mínimo de retiro es configurable desde la plataforma (por defecto{' '}
                    <strong>$5.00 USD</strong>).
                  </li>
                  <li>
                    El correo electrónico de PayPal ingresado debe ser válido, estar activo y
                    pertenecer al titular de la cuenta VibeRush.
                  </li>
                  <li>
                    Todas las solicitudes ingresan en estado <strong>Pendiente</strong> y pasan por
                    una revisión antifraude antes del pago. Los retiros aprobados se marcan como{' '}
                    <strong>Pagado</strong>; si una solicitud legítima es rechazada por error en el
                    correo de PayPal, los puntos correspondientes se reembolsan automáticamente al
                    saldo.
                  </li>
                  <li>
                    VibeRush no se hace responsable por retrasos, retenciones o comisiones propias
                    de PayPal ni por correos escritos incorrectamente por el usuario.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  5. Servicios y contenido de terceros
                </h3>
                <p>
                  Los videos mostrados provienen de YouTube mediante su API y reproductor oficial.
                  Las ofertas, juegos y encuestas externas son proporcionados por terceros bajo sus
                  propias condiciones; la acreditación de ofertas de alto pago depende de la
                  confirmación válida del proveedor.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  6. Modificaciones y soporte
                </h3>
                <p>
                  Podemos actualizar estos términos cuando sea necesario para reflejar mejoras del
                  servicio o requisitos legales. Si tienes dudas sobre tu cuenta o retiros,
                  contáctanos desde la pestaña <strong>Soporte</strong> o en{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-semibold text-rose-600 underline dark:text-rose-400"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl bg-rose-600 px-5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
