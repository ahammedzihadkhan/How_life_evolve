import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  X,
} from 'lucide-react';
import { getSocialFeedData, type StoryItem } from '../content/loader';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { apiFetchStoryViews, apiMarkStorySeen } from '../db/apiClient';
import { dbFetchStoryViews, dbMarkStoryViewed, isUuid } from '../db/repository';
import { isSupabaseConfigured } from '../db/supabaseClient';

const SEEN_STORAGE_KEY = 'hle_seen_stories_v1';

interface EvolutionStoriesBarProps {
  onNavigateTarget: (target: string) => void;
  onViewedCountChange?: (count: number) => void;
}

export function EvolutionStoriesBar({
  onNavigateTarget,
  onViewedCountChange,
}: EvolutionStoriesBarProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, dbMode } = useAuth();
  const { stories } = useMemo(() => getSocialFeedData(lang), [lang]);

  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SEEN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSeenIds(parsed);
          onViewedCountChange?.(parsed.length);
        }
      }
    } catch {
      // Ignore storage read errors
    }
    if (dbMode === 'api' && actor.role !== 'visitor') {
      apiFetchStoryViews().then((remote) => {
        if (remote.length > 0) {
          setSeenIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remote]));
            onViewedCountChange?.(merged.length);
            return merged;
          });
        }
      });
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      dbFetchStoryViews(actor.id).then((remote) => {
        if (remote.length > 0) {
          setSeenIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remote]));
            onViewedCountChange?.(merged.length);
            return merged;
          });
        }
      });
    }
  }, [onViewedCountChange, actor.id, actor.role, dbMode]);

  const markStorySeen = useCallback(
    (storyId: string) => {
      setSeenIds((prev) => {
        if (prev.includes(storyId)) return prev;
        const next = [...prev, storyId];
        try {
          window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        if (dbMode === 'api' && actor.role !== 'visitor') {
          void apiMarkStorySeen(storyId);
        } else if (isSupabaseConfigured && isUuid(actor.id)) {
          void dbMarkStoryViewed(actor.id, storyId);
        }
        onViewedCountChange?.(next.length);
        return next;
      });
    },
    [actor.id, actor.role, dbMode, onViewedCountChange]
  );

  const openStory = useCallback(
    (index: number) => {
      const story = stories[index];
      if (!story) return;
      setActiveStoryIndex(index);
      setActiveSlideIndex(0);
      setIsPaused(false);
      markStorySeen(story.id);
    },
    [stories, markStorySeen]
  );

  const activeStory: StoryItem | null =
    activeStoryIndex !== null ? stories[activeStoryIndex] ?? null : null;

  const goNextSlide = useCallback(() => {
    if (!activeStory || activeStoryIndex === null) return;
    setIsPaused(false);
    if (activeSlideIndex < activeStory.slides.length - 1) {
      setActiveSlideIndex((s) => s + 1);
      return;
    }
    if (activeStoryIndex < stories.length - 1) {
      openStory(activeStoryIndex + 1);
    } else {
      setActiveStoryIndex(null);
    }
  }, [activeStory, activeStoryIndex, activeSlideIndex, stories.length, openStory]);

  const goPrevSlide = useCallback(() => {
    if (!activeStory || activeStoryIndex === null) return;
    setIsPaused(false);
    if (activeSlideIndex > 0) {
      setActiveSlideIndex((s) => s - 1);
      return;
    }
    if (activeStoryIndex > 0) {
      const prevIdx = activeStoryIndex - 1;
      const prevStory = stories[prevIdx];
      setActiveStoryIndex(prevIdx);
      setActiveSlideIndex(Math.max(0, prevStory.slides.length - 1));
      markStorySeen(prevStory.id);
    }
  }, [activeStory, activeStoryIndex, activeSlideIndex, stories, markStorySeen]);

  useEffect(() => {
    if (activeStoryIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeStoryIndex]);

  useEffect(() => {
    if (activeStoryIndex === null || isPaused) return;
    const timer = window.setTimeout(() => {
      goNextSlide();
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [activeStoryIndex, activeSlideIndex, isPaused, goNextSlide]);

  useEffect(() => {
    if (activeStoryIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveStoryIndex(null);
      if (e.key === 'ArrowRight') goNextSlide();
      if (e.key === 'ArrowLeft') goPrevSlide();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeStoryIndex, goNextSlide, goPrevSlide]);

  const activeSlide = activeStory?.slides[activeSlideIndex] ?? activeStory?.slides[0];

  return (
    <>
      <section
        aria-label={isBn ? 'বিজ্ঞান স্টোরিজ' : 'Science Discovery Stories'}
        className="feed-card px-3.5 py-3 sm:px-4"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
            <Flame className="h-3.5 w-3.5 text-[var(--like-color)]" strokeWidth={1.8} />
            <span>{isBn ? 'দ্রুত স্টোরিজ (৩০ সেকেন্ডের পাঠ)' : 'Evolution Stories'}</span>
          </div>
          <span className="font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
            {seenIds.length}/{stories.length} {isBn ? 'দেখা হয়েছে (+15 XP)' : 'viewed (+15 XP each)'}
          </span>
        </div>

        <div className="no-scrollbar flex items-start gap-3.5 overflow-x-auto pb-1">
          {stories.map((story, idx) => {
            const seen = seenIds.includes(story.id);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => openStory(idx)}
                className="btn-transition group flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center"
              >
                <div
                  className={`relative h-[60px] w-[60px] rounded-full ${
                    seen ? 'story-ring-seen' : 'story-ring-unread'
                  }`}
                >
                  <div className="h-full w-full overflow-hidden rounded-full border-2 border-[var(--bg-card)] bg-[var(--inv-bg)]">
                    <img
                      src={story.image}
                      alt={story.shortTitle}
                      className="m-zoom-img h-full w-full object-cover"
                    />
                  </div>
                  {seen && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[var(--bg-card)] bg-[var(--accent)] text-[var(--on-accent)]"
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={2.4} />
                    </span>
                  )}
                </div>
                <span className="w-full truncate text-[11px] font-medium text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]">
                  {story.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Instagram-Style Fullscreen Story Viewer */}
      {activeStory &&
        activeSlide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeStory.handle}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-md"
            onClick={() => setActiveStoryIndex(null)}
          >
            <div
              className="relative flex h-[min(86vh,680px)] w-full max-w-[430px] flex-col justify-between overflow-hidden rounded-[22px] border border-white/15 bg-[#11181c] text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onTouchStart={() => setIsPaused(true)}
              onTouchEnd={() => setIsPaused(false)}
            >
              {/* Visual Backdrop + Gradient Scrim */}
              <img
                src={activeStory.image}
                alt={activeSlide.headline}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,14,18,0.85) 0%, rgba(10,14,18,0.28) 42%, rgba(10,14,18,0.92) 100%)',
                }}
              />

              {/* Top Progress Segments + Story Header */}
              <div className="relative z-20 space-y-3 p-4">
                <div className="flex gap-1.5">
                  {activeStory.slides.map((_, sIdx) => (
                    <div
                      key={sIdx}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                    >
                      <div
                        key={`${activeStory.id}-${activeSlideIndex}-${sIdx}`}
                        className={`h-full rounded-full bg-white ${
                          sIdx < activeSlideIndex
                            ? 'w-full'
                            : sIdx === activeSlideIndex
                              ? 'story-progress-fill w-full'
                              : 'w-0'
                        }`}
                        style={
                          sIdx === activeSlideIndex
                            ? { animationPlayState: isPaused ? 'paused' : 'running' }
                            : undefined
                        }
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={activeStory.image}
                      alt=""
                      className="h-8 w-8 rounded-full border border-white/30 object-cover"
                    />
                    <div>
                      <div className="text-xs font-medium text-white">
                        {activeStory.handle}
                      </div>
                      <div className="font-code text-[10px] text-white/75">
                        {activeSlideIndex + 1} / {activeStory.slides.length}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStoryIndex(null)}
                    aria-label={isBn ? 'স্টোরি বন্ধ করো' : 'Close story'}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/65"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Tap Zones for Previous / Next */}
              <button
                type="button"
                onClick={goPrevSlide}
                aria-label={isBn ? 'আগের স্লাইড' : 'Previous slide'}
                className="absolute inset-y-20 left-0 z-10 w-1/3 cursor-pointer opacity-0"
              />
              <button
                type="button"
                onClick={goNextSlide}
                aria-label={isBn ? 'পরের স্লাইড' : 'Next slide'}
                className="absolute inset-y-20 right-0 z-10 w-2/3 cursor-pointer opacity-0"
              />

              {/* Bottom Content Card */}
              <div className="relative z-20 space-y-3 p-5">
                <div className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 font-code text-[11px] text-emerald-200 backdrop-blur-sm">
                  {activeSlide.statBadge}
                </div>

                <h2 className="font-display text-xl sm:text-2xl leading-snug text-white">
                  {activeSlide.headline}
                </h2>

                <p className="text-sm leading-relaxed text-slate-200">
                  {activeSlide.caption}
                </p>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={goPrevSlide}
                      aria-label={isBn ? 'আগে' : 'Previous'}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white hover:bg-black/60"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNextSlide}
                      aria-label={isBn ? 'পরে' : 'Next'}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white hover:bg-black/60"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLikedIds((prev) =>
                          prev.includes(activeStory.id)
                            ? prev.filter((id) => id !== activeStory.id)
                            : [...prev, activeStory.id]
                        )
                      }
                      aria-label={isBn ? 'পছন্দ করো' : 'Like story'}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white hover:bg-black/60"
                    >
                      <Heart
                        className="h-4 w-4"
                        style={
                          likedIds.includes(activeStory.id)
                            ? { fill: '#fb7185', color: '#fb7185' }
                            : undefined
                        }
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const target = activeStory.actionTarget;
                      setActiveStoryIndex(null);
                      onNavigateTarget(target);
                    }}
                    className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#042f2e]"
                    style={{ backgroundColor: '#2dd4bf' }}
                  >
                    <span>{activeStory.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
