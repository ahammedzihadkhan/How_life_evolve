import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map,
  Menu,
  Minus,
  Moon,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData, TrackMeta } from '../types/textbook';
import { searchChapters } from '../utils/textbook';

interface TopBarProps {
  allChapters: ChapterData[];
  tracks: TrackMeta[];
  activeTrackMeta: TrackMeta;
  completedCountTotal: number;
  totalChapterCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  isDesktopSidebarOpen: boolean;
  onOpenDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onJumpToChapter: (chapterId: string) => void;
  activeView: 'home' | 'chapter' | 'map';
  onGoHome: () => void;
  showVisualMap: boolean;
  onToggleVisualMap: () => void;
}

export function TopBar({
  allChapters,
  tracks,
  activeTrackMeta,
  completedCountTotal,
  totalChapterCount,
  theme,
  onToggleTheme,
  fontSize,
  onChangeFontSize,
  isDesktopSidebarOpen,
  onOpenDesktopSidebar,
  onOpenMobileSidebar,
  onJumpToChapter,
  activeView,
  onGoHome,
  showVisualMap,
  onToggleVisualMap,
}: TopBarProps) {
  const { lang, setLang } = useLanguage();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        inputRef.current?.blur();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    return searchChapters(query, allChapters).slice(0, 8);
  }, [allChapters, query]);

  const isHome = activeView === 'home';
  const isBn = lang === 'bn';

  return (
    <header
      className="sticky top-0 z-30 h-[60px] shrink-0 hairline-b"
      style={{ backgroundColor: 'var(--bg-page)' }}
    >
      <div className="page-wrap flex h-full items-center justify-between gap-2 sm:gap-3">
        {/* Left Navigation & Brand */}
        <div className="flex min-w-0 items-center gap-2">
          {!isHome && (
            <>
              <button
                type="button"
                onClick={onOpenMobileSidebar}
                aria-label={isBn ? 'সূচিপত্র খুলুন' : 'Open table of contents'}
                className="btn-transition inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] lg:hidden"
              >
                <Menu className="h-4 w-4" strokeWidth={1.6} />
              </button>

              {!isDesktopSidebarOpen && (
                <button
                  type="button"
                  onClick={onOpenDesktopSidebar}
                  aria-label={isBn ? 'সূচিপত্র বড় করুন' : 'Expand table of contents'}
                  className="btn-transition hidden h-9 w-9 items-center justify-center rounded-[8px] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] lg:inline-flex"
                >
                  <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} />
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onGoHome}
            title={isBn ? 'প্রচ্ছদে ফিরে যাও' : 'Return to How Life Evolves cover'}
            className="btn-transition inline-flex h-9 items-center gap-2 rounded-[8px] px-1.5 text-left hover:bg-[var(--bg-raised)]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5 shrink-0"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.9"
              strokeLinecap="round"
            >
              <path d="M6 4c0 4 12 4 12 8s-12 4-12 8" />
              <path d="M18 4c0 4-12 4-12 8s12 4 12 8" />
              <path d="M8 8h8M8 16h8" opacity="0.65" />
            </svg>
            <span className="font-display max-w-[120px] truncate text-[15px] font-medium tracking-[-0.025em] text-[var(--ink-primary)] sm:max-w-none sm:text-[17px]">
              {isBn ? 'প্রাণ কীভাবে বদলায়' : 'How Life Evolves'}
            </span>
          </button>

          {!isHome && (
            <div className="hidden items-center gap-2.5 pl-2 md:flex border-l border-[var(--hairline)]">
              <span className="truncate text-sm font-medium text-[var(--ink-secondary)]">
                {showVisualMap
                  ? isBn
                    ? 'পুরো কোর্স ম্যাপ'
                    : 'Course Roadmap'
                  : activeTrackMeta.englishTitle}
              </span>
              <span className="font-code text-xs tabular-nums text-[var(--ink-muted)]">
                {completedCountTotal}/{totalChapterCount}
              </span>
            </div>
          )}
        </div>

        {/* Right Utility Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Chapter Search Popover */}
          <div ref={containerRef} className="relative">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--ink-muted)] sm:left-3"
                strokeWidth={1.6}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={isBn ? 'খুঁজুন...' : 'Search...'}
                aria-label={isBn ? 'অধ্যায় খুঁজুন' : 'Search chapters'}
                className="h-9 w-20 rounded-[8px] bg-[var(--bg-card)] pl-7 pr-6 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-[width] duration-150 focus:w-32 sm:w-44 sm:pl-8 sm:pr-8 sm:focus:w-48 lg:w-56 lg:focus:w-56 hairline-all focus:border-[var(--accent)]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label={isBn ? 'সার্চ মুছুন' : 'Clear search'}
                  className="absolute right-2 flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 hidden rounded px-1 font-code text-xs text-[var(--ink-muted)] sm:inline-block">
                  /
                </kbd>
              )}
            </div>

            {searchFocused && query.trim().length > 0 && (
              <div
                className="surface-card fixed inset-x-3 top-[64px] z-50 overflow-hidden rounded-[12px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-96"
                style={{ boxShadow: 'var(--shadow-popover)' }}
              >
                {searchResults.length === 0 ? (
                  <div className="px-4 py-5 text-center text-xs text-[var(--ink-muted)]">
                    {isBn
                      ? `"${query}" নামে কোনো অধ্যায় পাওয়া যায়নি`
                      : `No chapters match "${query}"`}
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-[var(--hairline)]">
                    {searchResults.map(({ chapter: ch, matchedIn }) => {
                      const track = tracks.find((t) => t.id === ch.trackId);
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            onJumpToChapter(ch.id);
                            setQuery('');
                            setSearchFocused(false);
                          }}
                          className="btn-transition flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--bg-raised)]"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                              {ch.title}
                            </div>
                            <div className="truncate text-xs text-[var(--ink-muted)]">
                              {track?.englishTitle} · {matchedIn} · {ch.subtitle}
                            </div>
                          </div>
                          <span className="shrink-0 pt-0.5 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                            {isBn ? 'অধ্যায় ' : 'Ch. '}
                            {String(ch.number).padStart(2, '0')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Language Switcher (EN | বাংলা) */}
          <div
            role="group"
            aria-label={isBn ? 'ভাষা নির্বাচন' : 'Language selection'}
            className="inline-flex h-9 items-center rounded-[8px] bg-[var(--bg-card)] p-0.5 hairline-all"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className="btn-transition h-full rounded-[6px] px-2 text-xs font-medium"
              style={
                lang === 'en'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              aria-pressed={lang === 'bn'}
              className="btn-transition h-full rounded-[6px] px-2.5 text-xs font-medium"
              style={
                lang === 'bn'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              বাংলা
            </button>
          </div>

          {/* Roadmap Toggle */}
          <button
            type="button"
            onClick={onToggleVisualMap}
            aria-pressed={showVisualMap}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium"
            style={
              showVisualMap
                ? {
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }
                : {
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--hairline)',
                }
            }
          >
            <Map className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden sm:inline">{isBn ? 'রোডম্যাপ' : 'Roadmap'}</span>
          </button>

          {/* Reading Size Stepper */}
          {activeView === 'chapter' && (
            <div className="hidden h-9 items-center overflow-hidden rounded-[8px] bg-[var(--bg-card)] hairline-all md:flex">
              <button
                type="button"
                onClick={() => onChangeFontSize(-1)}
                disabled={fontSize <= 14}
                aria-label={isBn ? 'লেখা ছোট করো' : 'Decrease reading size'}
                className="flex h-full w-8 items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
              <span className="px-2 font-code text-xs tabular-nums text-[var(--ink-muted)] border-x border-[var(--hairline)]">
                {fontSize}
              </span>
              <button
                type="button"
                onClick={() => onChangeFontSize(1)}
                disabled={fontSize >= 22}
                aria-label={isBn ? 'লেখা বড় করো' : 'Increase reading size'}
                className="flex h-full w-8 items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          )}

          {/* Theme Mode Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark'
                ? isBn
                  ? 'হালকা থিমে যাও'
                  : 'Switch to daylight linen mode'
                : isBn
                  ? 'ডার্ক থিমে যাও'
                  : 'Switch to dark specimen mode'
            }
            className="btn-transition inline-flex h-9 w-9 items-center justify-center rounded-[8px] bg-[var(--bg-card)] text-[var(--ink-secondary)] hairline-all hover:text-[var(--ink-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.6} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
