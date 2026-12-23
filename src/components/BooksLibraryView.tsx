import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Library,
  Search,
  X,
} from 'lucide-react';
import { getEvo101Units } from '../content/loader';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData, TrackId, TrackMeta } from '../types/textbook';
import { BookCover } from './BookCover';
import { OneZoomExplorer } from './OneZoomExplorer';

interface BooksLibraryViewProps {
  tracks: TrackMeta[];
  chapters: ChapterData[];
  activeChapter: ChapterData;
  completedChapters: string[];
  bookmarks: string[];
  onGoHome: () => void;
  onSelectTrack: (trackId: TrackId) => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenEvo101?: (unitId?: string) => void;
}

type StatusFilter = 'all' | 'in-progress' | 'completed';

function getBookSubjectLabel(trackId: string, liveCount: number, totalCount: number, isBn: boolean): string {
  switch (trackId) {
    case 'molbio':
      return isBn ? 'আণবিক জীববিজ্ঞান' : 'Molecular Biology';
    case 'evolution':
      return isBn ? 'বিবর্তনীয় জিনোমিক্স' : 'Evolutionary Genomics';
    case 'cellbio':
      return isBn ? 'কোষ জীববিজ্ঞান' : 'Cell Biology';
    case 'bioinformatics':
      return isBn ? 'বায়োইনফরমেটিক্স' : 'Bioinformatics';
    case 'futuyma':
      return isBn
        ? `৫ম সংস্করণ · ${liveCount}/${totalCount} লাইভ`
        : `5th Edition · ${liveCount}/${totalCount} Live`;
    default:
      return isBn ? 'পাঠ্যবই' : 'Textbook';
  }
}

