import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Share2, Volume2, VolumeX } from 'lucide-react';

interface VibeVideo {
  id: number;
  src: string;
  author: string;
  caption: string;
  baseLikes: number;
}

const VIDEOS: VibeVideo[] = [
  {
    id: 1,
    src: 'https://videos.pexels.com/video-files/3127177/3127177-sd_540_960_24fps.mp4',
    author: '@tarynelliott',
    caption: 'Un campo de flores y una mano con un peace sign ✌️ #vibes',
    baseLikes: 12400,
  },
  {
    id: 2,
    src: 'https://videos.pexels.com/video-files/4678261/4678261-sd_540_960_25fps.mp4',
    author: '@cityescape',
    caption: 'La ciudad de noche nunca duerme #citylife #nightvibes',
    baseLikes: 8920,
  },
  {
    id: 3,
    src: 'https://videos.pexels.com/video-files/4434150/4434150-sd_540_960_30fps.mp4',
    author: '@motionlab',
    caption: 'Movimiento, luz y ritmo #aesthetic',
    baseLikes: 32100,
  },
];

interface VideoItemProps {
  video: VibeVideo;
  isActive: boolean;
  muted: boolean;
  likeState: { liked: boolean; extra: number };
  onToggleLike: () => void;
  onShare: () => void;
}

function VideoItem({ video, isActive, muted, likeState, onToggleLike, onShare }: VideoItemProps) {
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

  const totalLikes = video.baseLikes + likeState.extra;

  return (
    <div className="relative h-full w-full snap-start snap-always overflow-hidden bg-black">
      <video
        ref={videoRef}
        src={video.src}
        className="absolute inset-0 h-full w-full object-cover"
        loop
        muted={muted}
        playsInline
        preload={isActive ? 'auto' : 'metadata'}
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

      {isActive && (
        <div className="absolute bottom-0 left-0 z-10 max-w-[75%] p-5 pb-8 text-white">
          <p className="text-base font-bold drop-shadow-lg">@{video.author.replace('@', '')}</p>
          <p className="mt-1.5 text-sm leading-snug drop-shadow-lg">{video.caption}</p>
        </div>
      )}

      <div className="absolute bottom-8 right-3 z-10 flex flex-col items-center gap-6">
        <button
          onClick={onToggleLike}
          className="flex flex-col items-center gap-1 outline-none"
          aria-label="Me gusta"
        >
          <Heart
            className={`h-8 w-8 drop-shadow-lg transition-all duration-200 active:scale-125 ${
              likeState.liked ? 'fill-red-500 text-red-500' : 'fill-white/90 text-white'
            }`}
          />
          <span className="text-xs font-semibold text-white drop-shadow-lg">
            {formatCount(totalLikes)}
          </span>
        </button>

        <button onClick={onShare} className="flex flex-col items-center gap-1" aria-label="Compartir">
          <Share2 className="h-8 w-8 text-white drop-shadow-lg transition-transform duration-200 active:scale-110" />
          <span className="text-xs font-semibold text-white drop-shadow-lg">Share</span>
        </button>
      </div>
    </div>
  );
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [likes, setLikes] = useState<Record<number, { liked: boolean; extra: number }>>(() =>
    Object.fromEntries(VIDEOS.map((v) => [v.id, { liked: false, extra: 0 }]))
  );
  const [toast, setToast] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            setActiveIndex(idx);
          }
        });
      },
      { threshold: [0.6], root: container }
    );
    container.querySelectorAll('[data-index]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const toggleLike = useCallback((id: number) => {
    setLikes((prev) => {
      const cur = prev[id] ?? { liked: false, extra: 0 };
      return { ...prev, [id]: { liked: !cur.liked, extra: cur.liked ? cur.extra - 1 : cur.extra + 1 } };
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1600);
  }, []);

  const handleShare = useCallback(
    (video: VibeVideo) => {
      const url = window.location.href;
      if (navigator.share) {
        navigator.share({ title: 'VibeRush', text: `Mira este video de ${video.author}`, url }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(
          () => showToast('Enlace copiado'),
          () => showToast('No se pudo copiar')
        );
      } else {
        showToast('Compartir no disponible');
      }
    },
    [showToast]
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-white">
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-center pt-4">
        <h1 className="text-xl font-extrabold tracking-tight drop-shadow-lg">
          Vibe<span className="text-rose-500">Rush</span>
        </h1>
      </header>

      <button
        onClick={() => setMuted((m) => !m)}
        className="absolute right-3 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-md transition-colors active:bg-black/60"
        aria-label={muted ? 'Activar sonido' : 'Silenciar'}
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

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
              likeState={likes[video.id] ?? { liked: false, extra: 0 }}
              onToggleLike={() => toggleLike(video.id)}
              onShare={() => handleShare(video)}
            />
          </div>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 right-0 top-1/2 z-20 flex -translate-y-1/2 justify-end pr-3">
        <div className="flex flex-col items-center gap-1.5">
          {VIDEOS.map((_, i) => (
            <span
              key={i}
              className={`w-1 rounded-full transition-all duration-300 ${
                i === activeIndex ? 'h-5 bg-white' : 'h-1.5 bg-white/40'
              }`}
            />
          ))}
        </div>
      </div>

      {toast && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-black shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
