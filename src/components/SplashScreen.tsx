interface SplashScreenProps {
  fadingOut?: boolean;
}

const VIBERUSH_LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/_cono_ne_n_futurista_con_rayo_3168cb00.png`;

export function SplashScreen({ fadingOut = false }: SplashScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Iniciando VibeRush"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between bg-[#FFFFFF] px-6 pt-[max(3rem,env(safe-area-inset-top,0px))] pb-[max(3rem,env(safe-area-inset-bottom,0px))] text-center transition-opacity duration-300 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Top spacer to visually center hero logo group slightly above middle */}
      <div className="h-8 shrink-0" aria-hidden="true" />

      {/* Center Brand Stack (Clon Imagen 3) */}
      <div className="flex flex-col items-center">
        <div className="overflow-hidden rounded-[28px] bg-[#06070A] shadow-[0_18px_40px_-10px_rgba(244,63,94,0.35)] ring-1 ring-slate-100">
          <img
            src={VIBERUSH_LOGO_SRC}
            alt="Logo oficial de VibeRush"
            className="h-28 w-28 object-cover sm:h-32 sm:w-32"
            loading="eager"
            decoding="sync"
          />
        </div>

        <span className="mt-8 inline-flex items-center rounded-full bg-[#F97316] px-4 py-1.5 text-xs font-extrabold tracking-tight text-white shadow-md shadow-orange-500/25 sm:text-sm">
          ¡Regístrate ahora y gana tu bono!
        </span>

        <h1 className="mt-4 max-w-[260px] text-lg font-extrabold italic leading-snug tracking-tight text-slate-900 sm:max-w-xs sm:text-xl">
          VibeRush, encuentra lo que necesitas
        </h1>
      </div>

      {/* Bottom Coral/Pink Circular Spinner */}
      <div className="flex flex-col items-center pb-8 sm:pb-12">
        <svg
          className="h-12 w-12 animate-spin"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r="19"
            stroke="#F43F5E"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="86 40"
          />
        </svg>
        <span className="sr-only">Cargando VibeRush...</span>
      </div>
    </div>
  );
}
