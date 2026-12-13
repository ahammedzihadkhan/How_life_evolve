import { useMemo, useState } from 'react';
import {
  Atom,
  Bookmark,
  Check,
  ChevronLeft,
  Dna,
  FlaskConical,
  GitBranch,
  Home,
  Library,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useResizablePane } from '../hooks/useResizablePane';
import type { ChapterData, QuizResult, TrackMeta } from '../types/textbook';
import { ResizeSash } from './ResizeSash';

interface SidebarTocProps {
  activeTrackMeta: TrackMeta;
  chapters: ChapterData[];
  activeChapterId: string;
  onSelectChapter: (chapterId: string) => void;
  completedChapters: string[];
  bookmarks: string[];
  quizScores: Record<string, QuizResult>;
  isOpenDesktop: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onToggleDesktop: () => void;
  onGoHome: () => void;
  onOpenBooks: () => void;
}

type FilterMode = 'all' | 'saved';

const TIER_GROUPS: Array<{
  level: ChapterData['level'];
  titleEn: string;
  titleBn: string;
}> = [
    { level: 'beginner', titleEn: 'Foundations', titleBn: 'শুরুর ধাপ' },
    { level: 'intermediate', titleEn: 'Intermediate', titleBn: 'মাঝারি ধাপ' },
    { level: 'advanced', titleEn: 'Advanced', titleBn: 'গভীর ধাপ' },
  ];

