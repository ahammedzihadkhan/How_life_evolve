import { useState } from 'react';
import { ExternalLink, Play, RefreshCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface ParsedYouTubeInfo {
  videoId: string;
  startSeconds: number;
  isShort: boolean;
  watchUrl: string;
  embedUrl: string;
}

function parseStartSeconds(raw: string | null): number {
  if (!raw) return 0;
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+s?$/.test(trimmed)) {
    const val = Number(trimmed.replace('s', ''));
    return Number.isFinite(val) && val > 0 ? val : 0;
  }
  const hm = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!hm) return 0;
  const total =
    Number(hm[1] || 0) * 3600 + Number(hm[2] || 0) * 60 + Number(hm[3] || 0);
  return Number.isFinite(total) && total > 0 ? total : 0;
}

function formatTimestamp(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

const VERIFIED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export function parseYouTubeUrl(raw: string): ParsedYouTubeInfo | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  try {
    const u = new URL(cleaned);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      return null;
    }
    const host = u.hostname.toLowerCase();
    if (!VERIFIED_YOUTUBE_HOSTS.has(host)) {
      return null;
    }

    const startSeconds =
      parseStartSeconds(u.searchParams.get('t')) ||
      parseStartSeconds(u.searchParams.get('start'));

    let videoId = '';
    let isShort = false;

    if (host === 'youtu.be') {
      videoId = u.pathname.replace(/^\/+/, '').split('/')[0]?.trim() ?? '';
    } else if (u.pathname.startsWith('/shorts/')) {
      videoId = u.pathname.replace('/shorts/', '').split('/')[0]?.trim() ?? '';
      isShort = true;
    } else if (u.pathname.startsWith('/embed/')) {
      videoId = u.pathname.replace('/embed/', '').split('/')[0]?.trim() ?? '';
    } else if (u.pathname.startsWith('/live/')) {
      videoId = u.pathname.replace('/live/', '').split('/')[0]?.trim() ?? '';
    } else if (u.pathname === '/watch') {
      videoId = u.searchParams.get('v')?.trim() ?? '';
    } else {
      return null;
    }

    if (!YOUTUBE_ID_PATTERN.test(videoId)) {
      return null;
    }

    const params = new URLSearchParams();
    if (startSeconds > 0) params.set('start', String(startSeconds));
    params.set('rel', '0');
    params.set('playsinline', '1');
    if (isShort) params.set('short', '1');

    const watchUrl = `https://www.youtube.com/watch?v=${videoId}${
      startSeconds > 0 ? `&t=${startSeconds}s` : ''
    }`;
    const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;

    return { videoId, startSeconds, isShort, watchUrl, embedUrl };
  } catch {
    return null;
  }
}

interface YouTubeEmbedProps {
  url?: string;
  videoId?: string;
  startSeconds?: number;
  title: string;
  aspect?: 'video' | 'short' | 'auto';
  className?: string;
}

