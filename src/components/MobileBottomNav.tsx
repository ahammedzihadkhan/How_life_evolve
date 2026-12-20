import { useEffect, useState } from 'react';
import {
  BookOpen,
  Clapperboard,
  FileText,
  GitBranch,
  Globe,
  GraduationCap,
  Home,
  Layers,
  LayoutGrid,
  Library,
  Map,
  PenTool,
  Shield,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { TrackMeta } from '../types/textbook';
import type { AppViewMode } from '../utils/router';
import type { ProofSectionTab } from './EvolutionProofView';
import type { TreeRoomTab } from './TreeRoomView';
import { VoiceReaderBar } from './VoiceReaderBar';

interface MobileBottomNavProps {
  tracks: TrackMeta[];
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
  showOneZoom?: boolean;
  onToggleOneZoom?: () => void;
  onOpenBlogger: () => void;
  onOpenAdmin: () => void;
}

const EVO101_UNITS = [
  { id: 'intro', num: '01', en: 'An Introduction to Evolution', bn: 'বিবর্তনের সূচনা' },
  { id: 'history', num: '02', en: 'The History of Life', bn: 'প্রাণের ইতিহাস ও নকশা' },
  { id: 'mechanisms', num: '03', en: 'Mechanisms of Evolution', bn: 'বিবর্তনের প্রক্রিয়া' },
  { id: 'microevolution', num: '04', en: 'Microevolution', bn: 'মাইক্রো-ইভোলিউশন' },
  { id: 'speciation', num: '05', en: 'Speciation', bn: 'নতুন প্রজাতি সৃষ্টি' },
  { id: 'macroevolution', num: '06', en: 'Macroevolution', bn: 'ম্যাক্রো-ইভোলিউশন' },
  { id: 'big-issues', num: '07', en: 'The Big Issues', bn: 'গভীর প্রশ্ন ও ডেটা' },
];

export function MobileBottomNav({
  tracks,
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
  showOneZoom = false,
  onToggleOneZoom,
  onOpenBlogger,
  onOpenAdmin,
}: MobileBottomNavProps) {
  const { lang } = useLanguage();
  const { actor } = useAuth();
  const isBn = lang === 'bn';

  const [activeSheet, setActiveSheet] = useState<'none' | 'evo101' | 'more'>('none');
  const [voiceOpen, setVoiceOpen] = useState(false);

  const closeSheets = () => {
    setActiveSheet('none');
    setVoiceOpen(false);
  };

  useEffect(() => {
    if (activeSheet === 'none') return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeSheets();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSheet]);

  const isMoreActive =
    activeSheet === 'more' ||
    activeView === 'teach' ||
    activeView === 'books' ||
    activeView === 'chapter' ||
    activeView === 'blogger' ||
    activeView === 'admin' ||
    showBlog ||
    showProof ||
    showVisualMap ||
    showOneZoom;

  const isEvo101Active = activeSheet === 'evo101' || activeView === 'evo101';

  return (
    <>
      {/* Backdrop behind active mobile bottom sheet */}
      {activeSheet !== 'none' && (
        <div
          aria-hidden="true"
          onClick={closeSheets}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Upward Bottom Sheet: Evolution 101 */}
      {activeSheet === 'evo101' && (
        <div
          role="dialog"
          aria-label={isBn ? 'বিবর্তন ১০১' : 'Evolution 101 Curriculum'}
          className="surface-card mobile-bottom-sheet fixed inset-x-2.5 bottom-[calc(52px+env(safe-area-inset-bottom,0px))] z-50 overflow-y-auto rounded-[18px] p-3 lg:hidden"
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[var(--hairline-strong)]" />
          <div className="mb-2 flex items-center justify-between border-b border-[var(--hairline)] pb-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
              <Layers className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.7} />
              <span>{isBn ? 'বিবর্তন ১০১ (৭টি মূল ধাপ)' : 'Evolution 101 Curriculum'}</span>
            </div>
            <button
              type="button"
              onClick={closeSheets}
              aria-label={isBn ? 'বন্ধ করো' : 'Close menu'}
              className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>
          <div className="space-y-1">
            {EVO101_UNITS.map((unit) => (
              <button
                key={unit.id}
                type="button"
                onClick={() => {
                  onOpenEvo101(unit.id);
                  closeSheets();
                }}
                className="btn-transition flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <span className="font-code text-[11px] font-medium text-[var(--accent-ink)] tabular-nums">
                  {unit.num}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">
                  {isBn ? unit.bn : unit.en}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Upward Bottom Sheet: More & Explore */}
      {activeSheet === 'more' && (
        <div
          role="dialog"
          aria-label={isBn ? 'এক্সপ্লোর ও রিসোর্স' : 'Explore & Resources'}
          className="surface-card mobile-bottom-sheet fixed inset-x-2.5 bottom-[calc(52px+env(safe-area-inset-bottom,0px))] z-50 space-y-3.5 overflow-y-auto rounded-[18px] p-3.5 lg:hidden"
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          <div className="mx-auto h-1 w-10 rounded-full bg-[var(--hairline-strong)]" />
          <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
              <LayoutGrid className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.7} />
              <span>{isBn ? 'এক্সপ্লোর, ল্যাব ও রিসোর্স' : 'Explore, Labs & Resources'}</span>
            </div>
            <button
              type="button"
              onClick={closeSheets}
              aria-label={isBn ? 'বন্ধ করো' : 'Close menu'}
              className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>

          {/* Explore & Labs 2-Column Touch Grid */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-[var(--ink-muted)]">
              {isBn ? 'ল্যাব, নিউজ ও রিসোর্স' : 'Explore & Labs'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {onOpenPapers && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenPapers();
                    closeSheets();
                  }}
                  className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                  style={
                    activeView === 'papers'
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-primary)',
                        }
                  }
                >
                  <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                  <span className="truncate">{isBn ? 'গবেষণাপত্র' : 'Papers'}</span>
                </button>
              )}

              {onOpenSaved && actor.role !== 'visitor' && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenSaved();
                    closeSheets();
                  }}
                  className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                  style={
                    activeView === 'saved'
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-primary)',
                        }
                  }
                >
                  <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                  <span className="truncate">{isBn ? 'সংরক্ষিত' : 'Saved'}</span>
                </button>
              )}

              {onOpenFeed && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenFeed();
                    closeSheets();
                  }}
                  className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                  style={
                    activeView === 'feed'
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-primary)',
                        }
                  }
                >
                  <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                  <span className="truncate">{isBn ? 'ফিড' : 'Feed'}</span>
                </button>
              )}

              {onOpenNotifications && actor.role !== 'visitor' && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenNotifications();
                    closeSheets();
                  }}
                  className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                  style={
                    activeView === 'notifications'
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-primary)',
                        }
                  }
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                  <span className="truncate">
                    {isBn ? 'বিজ্ঞপ্তি' : 'Notifications'}
                    {unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount})` : ''}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onOpenBooks();
                  closeSheets();
                }}
                className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                style={
                  activeView === 'books' || activeView === 'chapter'
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-primary)',
                      }
                }
              >
                <Library className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                <span className="truncate">
                  {isBn ? `রিসোর্স (${tracks.length})` : `Resources (${tracks.length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleBlog();
                  closeSheets();
                }}
                className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                style={
                  showBlog
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-primary)',
                      }
                }
              >
                <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                <span className="truncate">{isBn ? 'ইভো নিউজ' : 'Evo News'}</span>
              </button>

              {onToggleOneZoom && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleOneZoom();
                    closeSheets();
                  }}
                  className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                  style={
                    showOneZoom
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-primary)',
                        }
                  }
                >
                  <Globe className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                  <span className="truncate">{isBn ? 'প্রাণবৃক্ষ' : 'OneZoom Tree'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onOpenTeachLearn();
                  closeSheets();
                }}
                className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                style={
                  activeView === 'teach'
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-primary)',
                      }
                }
              >
                <GraduationCap className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                <span className="truncate">{isBn ? 'টিচ ও লার্ন' : 'Teach & Learn'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenProofTab('myths');
                  closeSheets();
                }}
                className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                style={
                  showProof
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-primary)',
                      }
                }
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                <span className="truncate">{isBn ? '১০টি মিথ' : '10 Myths'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenProofTab('glossary');
                  closeSheets();
                }}
                className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  borderColor: 'var(--hairline)',
                  color: 'var(--ink-primary)',
                }}
              >
                <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                <span className="truncate">{isBn ? 'শব্দকোষ' : 'Glossary'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onOpenRoadmaps) onOpenRoadmaps();
                  else onToggleVisualMap();
                  closeSheets();
                }}
                className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                style={
                  activeView === 'roadmaps' || showVisualMap
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-primary)',
                      }
                }
              >
                <Map className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                <span className="truncate">{isBn ? 'রোডম্যাপ' : 'Roadmaps'}</span>
              </button>

              <button
                type="button"
                onClick={() => setVoiceOpen((v) => !v)}
                aria-expanded={voiceOpen}
                className="btn-transition flex min-h-[46px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left text-xs font-medium"
                style={
                  voiceOpen
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-primary)',
                      }
                }
              >
                <Volume2 className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                <span className="truncate">{isBn ? 'ভয়েস AI' : 'Voice AI'}</span>
              </button>
            </div>

            {voiceOpen && (
              <div className="mt-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3">
                <VoiceReaderBar
                  variant="panel"
                  sourceId="mobile-nav-voice-studio"
                  defaultVoiceLang="bn"
                />
              </div>
            )}
          </div>

          {/* Creator / Admin Shortcuts */}
          {(actor.role === 'blogger' || actor.role === 'admin') && (
            <div className="grid grid-cols-2 gap-2 border-t border-[var(--hairline)] pt-2.5">
              <button
                type="button"
                onClick={() => {
                  onOpenBlogger();
                  closeSheets();
                }}
                className="btn-transition flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-primary)]"
              >
                <PenTool className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.65} />
                <span>{isBn ? 'ব্লগার স্টুডিও' : 'Blogger Studio'}</span>
              </button>

              {actor.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAdmin();
                    closeSheets();
                  }}
                  className="btn-transition flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[var(--hairline)] px-3 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                  }}
                >
                  <Shield className="h-3.5 w-3.5" strokeWidth={1.65} />
                  <span>{isBn ? 'অ্যাডমিন প্যানেল' : 'Admin Panel'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Fixed Smartphone / Tablet Bottom Navigation Bar (< lg) */}
      <nav
        aria-label={isBn ? 'মোবাইল নেভিগেশন' : 'Mobile bottom navigation'}
        className="mobile-bottom-nav hairline-t fixed inset-x-0 bottom-0 z-40 lg:hidden"
      >
        <div className="mx-auto grid max-w-[540px] grid-cols-5 items-stretch px-1 py-0.5">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => {
              closeSheets();
              onGoHome();
            }}
            aria-pressed={activeView === 'home' && activeSheet === 'none'}
            className="btn-transition relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-1"
            style={
              activeView === 'home' && activeSheet === 'none'
                ? { color: 'var(--accent-ink)', backgroundColor: 'var(--accent-soft)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            {activeView === 'home' && activeSheet === 'none' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 h-[2px] w-6 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <Home className="h-[16px] w-[16px]" strokeWidth={1.8} />
            <span className="max-w-full truncate text-[9.5px] font-medium leading-tight">
              {isBn ? 'প্রচ্ছদ' : 'Home'}
            </span>
          </button>

          {/* 2. Evo 101 Sheet */}
          <button
            type="button"
            onClick={() => {
              setVoiceOpen(false);
              setActiveSheet((cur) => (cur === 'evo101' ? 'none' : 'evo101'));
            }}
            aria-expanded={activeSheet === 'evo101'}
            className="btn-transition relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-1"
            style={
              isEvo101Active
                ? { color: 'var(--accent-ink)', backgroundColor: 'var(--accent-soft)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            {isEvo101Active && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 h-[2px] w-6 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <Layers className="h-[16px] w-[16px]" strokeWidth={1.8} />
            <span className="max-w-full truncate text-[9.5px] font-medium leading-tight">
              {isBn ? 'বিবর্তন' : 'Evo 101'}
            </span>
          </button>

          {/* 3. Memes & Reels */}
          <button
            type="button"
            onClick={() => {
              closeSheets();
              onOpenCommons?.();
            }}
            aria-pressed={activeView === 'commons' && activeSheet === 'none'}
            className="btn-transition relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-1"
            style={
              activeView === 'commons' && activeSheet === 'none'
                ? { color: 'var(--accent-ink)', backgroundColor: 'var(--accent-soft)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            {activeView === 'commons' && activeSheet === 'none' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 h-[2px] w-6 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <Clapperboard className="h-[16px] w-[16px]" strokeWidth={1.8} />
            <span className="max-w-full truncate text-[9.5px] font-medium leading-tight">
              {isBn ? 'মিমস' : 'Memes'}
            </span>
          </button>

          {/* 4. Tree Room */}
          <button
            type="button"
            onClick={() => {
              closeSheets();
              onOpenTreeRoom('primer');
            }}
            aria-pressed={activeView === 'treeroom' && activeSheet === 'none'}
            className="btn-transition relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-1"
            style={
              activeView === 'treeroom' && activeSheet === 'none'
                ? { color: 'var(--accent-ink)', backgroundColor: 'var(--accent-soft)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            {activeView === 'treeroom' && activeSheet === 'none' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 h-[2px] w-6 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <GitBranch className="h-[16px] w-[16px]" strokeWidth={1.8} />
            <span className="max-w-full truncate text-[9.5px] font-medium leading-tight">
              {isBn ? 'বৃক্ষ' : 'Tree'}
            </span>
          </button>

          {/* 5. More / Explore Sheet */}
          <button
            type="button"
            onClick={() => {
              setVoiceOpen(false);
              setActiveSheet((cur) => (cur === 'more' ? 'none' : 'more'));
            }}
            aria-expanded={activeSheet === 'more'}
            className="btn-transition relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-1"
            style={
              isMoreActive
                ? { color: 'var(--accent-ink)', backgroundColor: 'var(--accent-soft)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            {isMoreActive && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 h-[2px] w-6 -translate-x-1/2 rounded-full bg-[var(--accent)]"
              />
            )}
            <LayoutGrid className="h-[16px] w-[16px]" strokeWidth={1.8} />
            <span className="max-w-full truncate text-[9.5px] font-medium leading-tight">
              {isBn ? 'আরও' : 'More'}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