export function SidebarToc({
  activeTrackMeta,
  chapters,
  activeChapterId,
  onSelectChapter,
  completedChapters,
  bookmarks,
  quizScores,
  isOpenDesktop,
  isOpenMobile,
  onCloseMobile,
  onToggleDesktop,
  onGoHome,
  onOpenBooks,
}: SidebarTocProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const {
    size: sidebarWidth,
    isDragging: isResizingSidebar,
    sashProps: sidebarSashProps,
  } = useResizablePane({
    storageKey: 'hle_pane_sidebar_toc',
    defaultSize: 272,
    min: 200,
    max: 460,
    orientation: 'vertical',
    snapCollapseThreshold: 145,
    onSnapCollapse: () => {
      if (isOpenDesktop) onToggleDesktop();
    },
  });

  const trackChapters = useMemo(
    () => chapters.filter((c) => c.trackId === activeTrackMeta.id),
    [chapters, activeTrackMeta.id]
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
      style={{
        backgroundColor: 'var(--bg-deep)',
        backdropFilter: 'blur(12px)',
      }}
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
          title={isBn ? 'প্রচ্ছদে ফিরে যাও' : 'Back to Home Cover'}
        >
          <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
          <span className="truncate">{isBn ? 'প্রচ্ছদ ও বিষয়' : 'Cover & Topics'}</span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={isBn ? 'সূচিপত্র বন্ধ করো' : 'Close table of contents'}
          className="btn-transition inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] lg:hidden"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      {/* Currently Reading Book Header (no list of other books) */}
      {(() => {
        const ActiveIcon =
          activeTrackMeta.id === 'bioinformatics'
            ? Dna
            : activeTrackMeta.id === 'molbio'
              ? FlaskConical
              : activeTrackMeta.id === 'evolution'
                ? GitBranch
                : Atom;
        return (
          <div className="px-4 py-3 hairline-b space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-code text-[var(--ink-muted)]">
                <ActiveIcon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                <span className="truncate font-medium text-[var(--ink-secondary)]">
                  {activeTrackMeta.badge}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenBooks();
                  onCloseMobile();
                }}
                className="btn-transition inline-flex shrink-0 items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)] hover:opacity-90"
                title={isBn ? 'সব বই দেখুন' : 'Browse Books Library'}
              >
                <Library className="h-3 w-3" strokeWidth={1.7} />
                <span>{isBn ? 'সব বই' : 'All Books'}</span>
              </button>
            </div>
            <div className="text-xs font-medium leading-snug text-[var(--ink-primary)]">
              {activeTrackMeta.title}
            </div>
          </div>
        );
      })()}

      {/* Volume Progress & All / Saved Underline Filter */}
      <div className="px-4 pt-3 hairline-b space-y-2.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
            <span>{isBn ? 'খণ্ডের অগ্রগতি' : 'Volume progress'}</span>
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
            {isBn ? `সব (${trackChapters.length})` : `All (${trackChapters.length})`}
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
            <span>{isBn ? `সেভ করা (${savedCount})` : `Saved (${savedCount})`}</span>
          </button>
        </div>
      </div>

      {/* Chapters List */}
      <nav aria-label={isBn ? 'অধ্যায় তালিকা' : 'Chapters'} className="flex-1 overflow-y-auto px-3 py-4">
        {visibleChapters.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'এই খণ্ডে এখনো কোনো অধ্যায় সেভ করোনি। পড়ার সময় বুকমার্ক করে রাখো।'
              : 'No saved chapters yet in this volume. Bookmark any chapter while reading to keep it here.'}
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
                    {isBn ? group.titleBn : group.titleEn}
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
                                border: '1px solid var(--hairline-strong)',
                                boxShadow: '0 4px 12px -4px rgba(0, 0, 0, 0.14)',
                              }
                              : {
                                color: 'var(--ink-secondary)',
                                border: '1px solid transparent',
                              }
                          }
                        >
                          <span className="w-5 shrink-0 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                            {String(ch.number).padStart(2, '0')}
                          </span>

                          <span
                            className={`min-w-0 flex-1 truncate text-[13px] ${isActive
                                ? 'font-medium text-[var(--ink-primary)]'
                                : 'font-normal'
                              }`}
                          >
                            {ch.shortTitle}
                          </span>

                          {isDone && (
                            <Check
                              className="h-3.5 w-3.5 shrink-0"
                              strokeWidth={1.85}
                              style={{ color: 'var(--semantic-pos)' }}
                            />
                          )}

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
        aria-hidden={!isOpenDesktop}
        className={`hidden shrink-0 overflow-hidden motion-reduce:transition-none lg:block ${
          isResizingSidebar
            ? ''
            : 'transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
        style={{ width: isOpenDesktop ? sidebarWidth : 0 }}
      >
        <div
          className={`relative sticky top-[60px] h-[calc(100vh-60px)] motion-reduce:transition-none ${
            isResizingSidebar
              ? ''
              : 'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
          style={{
            width: sidebarWidth,
            transform: isOpenDesktop ? 'translateX(0)' : 'translateX(-24px)',
            opacity: isOpenDesktop ? 1 : 0,
            pointerEvents: isOpenDesktop ? 'auto' : 'none',
          }}
        >
          {sidebarBody}
          {isOpenDesktop && (
            <ResizeSash
              orientation="vertical"
              isDragging={isResizingSidebar}
              label={isBn ? 'সাইডবার চওড়া করো' : 'Resize chapter sidebar'}
              className="absolute right-0 top-0 bottom-0 z-20"
              {...sidebarSashProps}
            />
          )}
        </div>
      </aside>

      {/* Unified Floating Edge Toggle Handle (Desktop lg+) */}
      <button
        type="button"
        onClick={onToggleDesktop}
        aria-expanded={isOpenDesktop}
        aria-label={
          isOpenDesktop
            ? isBn
              ? 'সূচিপত্র গুটিয়ে রাখো'
              : 'Collapse table of contents'
            : isBn
              ? 'সূচিপত্র খুলুন'
              : 'Expand table of contents'
        }
        title={
          isOpenDesktop
            ? isBn
              ? 'সূচিপত্র গুটিয়ে রাখো'
              : 'Collapse sidebar'
            : isBn
              ? 'সূচিপত্র খুলুন'
              : 'Expand sidebar'
        }
        className={`fixed top-[74px] z-30 hidden h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-card)] text-[var(--ink-secondary)] shadow-sm motion-reduce:transition-none hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] lg:inline-flex ${
          isResizingSidebar
            ? ''
            : 'transition-[left,background-color,border-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
        style={{
          left: isOpenDesktop ? sidebarWidth - 16 : 12,
        }}
      >
        <ChevronLeft
          className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          strokeWidth={1.85}
          style={{
            transform: isOpenDesktop ? 'rotate(0deg)' : 'rotate(180deg)',
          }}
        />
      </button>

      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[264px] max-w-[85vw] pb-[env(safe-area-inset-bottom,0px)]">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
