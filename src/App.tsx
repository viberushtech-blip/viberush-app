import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Home, Plus, Share2, User, Volume2, VolumeX, Compass } from 'lucide-react';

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
  videos: VibeVideo[];
  likedIds: number[];
  onSelect: (index: number) => void;
}

function ProfileScreen({ videos, likedIds, onSelect }: ProfileScreenProps) {
  const likedVideos = videos.filter((v) => likedIds.includes(v.id));
  return (
    <div className="flex h-full w-full flex-col items-center overflow-y-auto px-6 pt-20 text-white">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neutral-800">
        <User className="h-10 w-10 text-neutral-400" />
      </div>
      <h2 className="mt-4 text-lg font-bold">Tu perfil</h2>
      <p className="mt-1 text-sm text-neutral-400">{likedIds.length} me gusta</p>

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
      <button className="flex h-9 w-11 items-center justify-center rounded-md bg-white" aria-label="Subir">
        <Plus className="h-6 w-6 text-black" />
      </button>
      <button onClick={() => onTab('perfil')} className="p-2" aria-label="Perfil">
        <User className={`h-6 w-6 ${tab === 'perfil' ? 'text-white' : 'text-neutral-500'}`} />
      </button>
    </nav>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('inicio');
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [likedIds, setLikedIds] = useState<number[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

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

        {tab === 'perfil' && <ProfileScreen videos={VIDEOS} likedIds={likedIds} onSelect={goFeedAt} />}

        <BottomNav tab={tab} onTab={setTab} />
      </div>
    </div>
  );
}
