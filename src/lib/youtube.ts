import { safeHttpsUrl } from './supabase';
import { ShortCategoryId, YouTubeShortItem } from '../types';

const YOUTUBE_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const CACHE_PREFIX = 'vr_yt_shorts_v1:';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours to conserve daily YouTube API quota

interface CachedShortsPayload {
  savedAt: number;
  items: YouTubeShortItem[];
  nextPageToken: string | null;
}

export interface FetchShortsResult {
  items: YouTubeShortItem[];
  nextPageToken: string | null;
  fromCache: boolean;
  error: string | null;
}

export function isValidYouTubeId(value: string | null | undefined): value is string {
  return typeof value === 'string' && YOUTUBE_VIDEO_ID_RE.test(value.trim());
}

/**
 * Extracts a validated 11-character YouTube video ID from Shorts URLs, watch URLs,
 * youtu.be links, embed links, or a bare video ID.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (YOUTUBE_VIDEO_ID_RE.test(raw)) return raw;

  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0];
      return isValidYouTubeId(seg) ? seg : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (isValidYouTubeId(vParam)) return vParam;

      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live')
      ) {
        return isValidYouTubeId(parts[1]) ? parts[1] : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function buildYouTubeEmbedUrl(videoId: string): string {
  const safeId = isValidYouTubeId(videoId) ? videoId : '';
  if (!safeId) return '';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const params = new URLSearchParams({
    autoplay: '1',
    controls: '0',
    modestbranding: '1',
    rel: '0',
    showinfo: '0',
    iv_load_policy: '3',
    playsinline: '1',
    enablejsapi: '1',
  });
  if (origin && (origin.startsWith('http://') || origin.startsWith('https://'))) {
    params.set('origin', origin);
    params.set('widget_referrer', origin);
  }
  return `https://www.youtube.com/embed/${safeId}?${params.toString()}`;
}

export function getYouTubeThumbnail(videoId: string): string {
  if (!isValidYouTubeId(videoId)) return '';
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'");
}

function cacheKey(category: ShortCategoryId, pageToken: string | null): string {
  return `${CACHE_PREFIX}${category}:${pageToken || 'first'}`;
}

function readCache(key: string): CachedShortsPayload | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedShortsPayload;
    if (
      !parsed ||
      typeof parsed.savedAt !== 'number' ||
      !Array.isArray(parsed.items)
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key: string, payload: CachedShortsPayload): void {
  try {
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function clearYouTubeShortsCache(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

interface YouTubeSearchResponse {
  nextPageToken?: string;
  items?: Array<{
    id?: { videoId?: string };
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: {
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
  }>;
  error?: { message?: string; code?: number };
}

export async function fetchYouTubeShorts(params: {
  apiKey: string;
  category: ShortCategoryId;
  query: string;
  pageToken?: string | null;
  forceRefresh?: boolean;
}): Promise<FetchShortsResult> {
  const { apiKey, category, query, pageToken = null, forceRefresh = false } = params;
  const key = cacheKey(category, pageToken);

  if (!forceRefresh) {
    const cached = readCache(key);
    if (cached && cached.items.length > 0) {
      return {
        items: cached.items,
        nextPageToken: cached.nextPageToken,
        fromCache: true,
        error: null,
      };
    }
  }

  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return {
      items: [],
      nextPageToken: null,
      fromCache: false,
      error: 'No hay una YouTube Data API v3 Key configurada.',
    };
  }

  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('type', 'video');
  url.searchParams.set('videoDuration', 'short');
  url.searchParams.set('maxResults', '20');
  url.searchParams.set('q', query);
  url.searchParams.set('key', trimmedKey);
  if (pageToken) {
    url.searchParams.set('pageToken', pageToken);
  }

  try {
    const res = await fetch(url.toString(), { method: 'GET' });
    const data = (await res.json()) as YouTubeSearchResponse;

    if (!res.ok) {
      const apiMsg = data?.error?.message ?? `Error ${res.status} al consultar YouTube`;
      const friendly = apiMsg.toLowerCase().includes('quota')
        ? 'Se alcanzó la cuota diaria de YouTube Data API. Mostrando Shorts guardados o destacados.'
        : apiMsg;
      return {
        items: [],
        nextPageToken: null,
        fromCache: false,
        error: friendly,
      };
    }

    const seen = new Set<string>();
    const items: YouTubeShortItem[] = [];

    for (const entry of data.items ?? []) {
      const vid = entry.id?.videoId;
      if (!isValidYouTubeId(vid) || seen.has(vid)) continue;
      seen.add(vid);

      const rawThumb =
        entry.snippet?.thumbnails?.high?.url ??
        entry.snippet?.thumbnails?.medium?.url ??
        entry.snippet?.thumbnails?.default?.url ??
        getYouTubeThumbnail(vid);

      items.push({
        videoId: vid,
        title: decodeHtmlEntities(entry.snippet?.title ?? 'YouTube Short'),
        channelTitle: decodeHtmlEntities(entry.snippet?.channelTitle ?? 'YouTube'),
        thumbnail: safeHttpsUrl(rawThumb) ?? getYouTubeThumbnail(vid),
        category,
      });
    }

    const nextToken =
      typeof data.nextPageToken === 'string' && data.nextPageToken.trim()
        ? data.nextPageToken.trim()
        : null;

    if (items.length > 0) {
      writeCache(key, {
        savedAt: Date.now(),
        items,
        nextPageToken: nextToken,
      });
    }

    return {
      items,
      nextPageToken: nextToken,
      fromCache: false,
      error: null,
    };
  } catch {
    return {
      items: [],
      nextPageToken: null,
      fromCache: false,
      error: 'No se pudo conectar con YouTube Data API. Revisa tu conexión.',
    };
  }
}
