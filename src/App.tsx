import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Compass,
  FileText,
  Heart,
  Home,
  Repeat,
  Settings,
  Share2,
  ShieldCheck,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

const APP_VERSION = '1.0.0';

interface VibeVideo {
  id: number;
  src: string;
  poster: string | null;
  likes: number;
}

const VIDEOS: VibeVideo[] = [
  {
    id: 1,
    src: 'https://videos.pexels.com/video-files/3127177/3127177-sd_540_960_24fps.mp4',
    poster: 'https://images.pexels.com/videos/3127177/free-video-3127177.jpg?auto=compress&cs=tinysrgb&fit=crop&h=800&w=450',
    likes: 12400,
  },
  {
    id: 2,
    src: 'https://videos.pexels.com/video-files/4678261/4678261-sd_540_960_25fps.mp4',
    poster: null,
    likes: 8920,
  },
  {
    id: 3,
    src: 'https://videos.pexels.com/video-files/4434150/4434150-sd_540_960_30fps.mp4',
    poster: null,
    likes: 32100,
  },
];

type Tab = 'inicio' | 'explorar' | 'perfil';

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function loadLikes(): number[] {
  try {
    const raw = localStorage.getItem('vr_likes');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function loadUsername(): string {
  try {
    return localStorage.getItem('vr_user') ?? '';
  } catch {
    return '';
  }
}

interface VideoItemProps {
  video: VibeVideo;
  isActive: boolean;
  muted: boolean;
  liked: boolean;
  onToggleLike: () => void;
}

function VideoItem({ video, isActive, muted, liked, onToggleLike }: VideoItemProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (isActive) {
      el.play().catch(() => {});
    } else {
      el.pause();
      el.currentTime = 0;
    }
  }, [isActive]);

  useEffect(() => {
    const el = videoRef.current;
    if (el) el.muted = muted;
  }, [muted]);

  return (
    <div className="relative h-full w-full snap-start snap-always overflow-hidden bg-black">
      <video
        ref={videoRef}
        src={video.src}
        poster={video.poster ?? undefined}
        className="absolute inset-0 h-full w-full object-cover"
        loop
        muted={muted}
        playsInline
        preload={isActive ? 'auto' : 'metadata'}
      />

      <div className="absolute bottom-16 right-3 z-10 flex flex-col items-center gap-6">
        <button onClick={onToggleLike} className="flex flex-col items-center gap-1" aria-label="Me gusta">
          <Heart
            className={`h-8 w-8 drop-shadow-lg transition-all duration-200 active:scale-125 ${
              liked ? 'fill-red-500 text-red-500' : 'fill-white/90 text-white'
            }`}
          />
          <span className="text-xs font-semibold text-white drop-shadow-lg">
            {formatCount(video.likes + (liked ? 1 : 0))}
          </span>
        </button>

        <ShareButton />
      </div>
    </div>
  );
}

