import { useMemo, useState } from 'react';
import {
  Atom,
  Bookmark,
  Check,
  ChevronLeft,
  Circle,
  Dna,
  FlaskConical,
  GitBranch,
  Home,
  Network,
  X,
} from 'lucide-react';
import type { ChapterData, QuizResult, TrackId, TrackMeta } from '../types/textbook';

interface SidebarTocProps {
  tracks: TrackMeta[];
  activeTrack: TrackId;
  onSelectTrack: (trackId: TrackId) => void;
  chapters: ChapterData[];
  activeChapterId: string;
  onSelectChapter: (chapterId: string) => void;
  completedChapters: string[];
  bookmarks: string[];
  quizScores: Record<string, QuizResult>;
  isOpenDesktop: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onCollapseDesktop: () => void;
  onGoHome: () => void;
}

type FilterMode = 'all' | 'saved';

const TIER_GROUPS: Array<{ level: ChapterData['level']; title: string }> = [
  { level: 'beginner', title: 'Foundations' },
  { level: 'intermediate', title: 'Intermediate' },
  { level: 'advanced', title: 'Advanced' },
];

export function SidebarToc({
  tracks,
  activeTrack,
  onSelectTrack,
  chapters,
  activeChapterId,
  onSelectChapter,
  completedChapters,
  bookmarks,
  quizScores,
  isOpenDesktop,
  isOpenMobile,
  onCloseMobile,
  onCollapseDesktop,
  onGoHome,
}: SidebarTocProps) {
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const trackChapters = useMemo(
    () => chapters.filter((c) => c.trackId === activeTrack),
    [chapters, activeTrack]
  );

  const completedCount = trackChapters.filter((c) =>
    completedChapters.includes(c.id)
  ).length;
  const savedCount = trackChapters.filter((c) => bookmarks.includes(c.id)).length;
  const progressPct =
    trackChapters.length > 0
      ? Math.round((completedCount / trackChapters.length) * 100)
      : 0;

  const visibleChapters = useMemo(() => {
    if (filterMode === 'saved') {
      return trackChapters.filter((c) => bookmarks.includes(c.id));
    }
    return trackChapters;
  }, [trackChapters, filterMode, bookmarks]);

  const sidebarBody = (
    <div
      className="flex h-full flex-col hairline-r select-none"
      style={{ backgroundColor: 'var(--bg-deep)' }}
    >
      {/* Top Action Row */}
      <div className="flex h-[60px] items-center justify-between px-4 hairline-b">
        <button
          type="button"
          onClick={() => {
            onGoHome();
            onCloseMobile();
          }}
          className="btn-transition flex min-w-0 items-center gap-2 rounded-[8px] px-1.5 py-1 text-left text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
          title="Back to Home Cover"
        >
          <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
          <span className="truncate">Cover &amp; Topics</span>
        </button>

        <button
          type="button"
          onClick={onCollapseDesktop}
          aria-label="Collapse table of contents"
          className="btn-transition hidden h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] lg:inline-flex"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close table of contents"
          className="btn-transition inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] lg:hidden"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      {/* Volume Selector List */}
      <div className="p-2.5 hairline-b space-y-0.5">
        {tracks.map((track, tIdx) => {
          const active = track.id === activeTrack;
          const list = chapters.filter((c) => c.trackId === track.id);
          const done = list.filter((c) => completedChapters.includes(c.id)).length;
          const Icon =
            track.id === 'bioinformatics'
              ? Dna
              : track.id === 'bioinformetrics'
              ? Network
              : track.id === 'molbio'
              ? FlaskConical
              : track.id === 'evolution'
              ? GitBranch
              : Atom;

          return (
            <button
              key={track.id}
              type="button"
              title={`${track.title} — ${track.description}`}
              onClick={() => onSelectTrack(track.id)}
              aria-current={active ? 'true' : undefined}
              className="btn-transition flex h-8 w-full items-center gap-2 rounded-[6px] px-2.5 text-left text-xs"
              style={
                active
                  ? {
                      backgroundColor: 'var(--bg-card)',
                      color: 'var(--ink-primary)',
                      boxShadow: 'inset 2.5px 0 0 var(--accent)',
                    }
                  : {
                      color: 'var(--ink-muted)',
                    }
              }
            >
              <Icon
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={1.6}
                style={active ? { color: 'var(--accent)' } : undefined}
              />
              <span className="font-code text-xs tabular-nums opacity-75">
                V{tIdx + 1}
              </span>
              <span
                className={`min-w-0 flex-1 truncate ${
                  active ? 'font-medium text-[var(--ink-primary)]' : ''
                }`}
              >
                {track.englishTitle}
              </span>
              <span className="font-code text-xs tabular-nums opacity-75">
                {done}/{list.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Volume Progress & All / Saved Underline Filter */}
      <div className="px-4 pt-3 hairline-b space-y-2.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
            <span>Volume progress</span>
            <span className="font-code tabular-nums text-[var(--ink-primary)]">
              {completedCount}/{trackChapters.length}
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--hairline-strong)]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${progressPct}%`,
                backgroundColor: 'var(--accent)',
                transition: 'width 240ms var(--ease-ui)',
              }}
            />
          </div>
        </div>

        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="pb-2 text-xs font-medium"
            style={
              filterMode === 'all'
                ? {
                    color: 'var(--ink-primary)',
                    borderBottom: '2px solid var(--accent)',
                  }
                : {
                    color: 'var(--ink-muted)',
                    borderBottom: '2px solid transparent',
                  }
            }
          >
            All ({trackChapters.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('saved')}
            className="inline-flex items-center gap-1 pb-2 text-xs font-medium"
            style={
              filterMode === 'saved'
                ? {
                    color: 'var(--ink-primary)',
                    borderBottom: '2px solid var(--accent)',
                  }
                : {
                    color: 'var(--ink-muted)',
                    borderBottom: '2px solid transparent',
                  }
            }
          >
            <Bookmark className="h-3 w-3" strokeWidth={1.6} />
            <span>Saved ({savedCount})</span>
          </button>
        </div>
      </div>

      {/* Chapters List */}
      <nav aria-label="Chapters" className="flex-1 overflow-y-auto px-3 py-4">
        {visibleChapters.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-[var(--ink-muted)]">
            No saved chapters yet in this volume. Bookmark any chapter while reading to keep it here.
          </div>
        ) : (
          <div className="space-y-5">
            {TIER_GROUPS.map((group) => {
              const groupList = visibleChapters.filter(
                (c) => c.level === group.level
              );
              if (groupList.length === 0) return null;

              return (
                <div key={group.level}>
                  <div className="mb-1.5 px-2.5 text-xs font-medium text-[var(--ink-muted)]">
                    {group.title}
                  </div>
                  <div className="space-y-0.5">
                    {groupList.map((ch) => {
                      const isActive = ch.id === activeChapterId;
                      const isDone = completedChapters.includes(ch.id);
                      const isBookmarked = bookmarks.includes(ch.id);
                      const quizScore = quizScores[ch.id];
                      const hasQuizAttempt =
                        quizScore &&
                        Object.keys(quizScore.selectedAnswers).length > 0;

                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            onSelectChapter(ch.id);
                            onCloseMobile();
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          className="btn-transition flex h-9 w-full items-center gap-2 rounded-[6px] px-2.5 text-left"
                          style={
                            isActive
                              ? {
                                  backgroundColor: 'var(--bg-card)',
                                  color: 'var(--ink-primary)',
                                  boxShadow: 'inset 2.5px 0 0 var(--accent)',
                                }
                              : {
                                  color: 'var(--ink-secondary)',
                                }
                          }
                        >
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                            {isDone ? (
                              <Check
                                className="h-3.5 w-3.5"
                                strokeWidth={1.85}
                                style={{ color: 'var(--semantic-pos)' }}
                              />
                            ) : isActive ? (
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: 'var(--accent)' }}
                              />
                            ) : (
                              <Circle
                                className="h-3 w-3 text-[var(--ink-muted)] opacity-45"
                                strokeWidth={1.5}
                              />
                            )}
                          </span>

                          <span className="w-5 shrink-0 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                            {String(ch.number).padStart(2, '0')}
                          </span>

                          <span
                            className={`min-w-0 flex-1 truncate text-[13px] ${
                              isActive
                                ? 'font-medium text-[var(--ink-primary)]'
                                : 'font-normal'
                            }`}
                          >
                            {ch.shortTitle}
                          </span>

                          {isBookmarked && (
                            <Bookmark
                              className="h-3 w-3 shrink-0 text-[var(--accent)]"
                              strokeWidth={1.75}
                            />
                          )}
                          {hasQuizAttempt && !isBookmarked && (
                            <span className="shrink-0 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                              {quizScore.score}/{quizScore.total}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 overflow-hidden lg:block ${
          isOpenDesktop ? 'w-[264px]' : 'w-0'
        }`}
      >
        <div className="sticky top-0 h-screen w-[264px]">{sidebarBody}</div>
      </aside>

      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[264px] max-w-[85vw]">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
