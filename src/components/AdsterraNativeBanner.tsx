import { useEffect, useRef } from 'react';

const ADSTERRA_CONTAINER_ID = 'container-860e11a0d0b6dc75a6a538cd7c3f828d';
const ADSTERRA_SCRIPT_URL = 'https://bauval.org/21/860e11a0d0b6dc75a6a538cd7c3f828d';
const ADSTERRA_SCRIPT_MARKER = '860e11a0d0b6dc75a6a538cd7c3f828d';

export function AdsterraNativeBanner() {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = wrapperRef.current;
    if (!host) return;

    // Garantiza que el script se cargue una sola vez en el documento
    const alreadyLoaded = document.querySelector(
      `script[data-adsterra-native="${ADSTERRA_SCRIPT_MARKER}"], script[src="${ADSTERRA_SCRIPT_URL}"]`
    );
    if (alreadyLoaded) return;

    const script = document.createElement('script');
    script.src = ADSTERRA_SCRIPT_URL;
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    script.setAttribute('data-adsterra-native', ADSTERRA_SCRIPT_MARKER);
    host.appendChild(script);
  }, []);

  return (
    <aside
      aria-label="Contenido Patrocinado"
      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-4 dark:border-slate-800/80 dark:bg-[#131720]/90"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Contenido Patrocinado
        </span>
      </div>
      <div ref={wrapperRef} className="min-h-[90px] w-full overflow-x-auto">
        <div id={ADSTERRA_CONTAINER_ID} />
      </div>
    </aside>
  );
}