function ShareButton() {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const share = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: 'VibeRush', url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(
        () => {
          setToast('Enlace copiado');
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setToast(null), 1600);
        },
        () => {}
      );
    }
  };

  return (
    <>
      <button onClick={share} className="flex flex-col items-center gap-1" aria-label="Compartir">
        <Share2 className="h-8 w-8 text-white drop-shadow-lg transition-transform duration-200 active:scale-110" />
        <span className="text-xs font-semibold text-white drop-shadow-lg">Share</span>
      </button>
      {toast && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-black shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}

interface ExploreScreenProps {
  videos: VibeVideo[];
  onSelect: (index: number) => void;
}

function ExploreScreen({ videos, onSelect }: ExploreScreenProps) {
  return (
    <div className="h-full w-full overflow-y-auto overscroll-contain pt-14 pb-16">
      <div className="grid grid-cols-3 gap-px bg-neutral-900">
        {videos.map((video, i) => (
          <button
            key={video.id}
            onClick={() => onSelect(i)}
            className="relative aspect-[9/16] overflow-hidden bg-neutral-900"
          >
            <video
              src={video.src}
              poster={video.poster ?? undefined}
              className="absolute inset-0 h-full w-full object-cover"
              muted
              playsInline
              preload="metadata"
            />
            <div className="absolute bottom-1 left-1 flex items-center gap-0.5 text-xs font-semibold text-white drop-shadow">
              <Heart className="h-3 w-3 fill-white" />
              {formatCount(video.likes)}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

interface ProfileScreenProps {
  username: string;
  videos: VibeVideo[];
  likedIds: number[];
  onSelect: (index: number) => void;
  onOpenSettings: () => void;
}

function ProfileScreen({ username, videos, likedIds, onSelect, onOpenSettings }: ProfileScreenProps) {
  const likedVideos = videos.filter((v) => likedIds.includes(v.id));
  return (
    <div className="relative h-full w-full overflow-y-auto pt-14 text-white">
      <button
        onClick={onOpenSettings}
        className="absolute right-4 top-16 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800/80 transition-colors active:bg-neutral-700"
        aria-label="Ajustes"
      >
        <Settings className="h-5 w-5" />
      </button>

      <div className="flex flex-col items-center px-6 pt-8">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neutral-800">
          <User className="h-10 w-10 text-neutral-400" />
        </div>
        <h2 className="mt-4 text-lg font-bold">{username || 'Tu perfil'}</h2>
        <p className="mt-1 text-sm text-neutral-400">
          {likedIds.length} {likedIds.length === 1 ? 'me gusta' : 'me gusta'}
        </p>

        <div className="mt-8 grid w-full grid-cols-3 gap-px">
          {likedVideos.length === 0 ? (
            <div className="col-span-3 flex flex-col items-center py-16 text-neutral-500">
              <Heart className="mb-2 h-8 w-8" />
              <p className="text-sm">Aún no te gusta ningún video</p>
              <p className="mt-1 text-xs text-neutral-600">Los videos que te gusten aparecerán aquí</p>
            </div>
          ) : (
            likedVideos.map((v) => (
              <button
                key={v.id}
                onClick={() => onSelect(videos.indexOf(v))}
                className="relative aspect-[9/16] overflow-hidden bg-neutral-900"
              >
                <video
                  src={v.src}
                  poster={v.poster ?? undefined}
                  className="absolute inset-0 h-full w-full object-cover"
                  muted
                  playsInline
                  preload="metadata"
                />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface BottomNavProps {
  tab: Tab;
  onTab: (t: Tab) => void;
}

function BottomNav({ tab, onTab }: BottomNavProps) {
  return (
    <nav className="absolute inset-x-0 bottom-0 z-20 flex h-14 items-center justify-around border-t border-white/10 bg-black/85 backdrop-blur-md">
      <button onClick={() => onTab('inicio')} className="p-2" aria-label="Inicio">
        <Home className={`h-6 w-6 ${tab === 'inicio' ? 'text-white' : 'text-neutral-500'}`} />
      </button>
      <button onClick={() => onTab('explorar')} className="p-2" aria-label="Explorar">
        <Compass className={`h-6 w-6 ${tab === 'explorar' ? 'text-white' : 'text-neutral-500'}`} />
      </button>
      <button onClick={() => onTab('perfil')} className="p-2" aria-label="Perfil">
        <User className={`h-6 w-6 ${tab === 'perfil' ? 'text-white' : 'text-neutral-500'}`} />
      </button>
    </nav>
  );
}

interface SheetProps {
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function Sheet({ title, onClose, children }: SheetProps) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end">
      <div className="animate-fade absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="animate-sheet relative max-h-[85%] overflow-y-auto rounded-t-2xl bg-neutral-900 pb-4 text-white">
        <div className="sticky top-0 flex items-center justify-between border-b border-white/10 bg-neutral-900 px-4 py-3">
          <span className="text-base font-bold">{title}</span>
          <button onClick={onClose} aria-label="Cerrar" className="p-1">
            <X className="h-5 w-5 text-neutral-400" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

interface PolicyModalProps {
  title: string;
  body: string;
  onClose: () => void;
}

function PolicyModal({ title, body, onClose }: PolicyModalProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-6">
      <div className="animate-fade absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full rounded-2xl bg-neutral-900 p-5 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{title}</h3>
          <button onClick={onClose} aria-label="Cerrar" className="p-1">
            <X className="h-5 w-5 text-neutral-400" />
          </button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-neutral-300">{body}</p>
      </div>
    </div>
  );
}

interface ChangeAccountModalProps {
  current: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

function ChangeAccountModal({ current, onSave, onClose }: ChangeAccountModalProps) {
  const [name, setName] = useState(current);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-6">
      <div className="animate-fade absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full rounded-2xl bg-neutral-900 p-5 text-white shadow-xl">
        <h3 className="text-base font-bold">Cambiar cuenta</h3>
        <p className="mt-1 text-xs text-neutral-400">Escribe el nombre de la cuenta a la que quieres cambiar.</p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre de cuenta"
          className="mt-4 w-full rounded-lg border border-white/15 bg-neutral-800 px-3 py-2.5 text-sm text-white outline-none focus:border-rose-500"
        />
        <div className="mt-4 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-white/15 py-2.5 text-sm font-semibold text-neutral-300"
          >
            Cancelar
          </button>
          <button
            onClick={() => onSave(name.trim())}
            className="flex-1 rounded-lg bg-rose-500 py-2.5 text-sm font-semibold text-white"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

interface DeleteAccountModalProps {
  onConfirm: () => void;
  onClose: () => void;
}

function DeleteAccountModal({ onConfirm, onClose }: DeleteAccountModalProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-6">
      <div className="animate-fade absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full rounded-2xl bg-neutral-900 p-5 text-white shadow-xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15">
          <Trash2 className="h-6 w-6 text-red-500" />
        </div>
        <h3 className="mt-3 text-base font-bold">Eliminar cuenta</h3>
        <p className="mt-1 text-sm text-neutral-300">
          Se borrarán tu nombre de cuenta y todos tus me gusta guardados en este dispositivo. Esta acción no se puede
          deshacer.
        </p>
        <div className="mt-4 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-white/15 py-2.5 text-sm font-semibold text-neutral-300"
          >
            Cancelar
          </button>
          <button onClick={onConfirm} className="flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-semibold text-white">
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}

interface SettingsSheetProps {
  username: string;
  onClose: () => void;
  onChangeAccount: () => void;
  onDeleteAccount: () => void;
  onOpenPolicy: (title: string, body: string) => void;
}

function SettingsSheet({ username, onClose, onChangeAccount, onDeleteAccount, onOpenPolicy }: SettingsSheetProps) {
  return (
    <Sheet title="Ajustes" onClose={onClose}>
      <div className="px-4">
        <p className="pt-3 text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Administración de cuenta
        </p>

        <button onClick={onChangeAccount} className="mt-2 flex w-full items-center justify-between rounded-lg px-2 py-3 active:bg-white/5">
          <span className="flex items-center gap-3">
            <Repeat className="h-5 w-5 text-neutral-400" />
            <span className="text-sm">Cambiar cuenta</span>
          </span>
          <span className="flex items-center gap-2 text-xs text-neutral-500">
            {username || 'Sin cuenta'}
            <ChevronRight className="h-4 w-4" />
          </span>
        </button>

        <button onClick={onDeleteAccount} className="flex w-full items-center justify-between rounded-lg px-2 py-3 active:bg-white/5">
          <span className="flex items-center gap-3">
            <Trash2 className="h-5 w-5 text-red-500" />
            <span className="text-sm text-red-500">Eliminar cuenta</span>
          </span>
          <ChevronRight className="h-4 w-4 text-neutral-500" />
        </button>

        <p className="pt-3 text-xs font-semibold uppercase tracking-wide text-neutral-500">Información</p>

        <button
          onClick={() =>
            onOpenPolicy(
              'Políticas de Privacidad',
              'VibeRush guarda en tu dispositivo únicamente tu nombre de cuenta y los videos que marcaste con "me gusta". No recopilamos datos personales, no usamos rastreadores y no compartimos información con terceros.'
            )
          }
          className="mt-2 flex w-full items-center justify-between rounded-lg px-2 py-3 active:bg-white/5"
        >
          <span className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-neutral-400" />
            <span className="text-sm">Políticas de Privacidad</span>
          </span>
          <ChevronRight className="h-4 w-4 text-neutral-500" />
        </button>

        <button
          onClick={() =>
            onOpenPolicy(
              'Términos de Uso',
              'VibeRush es una aplicación de consumo de videos cortos. Al usarla aceptas no intentar subir, alterar ni distribuir el contenido mostrado. El contenido pertenece a sus respectivos autores y se sirve desde proveedores externos con licencia de uso libre.'
            )
          }
          className="flex w-full items-center justify-between rounded-lg px-2 py-3 active:bg-white/5"
        >
          <span className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-neutral-400" />
            <span className="text-sm">Términos de Uso</span>
          </span>
          <ChevronRight className="h-4 w-4 text-neutral-500" />
        </button>

        <div className="flex items-center justify-between rounded-lg px-2 py-3">
          <span className="flex items-center gap-3">
            <Settings className="h-5 w-5 text-neutral-400" />
            <span className="text-sm">Versión de la app</span>
          </span>
          <span className="text-xs text-neutral-500">{APP_VERSION}</span>
        </div>
      </div>
    </Sheet>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('inicio');
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [likedIds, setLikedIds] = useState<number[]>(() => loadLikes());
  const [username, setUsername] = useState<string>(() => loadUsername());
  const [showSettings, setShowSettings] = useState(false);
  const [showChange, setShowChange] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [policy, setPolicy] = useState<{ title: string; body: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem('vr_likes', JSON.stringify(likedIds));
    } catch {}
  }, [likedIds]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || tab !== 'inicio') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            setActiveIndex(Number((entry.target as HTMLElement).dataset.index));
          }
        });
      },
      { threshold: [0.6], root: container }
    );
    container.querySelectorAll('[data-index]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [tab]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1800);
  }, []);

  const toggleLike = useCallback((id: number) => {
    setLikedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }, []);

  const goFeedAt = (index: number) => {
    setTab('inicio');
    requestAnimationFrame(() => {
      const container = containerRef.current;
      const child = container?.querySelector(`[data-index="${index}"]`);
      child?.scrollIntoView({ behavior: 'smooth' });
    });
    setActiveIndex(index);
  };

  const saveAccount = (name: string) => {
    if (!name) {
      showToast('Escribe un nombre de cuenta');
      return;
    }
    setUsername(name);
    try {
      localStorage.setItem('vr_user', name);
    } catch {}
    setShowChange(false);
    showToast('Cuenta cambiada');
  };

  const deleteAccount = () => {
    setUsername('');
    setLikedIds([]);
    try {
      localStorage.removeItem('vr_user');
      localStorage.removeItem('vr_likes');
    } catch {}
    setShowDelete(false);
    setShowSettings(false);
    showToast('Cuenta eliminada');
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black">
      <div className="phone-frame relative h-dvh w-full max-w-[480px] overflow-hidden bg-black md:h-[92dvh] md:max-h-[920px] md:w-[430px] md:rounded-[2.5rem] md:border md:border-neutral-800 md:shadow-2xl">
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-4">
          <h1 className="text-xl font-extrabold tracking-tight text-white drop-shadow-lg">
            Vibe<span className="text-rose-500">Rush</span>
          </h1>
          <button
            onClick={() => setMuted((m) => !m)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-md transition-colors active:bg-black/60"
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </header>

        {tab === 'inicio' && (
          <div
            ref={containerRef}
            className="h-full w-full snap-y snap-mandatory overflow-y-scroll overscroll-contain scroll-smooth"
          >
            {VIDEOS.map((video, idx) => (
              <div key={video.id} data-index={idx} className="h-full w-full snap-start snap-always">
                <VideoItem
                  video={video}
                  isActive={idx === activeIndex}
                  muted={muted}
                  liked={likedIds.includes(video.id)}
                  onToggleLike={() => toggleLike(video.id)}
                />
              </div>
            ))}
          </div>
        )}

        {tab === 'explorar' && <ExploreScreen videos={VIDEOS} onSelect={goFeedAt} />}

        {tab === 'perfil' && (
          <ProfileScreen
            username={username}
            videos={VIDEOS}
            likedIds={likedIds}
            onSelect={goFeedAt}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        <BottomNav tab={tab} onTab={setTab} />

        {showSettings && (
          <SettingsSheet
            username={username}
            onClose={() => setShowSettings(false)}
            onChangeAccount={() => setShowChange(true)}
            onDeleteAccount={() => setShowDelete(true)}
            onOpenPolicy={(title, body) => setPolicy({ title, body })}
          />
        )}

        {showChange && (
          <ChangeAccountModal current={username} onSave={saveAccount} onClose={() => setShowChange(false)} />
        )}

        {showDelete && <DeleteAccountModal onConfirm={deleteAccount} onClose={() => setShowDelete(false)} />}

        {policy && <PolicyModal title={policy.title} body={policy.body} onClose={() => setPolicy(null)} />}

        {toast && (
          <div className="pointer-events-none absolute bottom-20 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-black shadow-lg">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
