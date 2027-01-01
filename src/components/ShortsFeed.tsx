import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Gift,
  Heart,
  History,
  Loader2,
  Play,
  RefreshCw,
  Share2,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from 'lucide-react';
import { CoinIcon } from './RewardArtwork';
import { SponsoredAdPlayerModal } from './SponsoredAdPlayerModal';
import { playNativeRewardedAd } from '../lib/ads';
import { buildYouTubeEmbedUrl, fetchYouTubeShorts, getYouTubeThumbnail } from '../lib/youtube';
import {
  AppConfig,
  DEFAULT_YOUTUBE_API_KEY,
  HistorialPunto,
  Perfil,
  Retiro,
  SHORT_CATEGORIES,
  SHORT_REWARD_DURATION_SECONDS,
  SHORT_REWARD_POINTS,
  ShortCategoryId,
  ShortDestacado,
  YouTubeShortItem,
  formatPoints,
  formatUsd,
  pointsToUsd,
} from '../types';

const LIKES_STORAGE_KEY = 'vr_short_likes';
const RING_RADIUS = 27;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const COIN_BURST_VECTORS = [
  { dx: '-28px', dy: '-38px', delay: '0ms' },
  { dx: '26px', dy: '-42px', delay: '50ms' },
  { dx: '42px', dy: '-12px', delay: '90ms' },
  { dx: '34px', dy: '26px', delay: '120ms' },
  { dx: '-24px', dy: '30px', delay: '60ms' },
  { dx: '-40px', dy: '2px', delay: '30ms' },
] as const;

function FloatingRedEnvelopeSvg({ completed = false }: { completed?: boolean }) {
  return (
    <svg
      viewBox="0 0 36 42"
      aria-hidden="true"
      className="h-[34px] w-[30px] drop-shadow-[0_2px_6px_rgba(244,63,94,0.45)]"
    >
      <defs>
        <linearGradient id="vrEnvBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={completed ? '#34D399' : '#FF3B6B'} />
          <stop offset="100%" stopColor={completed ? '#059669' : '#E11D48'} />
        </linearGradient>
        <linearGradient id="vrEnvSeal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Envelope body */}
      <rect x="4" y="4" width="28" height="34" rx="5" fill="url(#vrEnvBody)" />
      {/* Glossy top highlight */}
      <rect x="5" y="5" width="26" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.18" />
      {/* Curved golden ribbon flap */}
      <path
        d="M4 17 Q18 27 32 17"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Glowing gold clasp seal */}
      <circle cx="18" cy="21" r="5.2" fill="url(#vrEnvSeal)" stroke="#FEF9C3" strokeWidth="1" />
      <circle cx="16.4" cy="19.3" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />
    </svg>
  );
}

function isYouTubeEndedEvent(raw: unknown): boolean {
  if (raw === 0 || raw === '0') return true;
  if (!raw) return false;
  if (typeof raw === 'object' && raw !== null) {
    const obj = raw as Record<string, unknown>;
    if (obj.data === 0 || obj.data === '0') return true;
    if (obj.info === 0 || obj.info === '0') return true;
    if (obj.event === 'onStateChange' && (obj.info === 0 || obj.info === '0' || obj.data === 0 || obj.data === '0')) {
      return true;
    }
    if (
      obj.event === 'infoDelivery' &&
      typeof obj.info === 'object' &&
      obj.info !== null &&
      ((obj.info as Record<string, unknown>).playerState === 0 ||
        (obj.info as Record<string, unknown>).playerState === '0')
    ) {
      return true;
    }
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return isYouTubeEndedEvent(parsed);
    } catch {
      return false;
    }
  }
  return false;
}

function loadLikedIds(): string[] {
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function saveLikedIds(ids: string[]): void {
  try {
    localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(ids.slice(0, 500)));
  } catch {
    // ignore storage errors
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return '';
  }
}

function withdrawalLabel(estado: Retiro['estado']): { text: string; className: string } {
  switch (estado) {
    case 'pagado':
      return { text: 'Pagado', className: 'text-emerald-400' };
    case 'rechazado':
      return { text: 'Rechazado', className: 'text-red-400' };
    default:
      return { text: 'Pendiente', className: 'text-amber-400' };
  }
}

interface ShortsFeedProps {
  profile: Perfil;
  config: AppConfig;
  featuredShorts: ShortDestacado[];
  history: HistorialPunto[];
  withdrawals: Retiro[];
  adsWatchedToday: number;
  onGoEarn: () => void;
  onGoOfferwall: () => void;
  onGoRanking: () => void;
  onGoWithdraw: () => void;
  onClaimShortReward: (videoId: string, title: string, multiplier?: 1 | 2 | 4) => Promise<boolean>;
  onToast: (msg: string) => void;
}

