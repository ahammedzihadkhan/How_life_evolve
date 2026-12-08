import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  BookOpen,
  ChevronDown,
  Clapperboard,
  Dna,
  FileText,
  FlaskConical,
  GitBranch,
  Globe,
  GraduationCap,
  Layers,
  Map,
  Menu,
  Minus,
  Moon,
  Network,
  PanelLeftOpen,
  PenTool,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData, DepthMode, TrackId, TrackMeta } from '../types/textbook';
import { searchChapters } from '../utils/textbook';
import type { ProofSectionTab } from './EvolutionProofView';
import type { TreeRoomTab } from './TreeRoomView';

interface TopBarProps {
  allChapters: ChapterData[];
  tracks: TrackMeta[];
  activeTrackMeta: TrackMeta;
  onSelectTrack: (trackId: TrackId) => void;
  completedCountTotal: number;
  totalChapterCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  onSetFontSize: (next: number) => void;
  graphicsScale: number;
  onSetGraphicsScale: (next: number) => void;
  isDesktopSidebarOpen: boolean;
  onOpenDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onJumpToChapter: (chapterId: string) => void;
  activeView:
    | 'home'
    | 'evo101'
    | 'treeroom'
    | 'teach'
    | 'commons'
    | 'chapter'
    | 'map'
    | 'workbench'
    | 'blog'
    | 'proof'
    | 'auth'
    | 'blogger'
    | 'admin';
  onGoHome: () => void;
  onOpenEvo101: (unitId?: string) => void;
  onOpenTreeRoom: (tab?: TreeRoomTab) => void;
  onOpenTeachLearn: () => void;
  onOpenCommons?: () => void;
  onOpenProofTab: (tab: ProofSectionTab) => void;
  showVisualMap: boolean;
  onToggleVisualMap: () => void;
  showWorkbench: boolean;
  onToggleWorkbench: () => void;
  showBlog: boolean;
  onToggleBlog: () => void;
  showProof: boolean;
  showOneZoom?: boolean;
  onToggleOneZoom?: () => void;
  depthMode: DepthMode;
  onSetDepthMode: (mode: DepthMode) => void;
  onOpenAccount: () => void;
  onOpenBlogger: () => void;
  onOpenAdmin: () => void;
}