export function BooksLibraryView({
  tracks,
  chapters,
  activeChapter,
  completedChapters,
  bookmarks,
  onGoHome,
  onSelectTrack,
  onSelectChapter,
  onOpenEvo101,
}: BooksLibraryViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedBookIds, setExpandedBookIds] = useState<Record<string, boolean>>({});
  const evo101Units = getEvo101Units(lang);
  const evo101Done = evo101Units.filter((u) => completedChapters.includes(`evo101:${u.id}`)).length;

  const showEvo101Card = useMemo(() => {
    if (!onOpenEvo101) return false;
    if (statusFilter === 'completed') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      'evolution 101'.includes(q) ||
      'evo 101'.includes(q) ||
      'বিবর্তন ১০১'.includes(q) ||
      evo101Units.some(
        (u) =>
          u.title.toLowerCase().includes(q) ||
          u.subtitle.toLowerCase().includes(q) ||
          u.summary.toLowerCase().includes(q)
      )
    );
  }, [onOpenEvo101, statusFilter, query, evo101Units]);

  const activeTrackMeta = useMemo(
    () => tracks.find((t) => t.id === activeChapter.trackId) ?? tracks[0],
    [tracks, activeChapter.trackId]
  );

  const activeTrackChapters = useMemo(
    () => chapters.filter((c) => c.trackId === activeChapter.trackId),
    [chapters, activeChapter.trackId]
  );

  const activeLiveCount = useMemo(
    () => activeTrackChapters.filter((c) => !c.comingSoon).length,
    [activeTrackChapters]
  );

  const booksData = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks
      .map((track) => {
        const bookChapters = chapters.filter((c) => c.trackId === track.id);
        const liveChapters = bookChapters.filter((c) => !c.comingSoon);
        const targetChapters = liveChapters.length > 0 ? liveChapters : bookChapters;
        const doneCount = targetChapters.filter((c) =>
          completedChapters.includes(c.id)
        ).length;
        const savedCount = bookChapters.filter((c) =>
          bookmarks.includes(c.id)
        ).length;
        const totalMinutes = targetChapters.reduce(
          (sum, c) => sum + (c.estimatedMinutes ?? 0),
          0
        );
        const pct =
          targetChapters.length > 0
            ? Math.round((doneCount / targetChapters.length) * 100)
            : 0;
        const isCurrent = track.id === activeChapter.trackId;
        const isCompletedBook =
          targetChapters.length > 0 && doneCount === targetChapters.length;
        const isInProgress =
          !isCompletedBook && (doneCount > 0 || isCurrent);

        const matchesQuery =
          !q ||
          track.title.toLowerCase().includes(q) ||
          track.englishTitle.toLowerCase().includes(q) ||
          track.description.toLowerCase().includes(q) ||
          bookChapters.some(
            (c) =>
              c.title.toLowerCase().includes(q) ||
              c.shortTitle.toLowerCase().includes(q) ||
              c.subtitle.toLowerCase().includes(q) ||
              c.coreConcept.summary.toLowerCase().includes(q)
          );

        const matchesStatus =
          statusFilter === 'all' ||
          (statusFilter === 'completed' && isCompletedBook) ||
          (statusFilter === 'in-progress' && isInProgress);

        return {
          track,
          bookChapters,
          liveCount: liveChapters.length,
          doneCount,
          savedCount,
          totalMinutes,
          pct,
          isCurrent,
          isCompletedBook,
          visible: matchesQuery && matchesStatus,
        };
      })
      .filter((b) => b.visible);
  }, [tracks, chapters, completedChapters, bookmarks, activeChapter.trackId, query, statusFilter]);

  const toggleExpanded = (trackId: string) => {
    setExpandedBookIds((prev) => ({
      ...prev,
      [trackId]: !prev[trackId],
    }));
  };

  return (
    <div className="mx-auto w-full max-w-[1220px] px-2.5 py-4 sm:px-6 sm:py-8 space-y-5 sm:space-y-6 chapter-enter">
      {/* Header Bar */}
      <header className="surface-card specimen-grid-bg rounded-[16px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] hairline-all"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? 'প্রচ্ছদে ফিরুন' : 'Back to Home'}</span>
          </button>

          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-ink)]">
            <Library className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span className="font-code tabular-nums">
              {isBn
                ? `${tracks.length + (onOpenEvo101 ? 1 : 0)}টি বই ও কোর্স · ${chapters.length + (onOpenEvo101 ? evo101Units.length : 0)}টি অধ্যায় · OneZoom`
                : `${tracks.length + (onOpenEvo101 ? 1 : 0)} Books & Courses · ${chapters.length + (onOpenEvo101 ? evo101Units.length : 0)} Chapters · OneZoom`}
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn ? 'রিসোর্সসমূহ' : 'Resources'}
          </h1>
          <p className="prose-reading max-w-[74ch] text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'প্রতিটি পাঠ্যবই, রেফারেন্স এক্সপ্লোরার ও প্রাণবৃক্ষ এক জায়গায় সাজানো। পড়ার সময় সাইডবারে শুধু চলমান বইয়ের অধ্যায়ই দেখা যাবে, আর রিসোর্স পাতা থেকে যেকোনো বই বা OneZoom প্রাণবৃক্ষ খুলতে পারবেন।'
              : 'Browse every interactive textbook alongside reference explorers such as the OneZoom Tree of Life. While reading a book, the sidebar stays focused solely on that book’s chapters; return to Resources anytime to switch books or explore interactive references.'}
          </p>
        </div>

        {/* Search + Status Filters */}
        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.7}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isBn
                  ? 'রিসোর্স, বই বা অধ্যায়ের নাম খুঁজুন...'
                  : 'Search resources, books, or chapters...'
              }
              aria-label={isBn ? 'রিসোর্স খুঁজুন' : 'Search resources'}
              className="h-9 w-full rounded-[10px] bg-[var(--bg-raised)] pl-9 pr-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] hairline-all focus:border-[var(--accent)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={isBn ? 'সার্চ মুছুন' : 'Clear search'}
                className="btn-transition absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
            )}
          </div>

          <div className="inline-flex rounded-[10px] bg-[var(--bg-raised)] p-1 hairline-all self-start">
            {(
              [
                { id: 'all', en: 'All Resources', bn: 'সব রিসোর্স' },
                { id: 'in-progress', en: 'In Progress', bn: 'চলমান' },
                { id: 'completed', en: 'Completed', bn: 'সম্পন্ন' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className="btn-transition rounded-[8px] px-3 py-1.5 text-xs font-medium"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--ink-primary)',
                        }
                      : { color: 'var(--ink-muted)' }
                  }
                >
                  {isBn ? tab.bn : tab.en}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Currently Reading Banner with Miniature Cover */}
      {activeTrackMeta && (
        <section className="surface-card rounded-[16px] p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <BookCover
              track={activeTrackMeta}
              chapterCount={activeTrackChapters.length}
              liveCount={activeLiveCount}
              isBn={isBn}
              size="thumb"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--accent-ink)]">
                <span className="font-code font-medium">
                  {isBn ? 'এখন পড়ছেন' : 'Currently Reading'}
                </span>
                <span className="text-[var(--ink-muted)]">·</span>
                <span className="text-[var(--ink-secondary)] truncate">
                  {activeTrackMeta.title}
                </span>
              </div>
              <div className="text-sm sm:text-base font-medium text-[var(--ink-primary)] truncate">
                {isBn
                  ? `অধ্যায় ${activeChapter.number}`
                  : `Ch. ${String(activeChapter.number).padStart(2, '0')}`}{' '}
                · {activeChapter.title}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectChapter(activeChapter.id)}
            className="btn-transition inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[10px] px-4 py-2.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--on-accent)',
            }}
          >
            <span>{isBn ? 'পড়া চালিয়ে যান' : 'Continue Reading'}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </section>
      )}

      {/* Library Bookshelf Grid with Hardcover Book Jackets */}
      {booksData.length === 0 && !showEvo101Card ? (
        <div className="surface-card rounded-[16px] p-8 text-center space-y-3">
          <p className="prose-reading text-center text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'আপনার খোঁজের সাথে মেলে এমন কোনো বই পাওয়া যায়নি।'
              : 'No books matched your current search or filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
            }}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)]"
          >
            {isBn ? 'সব বই দেখুন' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {showEvo101Card && onOpenEvo101 && (
            <article className="surface-card flex flex-col justify-between gap-4 rounded-[16px] p-4 sm:p-5">
              <div className="flex flex-1 flex-col gap-4">
                <button
                  type="button"
                  onClick={() => onOpenEvo101('intro')}
                  aria-label={isBn ? 'Evolution 101 খুলুন' : 'Open Evolution 101'}
                  className="group block w-full rounded-[14px] bg-[var(--bg-raised)] px-5 py-5 hairline-all focus:outline-none focus:border-[var(--accent)]"
                >
                  <div className="mx-auto flex h-[176px] w-[132px] flex-col justify-between rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3 text-left shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5">
                    <div className="flex items-center justify-between text-[10px] font-code text-[var(--accent-ink)]">
                      <span>EVO 101</span>
                      <Layers className="h-3.5 w-3.5" strokeWidth={1.7} />
                    </div>
                    <div className="space-y-1">
                      <div className="font-display text-base font-medium leading-tight text-[var(--ink-primary)]">
                        {isBn ? 'বিবর্তন ১০১' : 'Evolution 101'}
                      </div>
                      <div className="text-[11px] leading-snug text-[var(--ink-secondary)]">
                        {isBn ? '১০টি পাঠ · একদম শুরু থেকে' : '10 lessons · Start from zero'}
                      </div>
                    </div>
                    <div className="font-code text-[10px] text-[var(--accent-ink)]">
                      {isBn ? 'ছবি ও অ্যানিমেশন' : 'With animations'}
                    </div>
                  </div>
                </button>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent-ink)]">
                      {isBn ? 'কোর্স ও রিসোর্স' : 'Core Curriculum'}
                    </span>
                    <span className="font-code text-[var(--ink-muted)] tabular-nums">
                      {isBn ? `${evo101Units.length}টি পাঠ` : `${evo101Units.length} lessons`}
                    </span>
                  </div>
                  <h2 className="font-display text-lg text-[var(--ink-primary)]">
                    {isBn ? 'বিবর্তন ১০১ (Evolution 101)' : 'Evolution 101'}
                  </h2>
                  <p className="prose-reading text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {isBn
                      ? 'আগে কিছু না জেনেও শুরু করা যায়। প্রতিটা পাঠ সাত থেকে নয় মিনিটের, সঙ্গে নেড়েচেড়ে দেখার ছবি আর দুটো ছোট প্রশ্ন।'
                      : 'You can start with no biology at all. Each lesson takes seven to nine minutes and has diagrams to play with and two quick questions.'}
                  </p>
                </div>

                <div className="mt-auto space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                    <span>{isBn ? 'শেষ করেছেন' : 'Finished'}</span>
                    <span className="font-code tabular-nums text-[var(--ink-primary)]">
                      {evo101Done}/{evo101Units.length}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(evo101Done / evo101Units.length) * 100}%`, backgroundColor: 'var(--accent)' }}
                    />
                  </div>
                </div>

                {expandedBookIds['evo101'] && (
                  <div className="max-h-72 overflow-y-auto rounded-[12px] bg-[var(--bg-raised)] p-2 space-y-1 hairline-all">
                    {evo101Units.map((unit) => (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() => onOpenEvo101(unit.id)}
                        className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-card)]"
                      >
                        <span className="w-5 shrink-0 font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
                          {unit.number}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {unit.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3">
                <button
                  type="button"
                  onClick={() => toggleExpanded('evo101')}
                  className="btn-transition inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
                >
                  {expandedBookIds['evo101'] ? (
                    <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.7} />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.7} />
                  )}
                  <span>
                    {expandedBookIds['evo101']
                      ? isBn
                        ? 'পাঠ লুকান'
                        : 'Hide lessons'
                      : isBn
                        ? `পাঠ দেখুন (${evo101Units.length})`
                        : `Show lessons (${evo101Units.length})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenEvo101('intro')}
                  className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }}
                >
                  <span>{isBn ? 'কোর্স খুলুন' : 'Open Course'}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </article>
          )}
          {booksData.map(
            ({
              track,
              bookChapters,
              liveCount,
              doneCount,
              savedCount,
              totalMinutes,
              pct,
              isCurrent,
              isCompletedBook,
            }) => {
              const isExpanded = Boolean(expandedBookIds[track.id]);
              const isBioinfo = track.id === 'bioinformatics';
              const accentColor = isBioinfo ? 'var(--accent-amber)' : 'var(--accent)';
              const subjectLabel = getBookSubjectLabel(
                track.id,
                liveCount,
                bookChapters.length,
                isBn
              );

              return (
                <article
                  key={track.id}
                  className="surface-card flex flex-col justify-between gap-4 rounded-[16px] p-4 sm:p-5"
                  style={
                    isCurrent
                      ? {
                          borderColor: accentColor,
                        }
                      : undefined
                  }
                >
                  <div className="flex flex-1 flex-col gap-4">
                    {/* Clickable Hardcover Book Cover Stage */}
                    <button
                      type="button"
                      onClick={() =>
                        isCurrent
                          ? onSelectChapter(activeChapter.id)
                          : onSelectTrack(track.id)
                      }
                      aria-label={
                        isBn
                          ? `${track.title} বইটি খুলুন`
                          : `Open ${track.title}`
                      }
                      className="group block w-full rounded-[14px] bg-[var(--bg-raised)] px-5 py-5 hairline-all focus:outline-none focus:border-[var(--accent)]"
                    >
                      <BookCover
                        track={track}
                        chapterCount={bookChapters.length}
                        liveCount={liveCount}
                        isBn={isBn}
                        size="card"
                      />
                    </button>

                    {/* Clean Metadata Row (No Volume Label) */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-[6px] bg-[var(--bg-raised)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] hairline-all">
                          {subjectLabel}
                        </span>
                        {isCurrent && (
                          <span className="rounded-[6px] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-ink)]">
                            {isBn ? 'চলমান' : 'Active'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-code text-[var(--ink-muted)] tabular-nums">
                        <span>
                          {bookChapters.length}{' '}
                          {isBn ? 'অধ্যায়' : bookChapters.length === 1 ? 'ch' : 'chs'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" strokeWidth={1.6} />
                          {totalMinutes}m
                        </span>
                      </div>
                    </div>

                    {/* Title & Justified Book Synopsis */}
                    <div className="space-y-1.5">
                      <h2 className="font-display text-lg sm:text-xl leading-snug text-[var(--ink-primary)]">
                        {track.title}
                      </h2>
                      <p className="prose-reading text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                        {track.description}
                      </p>
                    </div>

                    {/* Progress Strip */}
                    <div className="mt-auto space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-2">
                          <span className="font-code tabular-nums text-[var(--ink-secondary)]">
                            {doneCount}/{bookChapters.length}{' '}
                            {isBn ? 'সম্পন্ন' : 'completed'}
                          </span>
                          {savedCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[var(--accent-ink)]">
                              <Bookmark className="h-3 w-3" strokeWidth={1.7} />
                              {savedCount}
                            </span>
                          )}
                        </span>
                        <span className="font-code tabular-nums text-[var(--ink-primary)]">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isCompletedBook
                              ? 'var(--semantic-pos)'
                              : 'var(--accent)',
                            transition: 'width 240ms var(--ease-ui)',
                          }}
                        />
                      </div>
                    </div>

                    {/* Optional Expandable Chapters Drawer for Direct Jump */}
                    {isExpanded && bookChapters.length > 0 && (
                      <div className="max-h-72 overflow-y-auto rounded-[12px] bg-[var(--bg-raised)] p-2 space-y-1 hairline-all">
                        {bookChapters.map((ch) => {
                          const isDone = completedChapters.includes(ch.id);
                          const isCurrentCh = ch.id === activeChapter.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => onSelectChapter(ch.id)}
                              className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs hover:bg-[var(--bg-card)]"
                              style={
                                isCurrentCh
                                  ? {
                                      backgroundColor: 'var(--bg-card)',
                                      color: 'var(--accent-ink)',
                                    }
                                  : { color: 'var(--ink-primary)' }
                              }
                            >
                              <span className="w-5 shrink-0 font-code text-[11px] tabular-nums text-[var(--ink-muted)]">
                                {String(ch.number).padStart(2, '0')}
                              </span>
                              <span className="min-w-0 flex-1 truncate font-medium">
                                {ch.title}
                              </span>
                              {ch.comingSoon ? (
                                <span className="shrink-0 rounded-[5px] bg-[var(--bg-card)] px-1.5 py-0.5 font-code text-[10px] text-[var(--ink-muted)] hairline-all">
                                  {isBn ? 'শীঘ্রই আসছে' : 'Coming Soon'}
                                </span>
                              ) : (
                                ch.fullTextSource && (
                                  <span className="shrink-0 rounded-[5px] bg-[var(--accent-soft)] px-1.5 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)]">
                                    {isBn ? 'লাইভ' : 'Live'}
                                  </span>
                                )
                              )}
                              {isDone && !ch.comingSoon && (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0"
                                  strokeWidth={1.85}
                                  style={{ color: 'var(--semantic-pos)' }}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--hairline)]">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(track.id)}
                      className="btn-transition inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.7} />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.7} />
                      )}
                      <span>
                        {isExpanded
                          ? isBn
                            ? 'অধ্যায় লুকান'
                            : 'Hide Chapters'
                          : isBn
                            ? `অধ্যায় দেখুন (${bookChapters.length})`
                            : `Show Chapters (${bookChapters.length})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        isCurrent
                          ? onSelectChapter(activeChapter.id)
                          : onSelectTrack(track.id)
                      }
                      className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--on-accent)',
                      }}
                    >
                      <span>
                        {isCurrent || doneCount > 0
                          ? isBn
                            ? 'পড়া চালিয়ে যান'
                            : 'Continue Book'
                          : isBn
                            ? 'পড়া শুরু করুন'
                            : 'Start Reading'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </article>
              );
            }
          )}
        </div>
      )}

      {/* OneZoom Tree of Life Interactive Explorer */}
      <section
        id="onezoom-life-tree"
        data-cinematic=""
        aria-label={
          isBn ? 'OneZoom প্রাণবৃক্ষ এক্সপ্লোরার' : 'OneZoom Tree of Life Explorer'
        }
        className="feed-card p-3 sm:p-5 scroll-mt-[76px]"
      >
        <OneZoomExplorer variant="embedded" />
      </section>
    </div>
  );
}