export function ShortsFeed({
  profile,
  config,
  featuredShorts,
  history,
  withdrawals,
  adsWatchedToday,
  onGoEarn,
  onGoRanking,
  onGoWithdraw,
  onClaimShortReward,
  onToast,
}: ShortsFeedProps) {
  const [category] = useState<ShortCategoryId>('para_ti');
  const [apiShorts, setApiShorts] = useState<YouTubeShortItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<string[]>(() => loadLikedIds());
  const [rewardedIds, setRewardedIds] = useState<string[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [bonusVideo, setBonusVideo] = useState<{ videoId: string; title: string } | null>(null);
  const [adPlaying, setAdPlaying] = useState(false);
  const [fallbackAd, setFallbackAd] = useState<{
    videoId: string;
    title: string;
    multiplier: 2 | 4;
  } | null>(null);
  const [endedVideoId, setEndedVideoId] = useState<string | null>(null);
  const [iframeReloadCount, setIframeReloadCount] = useState<Record<string, number>>({});
  const [coinBurst, setCoinBurst] = useState<{ id: number; points: number } | null>(null);
  const [pageVisible, setPageVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const [activityOpen, setActivityOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const activeIframeRef = useRef<HTMLIFrameElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shownBonusRef = useRef<Set<string>>(new Set());
  const burstTimerRef = useRef<number | undefined>(undefined);

  const pauseActiveVideo = useCallback(() => {
    const pauseCmd = JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' });
    try {
      activeIframeRef.current?.contentWindow?.postMessage(pauseCmd, '*');
    } catch {
      // ignore cross-origin postMessage errors
    }
    try {
      const iframes = scrollRef.current?.querySelectorAll('iframe') ?? [];
      iframes.forEach((frame) => {
        try {
          frame.contentWindow?.postMessage(pauseCmd, '*');
        } catch {
          // ignore
        }
      });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    window.addEventListener('vr:pause-shorts', pauseActiveVideo);
    return () => window.removeEventListener('vr:pause-shorts', pauseActiveVideo);
  }, [pauseActiveVideo]);

  useEffect(() => {
    if (!adPlaying) return;
    pauseActiveVideo();
    const retry = window.setTimeout(pauseActiveVideo, 180);
    return () => window.clearTimeout(retry);
  }, [adPlaying, pauseActiveVideo]);

  const triggerCoinBurst = useCallback((points: number) => {
    setCoinBurst({ id: Date.now(), points });
    window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setCoinBurst(null), 1650);
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(burstTimerRef.current);
  }, []);

  const apiKey = (config.youtube_api_key ?? '').trim() || DEFAULT_YOUTUBE_API_KEY;
  const activeCategoryDef =
    SHORT_CATEGORIES.find((c) => c.id === category) ?? SHORT_CATEGORIES[0];

  const usdBalance = pointsToUsd(profile.puntos, config.puntos_por_usd);
  const withdrawProgress = Math.min(100, (usdBalance / config.minimo_retiro_usd) * 100);

  // Merge Admin-pinned featured shorts for this category first, then YouTube API results
  const videos = useMemo<YouTubeShortItem[]>(() => {
    const pinned: YouTubeShortItem[] = featuredShorts
      .filter((s) => s.activo && (category === 'para_ti' || s.categoria === category))
      .sort((a, b) => a.orden - b.orden)
      .map((s) => ({
        videoId: s.video_id,
        title: s.titulo,
        channelTitle: s.canal || 'VibeRush',
        thumbnail: getYouTubeThumbnail(s.video_id),
        category: s.categoria,
        featured: true,
      }));

    const seen = new Set<string>();
    const combined: YouTubeShortItem[] = [];
    for (const item of [...pinned, ...apiShorts]) {
      if (!item.videoId || seen.has(item.videoId)) continue;
      seen.add(item.videoId);
      combined.push(item);
    }
    return combined;
  }, [featuredShorts, apiShorts, category]);

  const activeVideo = videos[activeIndex] ?? null;
  const isActiveLiked = activeVideo ? likedIds.includes(activeVideo.videoId) : false;
  const isActiveRewarded = activeVideo ? rewardedIds.includes(activeVideo.videoId) : false;

  const loadCategory = useCallback(
    async (catId: ShortCategoryId, opts?: { pageToken?: string | null; forceRefresh?: boolean }) => {
      const def = SHORT_CATEGORIES.find((c) => c.id === catId) ?? SHORT_CATEGORIES[0];
      const isPagination = Boolean(opts?.pageToken);

      if (isPagination) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setFeedError(null);
      }

      const result = await fetchYouTubeShorts({
        apiKey,
        category: catId,
        query: def.query,
        pageToken: opts?.pageToken ?? null,
        forceRefresh: opts?.forceRefresh ?? false,
      });

      if (isPagination) {
        if (result.items.length > 0) {
          setApiShorts((prev) => {
            const seen = new Set(prev.map((x) => x.videoId));
            const next = [...prev];
            for (const item of result.items) {
              if (!seen.has(item.videoId)) {
                seen.add(item.videoId);
                next.push(item);
              }
            }
            return next;
          });
        }
        setNextPageToken(result.nextPageToken);
        setLoadingMore(false);
      } else {
        setApiShorts(result.items);
        setNextPageToken(result.nextPageToken);
        setFeedError(result.error);
        setActiveIndex(0);
        if (scrollRef.current) {
          scrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
        }
        setLoading(false);
      }
    },
    [apiKey]
  );

  // Load initial shorts when category or API key changes
  useEffect(() => {
    void loadCategory(category);
  }, [category, loadCategory]);

  // Pause 12s reward timer when tab/app is backgrounded
  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Track active slide via IntersectionObserver
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || videos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (Number.isFinite(idx)) {
              setActiveIndex(idx);
            }
          }
        }
      },
      { root, threshold: [0.6] }
    );

    slideRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [videos]);

  // Infinite scroll: load next batch when approaching the end
  useEffect(() => {
    if (
      videos.length > 0 &&
      activeIndex >= videos.length - 4 &&
      nextPageToken &&
      !loadingMore &&
      !loading
    ) {
      void loadCategory(category, { pageToken: nextPageToken });
    }
  }, [activeIndex, videos.length, nextPageToken, loadingMore, loading, category, loadCategory]);

  // Reset 12s reward ring whenever active video changes
  useEffect(() => {
    setElapsedMs(0);
  }, [activeVideo?.videoId]);

  // Run 12-second animated circular reward timer while Short is active
  useEffect(() => {
    if (
      !activeVideo ||
      !activeVideo.videoId ||
      !pageVisible ||
      isActiveRewarded ||
      profile?.bloqueado ||
      claiming ||
      adPlaying
    ) {
      return;
    }

    const totalMs = SHORT_REWARD_DURATION_SECONDS * 1000;
    const tickMs = 100;

    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        if (prev >= totalMs) return prev;
        return Math.min(totalMs, prev + tickMs);
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [activeVideo, pageVisible, isActiveRewarded, profile?.bloqueado, claiming, adPlaying]);

  // Open floating Bonus Multiplier card once 12s ring completes
  useEffect(() => {
    const totalMs = SHORT_REWARD_DURATION_SECONDS * 1000;
    if (
      !activeVideo ||
      !activeVideo.videoId ||
      elapsedMs < totalMs ||
      isActiveRewarded ||
      profile?.bloqueado ||
      bonusVideo
    ) {
      return;
    }

    const vid = activeVideo.videoId;
    if (shownBonusRef.current.has(vid)) return;
    shownBonusRef.current.add(vid);
    triggerCoinBurst(SHORT_REWARD_POINTS);
    setBonusVideo({
      videoId: vid,
      title: String(activeVideo.title || 'YouTube Short'),
    });
  }, [
    elapsedMs,
    activeVideo,
    isActiveRewarded,
    profile?.bloqueado,
    bonusVideo,
    triggerCoinBurst,
  ]);

  // Allow Android back button to close Shorts drawers/modals before leaving tab
  useEffect(() => {
    if (!activityOpen && !bonusVideo) return;
    const handleBack = (e: Event) => {
      if (adPlaying) return; // Wait for active native video ad to finish
      e.preventDefault();
      if (activityOpen) {
        setActivityOpen(false);
        return;
      }
      if (bonusVideo && !claiming) {
        setBonusVideo(null);
      }
    };
    window.addEventListener('vr:android-back', handleBack);
    return () => window.removeEventListener('vr:android-back', handleBack);
  }, [activityOpen, bonusVideo, adPlaying, claiming]);

  const handleClaimBaseReward = async (overrideVid?: unknown, overrideTitle?: unknown) => {
    const targetVid =
      typeof overrideVid === 'string' && overrideVid ? overrideVid : bonusVideo?.videoId;
    const targetTitle =
      typeof overrideTitle === 'string' && overrideTitle ? overrideTitle : bonusVideo?.title || 'YouTube Short';
    if (!targetVid || claiming) return;
    const wasEnded = endedVideoId === targetVid;
    setClaiming(true);
    const ok = await onClaimShortReward(targetVid, targetTitle, 1);
    if (ok) {
      setRewardedIds((prev) =>
        prev.includes(targetVid) ? prev : [...prev, targetVid]
      );
      triggerCoinBurst(SHORT_REWARD_POINTS);
      setEndedVideoId(null);
      setBonusVideo(null);
      if (wasEnded && activeIndex < videos.length - 1) {
        window.setTimeout(() => scrollToIndex(activeIndex + 1), 350);
      }
    }
    setClaiming(false);
  };

  const creditShortMultiplier = async (
    targetVid: string,
    targetTitle: string,
    multiplier: 2 | 4
  ): Promise<boolean> => {
    const wasEnded = endedVideoId === targetVid;
    setClaiming(true);
    try {
      const ok = await onClaimShortReward(targetVid, targetTitle, multiplier);
      if (ok) {
        setRewardedIds((prev) =>
          prev.includes(targetVid) ? prev : [...prev, targetVid]
        );
        triggerCoinBurst(SHORT_REWARD_POINTS * multiplier);
        setEndedVideoId(null);
        setBonusVideo(null);
        setFallbackAd(null);
        setAdPlaying(false);
        if (wasEnded && activeIndex < videos.length - 1) {
          window.setTimeout(() => scrollToIndex(activeIndex + 1), 350);
        }
      }
      return ok;
    } finally {
      setClaiming(false);
    }
  };

  const startShortBonusAd = (
    multiplier: 2 | 4,
    overrideVid?: unknown,
    overrideTitle?: unknown
  ) => {
    const targetVid =
      typeof overrideVid === 'string' && overrideVid ? overrideVid : bonusVideo?.videoId;
    const targetTitle =
      typeof overrideTitle === 'string' && overrideTitle
        ? overrideTitle
        : bonusVideo?.title || 'YouTube Short';
    if (!targetVid || claiming || adPlaying) return;
    if (typeof overrideVid === 'string' && typeof overrideTitle === 'string') {
      setBonusVideo({ videoId: targetVid, title: targetTitle });
    }
    pauseActiveVideo();
    setAdPlaying(true);
    playNativeRewardedAd({
      onRewarded: async () => {
        setAdPlaying(false);
        await creditShortMultiplier(targetVid, targetTitle, multiplier);
      },
      onUnavailable: () => {
        // Never show a white "no ads" notice or open Chrome — open internal 10s Adsterra player
        setFallbackAd({
          videoId: targetVid,
          title: targetTitle,
          multiplier,
        });
      },
    });
  };

  const handleStartX2Bonus = (overrideVid?: unknown, overrideTitle?: unknown) => {
    startShortBonusAd(2, overrideVid, overrideTitle);
  };

  const handleOpenX4Chest = (overrideVid?: unknown, overrideTitle?: unknown) => {
    startShortBonusAd(4, overrideVid, overrideTitle);
  };

  const handleDismissBonus = () => {
    if (claiming || adPlaying) return;
    setBonusVideo(null);
    setEndedVideoId(null);
  };

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(videos.length - 1, idx));
      const el = slideRefs.current[clamped];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [videos.length]
  );

  const handleRestartVideo = useCallback((videoId: string) => {
    setEndedVideoId((curr) => (curr === videoId ? null : curr));
    setIframeReloadCount((prev) => ({
      ...prev,
      [videoId]: (prev[videoId] ?? 0) + 1,
    }));
  }, []);

  const handleVideoEnded = useCallback(() => {
    if (!activeVideo) return;
    const vid = activeVideo.videoId;
    const isRewarded = rewardedIds.includes(vid);

    if (isRewarded) {
      // If already claimed, advance to next video or cleanly restart
      if (activeIndex < videos.length - 1) {
        scrollToIndex(activeIndex + 1);
      } else {
        handleRestartVideo(vid);
      }
    } else {
      // User has not claimed yet: show immediately the clean cover with the big reward card
      setEndedVideoId(vid);
      setBonusVideo({ videoId: vid, title: activeVideo.title });
    }
  }, [activeVideo, rewardedIds, activeIndex, videos.length, scrollToIndex, handleRestartVideo]);

  // Window message listener for YouTube ended events (event.data === 0)
  useEffect(() => {
    const onWindowMessage = (e: MessageEvent) => {
      if (isYouTubeEndedEvent(e.data)) {
        handleVideoEnded();
      }
    };
    window.addEventListener('message', onWindowMessage);
    return () => window.removeEventListener('message', onWindowMessage);
  }, [handleVideoEnded]);

  // Clear ended state when activeIndex changes
  useEffect(() => {
    setEndedVideoId(null);
  }, [activeIndex]);

  // Keyboard navigation on desktop (Up/Down arrows)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        activityOpen ||
        bonusVideo
      ) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, scrollToIndex, activityOpen, bonusVideo]);

  const handleToggleLike = () => {
    if (!activeVideo) return;
    const vid = activeVideo.videoId;
    setLikedIds((prev) => {
      const exists = prev.includes(vid);
      const next = exists ? prev.filter((id) => id !== vid) : [vid, ...prev];
      saveLikedIds(next);
      return next;
    });
  };

  const handleShareReferral = async () => {
    const refUrl = `${window.location.origin}/?ref=${encodeURIComponent(profile.codigo_referido)}`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'VibeRush Shorts',
          text: activeVideo
            ? `Mira este Short y gana puntos reales en VibeRush: ${activeVideo.title}`
            : 'Mira Shorts y gana puntos reales para PayPal en VibeRush.',
          url: refUrl,
        });
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(refUrl);
      onToast('Enlace de referido copiado');
    } catch {
      onToast(`Tu código: ${profile.codigo_referido}`);
    }
  };

  const rewardRatio = isActiveRewarded
    ? 1
    : Math.min(1, elapsedMs / (SHORT_REWARD_DURATION_SECONDS * 1000));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - rewardRatio);
  const secondsLeft = Math.max(
    0,
    Math.ceil((SHORT_REWARD_DURATION_SECONDS * 1000 - elapsedMs) / 1000)
  );

  return (
    <div className="relative flex h-[calc(100dvh-64px-max(0.5rem,env(safe-area-inset-bottom,0px)))] w-full max-w-full flex-col overflow-hidden bg-black text-white lg:h-screen lg:flex-row">
      {/* Full-Screen Video Feed Area (edge-to-edge on mobile, TikTok / Reel Rush style) */}
      <div className="relative flex h-full min-w-0 max-w-full flex-1 overflow-hidden bg-black">
        {/* Top-left floating dark circular reward ring widget */}
        {activeVideo && (() => {
          const todayIso = new Date().toISOString().slice(0, 10);
          const videosTodayCount = (Array.isArray(history) ? history : []).filter(
            (h) => h?.tipo === 'anuncio' && typeof h?.created_at === 'string' && h.created_at.startsWith(todayIso)
          ).length || adsWatchedToday || 0;
          return (
            <div className="pointer-events-none absolute left-3 top-[max(1rem,env(safe-area-inset-top,0px))] z-20 flex flex-col items-center lg:left-5 lg:top-5">
              <button
                type="button"
                onClick={() => {
                  if (
                    !isActiveRewarded &&
                    !profile?.bloqueado &&
                    elapsedMs >= SHORT_REWARD_DURATION_SECONDS * 1000
                  ) {
                    setBonusVideo({
                      videoId: activeVideo.videoId,
                      title: String(activeVideo.title || 'YouTube Short'),
                    });
                  }
                }}
                aria-label={
                  isActiveRewarded
                    ? 'Recompensa acreditada'
                    : `Progreso de recompensa: ${Math.round(rewardRatio * 100)}%`
                }
                title={
                  isActiveRewarded
                    ? 'Recompensa acreditada'
                    : rewardRatio >= 1
                      ? 'Toca para multiplicar tu recompensa'
                      : `Faltan ${secondsLeft}s para +${formatPoints(SHORT_REWARD_POINTS)} pts`
                }
                className={`pointer-events-auto relative flex h-[64px] w-[64px] items-center justify-center rounded-full bg-black/65 shadow-[0_6px_22px_rgba(0,0,0,0.5)] ring-1 ring-white/15 backdrop-blur-md transition-transform ${
                  rewardRatio >= 1 && !isActiveRewarded
                    ? 'animate-bonus-float cursor-pointer hover:scale-105'
                    : 'cursor-default'
                }`}
              >
                <svg
                  className="h-[64px] w-[64px] -rotate-90 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]"
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="vrGoldRingGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FEF08A" />
                      <stop offset="50%" stopColor="#FBBF24" />
                      <stop offset="100%" stopColor="#F59E0B" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="32"
                    cy="32"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={RING_RADIUS}
                    fill="none"
                    stroke={isActiveRewarded ? '#10B981' : 'url(#vrGoldRingGrad)'}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-[stroke-dashoffset] duration-100 ease-linear"
                  />
                </svg>

                <div className="absolute inset-0 flex items-center justify-center">
                  {claiming ? (
                    <Loader2 className="h-5 w-5 animate-spin text-amber-300" />
                  ) : (
                    <FloatingRedEnvelopeSvg completed={isActiveRewarded} />
                  )}
                </div>

                {isActiveRewarded && (
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow ring-2 ring-black/80">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
                {!isActiveRewarded && (
                  <span className="absolute -bottom-1.5 rounded-full bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-extrabold leading-none tabular-nums text-amber-300 ring-1 ring-amber-400/40">
                    {rewardRatio >= 1 ? `+${SHORT_REWARD_POINTS}` : `${secondsLeft}s`}
                  </span>
                )}

                {coinBurst && (
                  <div
                    key={coinBurst.id}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    {COIN_BURST_VECTORS.map((vec, idx) => (
                      <span
                        key={idx}
                        className="animate-coin-burst absolute"
                        style={
                          {
                            '--dx': vec.dx,
                            '--dy': vec.dy,
                            animationDelay: vec.delay,
                          } as React.CSSProperties
                        }
                      >
                        <CoinIcon className="h-5 w-5 drop-shadow-[0_2px_6px_rgba(251,191,36,0.7)]" />
                      </span>
                    ))}
                    <span className="animate-reward-pop absolute left-14 top-1 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 px-2.5 py-1 font-mono text-xs font-black text-slate-950 shadow-lg ring-2 ring-white/70">
                      +{formatPoints(coinBurst.points)} pts
                    </span>
                  </div>
                )}
              </button>

              <span className="mt-1 rounded-full bg-black/65 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-amber-300 shadow ring-1 ring-white/20 backdrop-blur-sm">
                {videosTodayCount} vistos
              </span>
            </div>
          );
        })()}

            <div
              ref={scrollRef}
              className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-scroll bg-black"
            >
            {loading && videos.length === 0 ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-rose-500" />
                <p className="text-sm font-medium text-slate-300">
                  Cargando Shorts de {activeCategoryDef.label}...
                </p>
              </div>
            ) : videos.length === 0 ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
                <AlertCircle className="h-9 w-9 text-amber-400" />
                <p className="text-sm font-semibold text-white">
                  No se pudieron cargar Shorts en esta categoría
                </p>
                <p className="max-w-xs text-xs leading-relaxed text-slate-400">
                  {feedError || 'No hay videos disponibles en esta categoría por ahora. Toca Reintentar.'}
                </p>
                <button
                  type="button"
                  onClick={() => void loadCategory(category, { forceRefresh: true })}
                  className="mt-1 flex h-10 items-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Reintentar
                </button>
              </div>
            ) : (
              videos.map((video, index) => {
                const isActive = index === activeIndex;
                const isNext = index === activeIndex + 1;
                const embedUrl = isActive ? buildYouTubeEmbedUrl(video.videoId) : '';
                if (!isActive && !isNext) {
                  // Destroy off-screen iframes & images to keep Android RAM usage minimal
                  return (
                    <div
                      key={video.videoId}
                      ref={(el) => {
                        slideRefs.current[index] = el;
                      }}
                      data-index={index}
                      className="h-full w-full shrink-0 snap-start snap-always bg-black"
                      aria-hidden="true"
                    />
                  );
                }
                return (
                  <div
                    key={video.videoId}
                    ref={(el) => {
                      slideRefs.current[index] = el;
                    }}
                    data-index={index}
                    className="flex h-full w-full shrink-0 snap-start snap-always flex-col bg-black"
                  >
                    {/* Full-bleed YouTube iframe slot scaled cleanly to hide YouTube duplicate chrome */}
                    <div className="relative h-full w-full overflow-hidden bg-black">
                      {isActive && embedUrl ? (
                        <iframe
                          ref={activeIframeRef}
                          key={`${video.videoId}_${iframeReloadCount[video.videoId] ?? 0}`}
                          src={embedUrl}
                          title={video.title}
                          className={`absolute h-[142%] -top-[21%] w-full border-0 pointer-events-auto origin-center transition-opacity duration-300 ${
                            endedVideoId === video.videoId && !rewardedIds.includes(video.videoId)
                              ? 'opacity-0 pointer-events-none'
                              : 'opacity-100'
                          }`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                          sandbox="allow-scripts allow-same-origin allow-presentation"
                          onLoad={(e) => {
                            try {
                              e.currentTarget.contentWindow?.postMessage(
                                JSON.stringify({ event: 'listening' }),
                                '*'
                              );
                            } catch {
                              // ignore
                            }
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => scrollToIndex(index)}
                          className="relative h-full w-full bg-black text-left"
                          aria-label={`Reproducir ${video.title}`}
                        >
                          <img
                            src={video.thumbnail}
                            alt={video.title}
                            className="h-full w-full object-cover opacity-85"
                            loading="eager"
                            decoding="async"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm">
                              <Play className="ml-0.5 h-6 w-6 fill-white" />
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Clean Video Ended Cover (CERO PANTALLA NEGRA) */}
                      {isActive && endedVideoId === video.videoId && !rewardedIds.includes(video.videoId) && (
                        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-black/95 p-4">
                          {/* Blurred thumbnail background */}
                          <img
                            src={getYouTubeThumbnail(video.videoId)}
                            alt={video.title}
                            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 to-black/50" />

                          {/* Big Reward Card */}
                          <div className="relative z-10 w-full max-w-sm rounded-3xl border border-amber-500/40 bg-[#131720]/95 p-6 text-center text-white shadow-2xl backdrop-blur-md">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 p-0.5 shadow-lg shadow-amber-500/30">
                              <div className="flex h-full w-full items-center justify-center rounded-full bg-[#131720]">
                                <Gift className="h-8 w-8 animate-bounce text-amber-400" />
                              </div>
                            </div>

                            <h3 className="mt-4 text-lg font-black tracking-tight text-white">
                              ¡Video Completado!
                            </h3>
                            <p className="mt-1 line-clamp-2 text-xs text-slate-300">
                              {video.title}
                            </p>

                            <div className="mt-6 flex flex-col gap-3">
                              <button
                                type="button"
                                onClick={() => handleStartX2Bonus(video.videoId, video.title)}
                                disabled={claiming || adPlaying}
                                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 font-extrabold text-slate-950 shadow-lg shadow-orange-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                              >
                                <Sparkles className="h-5 w-5" />
                                <span>
                                  {adPlaying
                                    ? 'Cargando video...'
                                    : `¡Multiplicar x2 (+${formatPoints(SHORT_REWARD_POINTS * 2)} monedas)!`}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenX4Chest(video.videoId, video.title)}
                                disabled={claiming || adPlaying}
                                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-600/20 px-4 text-sm font-bold text-emerald-300 transition-colors hover:bg-emerald-600/30 disabled:opacity-50"
                              >
                                {adPlaying
                                  ? 'Cargando video...'
                                  : `¡Cofre x4 (+${formatPoints(SHORT_REWARD_POINTS * 4)} monedas)!`}
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleClaimBaseReward(video.videoId, video.title)}
                                disabled={claiming}
                                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 font-bold text-white transition-colors hover:bg-white/20 disabled:opacity-50"
                              >
                                {claiming ? (
                                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                                ) : (
                                  <span>{`Reclamar +${formatPoints(SHORT_REWARD_POINTS)} monedas`}</span>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRestartVideo(video.videoId)}
                                className="mt-1 text-xs font-semibold text-slate-400 hover:text-white"
                              >
                                Ver de nuevo este video
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Deep bottom black gradient scrim covering YouTube's native lower chrome cleanly */}
                      {(!isActive || endedVideoId !== video.videoId || rewardedIds.includes(video.videoId)) && (
                        <>
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-40 bg-gradient-to-t from-black via-black/90 to-transparent"
                          />

                          {/* Floating bottom title & channel directly over the scrim */}
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-4 pb-5 pr-20">
                            <div className="flex items-center gap-2">
                              <p className="line-clamp-2 text-sm font-extrabold leading-snug text-white drop-shadow">
                                {video.title}
                              </p>
                              {video.featured && (
                                <span className="shrink-0 rounded-full bg-rose-600/90 px-2 py-0.5 text-[9px] font-extrabold uppercase text-white">
                                  Destacado
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-xs font-medium text-white/85 drop-shadow">
                              @{video.channelTitle} · #{activeCategoryDef.label}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {loadingMore && (
              <div className="flex h-20 w-full items-center justify-center bg-black text-xs text-slate-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-rose-500" />
                Cargando más Shorts...
              </div>
            )}
            </div>

        {/* Floating Right Action Rail OVER the full-screen video */}
        <div className="pointer-events-none absolute bottom-16 right-3 z-20 flex flex-col items-center gap-4 lg:bottom-10 lg:right-5">
          {/* Quick Bono button */}
          <button
            type="button"
            onClick={onGoEarn}
            aria-label="Ir a Ganar y Bonos"
            className="pointer-events-auto flex flex-col items-center gap-1 text-white transition-transform active:scale-95"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-lg ring-1 ring-white/25">
              <Gift className="h-5 w-5" />
            </span>
            <span className="text-[10px] font-bold drop-shadow">Bonos</span>
          </button>

          {/* Like Button */}
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={!activeVideo}
            aria-label={isActiveLiked ? 'Quitar me gusta' : 'Me gusta'}
            className="pointer-events-auto flex flex-col items-center gap-1 text-white transition-transform active:scale-95 disabled:opacity-40"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full bg-black/50 ring-1 ring-white/20 backdrop-blur-md transition-colors ${
                isActiveLiked ? 'text-rose-500' : 'text-white hover:bg-black/70'
              }`}
            >
              <Heart className={`h-5 w-5 ${isActiveLiked ? 'fill-rose-500' : ''}`} />
            </span>
            <span className="text-[10px] font-bold drop-shadow">
              {isActiveLiked ? 'Te gusta' : 'Like'}
            </span>
          </button>

          {/* Share Referral Button */}
          <button
            type="button"
            onClick={() => void handleShareReferral()}
            aria-label="Compartir enlace de referido"
            className="pointer-events-auto flex flex-col items-center gap-1 text-white transition-transform active:scale-95"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 backdrop-blur-md transition-colors hover:bg-black/70">
              <Share2 className="h-5 w-5" />
            </span>
            <span className="text-[10px] font-bold drop-shadow">Compartir</span>
          </button>

          {/* Desktop Prev / Next Controls */}
          <div className="pointer-events-auto hidden flex-col gap-1.5 pt-1 sm:flex">
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex <= 0}
              aria-label="Short anterior"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 backdrop-blur-md hover:bg-black/70 disabled:opacity-30"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex >= videos.length - 1}
              aria-label="Siguiente Short"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 backdrop-blur-md hover:bg-black/70 disabled:opacity-30"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Companion Panel (outside the full-screen video area) */}
      <aside className="hidden h-full w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-white/10 bg-[#0B0D12] p-4 xl:flex">
          {/* Live Balance Card */}
          <div className="rounded-2xl border border-white/10 bg-[#131720] p-5">
            <p className="text-xs font-semibold text-slate-400">Tu saldo en tiempo real</p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold tabular-nums text-white">
                {formatPoints(profile.puntos)}
              </span>
              <span className="text-xs font-semibold text-slate-400">pts</span>
            </div>
            <p className="mt-1 font-mono text-xs tabular-nums text-emerald-400">
              ${formatUsd(usdBalance)} USD · Meta ${formatUsd(config.minimo_retiro_usd)}
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  usdBalance >= config.minimo_retiro_usd ? 'bg-emerald-500' : 'bg-rose-600'
                }`}
                style={{ width: `${withdrawProgress}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onGoEarn}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <Gift className="h-3.5 w-3.5" />
                Ganar más
              </button>
              <button
                type="button"
                onClick={onGoWithdraw}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Wallet className="h-3.5 w-3.5" />
                Retirar
              </button>
            </div>
            <button
              type="button"
              onClick={onGoRanking}
              className="mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/25 bg-amber-500/10 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/20"
            >
              <Trophy className="h-3.5 w-3.5" />
              Ranking de Ganadores en Vivo
            </button>
          </div>

          {/* Policy-compliant Sponsored Banner Slot strictly OUTSIDE the video frame */}
          <div className="rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 to-rose-600/10 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Espacio de bonos y anuncios
            </p>
            <p className="mt-1 text-sm font-bold text-white">
              {`Gana +${formatPoints(SHORT_REWARD_POINTS)} monedas cada ${SHORT_REWARD_DURATION_SECONDS}s`}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Llevas{' '}
              <span className="font-mono font-semibold text-white">
                {adsWatchedToday}
              </span>{' '}
              recompensas hoy. ¡Sigue viendo Shorts sin límite o completa tareas en Ganar!
            </p>
            <button
              type="button"
              onClick={onGoEarn}
              className="mt-3 h-9 w-full rounded-xl bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
            >
              Abrir Centro de Tareas
            </button>
          </div>

          {/* Compact History Preview */}
          <div className="rounded-2xl border border-white/10 bg-[#131720] p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <History className="h-3.5 w-3.5 text-slate-400" />
                Actividad reciente
              </h2>
              <button
                type="button"
                onClick={() => setActivityOpen(true)}
                className="text-[11px] font-semibold text-rose-400 hover:text-rose-300"
              >
                Ver todo
              </button>
            </div>
            {history.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">Sin movimientos recientes.</p>
            ) : (
              <ul className="mt-2.5 divide-y divide-white/5">
                {history.slice(0, 4).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs text-slate-200">{item.descripcion}</p>
                      <p className="text-[10px] text-slate-500">{formatDate(item.created_at)}</p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                        item.puntos >= 0 ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {item.puntos >= 0 ? '+' : ''}
                      {formatPoints(item.puntos)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

      {/* Activity & Withdrawals Slide-up Drawer */}
      {activityOpen && (
        <div
          className="fixed inset-0 z-50 flex max-w-full items-end justify-center overflow-x-hidden bg-black/70 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Historial de puntos y retiros"
        >
          <div className="animate-slide-up max-h-[82dvh] w-full max-w-lg overflow-x-hidden overflow-y-auto rounded-t-3xl border border-white/10 bg-[#131720] p-5 text-white sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Actividad y Retiros</h2>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                aria-label="Cerrar"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 rounded-xl bg-white/5 p-3 text-center">
              <div>
                <p className="text-[11px] text-slate-400">Saldo</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-white">
                  {formatPoints(profile.puntos)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Racha</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-white">
                  {profile.racha_dias} d
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Shorts hoy</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-rose-400">
                  {adsWatchedToday}
                </p>
              </div>
            </div>

            <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">
              Historial de puntos
            </h3>
            {history.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">Aún no tienes movimientos.</p>
            ) : (
              <ul className="mt-2 divide-y divide-white/5">
                {history.slice(0, 10).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-100">
                        {item.descripcion}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.tipo} · {formatDate(item.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                        item.puntos >= 0 ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {item.puntos >= 0 ? '+' : ''}
                      {formatPoints(item.puntos)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">
              Estado de retiros
            </h3>
            {withdrawals.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No has solicitado retiros aún.</p>
            ) : (
              <ul className="mt-2 divide-y divide-white/5">
                {withdrawals.slice(0, 6).map((w) => {
                  const st = withdrawalLabel(w.estado);
                  return (
                    <li key={w.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-100">
                          {w.email_paypal}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatDate(w.created_at)} ·{' '}
                          <span className={`font-semibold ${st.className}`}>{st.text}</span>
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-white">
                        ${formatUsd(Number(w.monto_usd))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
      {/* Floating Bonus Multiplier Card (shown when Short ring completes) */}
      {bonusVideo && !adPlaying && endedVideoId !== bonusVideo.videoId && (
        <div
          className="fixed inset-0 z-50 flex max-w-full items-end justify-center overflow-x-hidden bg-black/75 px-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Recompensa lista"
        >
          <div className="animate-slide-up w-full max-w-sm overflow-x-hidden rounded-3xl border border-amber-500/30 bg-[#131720] p-5 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-400">
                <Sparkles className="h-5 w-5" />
                <span className="text-xs font-extrabold uppercase tracking-wider">
                  ¡Recompensa lista!
                </span>
              </div>
              <button
                type="button"
                onClick={handleDismissBonus}
                disabled={claiming}
                aria-label="Cerrar tarjeta de bonificación"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20 disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 truncate text-xs text-slate-400">
              {typeof bonusVideo?.title === 'string' ? bonusVideo.title : 'YouTube Short'}
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => handleStartX2Bonus()}
                disabled={claiming || adPlaying}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 text-sm font-extrabold text-slate-950 shadow-lg transition-transform hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {adPlaying
                  ? 'Cargando video...'
                  : `¡Multiplicar x2 (+${formatPoints(SHORT_REWARD_POINTS * 2)} monedas)!`}
              </button>

              <button
                type="button"
                onClick={() => handleOpenX4Chest()}
                disabled={claiming || adPlaying}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/20 px-4 text-sm font-bold text-emerald-300 transition-colors hover:bg-emerald-600/30 disabled:opacity-60"
              >
                {adPlaying
                  ? 'Cargando video...'
                  : `¡Cofre x4 (+${formatPoints(SHORT_REWARD_POINTS * 4)} monedas)!`}
              </button>

              <button
                type="button"
                disabled={claiming}
                onClick={() => void handleClaimBaseReward()}
                className="flex h-11 w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-60"
              >
                {claiming
                  ? 'Acreditando...'
                  : `Reclamar +${formatPoints(SHORT_REWARD_POINTS)} monedas`}
              </button>

              <p className="pt-1 text-center text-[10px] leading-snug text-slate-400">
                Los anuncios x2 y x4 se reproducen siempre dentro de VibeRush sin salir a Chrome.
              </p>
            </div>
          </div>
        </div>
      )}

      <SponsoredAdPlayerModal
        open={Boolean(fallbackAd)}
        title={
          fallbackAd?.multiplier === 4
            ? 'Anuncio Patrocinado — Recompensa x4'
            : 'Anuncio Patrocinado — Recompensa x2'
        }
        rewardLabel={`+${formatPoints(SHORT_REWARD_POINTS * (fallbackAd?.multiplier ?? 2))} monedas`}
        durationSeconds={10}
        onComplete={async () => {
          if (!fallbackAd) return false;
          return creditShortMultiplier(
            fallbackAd.videoId,
            fallbackAd.title,
            fallbackAd.multiplier
          );
        }}
      />
    </div>
  );
}
