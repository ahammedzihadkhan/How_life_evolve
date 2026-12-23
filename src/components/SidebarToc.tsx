import { useEffect, useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Dna,
  FileText,
  FlaskConical,
  Folder,
  FolderOpen,
  GitBranch,
  HelpCircle,
  Home,
  Library,
  Sigma,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useResizablePane } from '../hooks/useResizablePane';
import type { ChapterData, QuizResult, TrackMeta } from '../types/textbook';
import { ResizeSash } from './ResizeSash';

/** What the tree needs. Book chapters fit as they are; Evolution 101 lessons bring their own `toc`. */
export type TocChapter = Pick<ChapterData, 'id' | 'level' | 'number' | 'shortTitle'> &
  Partial<Omit<ChapterData, 'trackId'>> & { trackId: string; toc?: SubChapterNode[] };

interface SidebarTocProps {
  mode?: 'docked' | 'floating';
  activeTrackMeta: Omit<TrackMeta, 'id'> & { id: string };
  chapters: TocChapter[];
  activeChapterId: string;
  /** False on Home, Blog, Books etc.: the last-read chapter is then not "current", so clicks navigate. */
  onChapterPage: boolean;
  /** After a long reels/memes stretch: the collapsed handle blinks and offers "Back to your book". */
  remindToRead?: boolean;
  onSelectChapter: (chapterId: string) => void;
  completedChapters: string[];
  bookmarks: string[];
  quizScores: Record<string, QuizResult>;
  isOpenDesktop: boolean;
  isOpenMobile: boolean;
  onToggleMobile: () => void;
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

export interface SubChapterNode {
  id: string;
  anchorId: string;
  tag: string;
  label: string;
  kind: 'section' | 'concept' | 'subtopic' | 'lab' | 'code' | 'quiz';
}

function getSubChaptersForChapter(ch: TocChapter, isBn: boolean): SubChapterNode[] {
  if (ch.toc) return ch.toc;
  if (ch.comingSoon) return [];

  if (ch.fullTextSource) {
    return [
      { id: 'sec-1-1', anchorId: 'sec-1-1', tag: '1.1', label: isBn ? 'SARS-CoV-2 বিবর্তন' : 'SARS-CoV-2 Evolution', kind: 'section' },
      { id: 'sec-1-2', anchorId: 'sec-1-2', tag: '1.2', label: isBn ? 'প্রকৃতির ব্যাখ্যা' : 'Explaining Nature', kind: 'section' },
      { id: 'sec-1-3', anchorId: 'sec-1-3', tag: '1.3', label: isBn ? 'তথ্য নাকি তত্ত্ব' : 'Fact or Theory?', kind: 'section' },
      { id: 'sec-1-4', anchorId: 'sec-1-4', tag: '1.4', label: isBn ? 'বিবর্তন জীববিজ্ঞানের ইতিহাস' : 'History of Evo Biology', kind: 'section' },
      { id: 'sec-1-5', anchorId: 'sec-1-5', tag: '1.5', label: isBn ? 'ডারউইনের তত্ত্ব' : 'Darwin’s Theory', kind: 'section' },
      { id: 'sec-1-6', anchorId: 'sec-1-6', tag: '1.6', label: isBn ? 'ডারউইনের পরের যুগ' : 'Biology After Darwin', kind: 'section' },
      { id: 'box-1-1', anchorId: 'box-1-1', tag: 'Box', label: isBn ? 'মৌলিক নীতিমালা' : 'Fundamental Principles', kind: 'concept' },
      { id: 'sec-1-7', anchorId: 'sec-1-7', tag: '1.7', label: isBn ? 'কীভাবে গবেষণা হয়' : 'How Evolution Is Studied', kind: 'section' },
      { id: 'sec-1-8', anchorId: 'sec-1-8', tag: '1.8', label: isBn ? 'দার্শনিক প্রশ্ন' : 'Philosophical Issues', kind: 'section' },
      { id: 'sec-summary', anchorId: 'sec-summary', tag: 'Sum', label: isBn ? 'সারসংক্ষেপ' : 'Chapter Summary', kind: 'section' },
      { id: 'step-lab', anchorId: 'step-lab', tag: 'Lab', label: isBn ? 'অ্যানিমেশন স্টুডিও' : 'Animation Studio', kind: 'lab' },
      { id: 'step-quiz', anchorId: 'step-quiz', tag: 'Quiz', label: isBn ? 'ধারণা যাচাই' : 'Concept Check', kind: 'quiz' },
    ];
  }

  const nodes: SubChapterNode[] = [
    {
      id: 'step-analogy',
      anchorId: 'step-analogy',
      tag: '01',
      label: ch.analogy?.title || (isBn ? 'গল্প ও মূল ধারণা' : 'Story & Intuition'),
      kind: 'section',
    },
    {
      id: 'step-lab',
      anchorId: 'step-lab',
      tag: '02',
      label: ch.lab?.title || (isBn ? 'ইন্টারেক্টিভ ল্যাব' : 'Interactive Lab'),
      kind: 'lab',
    },
    {
      id: 'step-concept',
      anchorId: 'step-concept',
      tag: '03',
      label: isBn ? 'তত্ত্ব ও গণিত' : 'Core Concept & Math',
      kind: 'concept',
    },
  ];

  const breakdowns = ch.coreConcept?.breakdowns ?? [];
  breakdowns.slice(0, 4).forEach((item, idx) => {
    nodes.push({
      id: `sub-concept-${idx}`,
      anchorId: `sub-concept-${idx}`,
      tag: `3.${idx + 1}`,
      label: item.title,
      kind: 'subtopic',
    });
  });

  if (ch.practicalExample) {
    nodes.push({
      id: 'step-code',
      anchorId: 'step-code',
      tag: '04',
      label: isBn ? 'পাইথন কোড ও উদাহরণ' : 'Code Walkthrough',
      kind: 'code',
    });
  }

  if (ch.quiz) {
    nodes.push({
      id: 'step-quiz',
      anchorId: 'step-quiz',
      tag: '05',
      label: isBn ? 'অনুশীলনী কুইজ' : 'Practice Quiz',
      kind: 'quiz',
    });
  }

  return nodes;
}

function renderSubNodeIcon(kind: SubChapterNode['kind'], isSelected: boolean) {
  const cls = `h-3 w-3 shrink-0 ${isSelected ? 'text-[var(--accent-ink)]' : 'text-[var(--ink-muted)]'
    }`;
  switch (kind) {
    case 'lab':
      return <FlaskConical className={cls} strokeWidth={1.7} />;
    case 'concept':
      return <Sigma className={cls} strokeWidth={1.7} />;
    case 'code':
      return <Code2 className={cls} strokeWidth={1.7} />;
    case 'quiz':
      return <HelpCircle className={cls} strokeWidth={1.7} />;
    case 'subtopic':
    case 'section':
    default:
      return <FileText className={cls} strokeWidth={1.6} />;
  }
}

export function SidebarToc({
  mode = 'docked',
  activeTrackMeta,
  chapters,
  activeChapterId,
  onChapterPage,
  remindToRead = false,
  onSelectChapter,
  completedChapters,
  bookmarks,
  quizScores,
  isOpenDesktop,
  isOpenMobile,
  onToggleMobile,
  onCloseMobile,
  onToggleDesktop,
  onGoHome,
  onOpenBooks,
}: SidebarTocProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const isCurrentChapter = (chapterId: string) => onChapterPage && chapterId === activeChapterId;
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [expandedTiers, setExpandedTiers] = useState<Record<ChapterData['level'], boolean>>({
    beginner: true,
    intermediate: true,
    advanced: true,
  });
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>(() =>
    activeChapterId ? { [activeChapterId]: true } : {}
  );
  const [activeSubAnchor, setActiveSubAnchor] = useState<{
    chapterId: string;
    anchorId: string;
  } | null>(null);

  useEffect(() => {
    if (!activeChapterId) return;
    setExpandedChapters((prev) =>
      prev[activeChapterId] ? prev : { ...prev, [activeChapterId]: true }
    );
    setActiveSubAnchor((prev) =>
      prev && prev.chapterId !== activeChapterId ? null : prev
    );
  }, [activeChapterId]);

  const scrollToChapterAnchor = (anchorId: string) => {
    const el = document.getElementById(anchorId);
    if (!el) return false;
    let parent = el.parentElement;
    while (parent) {
      if (parent.tagName === 'DETAILS' && !(parent as HTMLDetailsElement).open) {
        (parent as HTMLDetailsElement).open = true;
      }
      parent = parent.parentElement;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  };

  const handleSelectSubChapter = (ch: TocChapter, anchorId: string) => {
    setActiveSubAnchor({ chapterId: ch.id, anchorId });
    setExpandedChapters((prev) => ({ ...prev, [ch.id]: true }));
    closeOverlayOnNavigate();

    if (isCurrentChapter(ch.id)) {
      window.requestAnimationFrame(() => {
        if (!scrollToChapterAnchor(anchorId)) {
          window.setTimeout(() => {
            scrollToChapterAnchor(anchorId);
          }, 160);
        }
      });
      return;
    }

    onSelectChapter(ch.id);
    window.setTimeout(
      () => {
        scrollToChapterAnchor(anchorId);
      },
      ch.fullTextSource ? 420 : 180
    );
  };

  const toggleTierExpand = (level: ChapterData['level']) => {
    setExpandedTiers((prev) => ({ ...prev, [level]: !prev[level] }));
  };

  const toggleChapterExpand = (chapterId: string) => {
    setExpandedChapters((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  const hasExpandedChapters = Object.values(expandedChapters).some(Boolean);
  const toggleCollapseAllChapters = () => {
    if (hasExpandedChapters) {
      setExpandedChapters({});
    } else if (activeChapterId) {
      setExpandedTiers({ beginner: true, intermediate: true, advanced: true });
      setExpandedChapters({ [activeChapterId]: true });
    }
  };

  const closeOverlayOnNavigate = () => {
    if (mode === 'floating' && isOpenDesktop) {
      onToggleDesktop();
    }
    onCloseMobile();
  };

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
            closeOverlayOnNavigate();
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
                : activeTrackMeta.id === 'futuyma'
                  ? BookOpen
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
                  closeOverlayOnNavigate();
                }}
                className="btn-transition inline-flex shrink-0 items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)] hover:opacity-90"
                title={isBn ? 'সব রিসোর্স দেখুন' : 'Browse Resources'}
              >
                <Library className="h-3 w-3" strokeWidth={1.7} />
                <span>{isBn ? 'সব রিসোর্স' : 'All Resources'}</span>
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
            <span>{isBn ? 'বইয়ের অগ্রগতি' : 'Book progress'}</span>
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

      {/* Explorer Chapter Tree */}
      <nav
        aria-label={isBn ? 'সূচিপত্র' : 'Index'}
        className="rail-scroll flex-1 overflow-y-auto overscroll-contain px-2.5 py-3"
      >
        <div className="mb-2.5 flex items-center justify-between px-1.5">
          <span className="font-code text-[11px] font-medium text-[var(--ink-muted)]">
            {isBn ? 'সূচিপত্র' : 'Index'}
          </span>
          {visibleChapters.some((c) => !c.comingSoon) && (
            <button
              type="button"
              onClick={toggleCollapseAllChapters}
              className="btn-transition rounded-[5px] px-1.5 py-0.5 font-code text-[10.5px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
              title={
                hasExpandedChapters
                  ? isBn
                    ? 'সব ফোল্ডার গুটাও'
                    : 'Collapse all chapters'
                  : isBn
                    ? 'সক্রিয় অধ্যায় খোলো'
                    : 'Expand active chapter'
              }
            >
              {hasExpandedChapters
                ? isBn
                  ? 'গুটাও'
                  : 'Collapse'
                : isBn
                  ? 'সক্রিয় খোলো'
                  : 'Expand'}
            </button>
          )}
        </div>

        {visibleChapters.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'এই খণ্ডে এখনো কোনো অধ্যায় সেভ করোনি। পড়ার সময় বুকমার্ক করে রাখো।'
              : 'No saved chapters yet in this volume. Bookmark any chapter while reading to keep it here.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {TIER_GROUPS.map((group) => {
              const groupList = visibleChapters.filter(
                (c) => c.level === group.level
              );
              if (groupList.length === 0) return null;
              const isTierOpen = expandedTiers[group.level] ?? true;

              return (
                <div key={group.level}>
                  <button
                    type="button"
                    onClick={() => toggleTierExpand(group.level)}
                    aria-expanded={isTierOpen}
                    className="btn-transition flex w-full items-center gap-1.5 rounded-[5px] px-1.5 py-1 text-left text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
                  >
                    {isTierOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    )}
                    {isTierOpen ? (
                      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" strokeWidth={1.75} />
                    ) : (
                      <Folder className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                      {isBn ? group.titleBn : group.titleEn}
                    </span>
                    <span className="font-code text-[10px] tabular-nums text-[var(--ink-muted)]">
                      {groupList.length}
                    </span>
                  </button>

                  {isTierOpen && (
                    <div className="mt-1 ml-2.5 space-y-0.5 border-l border-[var(--hairline)] pl-1.5">
                      {groupList.map((ch) => {
                        const isActive = isCurrentChapter(ch.id);
                        const isDone = completedChapters.includes(ch.id);
                        const isBookmarked = bookmarks.includes(ch.id);
                        const quizScore = quizScores[ch.id];
                        const hasQuizAttempt =
                          quizScore &&
                          Object.keys(quizScore.selectedAnswers).length > 0;
                        const subChapters = getSubChaptersForChapter(ch, isBn);
                        const hasChildren = subChapters.length > 0;
                        const isExpanded = hasChildren && Boolean(expandedChapters[ch.id]);

                        return (
                          <div key={ch.id}>
                            <div
                              className="btn-transition flex h-8 w-full items-center gap-1 rounded-[6px] pr-2"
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
                              {hasChildren ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleChapterExpand(ch.id);
                                  }}
                                  aria-expanded={isExpanded}
                                  aria-label={
                                    isExpanded
                                      ? isBn
                                        ? `${ch.shortTitle} উপ-অধ্যায় গুটাও`
                                        : `Collapse sub-chapters of ${ch.shortTitle}`
                                      : isBn
                                        ? `${ch.shortTitle} উপ-অধ্যায় খোলো`
                                        : `Expand sub-chapters of ${ch.shortTitle}`
                                  }
                                  className="btn-transition flex h-full w-6 shrink-0 items-center justify-center rounded-l-[5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.8} />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                                  )}
                                </button>
                              ) : (
                                <span className="w-6 shrink-0" aria-hidden="true" />
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (isActive && hasChildren) {
                                    toggleChapterExpand(ch.id);
                                  } else {
                                    onSelectChapter(ch.id);
                                    if (hasChildren) {
                                      setExpandedChapters((prev) => ({ ...prev, [ch.id]: true }));
                                    }
                                    closeOverlayOnNavigate();
                                  }
                                }}
                                aria-current={isActive ? 'page' : undefined}
                                className="flex h-full min-w-0 flex-1 items-center gap-1.5 text-left"
                              >
                                <span className="shrink-0 font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
                                  {String(ch.number).padStart(2, '0')}
                                </span>

                                <span
                                  className={`min-w-0 flex-1 truncate text-[12.5px] ${isActive
                                    ? 'font-medium text-[var(--ink-primary)]'
                                    : ch.comingSoon
                                      ? 'font-normal text-[var(--ink-muted)]'
                                      : 'font-normal'
                                    }`}
                                >
                                  {ch.shortTitle}
                                </span>

                                {ch.comingSoon ? (
                                  <span className="shrink-0 rounded-[4px] bg-[var(--bg-raised)] px-1.5 py-0.5 font-code text-[9px] text-[var(--ink-muted)]">
                                    {isBn ? 'শীঘ্রই' : 'Soon'}
                                  </span>
                                ) : (
                                  <>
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
                                      <span className="shrink-0 font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
                                        {quizScore.score}/{quizScore.total}
                                      </span>
                                    )}
                                  </>
                                )}
                              </button>
                            </div>

                            {isExpanded && (
                              <div
                                role="group"
                                aria-label={
                                  isBn
                                    ? `${ch.shortTitle} উপ-অধ্যায়`
                                    : `${ch.shortTitle} sub-chapters`
                                }
                                className="my-1 ml-3 space-y-0.5 border-l border-[var(--hairline-strong)] pl-2"
                              >
                                {subChapters.map((sub) => {
                                  const isSubSelected =
                                    activeSubAnchor?.chapterId === ch.id &&
                                    activeSubAnchor?.anchorId === sub.anchorId;
                                  const isSubtopic = sub.kind === 'subtopic';

                                  return (
                                    <button
                                      key={`${ch.id}-${sub.id}`}
                                      type="button"
                                      onClick={() => handleSelectSubChapter(ch, sub.anchorId)}
                                      className={`btn-transition flex w-full items-center gap-1.5 rounded-[5px] py-1 text-left ${isSubtopic ? 'pl-4 pr-2' : 'px-2'
                                        } ${isSubSelected
                                          ? 'bg-[var(--bg-raised)] text-[var(--ink-primary)] font-medium'
                                          : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
                                        }`}
                                    >
                                      {renderSubNodeIcon(sub.kind, isSubSelected)}
                                      <span className="shrink-0 font-code text-[10px] tabular-nums text-[var(--ink-muted)]">
                                        {sub.tag}
                                      </span>
                                      <span className="min-w-0 flex-1 truncate text-[12px]">
                                        {sub.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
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
      {mode === 'docked' ? (
        <aside
          aria-hidden={!isOpenDesktop}
          className={`hidden shrink-0 overflow-clip motion-reduce:transition-none lg:block ${isResizingSidebar
            ? ''
            : 'transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
            }`}
          style={{ width: isOpenDesktop ? sidebarWidth : 0 }}
        >
          <div
            className={`sticky top-[60px] h-[calc(100vh-60px)] motion-reduce:transition-none ${isResizingSidebar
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
      ) : (
        <>
          {isOpenDesktop && (
            <div
              className="fixed inset-0 top-[60px] z-30 hidden bg-black/20 backdrop-blur-[1px] lg:block"
              onClick={onToggleDesktop}
              aria-hidden="true"
            />
          )}
          <aside
            aria-hidden={!isOpenDesktop}
            className={`fixed left-0 top-[60px] bottom-0 z-40 hidden overflow-hidden shadow-xl motion-reduce:transition-none lg:block ${isResizingSidebar
              ? ''
              : 'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }`}
            style={{
              width: sidebarWidth,
              transform: isOpenDesktop ? 'translateX(0)' : 'translateX(-100%)',
              opacity: isOpenDesktop ? 1 : 0,
              pointerEvents: isOpenDesktop ? 'auto' : 'none',
            }}
          >
            <div className="relative h-full w-full">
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
        </>
      )}

      {/* Floating Edge Toggle Handle anchored at Collapse Edge (Desktop lg+, Accessible Across Entire Page) */}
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
        className={`fixed top-1/2 -translate-y-1/2 z-40 hidden items-center justify-center border border-[var(--hairline-strong)] bg-[var(--bg-card)]/95 backdrop-blur-md text-[var(--ink-secondary)] shadow-md motion-reduce:transition-none hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] lg:inline-flex ${isOpenDesktop
          ? 'h-10 w-7 rounded-full'
          : `h-14 rounded-r-lg border-l-0 before:absolute before:inset-y-0 before:left-0 before:w-7 before:content-[''] hover:w-7 ${remindToRead ? 'book-nudge w-7' : 'w-3.5'}`
          } ${isResizingSidebar
            ? ''
            : 'transition-[left,width,background-color,border-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
        style={{
          left: isOpenDesktop ? sidebarWidth - 14 : 0,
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

      {/* Mobile Floating Left-Edge Handle (Accessible Across Entire Page) */}
      {!isOpenMobile && (
        <button
          type="button"
          onClick={onToggleMobile}
          aria-expanded={false}
          aria-label={isBn ? 'সূচিপত্র খুলুন' : 'Open table of contents'}
          title={isBn ? 'সূচিপত্র খুলুন' : 'Open table of contents'}
          className={`fixed left-0 top-1/2 -translate-y-1/2 z-40 inline-flex h-14 items-center justify-center rounded-r-lg border border-l-0 before:absolute before:inset-y-0 before:left-0 before:w-7 before:content-[''] border-[var(--hairline-strong)] bg-[var(--bg-card)]/95 backdrop-blur-md text-[var(--ink-secondary)] shadow-md hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] lg:hidden ${remindToRead ? 'book-nudge w-6' : 'w-3'}`}
        >
          <ChevronLeft className="h-3.5 w-3.5 shrink-0 rotate-180" strokeWidth={2} />
        </button>
      )}

      {/* Reading reminder tag next to the blinking handle */}
      {remindToRead && (
        <>
          {!isOpenDesktop && (
            <button
              type="button"
              onClick={onToggleDesktop}
              className="btn-transition fixed left-9 top-1/2 z-40 hidden -translate-y-1/2 items-center gap-1.5 rounded-full border border-[var(--accent)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] shadow-md hover:bg-[var(--accent-soft)] lg:inline-flex"
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
              {isBn ? 'বইয়ে ফিরে যাও' : 'Back to your book'}
            </button>
          )}
          {!isOpenMobile && (
            <button
              type="button"
              onClick={onToggleMobile}
              className="btn-transition fixed left-8 top-1/2 z-40 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-full border border-[var(--accent)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] shadow-md hover:bg-[var(--accent-soft)] lg:hidden"
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
              {isBn ? 'বইয়ে ফিরে যাও' : 'Back to your book'}
            </button>
          )}
        </>
      )}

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
