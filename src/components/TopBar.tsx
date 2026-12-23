import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  ChevronDown,
  Clapperboard,
  Compass,
  FileText,
  GitBranch,
  GraduationCap,
  Home,
  Layers,
  Library,
  Map,
  MessageSquare,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData, DepthMode, TrackMeta } from '../types/textbook';
import { searchChapters } from '../utils/textbook';
import type { AppViewMode } from '../utils/router';
import type { ProofSectionTab } from './EvolutionProofView';
import type { TreeRoomTab } from './TreeRoomView';
import { AccountMenu } from './AccountMenu';

interface TopBarProps {
  allChapters: ChapterData[];
  tracks: TrackMeta[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  onSetFontSize: (next: number) => void;
  graphicsScale: number;
  onSetGraphicsScale: (next: number) => void;
  onJumpToChapter: (chapterId: string) => void;
  activeView: AppViewMode;
  onGoHome: () => void;
  onOpenBooks: () => void;
  onOpenEvo101: (unitId?: string) => void;
  onOpenTreeRoom: (tab?: TreeRoomTab) => void;
  onOpenTeachLearn: () => void;
  onOpenCommons?: () => void;
  onOpenProofTab: (tab: ProofSectionTab) => void;
  onOpenRoadmaps?: (roadmapId?: string) => void;
  onOpenFeed?: () => void;
  onOpenPapers?: () => void;
  onOpenSaved?: () => void;
  onOpenNotifications?: () => void;
  unreadNotificationsCount?: number;
  showVisualMap: boolean;
  onToggleVisualMap: () => void;
  showBlog: boolean;
  onToggleBlog: () => void;
  showProof: boolean;
  depthMode: DepthMode;
  onSetDepthMode: (mode: DepthMode) => void;
  onOpenAccount: () => void;
  onOpenProfile?: (handle: string) => void;
  onOpenBlogger: () => void;
  onOpenAdmin: () => void;
}

export function TopBar({
  allChapters,
  tracks,
  theme,
  onToggleTheme,
  fontSize,
  onChangeFontSize,
  onSetFontSize,
  graphicsScale,
  onSetGraphicsScale,
  onJumpToChapter,
  activeView,
  onGoHome,
  onOpenBooks,
  onOpenEvo101,
  onOpenTreeRoom,
  onOpenTeachLearn,
  onOpenCommons,
  onOpenProofTab,
  onOpenRoadmaps,
  onOpenFeed,
  onOpenPapers,
  onOpenSaved,
  onOpenNotifications,
  unreadNotificationsCount = 0,
  showVisualMap,
  onToggleVisualMap,
  showBlog,
  onToggleBlog,
  showProof,
  depthMode,
  onSetDepthMode,
  onOpenAccount,
  onOpenProfile,
  onOpenBlogger,
  onOpenAdmin,
}: TopBarProps) {
  const { lang, setLang } = useLanguage();
  const { actor } = useAuth();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [teachMenuOpen, setTeachMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const teachMenuRef = useRef<HTMLDivElement>(null);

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
        setMobileSearchOpen(false);
        inputRef.current?.blur();
        mobileInputRef.current?.blur();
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
      if (
        teachMenuRef.current &&
        !teachMenuRef.current.contains(e.target as Node)
      ) {
        setTeachMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    return searchChapters(query, allChapters).slice(0, 8);
  }, [allChapters, query]);

  const isBn = lang === 'bn';

  return (
    <header className="topbar-glass font-ui sticky top-0 z-30 h-[46px] shrink-0 overflow-visible lg:h-[60px]">
      <div className="mx-auto flex h-full w-full max-w-none items-center justify-between gap-1.5 px-2.5 sm:gap-2 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_1fr] lg:items-center lg:gap-3 lg:px-6">
        {/* Left Navigation & Brand Logo Only */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2 lg:flex-none lg:justify-self-stretch">
          <button
            type="button"
            onClick={onGoHome}
            aria-label={isBn ? 'প্রাণ কীভাবে বদলায়' : 'How Life Evolves'}
            className="nav-tooltip-trigger btn-transition inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] sm:h-10 sm:w-10 sm:rounded-[12px]"
            style={{ boxShadow: 'var(--shadow-sm)' }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4 shrink-0 sm:h-5 sm:w-5"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.9"
              strokeLinecap="round"
            >
              <path d="M6 4c0 4 12 4 12 8s-12 4-12 8" />
              <path d="M18 4c0 4-12 4-12 8s12 4 12 8" />
              <path d="M8 8h8M8 16h8" opacity="0.65" />
            </svg>
            <span role="tooltip" className="nav-tooltip nav-tooltip-left">
              {isBn ? 'প্রাণ কীভাবে বদলায়' : 'How Life Evolves'}
            </span>
          </button>

          {/* Mobile Compact Brand Title (< sm) */}
          <button
            type="button"
            onClick={onGoHome}
            className="min-w-0 truncate text-left font-display text-[13.5px] tracking-[-0.02em] text-[var(--ink-primary)] sm:hidden"
          >
            {isBn ? 'প্রাণ কীভাবে বদলায়' : 'How Life Evolves'}
          </button>

          {/* Desktop/Tablet Inline Chapter Search Popover (sm+) */}
          <div ref={containerRef} className="relative hidden min-w-0 flex-1 max-w-[280px] sm:block lg:flex-initial lg:max-w-none">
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
                placeholder={isBn ? 'প্রাণ কীভাবে বদলায় খুঁজুন' : 'Search How Life Evolves'}
                aria-label={isBn ? 'প্রাণ কীভাবে বদলায় খুঁজুন' : 'Search How Life Evolves'}
                className="h-9 w-full rounded-full bg-[var(--bg-card)] pl-7 pr-6 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-[width] duration-150 sm:pl-8 sm:pr-7 sm:text-xs lg:w-52 lg:max-w-full lg:focus:w-60 xl:w-60 xl:focus:w-72 hairline-all focus:border-[var(--accent)]"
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
                className="surface-card fixed inset-x-3 top-[50px] z-50 max-h-[calc(100dvh-140px)] overflow-y-auto overflow-x-hidden rounded-[12px] sm:absolute sm:inset-x-auto sm:left-0 sm:top-11 sm:w-96 lg:top-[64px] lg:sm:top-11"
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
        </div>

        {/* Center Primary Navigation: Floating Icon-Only Dock on Desktop (lg+); Bottom Bar handles < lg */}
        <nav
          aria-label={isBn ? 'মূল নেভিগেশন' : 'Primary navigation'}
          className="hidden lg:inline-flex items-center justify-center gap-1 rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-card)] px-1 py-1 lg:justify-self-center"
          style={{ boxShadow: 'var(--shadow-sm)' }}
        >
          {/* Home */}
          <button
            type="button"
            onClick={onGoHome}
            aria-pressed={activeView === 'home'}
            aria-label={isBn ? 'প্রচ্ছদ' : 'Home'}
            className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
            style={
              activeView === 'home'
                ? {
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-ink)',
                }
                : {
                  color: 'var(--ink-secondary)',
                }
            }
          >
            <Home className="h-4 w-4" strokeWidth={1.7} />
            {activeView === 'home' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <span role="tooltip" className="nav-tooltip nav-tooltip-center">
              {isBn ? 'প্রচ্ছদ' : 'Home'}
            </span>
          </button>

          {/* Evolution 101 Direct Entry (Chapters appear in the Evolution 101 Explorer Sidebar) */}
          <button
            type="button"
            onClick={() => {
              setTeachMenuOpen(false);
              onOpenEvo101('intro');
            }}
            aria-pressed={activeView === 'evo101'}
            aria-label={isBn ? 'বিবর্তন ১০১' : 'Evolution 101'}
            className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-9"
            style={
              activeView === 'evo101'
                ? {
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-ink)',
                }
                : {
                  color: 'var(--ink-secondary)',
                }
            }
          >
            <Layers className="h-4 w-4" strokeWidth={1.7} />
            {activeView === 'evo101' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <span role="tooltip" className="nav-tooltip nav-tooltip-center">
              {isBn ? 'বিবর্তন ১০১' : 'Evolution 101'}
            </span>
          </button>

          {/* Resources Page Link */}
          <button
            type="button"
            onClick={onOpenBooks}
            aria-pressed={activeView === 'books' || activeView === 'chapter'}
            aria-label={isBn ? 'রিসোর্সসমূহ' : 'Resources'}
            className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
            style={
              activeView === 'books' || activeView === 'chapter'
                ? {
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-ink)',
                }
                : {
                  color: 'var(--ink-secondary)',
                }
            }
          >
            <Library className="h-4 w-4" strokeWidth={1.7} />
            {(activeView === 'books' || activeView === 'chapter') && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <span role="tooltip" className="nav-tooltip nav-tooltip-center">
              {isBn ? 'রিসোর্সসমূহ' : 'Resources'}
            </span>
          </button>

          {/* Myth Busters Direct Highlight Button */}
          <button
            type="button"
            onClick={() => onOpenProofTab('myths')}
            aria-label={isBn ? 'ভুল ধারণা খণ্ডন (১০টি মিথ)' : 'Myth Busters (10 Myths Debunked)'}
            className="nav-tooltip-trigger btn-transition relative inline-flex h-8 items-center gap-1.5 rounded-[10px] border px-2 sm:h-9 sm:px-2.5 text-xs font-medium hover:opacity-90"
            style={
              showProof
                ? {
                    backgroundColor: 'var(--accent)',
                    borderColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }
                : {
                    backgroundColor: 'var(--accent-amber-soft)',
                    borderColor: 'rgba(217, 119, 6, 0.35)',
                    color: 'var(--accent-amber)',
                  }
            }
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
            <span className="hidden md:inline">{isBn ? 'মিথ বাস্টার' : 'Myth Busters'}</span>
            <span role="tooltip" className="nav-tooltip nav-tooltip-center">
              {isBn ? 'ভুল ধারণা খণ্ডন (১০)' : 'Myth Busters (10)'}
            </span>
          </button>

          {/* Learning Roadmaps Direct Link */}
          {onOpenRoadmaps && (
            <button
              type="button"
              onClick={() => onOpenRoadmaps()}
              aria-pressed={activeView === 'roadmaps'}
              aria-label={isBn ? 'শেখার রোডম্যাপ' : 'Learning Roadmaps'}
              className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
              style={
                activeView === 'roadmaps'
                  ? {
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                  }
                  : {
                    color: 'var(--ink-secondary)',
                  }
              }
            >
              <Compass className="h-4 w-4" strokeWidth={1.7} />
              {activeView === 'roadmaps' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
                />
              )}
              <span role="tooltip" className="nav-tooltip nav-tooltip-center">
                {isBn ? 'শেখার রোডম্যাপ' : 'Learning Roadmaps'}
              </span>
            </button>
          )}

          {/* The Tree Room & OneZoom Life Tree */}
          <button
            type="button"
            onClick={() => onOpenTreeRoom('primer')}
            aria-pressed={activeView === 'treeroom'}
            aria-label={isBn ? 'ট্রি রুম ও প্রাণবৃক্ষ (OneZoom)' : 'Tree Room & OneZoom Life Tree'}
            className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
            style={
              activeView === 'treeroom'
                ? {
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-ink)',
                }
                : {
                  color: 'var(--ink-secondary)',
                }
            }
          >
            <GitBranch className="h-4 w-4" strokeWidth={1.7} />
            {activeView === 'treeroom' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <span role="tooltip" className="nav-tooltip nav-tooltip-center">
              {isBn ? 'ট্রি রুম ও প্রাণবৃক্ষ (OneZoom)' : 'Tree Room & OneZoom Life Tree'}
            </span>
          </button>

          {/* Teach & Learn + Resources Dropdown */}
          <div ref={teachMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setTeachMenuOpen((o) => !o);
              }}
              aria-expanded={teachMenuOpen}
              aria-label={isBn ? 'শিক্ষা ও রিসোর্স' : 'Teach & Resources'}
              className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
              style={
                activeView === 'teach' || showProof || showVisualMap || teachMenuOpen
                  ? {
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                  }
                  : {
                    color: 'var(--ink-secondary)',
                  }
              }
            >
              <GraduationCap className="h-4 w-4" strokeWidth={1.7} />
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-1 bottom-1 h-2.5 w-2.5 opacity-65"
                strokeWidth={2}
              />
              {(activeView === 'teach' || showProof || showVisualMap || teachMenuOpen) && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
                />
              )}
              {!teachMenuOpen && (
                <span role="tooltip" className="nav-tooltip nav-tooltip-center">
                  {isBn ? 'শিক্ষা ও রিসোর্স' : 'Teach & Resources'}
                </span>
              )}
            </button>

            {teachMenuOpen && (
              <div
                className="surface-card fixed inset-x-3 top-[64px] z-50 rounded-[12px] p-2 space-y-1 sm:absolute sm:inset-x-auto sm:left-0 sm:top-11 sm:w-80"
                style={{ boxShadow: 'var(--shadow-popover)' }}
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-muted)] border-b border-[var(--hairline)]">
                  {isBn ? 'শিক্ষা ও রিসোর্স হাব' : 'Teach & Learn Resources'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onOpenTeachLearn();
                    setTeachMenuOpen(false);
                  }}
                  className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                >
                  <GraduationCap className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{isBn ? 'টিচ ও লার্ন হাব (গাইড ও ডেটা)' : 'Teach & Learn Hub'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenProofTab('myths');
                    setTeachMenuOpen(false);
                  }}
                  className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{isBn ? 'ভুল ধারণা ও ১০টি মিথের জবাব' : 'Misconceptions & 10 Myths'}</span>
                </button>
                {onOpenSaved && actor.role !== 'visitor' && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSaved();
                      setTeachMenuOpen(false);
                    }}
                    className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>{isBn ? 'সংরক্ষিত পড়ার তালিকা' : 'Saved Reading List'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onOpenProofTab('glossary');
                    setTeachMenuOpen(false);
                  }}
                  className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{isBn ? 'সহজ শব্দকোষ (Glossary)' : 'Zero-Jargon Glossary'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenRoadmaps) onOpenRoadmaps();
                    else onToggleVisualMap();
                    setTeachMenuOpen(false);
                  }}
                  className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                >
                  <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{isBn ? 'শেখার রোডম্যাপ (A / B / C)' : 'Learning Roadmaps (Paths A/B/C)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleVisualMap();
                    setTeachMenuOpen(false);
                  }}
                  className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                >
                  <Map className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{isBn ? 'পুরো কোর্স রোডম্যাপ' : 'CS -> Bioinformatics Roadmap'}</span>
                </button>

                <div className="pt-1 border-t border-[var(--hairline)]">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenBooks();
                      setTeachMenuOpen(false);
                    }}
                    className="btn-transition flex w-full items-center justify-between gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Library className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                      <span>{isBn ? 'রিসোর্সসমূহ' : 'Resources'}</span>
                    </span>
                    <span className="font-code text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {tracks.length}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Research Papers (/papers) */}
          {onOpenPapers && (
            <button
              type="button"
              onClick={onOpenPapers}
              aria-pressed={activeView === 'papers'}
              aria-label={isBn ? 'গবেষণাপত্র' : 'Papers'}
              className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
              style={
                activeView === 'papers'
                  ? {
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                  }
                  : {
                    color: 'var(--ink-secondary)',
                  }
              }
            >
              <BookOpen className="h-4 w-4" strokeWidth={1.7} />
              {activeView === 'papers' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
                />
              )}
              <span role="tooltip" className="nav-tooltip nav-tooltip-center">
                {isBn ? 'গবেষণাপত্র' : 'Papers'}
              </span>
            </button>
          )}

          {/* Community Social Feed (/feed) */}
          {onOpenFeed && (
            <button
              type="button"
              onClick={onOpenFeed}
              aria-pressed={activeView === 'feed'}
              aria-label={isBn ? 'কমিউনিটি ফিড' : 'Community Feed'}
              className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
              style={
                activeView === 'feed'
                  ? {
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                  }
                  : {
                    color: 'var(--ink-secondary)',
                  }
              }
            >
              <MessageSquare className="h-4 w-4" strokeWidth={1.7} />
              {activeView === 'feed' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
                />
              )}
              <span role="tooltip" className="nav-tooltip nav-tooltip-center">
                {isBn ? 'কমিউনিটি ফিড' : 'Community Feed'}
              </span>
            </button>
          )}

          {/* Intellectual Memes & 9:16 Reels Social Page */}
          {onOpenCommons && (
            <button
              type="button"
              onClick={onOpenCommons}
              aria-pressed={activeView === 'commons'}
              aria-label={isBn ? 'মিম ও রিলস' : 'Memes & Reels'}
              className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
              style={
                activeView === 'commons'
                  ? {
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                  }
                  : {
                    color: 'var(--ink-secondary)',
                  }
              }
            >
              <Clapperboard className="h-4 w-4" strokeWidth={1.7} />
              {activeView === 'commons' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
                />
              )}
              <span role="tooltip" className="nav-tooltip nav-tooltip-center">
                {isBn ? 'মিম ও রিলস' : 'Memes & Reels'}
              </span>
            </button>
          )}

          {/* Evo News & Essays Toggle */}
          <button
            type="button"
            onClick={onToggleBlog}
            aria-pressed={showBlog}
            aria-label={isBn ? 'ইভো নিউজ ও প্রবন্ধ' : 'Evo News'}
            className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-10"
            style={
              showBlog
                ? {
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-ink)',
                }
                : {
                  color: 'var(--ink-secondary)',
                }
            }
          >
            <FileText className="h-4 w-4" strokeWidth={1.7} />
            {showBlog && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-1/2 h-[2.5px] w-4 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <span role="tooltip" className="nav-tooltip nav-tooltip-center">
              {isBn ? 'ইভো নিউজ ও প্রবন্ধ' : 'Evo News'}
            </span>
          </button>
        </nav>

        {/* Right Utility Controls */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 lg:justify-self-end">
          {/* Mobile Search Toggle (< sm) */}
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((o) => {
                const next = !o;
                if (next) {
                  setTimeout(() => mobileInputRef.current?.focus(), 40);
                }
                return next;
              });
            }}
            aria-expanded={mobileSearchOpen}
            aria-label={isBn ? 'অধ্যায় খুঁজুন' : 'Search chapters'}
            className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-[10px] sm:hidden"
            style={
              mobileSearchOpen
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : {
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--ink-primary)',
                  border: '1px solid var(--hairline)',
                }
            }
          >
            <Search className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>

          {/* Language Switcher (EN | বাংলা) */}
          <div
            role="group"
            aria-label={isBn ? 'ভাষা নির্বাচন' : 'Language selection'}
            className="inline-flex h-8 items-center rounded-[8px] bg-[var(--bg-card)] p-0.5 hairline-all sm:h-9"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className="btn-transition h-full rounded-[6px] px-1.5 text-[11px] font-medium sm:px-2 sm:text-xs"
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
              className="btn-transition h-full rounded-[6px] px-2 text-[11px] font-medium sm:px-2.5 sm:text-xs"
              style={
                lang === 'bn'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              বাংলা
            </button>
          </div>

          {/* Notifications Bell (/notifications) */}
          {onOpenNotifications && actor.role !== 'visitor' && (
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={isBn ? 'বিজ্ঞপ্তি' : 'Notifications'}
              className="nav-tooltip-trigger btn-transition relative inline-flex h-8 w-8 items-center justify-center rounded-[10px] sm:h-9 sm:w-9"
              style={
                activeView === 'notifications'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : {
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--hairline)',
                  }
              }
            >
              <Bell className="h-3.5 w-3.5" strokeWidth={1.7} />
              {unreadNotificationsCount > 0 && (
                <span
                  className="absolute -right-1 -top-1 inline-flex min-w-[16px] items-center justify-center rounded-full px-1 font-code text-[9.5px] font-medium tabular-nums"
                  style={{ backgroundColor: 'var(--semantic-neg)', color: '#ffffff' }}
                >
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
              <span role="tooltip" className="nav-tooltip nav-tooltip-right">
                {isBn ? 'বিজ্ঞপ্তি' : 'Notifications'}
              </span>
            </button>
          )}

          {/* Account menu: profile card plus every setting (Facebook-style) */}
          <AccountMenu
            theme={theme}
            onToggleTheme={onToggleTheme}
            fontSize={fontSize}
            onChangeFontSize={onChangeFontSize}
            onSetFontSize={onSetFontSize}
            graphicsScale={graphicsScale}
            onSetGraphicsScale={onSetGraphicsScale}
            depthMode={depthMode}
            onSetDepthMode={onSetDepthMode}
            activeView={activeView}
            onOpenAccount={onOpenAccount}
            onOpenProfile={onOpenProfile}
            onOpenBlogger={onOpenBlogger}
            onOpenAdmin={onOpenAdmin}
          />
        </div>
      </div>

      {/* Expandable Full-Width Mobile Search Drawer (< sm) */}
      {mobileSearchOpen && (
        <div
          className="fixed inset-x-0 top-[46px] z-40 border-b border-[var(--hairline)] bg-[var(--bg-card)] px-3 py-2.5 sm:hidden"
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--ink-muted)]"
              strokeWidth={1.6}
            />
            <input
              ref={mobileInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isBn ? 'প্রাণ কীভাবে বদলায় খুঁজুন...' : 'Search How Life Evolves...'}
              aria-label={isBn ? 'প্রাণ কীভাবে বদলায় খুঁজুন' : 'Search How Life Evolves'}
              className="h-10 w-full rounded-full bg-[var(--bg-raised)] pl-9 pr-9 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] hairline-all focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => {
                if (query) {
                  setQuery('');
                  mobileInputRef.current?.focus();
                } else {
                  setMobileSearchOpen(false);
                }
              }}
              aria-label={isBn ? 'সার্চ বন্ধ করুন' : 'Close search'}
              className="absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-full text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>

          {query.trim().length > 0 && (
            <div className="mt-2 max-h-[calc(100dvh-170px)] overflow-y-auto divide-y divide-[var(--hairline)] rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)]">
              {searchResults.length === 0 ? (
                <div className="px-4 py-4 text-center text-xs text-[var(--ink-muted)]">
                  {isBn
                    ? `"${query}" নামে কোনো অধ্যায় পাওয়া যায়নি`
                    : `No chapters match "${query}"`}
                </div>
              ) : (
                searchResults.map(({ chapter: ch, matchedIn }) => {
                  const track = tracks.find((t) => t.id === ch.trackId);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        onJumpToChapter(ch.id);
                        setQuery('');
                        setMobileSearchOpen(false);
                      }}
                      className="btn-transition flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[var(--bg-card)]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                          {ch.title}
                        </div>
                        <div className="truncate text-xs text-[var(--ink-muted)]">
                          {track?.englishTitle} · {matchedIn}
                        </div>
                      </div>
                      <span className="shrink-0 pt-0.5 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                        {isBn ? 'অধ্যায় ' : 'Ch. '}
                        {String(ch.number).padStart(2, '0')}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