export function YouTubeEmbed({
  url,
  videoId,
  startSeconds,
  title,
  aspect = 'video',
  className = '',
}: YouTubeEmbedProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [playing, setPlaying] = useState(false);
  const [useNoCookie, setUseNoCookie] = useState(true);
  const [thumbFallback, setThumbFallback] = useState(false);

  const parsed = url ? parseYouTubeUrl(url) : null;
  const candidateId = (parsed?.videoId || videoId || '').trim();
  const resolvedId = YOUTUBE_ID_PATTERN.test(candidateId) ? candidateId : '';
  const resolvedStart =
    typeof startSeconds === 'number' && startSeconds > 0
      ? startSeconds
      : parsed?.startSeconds ?? 0;

  let detectedShort = parsed?.isShort ?? false;
  if (!detectedShort && url) {
    try {
      const checkUrl = new URL(url);
      if (checkUrl.searchParams.get('short') === '1') {
        detectedShort = true;
      }
    } catch {
      // Ignore invalid URL hints
    }
  }

  const usePortraitBox =
    aspect === 'short' || (aspect === 'auto' && detectedShort);

  if (!resolvedId) {
    return null;
  }

  const watchUrl = `https://www.youtube.com/watch?v=${resolvedId}${
    resolvedStart > 0 ? `&t=${resolvedStart}s` : ''
  }`;

  const iframeParams = new URLSearchParams();
  iframeParams.set('autoplay', '1');
  iframeParams.set('rel', '0');
  iframeParams.set('playsinline', '1');
  iframeParams.set('modestbranding', '1');
  if (resolvedStart > 0) {
    iframeParams.set('start', String(resolvedStart));
  }

  const embedOrigin = useNoCookie
    ? 'https://www.youtube-nocookie.com'
    : 'https://www.youtube.com';
  const embedSrc = `${embedOrigin}/embed/${resolvedId}?${iframeParams.toString()}`;

  const frameBoxClass = usePortraitBox
    ? 'aspect-[9/16] w-full max-w-[330px] mx-auto'
    : 'aspect-video w-full';

  return (
    <div className={`space-y-2 ${className}`.trim()}>
      <div
        className={`relative overflow-hidden rounded-[12px] border border-[var(--hairline-strong)] bg-[#0c0f12] ${frameBoxClass}`}
      >
        {!playing ? (
          <>
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={isBn ? `ভিডিও চালু করুন: ${title}` : `Play video: ${title}`}
              className="group relative flex h-full w-full items-center justify-center text-left focus-visible:outline-2"
              style={
                thumbFallback
                  ? {
                      background:
                        'radial-gradient(circle at 50% 35%, rgba(20, 184, 166, 0.25), rgba(12, 15, 18, 0.96) 72%)',
                    }
                  : undefined
              }
            >
              {!thumbFallback && (
                <img
                  src={`https://i.ytimg.com/vi/${resolvedId}/hqdefault.jpg`}
                  alt={title}
                  loading="lazy"
                  onError={() => setThumbFallback(true)}
                  className="m-zoom-img absolute inset-0 h-full w-full object-cover opacity-85"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(12,15,18,0.28) 0%, rgba(12,15,18,0.18) 45%, rgba(12,15,18,0.88) 100%)',
                }}
              />

              {resolvedStart > 0 && (
                <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/20 bg-black/65 px-2.5 py-0.5 font-code text-[11px] font-medium text-emerald-200 backdrop-blur-sm">
                  {isBn ? `${formatTimestamp(resolvedStart)} থেকে` : `Starts ${formatTimestamp(resolvedStart)}`}
                </span>
              )}

              <span className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-[var(--accent)] text-[var(--on-accent)] shadow-lg transition-transform duration-150 group-hover:scale-105">
                <Play className="h-6 w-6 translate-x-0.5 fill-current" strokeWidth={1.8} />
              </span>

              <div className="pointer-events-none absolute inset-x-3.5 bottom-3 pr-28 sm:pr-32">
                <div className="line-clamp-2 text-xs sm:text-sm font-medium leading-snug text-white drop-shadow">
                  {title}
                </div>
              </div>
            </button>

            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-transition absolute right-3 bottom-3 z-20 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm hover:bg-black/90"
            >
              <span>{isBn ? 'YouTube-এ দেখুন' : 'Open on YouTube'}</span>
              <ExternalLink className="h-3 w-3" strokeWidth={1.7} />
            </a>
          </>
        ) : (
          <iframe
            key={`${resolvedId}-${useNoCookie ? 'nocookie' : 'std'}`}
            src={embedSrc}
            title={title}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="h-full w-full border-0"
          />
        )}
      </div>

      {playing && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setUseNoCookie((v) => !v)}
            className="btn-transition inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)]"
          >
            <RefreshCw className="h-3 w-3" strokeWidth={1.7} />
            <span>
              {useNoCookie
                ? isBn
                  ? 'স্ট্যান্ডার্ড প্লেয়ারে ফিরুন'
                  : 'Switch to Standard Player'
                : isBn
                  ? 'ভিডিও না চললে প্রাইভেসি প্লেয়ার চেষ্টা করুন'
                  : 'Switch to Privacy Player'}
            </span>
          </button>

          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-transition inline-flex items-center gap-1 font-medium text-[var(--accent-ink)] hover:underline"
          >
            <span>{isBn ? 'YouTube-এ দেখুন' : 'Watch on YouTube'}</span>
            <ExternalLink className="h-3 w-3" strokeWidth={1.7} />
          </a>
        </div>
      )}
    </div>
  );
}