export function TopBar({
  allChapters,
  tracks,
  activeTrackMeta,
  onSelectTrack,
  completedCountTotal,
  totalChapterCount,
  theme,
  onToggleTheme,
  fontSize,
  onChangeFontSize,
  onSetFontSize,
  graphicsScale,
  onSetGraphicsScale,
  isDesktopSidebarOpen,
  onOpenDesktopSidebar,
  onOpenMobileSidebar,
  onJumpToChapter,
  activeView,
  onGoHome,
  onOpenEvo101,
  onOpenTreeRoom,
  onOpenTeachLearn,
  onOpenCommons,
  onOpenProofTab,
  showVisualMap,
  onToggleVisualMap,
  showWorkbench,
  onToggleWorkbench,
  showBlog,
  onToggleBlog,
  showProof,
  showOneZoom = false,
  onToggleOneZoom,
  depthMode,
  onSetDepthMode,
  onOpenAccount,
  onOpenBlogger,
  onOpenAdmin,
}: TopBarProps) {
  const { lang, setLang } = useLanguage();
  const { actor } = useAuth();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);
  const [evo101MenuOpen, setEvo101MenuOpen] = useState(false);
  const [teachMenuOpen, setTeachMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sizeMenuRef = useRef<HTMLDivElement>(null);
  const evo101MenuRef = useRef<HTMLDivElement>(null);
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
      if (
        sizeMenuRef.current &&
        !sizeMenuRef.current.contains(e.target as Node)
      ) {
        setSizeMenuOpen(false);
      }
      if (
        evo101MenuRef.current &&
        !evo101MenuRef.current.contains(e.target as Node)
      ) {
        setEvo101MenuOpen(false);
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

  const isHome = activeView === 'home';
  const isBn = lang === 'bn';

  return (
    <header className="topbar-glass sticky top-0 z-30 h-[60px] shrink-0 hairline-b">
      <div
        aria-hidden="true"
        className="scroll-playhead-bar pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
        style={{ backgroundColor: 'var(--accent)' }}
      />
      <div className="mx-auto flex h-full w-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-5 lg:px-6">
        {/* Left Navigation & Brand */}
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          {activeView === 'chapter' && (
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
            className="btn-transition inline-flex h-9 shrink-0 items-center gap-2 rounded-[8px] px-1.5 text-left hover:bg-[var(--bg-raised)]"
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
            <span className="font-display whitespace-nowrap text-[14px] font-medium tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[16px]">
              {isBn ? 'প্রাণ কীভাবে বদলায়' : 'How Life Evolves'}
            </span>
          </button>

          {!isHome && (
            <div className="hidden max-w-[185px] items-center gap-2 pl-2 2xl:flex border-l border-[var(--hairline)]">
              <span className="truncate text-xs font-medium text-[var(--ink-secondary)]">
                {showVisualMap
                  ? isBn
                    ? 'পুরো কোর্স ম্যাপ'
                    : 'Course Roadmap'
                  : activeTrackMeta.englishTitle}
              </span>
              <span className="shrink-0 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                {completedCountTotal}/{totalChapterCount}
              </span>
            </div>
          )}
        </div>

        {/* Center Primary Navigation: Berkeley Architecture (Evo 101, Tree Room, Teach & Learn, Evo News, Data Lab, Life Tree) */}
        <nav
          aria-label={isBn ? 'মূল নেভিগেশন' : 'Primary navigation'}
          className="flex items-center gap-1 sm:gap-1.5"
        >
          {/* Evolution 101 Dropdown */}
          <div ref={evo101MenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setEvo101MenuOpen((o) => !o);
                setTeachMenuOpen(false);
                setSizeMenuOpen(false);
              }}
              aria-expanded={evo101MenuOpen}
              aria-label={isBn ? 'বিবর্তন ১০১' : 'Evolution 101'}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] border border-transparent px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
              style={
                activeView === 'evo101' || evo101MenuOpen
                  ? {
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }
                  : {
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              <Layers className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden md:inline">{isBn ? 'বিবর্তন ১০১' : 'Evo 101'}</span>
              <ChevronDown className="hidden h-3 w-3 opacity-70 md:inline" strokeWidth={1.6} />
            </button>

            {evo101MenuOpen && (
              <div
                className="surface-card fixed inset-x-3 top-[64px] z-50 rounded-[12px] p-2 space-y-1 sm:absolute sm:inset-x-auto sm:left-0 sm:top-11 sm:w-72"
                style={{ boxShadow: 'var(--shadow-popover)' }}
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-muted)] border-b border-[var(--hairline)]">
                  {isBn ? 'বিবর্তন ১০১ (৭টি মূল ধাপ)' : 'Evolution 101 Curriculum'}
                </div>
                {[
                  { id: 'intro', num: '01', en: 'An Introduction to Evolution', bn: 'বিবর্তনের সূচনা' },
                  { id: 'history', num: '02', en: 'The History of Life', bn: 'প্রাণের ইতিহাস ও নকশা' },
                  { id: 'mechanisms', num: '03', en: 'Mechanisms of Evolution', bn: 'বিবর্তনের প্রক্রিয়া' },
                  { id: 'microevolution', num: '04', en: 'Microevolution', bn: 'মাইক্রো-ইভোলিউশন' },
                  { id: 'speciation', num: '05', en: 'Speciation', bn: 'নতুন প্রজাতি সৃষ্টি' },
                  { id: 'macroevolution', num: '06', en: 'Macroevolution', bn: 'ম্যাক্রো-ইভোলিউশন' },
                  { id: 'big-issues', num: '07', en: 'The Big Issues', bn: 'গভীর প্রশ্ন ও ডেটা' },
                ].map((unit) => (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => {
                      onOpenEvo101(unit.id);
                      setEvo101MenuOpen(false);
                    }}
                    className="btn-transition flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                  >
                    <span className="font-code text-[11px] text-[var(--accent-ink)] tabular-nums">
                      {unit.num}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {isBn ? unit.bn : unit.en}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* The Tree Room */}
          <button
            type="button"
            onClick={() => onOpenTreeRoom('primer')}
            aria-pressed={activeView === 'treeroom'}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-transparent px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
            style={
              activeView === 'treeroom'
                ? {
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }
                : {
                    color: 'var(--ink-secondary)',
                  }
            }
          >
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden md:inline">{isBn ? 'ট্রি রুম' : 'Tree Room'}</span>
          </button>

          {/* Teach & Learn + Resource Library + Books Dropdown */}
          <div ref={teachMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setTeachMenuOpen((o) => !o);
                setEvo101MenuOpen(false);
                setSizeMenuOpen(false);
              }}
              aria-expanded={teachMenuOpen}
              aria-label={isBn ? 'শেখানো ও গ্রন্থাগার' : 'Teach & Learn'}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] border border-transparent px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
              style={
                activeView === 'teach' || showProof || showVisualMap || teachMenuOpen
                  ? {
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }
                  : {
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden md:inline">{isBn ? 'শিক্ষা ও বই' : 'Teach & Books'}</span>
              <ChevronDown className="hidden h-3 w-3 opacity-70 md:inline" strokeWidth={1.6} />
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
                    onToggleVisualMap();
                    setTeachMenuOpen(false);
                  }}
                  className="btn-transition flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
                >
                  <Map className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{isBn ? 'পুরো কোর্স রোডম্যাপ' : 'CS -> Bioinformetrics Roadmap'}</span>
                </button>

                <div className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-[var(--ink-muted)] border-t border-[var(--hairline)]">
                  {isBn ? 'সব ৫টি বই (খণ্ড ১–৫)' : 'All 5 Books (Volumes 1–5)'}
                </div>
                {tracks.map((track, tIdx) => {
                  const active = track.id === activeTrackMeta.id;
                  const count = allChapters.filter((c) => c.trackId === track.id).length;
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
                      onClick={() => {
                        onSelectTrack(track.id);
                        setTeachMenuOpen(false);
                      }}
                      className="btn-transition flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-raised)]"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent-ink)',
                            }
                          : { color: 'var(--ink-primary)' }
                      }
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
                      <span className="font-code text-[11px] opacity-75">
                        {isBn ? `খ${tIdx + 1}` : `V${tIdx + 1}`}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {isBn ? track.title : track.englishTitle}
                      </span>
                      <span className="font-code text-[11px] text-[var(--ink-muted)]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Intellectual Memes & 9:16 Reels Social Page */}
          {onOpenCommons && (
            <button
              type="button"
              onClick={onOpenCommons}
              aria-pressed={activeView === 'commons'}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-transparent px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
              style={
                activeView === 'commons'
                  ? {
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }
                  : {
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              <Clapperboard className="h-3.5 w-3.5" strokeWidth={1.65} />
              <span className="hidden md:inline">{isBn ? 'মিম ও রিলস' : 'Memes & Reels'}</span>
            </button>
          )}

          {/* Evo News & Essays Toggle */}
          <button
            type="button"
            onClick={onToggleBlog}
            aria-pressed={showBlog}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-transparent px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
            style={
              showBlog
                ? {
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }
                : {
                    color: 'var(--ink-secondary)',
                  }
            }
          >
            <FileText className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden lg:inline">{isBn ? 'ইভো নিউজ' : 'Evo News'}</span>
          </button>

          {/* Digging Data / Live Bioinformetrics Workbench Toggle */}
          <button
            type="button"
            onClick={onToggleWorkbench}
            aria-pressed={showWorkbench}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-transparent px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
            style={
              showWorkbench
                ? {
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }
                : {
                    color: 'var(--ink-secondary)',
                  }
            }
          >
            <Network className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden xl:inline">{isBn ? 'ডেটা ল্যাব' : 'Data Lab'}</span>
          </button>

          {/* Direct OneZoom Tree of Life Window Trigger */}
          {onToggleOneZoom && (
            <button
              type="button"
              onClick={onToggleOneZoom}
              aria-pressed={showOneZoom}
              title={isBn ? 'OneZoom প্রাণবৃক্ষ সরাসরি উইন্ডোতে খোলো' : 'Open interactive OneZoom Tree of Life window'}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-transparent px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
              style={
                showOneZoom
                  ? {
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }
                  : {
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              <Globe className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden xl:inline">{isBn ? 'প্রাণবৃক্ষ' : 'Life Tree'}</span>
            </button>
          )}
        </nav>

        {/* Right Utility Controls */}
        <div className="flex shrink-0 items-center gap-1.5 lg:border-l lg:border-[var(--hairline)] lg:pl-2.5">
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
                className="h-9 w-20 rounded-[8px] bg-[var(--bg-card)] pl-7 pr-6 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-[width] duration-150 focus:w-32 sm:w-28 sm:pl-8 sm:pr-7 sm:focus:w-40 xl:w-44 xl:focus:w-48 hairline-all focus:border-[var(--accent)]"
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

          {/* Custom Text & Graphics Size Selector (All Pages & Devices) */}
          <div ref={sizeMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setSizeMenuOpen((o) => !o)}
              aria-expanded={sizeMenuOpen}
              aria-label={isBn ? 'লেখা ও ছবির আকার পরিবর্তন' : 'Adjust text and graphics size'}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium"
              style={
                sizeMenuOpen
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
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden sm:inline">{isBn ? 'আকার' : 'Size'}</span>
            </button>

            {sizeMenuOpen && (
              <div
                className="surface-card fixed inset-x-3 top-[64px] z-50 rounded-[12px] p-4 space-y-4 sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-80"
                style={{ boxShadow: 'var(--shadow-popover)' }}
              >
                <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-2">
                  <span className="text-xs font-medium text-[var(--ink-primary)]">
                    {isBn ? 'কাস্টম আকার (লেখা ও গ্রাফিক্স)' : 'Custom Text & Graphics Size'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSetFontSize(15);
                      onSetGraphicsScale(0.85);
                    }}
                    className="btn-transition rounded px-2 py-0.5 text-[11px] font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
                  >
                    {isBn ? 'ডিফল্ট' : 'Reset'}
                  </button>
                </div>

                {/* Text Size Slider + Steppers */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      {isBn ? 'লেখার আকার (Text)' : 'Text Size'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onChangeFontSize(-1)}
                        disabled={fontSize <= 12}
                        aria-label={isBn ? 'লেখা ছোট করো' : 'Decrease text size'}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-35"
                      >
                        <Minus className="h-3 w-3" strokeWidth={1.7} />
                      </button>
                      <span className="w-11 text-center font-code text-xs tabular-nums text-[var(--ink-primary)]">
                        {fontSize}px
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeFontSize(1)}
                        disabled={fontSize >= 22}
                        aria-label={isBn ? 'লেখা বড় করো' : 'Increase text size'}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-35"
                      >
                        <Plus className="h-3 w-3" strokeWidth={1.7} />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={22}
                    step={1}
                    value={fontSize}
                    onChange={(e) => onSetFontSize(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex gap-1.5">
                    {[
                      { label: isBn ? 'ছোট' : 'Compact', val: 13 },
                      { label: isBn ? 'স্বাভাবিক' : 'Default', val: 15 },
                      { label: isBn ? 'বড়' : 'Large', val: 18 },
                    ].map((p) => (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => onSetFontSize(p.val)}
                        className="flex-1 rounded-[6px] border py-1 text-[11px] font-medium"
                        style={
                          fontSize === p.val
                            ? {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent)',
                              color: 'var(--accent-ink)',
                            }
                            : {
                              borderColor: 'var(--hairline)',
                              color: 'var(--ink-muted)',
                            }
                        }
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Graphics & Simulation Size Slider + Presets */}
                <div className="space-y-2 border-t border-[var(--hairline)] pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      {isBn ? 'গ্রাফিক্স ও সিমুলেশন' : 'Graphics & Sims'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSetGraphicsScale(graphicsScale - 0.05)}
                        disabled={graphicsScale <= 0.65}
                        aria-label={isBn ? 'গ্রাফিক্স ছোট করো' : 'Shrink graphics'}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-35"
                      >
                        <Minus className="h-3 w-3" strokeWidth={1.7} />
                      </button>
                      <span className="w-11 text-center font-code text-xs tabular-nums text-[var(--ink-primary)]">
                        {Math.round(graphicsScale * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => onSetGraphicsScale(graphicsScale + 0.05)}
                        disabled={graphicsScale >= 1.2}
                        aria-label={isBn ? 'গ্রাফিক্স বড় করো' : 'Enlarge graphics'}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-35"
                      >
                        <Plus className="h-3 w-3" strokeWidth={1.7} />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0.65}
                    max={1.2}
                    step={0.05}
                    value={graphicsScale}
                    onChange={(e) => onSetGraphicsScale(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex gap-1.5">
                    {[
                      { label: isBn ? 'কম্প্যাক্ট (৭০%)' : 'Compact 70%', val: 0.7 },
                      { label: isBn ? 'স্বাভাবিক (৮৫%)' : 'Default 85%', val: 0.85 },
                      { label: isBn ? 'বড় (১০০%)' : 'Full 100%', val: 1.0 },
                    ].map((p) => (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => onSetGraphicsScale(p.val)}
                        className="flex-1 rounded-[6px] border py-1 text-[11px] font-medium"
                        style={
                          Math.abs(graphicsScale - p.val) < 0.01
                            ? {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent)',
                              color: 'var(--accent-ink)',
                            }
                            : {
                              borderColor: 'var(--hairline)',
                              color: 'var(--ink-muted)',
                            }
                        }
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3-Tier Learner Depth Switcher */}
                <div className="space-y-2 border-t border-[var(--hairline)] pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      {isBn ? 'পাঠের গভীরতা' : 'Reading Depth'}
                    </span>
                    <span className="font-code text-[10px] text-[var(--ink-muted)]">
                      {depthMode}
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {(
                      [
                        { id: 'beginner', labelEn: 'Beginner', labelBn: 'নতুন শিক্ষার্থী' },
                        { id: 'student', labelEn: 'Student', labelBn: 'শিক্ষার্থী' },
                        { id: 'researcher', labelEn: 'Researcher', labelBn: 'গবেষক' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetDepthMode(opt.id)}
                        className="flex-1 rounded-[6px] border py-1 text-[11px] font-medium"
                        style={
                          depthMode === opt.id
                            ? {
                                backgroundColor: 'var(--accent-soft)',
                                borderColor: 'var(--accent)',
                                color: 'var(--accent-ink)',
                              }
                            : {
                                borderColor: 'var(--hairline)',
                                color: 'var(--ink-muted)',
                              }
                        }
                      >
                        {isBn ? opt.labelBn : opt.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Account / Sign In Page Button (Visitor / Student / Blogger / Admin) */}
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={isBn ? 'লগইন ও অ্যাকাউন্ট' : 'Sign In & Account'}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium"
            style={
              activeView === 'auth'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : {
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--hairline)',
                  }
            }
          >
            {actor.role === 'admin' ? (
              <Shield className="h-3.5 w-3.5" strokeWidth={1.65} />
            ) : actor.role === 'blogger' ? (
              <PenTool className="h-3.5 w-3.5" strokeWidth={1.65} />
            ) : (
              <User className="h-3.5 w-3.5" strokeWidth={1.65} />
            )}
            <span className="hidden xl:inline max-w-[84px] truncate">
              {actor.role === 'visitor'
                ? isBn
                  ? 'লগইন'
                  : 'Sign In'
                : actor.name.split(' ')[0]}
            </span>
          </button>

          {(actor.role === 'blogger' || actor.role === 'admin') && (
            <button
              type="button"
              onClick={onOpenBlogger}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] px-2.5 text-xs font-medium"
              style={
                activeView === 'blogger'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : {
                      backgroundColor: 'var(--bg-card)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--hairline)',
                    }
              }
            >
              <PenTool className="h-3.5 w-3.5" strokeWidth={1.65} />
              <span className="hidden lg:inline">{isBn ? 'ব্লগার' : 'Blogger'}</span>
            </button>
          )}

          {actor.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] px-2.5 text-xs font-medium"
              style={
                activeView === 'admin'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : {
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-ink)',
                    }
              }
            >
              <Shield className="h-3.5 w-3.5" strokeWidth={1.65} />
              <span className="hidden lg:inline">{isBn ? 'অ্যাডমিন' : 'Admin'}</span>
            </button>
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
