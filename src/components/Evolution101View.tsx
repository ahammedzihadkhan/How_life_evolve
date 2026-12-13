import { useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  FlaskConical,
  GitBranch,
  Globe,
  GraduationCap,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { getBerkeleyStructure, type Evo101Unit } from '../content/loader';
import { useLanguage } from '../context/LanguageContext';
import { useResizablePane } from '../hooks/useResizablePane';
import type { ChapterData } from '../types/textbook';
import { CollapsibleDropdown } from './CollapsibleDropdown';
import type { ProofSectionTab } from './EvolutionProofView';
import { ResizeSash } from './ResizeSash';
import { VoiceReaderBar } from './VoiceReaderBar';

interface Evolution101ViewProps {
  initialUnitId?: string;
  onSelectUnit?: (unitId: string) => void;
  chapters: ChapterData[];
  onGoHome: () => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenTreeRoom: (tab?: 'primer' | 'misinterpretations' | 'field-guide') => void;
  onOpenProof: (tab?: ProofSectionTab) => void;
  onOpenOneZoom: () => void;
  onOpenTeachLearn: () => void;
}

export function Evolution101View({
  initialUnitId = 'intro',
  onSelectUnit,
  chapters,
  onGoHome,
  onSelectChapter,
  onOpenTreeRoom,
  onOpenProof,
  onOpenOneZoom,
  onOpenTeachLearn,
}: Evolution101ViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const { evo101Units } = getBerkeleyStructure(lang);
  const [activeId, setActiveId] = useState<string>(initialUnitId);
  const [isSideOpen, setIsSideOpen] = useState<boolean>(true);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);

  const {
    size: sideWidth,
    isDragging: isResizingSide,
    sashProps: sideSashProps,
  } = useResizablePane({
    storageKey: 'hle_pane_evo101_side',
    defaultSize: 310,
    min: 220,
    max: 460,
    orientation: 'vertical',
    snapCollapseThreshold: 150,
    onSnapCollapse: () => setIsSideOpen(false),
  });

  useEffect(() => {
    if (initialUnitId && evo101Units.some((u) => u.id === initialUnitId)) {
      setActiveId(initialUnitId);
    }
  }, [initialUnitId, evo101Units]);

  useEffect(() => {
    if (!isMobileDrawerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isMobileDrawerOpen]);

  const activeIdx = Math.max(
    0,
    evo101Units.findIndex((u) => u.id === activeId)
  );
  const activeUnit: Evo101Unit = evo101Units[activeIdx] ?? evo101Units[0];
  const prevUnit = activeIdx > 0 ? evo101Units[activeIdx - 1] : null;
  const nextUnit =
    activeIdx < evo101Units.length - 1 ? evo101Units[activeIdx + 1] : null;

  const selectUnit = (unitId: string) => {
    setActiveId(unitId);
    setIsMobileDrawerOpen(false);
    onSelectUnit?.(unitId);
  };

  const launchLab = (target: Evo101Unit['labTarget']) => {
    switch (target) {
      case 'home':
        onGoHome();
        break;
      case 'primate':
        onOpenTreeRoom('misinterpretations');
        break;
      case 'ltee':
      case 'antibiotic':
      case 'typo':
        onOpenProof('experiments');
        break;
      case 'onezoom':
        onOpenOneZoom();
        break;
      case 'bioinfo':
        onSelectChapter('bioinfo-ch1');
        break;
    }
  };

  const labButtonMeta: Record<
    Evo101Unit['labTarget'],
    { en: string; bn: string; icon: typeof FlaskConical }
  > = {
    home: {
      en: 'Open Natural Selection Habitat Simulator',
      bn: 'প্রাকৃতিক নির্বাচন সিমুলেটর চালাও',
      icon: FlaskConical,
    },
    primate: {
      en: 'Open 40 Ma Primate Ancestry Tree',
      bn: '৪০ মিলিয়ন বছরের প্রাইমেট বৃক্ষ খোলো',
      icon: GitBranch,
    },
    ltee: {
      en: 'Run 75,000-Generation LTEE Simulation',
      bn: '৭৫,০০০ প্রজন্মের LTEE পরীক্ষা চালাও',
      icon: FlaskConical,
    },
    antibiotic: {
      en: 'Run Antibiotic Resistance Evolution Lab',
      bn: 'অ্যান্টিবায়োটিক প্রতিরোধ ল্যাব চালাও',
      icon: FlaskConical,
    },
    typo: {
      en: 'Open Shared DNA Copy-Typos Lab',
      bn: 'অভিন্ন ডিএনএ টাইপো ল্যাব খোলো',
      icon: FlaskConical,
    },
    onezoom: {
      en: 'Launch OneZoom Tree of Life Window',
      bn: 'OneZoom প্রাণবৃক্ষ উইন্ডো খোলো',
      icon: Globe,
    },
    bioinfo: {
      en: 'Open Bioinformatics Algorithms (Volume 4)',
      bn: 'বায়োইনফরমেটিক্স অ্যালগরিদম (খণ্ড ৪) খোলো',
      icon: FlaskConical,
    },
  };

  const ActiveLabIcon = labButtonMeta[activeUnit.labTarget].icon;

  return (
    <div className="mx-auto w-full max-w-[1220px] px-2.5 py-3.5 sm:px-6 sm:py-8 space-y-5 sm:space-y-6 chapter-enter">
      {/* Top Breadcrumb & Header */}
      <header className="surface-card rounded-[16px] p-3.5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isBn ? 'হোমপেজ (সিমুলেশন)' : 'Home (Live Simulators)'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenTreeRoom('primer')}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>{isBn ? 'দ্য ট্রি রুম' : 'The Tree Room'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenTeachLearn}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>{isBn ? 'শেখানো ও শেখা' : 'Teach & Learn'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-[11px] font-code text-[var(--accent-ink)]">
            <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[var(--accent)]" />
            <Layers className="h-3.5 w-3.5" />
            <span>
              {isBn
                ? 'Evolution 101 · ৭ ধাপের পূর্ণাঙ্গ পাঠ্যক্রম'
                : 'Evolution 101 · 7-Unit Core Curriculum'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn
              ? 'পৃথিবীতে প্রাণ কীভাবে পরিবর্তিত হয় এবং নতুন শাখা গড়ে তোলে'
              : 'How life evolves and branches across Earth history'}
          </h1>
          <p className="prose-reading max-w-[74ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
            {isBn
              ? '৭টি ধাপে সাজানো মূল বিবর্তন পাঠ্যক্রম: প্রতিটি ইউনিটের সাথে সরাসরি ইন্টার‍্যাক্টিভ ল্যাব, বাংলা ও ইংরেজি অধ্যায় এবং গবেষণাপত্র যুক্ত আছে।'
              : 'Seven structured units guiding learners from basic descent with modification and phylogenetic patterns through evolutionary mechanisms, speciation, macroevolution, and modern genomic metrics.'}
          </p>
        </div>
      </header>

      {/* Berkeley Two-Column Unit Layout with Collapsible Resizable Side Window */}
      <div
        className={`grid grid-cols-1 gap-4 sm:gap-5 lg:items-start ${
          isSideOpen
            ? 'evo101-resizable-grid lg:gap-2'
            : 'lg:grid-cols-[58px_minmax(0,1fr)]'
        }`}
        style={
          isSideOpen
            ? ({ '--evo101-side-w': `${sideWidth}px` } as CSSProperties)
            : undefined
        }
      >
        {/* Desktop Collapsible Side Window (Expanded list or 58px Docked Unit Rail) */}
        <aside
          aria-label={isBn ? 'পাঠ্যক্রমের ৭টি ইউনিট' : 'Curriculum Units (1-7)'}
          className={`hidden lg:block surface-card min-w-0 rounded-[16px] lg:sticky lg:top-[76px] ${
            isSideOpen ? 'p-3 space-y-1.5' : 'p-2 space-y-1.5'
          }`}
        >
          {isSideOpen ? (
            <>
              <div className="flex items-center justify-between gap-2 px-2 py-2 border-b border-[var(--hairline)]">
                <span className="text-xs font-medium text-[var(--ink-muted)] truncate">
                  {isBn ? 'পাঠ্যক্রমের ৭টি ইউনিট' : 'Curriculum Units (1-7)'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsSideOpen(false)}
                  aria-label={
                    isBn ? 'সাইড উইন্ডো সংকুচিত করো' : 'Collapse curriculum side window'
                  }
                  title={isBn ? 'সাইড উইন্ডো লুকাও' : 'Collapse side window'}
                  className="btn-transition inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={1.7} />
                </button>
              </div>
              {evo101Units.map((unit) => {
                const active = unit.id === activeUnit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => selectUnit(unit.id)}
                    aria-current={active ? 'step' : undefined}
                    className="btn-transition flex w-full items-start gap-2.5 rounded-[10px] px-3 py-2.5 text-left"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent)',
                            color: 'var(--on-accent)',
                          }
                        : {
                            color: 'var(--ink-secondary)',
                          }
                    }
                  >
                    <span
                      className={`font-code text-xs pt-0.5 tabular-nums ${
                        active ? 'opacity-90' : 'text-[var(--accent-ink)]'
                      }`}
                    >
                      {unit.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium leading-snug">
                        {unit.title}
                      </div>
                      <div
                        className={`mt-0.5 line-clamp-1 text-[11px] ${
                          active ? 'opacity-85' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {unit.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            <div className="flex flex-col items-center gap-1.5 py-0.5">
              <button
                type="button"
                onClick={() => setIsSideOpen(true)}
                aria-label={
                  isBn ? 'সাইড উইন্ডো প্রসারিত করো' : 'Expand curriculum side window'
                }
                title={isBn ? 'ইউনিট তালিকা খোলো' : 'Expand curriculum side window'}
                className="btn-transition inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--accent-ink)] hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <div className="w-full border-t border-[var(--hairline)] my-0.5" />
              {evo101Units.map((unit) => {
                const active = unit.id === activeUnit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => selectUnit(unit.id)}
                    aria-current={active ? 'step' : undefined}
                    title={`${unit.number} · ${unit.title}`}
                    aria-label={`${unit.number} ${unit.title}`}
                    className="btn-transition inline-flex h-9 w-9 items-center justify-center rounded-[9px] font-code text-xs font-medium tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent)',
                            color: 'var(--on-accent)',
                          }
                        : {
                            backgroundColor: 'var(--bg-raised)',
                            color: 'var(--ink-secondary)',
                          }
                    }
                  >
                    {unit.number}
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {isSideOpen && (
          <ResizeSash
            orientation="vertical"
            isDragging={isResizingSide}
            label={isBn ? 'পাঠ্যক্রম সাইড উইন্ডো চওড়া করো' : 'Resize curriculum sidebar'}
            className="hidden lg:flex lg:sticky lg:top-[76px] lg:h-[min(560px,calc(100vh-100px))]"
            {...sideSashProps}
          />
        )}

        {/* Mobile / Tablet Compact Trigger Bar + Main Learning Panel */}
        <div className="min-w-0 space-y-3">
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              aria-expanded={isMobileDrawerOpen}
              className="btn-transition surface-card flex w-full items-center justify-between gap-2 rounded-[12px] px-3.5 py-2.5 text-left hover:border-[var(--accent)]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <PanelLeftOpen
                  className="h-4 w-4 shrink-0 text-[var(--accent)]"
                  strokeWidth={1.75}
                />
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium text-[var(--ink-muted)]">
                    {isBn ? 'পাঠ্যক্রমের ৭টি ইউনিট' : 'Curriculum Units (1-7)'}
                  </span>
                  <span className="block truncate text-xs font-medium text-[var(--ink-primary)]">
                    {activeUnit.number} · {activeUnit.title}
                  </span>
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-code text-[11px] font-medium text-[var(--accent-ink)] tabular-nums">
                {activeIdx + 1} / {evo101Units.length}
              </span>
            </button>
          </div>

          {/* Right Main Learning Panel */}
          <section className="surface-card-lifted min-w-0 rounded-[16px] p-3.5 sm:p-6 space-y-5 sm:space-y-6">
            <div className="space-y-3 pb-4 border-b border-[var(--hairline)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSideOpen((o) => !o)}
                    className="btn-transition hidden lg:inline-flex h-7 items-center gap-1.5 rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
                  >
                    {isSideOpen ? (
                      <>
                        <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={1.7} />
                        <span>{isBn ? 'তালিকা লুকাও' : 'Collapse units'}</span>
                      </>
                    ) : (
                      <>
                        <PanelLeftOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                        <span>{isBn ? 'ইউনিট তালিকা' : 'Show units (1-7)'}</span>
                      </>
                    )}
                  </button>
                  <span className="font-code text-xs text-[var(--accent-ink)]">
                    {isBn ? `ইউনিট ${activeUnit.number}` : `Unit ${activeUnit.number}`} · Evolution 101
                  </span>
                </div>
                <span className="font-code text-xs text-[var(--ink-muted)] tabular-nums">
                  {activeIdx + 1} / {evo101Units.length}
                </span>
              </div>
            <h2 className="font-display text-xl sm:text-2xl text-[var(--ink-primary)]">
              {activeUnit.title}
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[var(--ink-muted)]">
              {activeUnit.subtitle}
            </p>
            <p className="prose-reading text-sm leading-relaxed text-[var(--ink-secondary)]">
              {activeUnit.summary}
            </p>
            <div className="pt-1">
              <VoiceReaderBar
                sourceId={`evo101-${activeUnit.id}`}
                defaultVoiceLang="bn"
                getTextBn={() => {
                  const unit = getBerkeleyStructure('bn').evo101Units[activeIdx] ?? activeUnit;
                  const topicText = unit.topics.map((t) => `${t.title}। ${t.detail}`).join(' ');
                  return `${unit.title}। ${unit.subtitle}। ${unit.summary} ${unit.keyIdea} ${topicText}`;
                }}
                getTextEn={() => {
                  const unit = getBerkeleyStructure('en').evo101Units[activeIdx] ?? activeUnit;
                  const topicText = unit.topics.map((t) => `${t.title}. ${t.detail}`).join(' ');
                  return `${unit.title}. ${unit.subtitle}. ${unit.summary} ${unit.keyIdea} ${topicText}`;
                }}
              />
            </div>
          </div>

          {/* Core Key Idea Callout */}
          <div className="rounded-[12px] bg-[var(--accent-soft)] p-4 space-y-1">
            <div className="font-code text-[11px] font-medium text-[var(--accent-ink)]">
              {isBn ? 'মূল বৈজ্ঞানিক ধারণা' : 'Core Scientific Takeaway'}
            </div>
            <p className="prose-reading text-xs sm:text-sm font-medium leading-relaxed text-[var(--ink-primary)]">
              {activeUnit.keyIdea}
            </p>
          </div>

          {/* Topics Inside This Unit */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-medium text-[var(--ink-muted)]">
              {isBn ? 'এই ইউনিটের মূল বিষয়সমূহ' : 'Inside This Unit'}
            </h3>
            <div className="grid gap-3 md:grid-cols-3">
              {activeUnit.topics.map((topic) => (
                <div
                  key={topic.title}
                  className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5 space-y-1.5"
                >
                  <div className="text-xs font-medium text-[var(--ink-primary)]">
                    {topic.title}
                  </div>
                  <p className="prose-reading text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {topic.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Connected Textbook Chapters & Live Simulation */}
          <div className="space-y-3 pt-2 border-t border-[var(--hairline)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--ink-muted)]">
                {isBn
                  ? 'সম্পর্কিত বইয়ের অধ্যায় ও লাইভ সিমুলেশন'
                  : 'Connected Textbook Chapters & Live Interactive Simulation'}
              </span>
              <button
                type="button"
                onClick={() => launchLab(activeUnit.labTarget)}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }}
              >
                <ActiveLabIcon className="h-3.5 w-3.5" />
                <span>
                  {isBn
                    ? labButtonMeta[activeUnit.labTarget].bn
                    : labButtonMeta[activeUnit.labTarget].en}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              {activeUnit.chapterIds.map((cid) => {
                const ch = chapters.find((item) => item.id === cid);
                if (!ch) return null;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectChapter(ch.id)}
                    className="btn-transition flex items-start justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] p-3 text-left hover:border-[var(--accent)]"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="inline-flex items-center gap-1 font-code text-[10px] text-[var(--accent-ink)]">
                        <BookOpen className="h-3 w-3" />
                        <span>
                          {ch.trackId} · {String(ch.number).padStart(2, '0')}
                        </span>
                      </div>
                      <div className="truncate text-xs font-medium text-[var(--ink-primary)]">
                        {ch.shortTitle}
                      </div>
                      <div className="line-clamp-1 text-[11px] text-[var(--ink-muted)]">
                        {ch.subtitle}
                      </div>
                    </div>
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Citations (Original English) */}
          <div className="pt-3 border-t border-[var(--hairline)]">
            <CollapsibleDropdown
              compact
              label="References"
              countLabel={String(activeUnit.citations.length)}
            >
              <div className="space-y-1.5">
                {activeUnit.citations.map((cit) => (
                  <div
                    key={cit.num}
                    className="text-[11px] leading-snug text-[var(--ink-secondary)]"
                  >
                    <span className="font-code font-medium text-[var(--accent-ink)] mr-1.5">
                      [{cit.num}]
                    </span>
                    <a
                      href={cit.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--accent-ink)] underline hover:opacity-80"
                    >
                      {cit.text}
                      <ExternalLink className="ml-1 inline h-2.5 w-2.5" />
                    </a>
                  </div>
                ))}
              </div>
            </CollapsibleDropdown>
          </div>

          {/* Previous / Next Unit Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--hairline)]">
            <button
              type="button"
              disabled={!prevUnit}
              onClick={() => prevUnit && selectUnit(prevUnit.id)}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {prevUnit ? prevUnit.title : isBn ? 'শুরুর ইউনিট' : 'Start of Course'}
              </span>
            </button>

            {nextUnit ? (
              <button
                type="button"
                onClick={() => selectUnit(nextUnit.id)}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }}
              >
                <span>{nextUnit.title}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenTreeRoom('primer')}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }}
              >
                <span>
                  {isBn ? 'পরবর্তী: দ্য ট্রি রুম' : 'Next: Enter The Tree Room'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          </section>
        </div>
      </div>

      {/* Mobile / Tablet Slide-Over Side Window Drawer */}
      {isMobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isBn ? 'পাঠ্যক্রমের ৭টি ইউনিট' : 'Curriculum Units (1-7)'}
          onClick={() => setIsMobileDrawerOpen(false)}
          className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm lg:hidden"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="surface-card h-full w-[min(320px,88vw)] overflow-y-auto p-3.5 pb-20 space-y-1.5 border-r border-[var(--hairline-strong)]"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            <div className="flex items-center justify-between gap-2 px-2 py-2 border-b border-[var(--hairline)]">
              <span className="text-xs font-medium text-[var(--ink-primary)]">
                {isBn ? 'পাঠ্যক্রমের ৭টি ইউনিট' : 'Curriculum Units (1-7)'}
              </span>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                aria-label={isBn ? 'বন্ধ করো' : 'Close curriculum side window'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {evo101Units.map((unit) => {
              const active = unit.id === activeUnit.id;
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => selectUnit(unit.id)}
                  aria-current={active ? 'step' : undefined}
                  className="btn-transition flex w-full items-start gap-2.5 rounded-[10px] px-3 py-2.5 text-left"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: 'var(--on-accent)',
                        }
                      : {
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  <span
                    className={`font-code text-xs pt-0.5 tabular-nums ${
                      active ? 'opacity-90' : 'text-[var(--accent-ink)]'
                    }`}
                  >
                    {unit.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium leading-snug">
                      {unit.title}
                    </div>
                    <div
                      className={`mt-0.5 line-clamp-2 text-[11px] ${
                        active ? 'opacity-85' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {unit.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>
        </div>
      )}
    </div>
  );
}
