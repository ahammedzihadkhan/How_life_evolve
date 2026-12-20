import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  Circle,
  Copy,
  ExternalLink,
  HelpCircle,
  Layers,
  Link2,
  PlaySquare,
  Sigma,
} from 'lucide-react';
import { CollapsibleDropdown } from './CollapsibleDropdown';
import { useLanguage } from '../context/LanguageContext';
import { useResizablePane } from '../hooks/useResizablePane';
import { TRACKS } from '../data/tracks';
import { getLocalizedTrack } from '../data/bn/tracks';
import type { ChapterData, DepthMode, QuizResult } from '../types/textbook';
import { copyToClipboard, formatChapterApa, formatChapterBibtex } from '../utils/citations';
import { getShareableUrl } from '../utils/router';
import { formatLevelLabel } from '../utils/textbook';
import { AnalogyDiagram, MechanismDiagram } from './ChapterVisualGraphics';
import { CodeBlock } from './CodeBlock';
import { DrilldownInspector, type DrilldownPayload } from './DrilldownInspector';
import { FullBookChapterReader } from './FullBookChapterReader';
import { LabFrame } from './LabFrame';
import { LabRenderer } from './LabRenderer';
import { MathFormula } from './MathFormula';
import { QuizSection } from './QuizSection';
import { ResizeSash } from './ResizeSash';
import { ScrollyStage, type ScrollyStepItem } from './ScrollyStage';
import { VoiceReaderBar } from './VoiceReaderBar';
import { YouTubeEmbed } from './YouTubeEmbed';

function buildChapterSpeechText(ch: ChapterData): string {
  const details = ch.coreConcept.breakdowns
    .map((b) => `${b.title}. ${b.detail}`)
    .join(' ');
  return `${ch.title}. ${ch.subtitle}. ${ch.analogy.title}. ${ch.analogy.story} ${ch.analogy.keyTakeaway}. ${ch.coreConcept.summary} ${details}`;
}

interface ChapterViewProps {
  chapter: ChapterData;
  isCompleted: boolean;
  isBookmarked: boolean;
  fontSize: number;
  quizResult?: QuizResult;
  depthMode?: DepthMode;
  prevChapter?: ChapterData;
  nextChapter?: ChapterData;
  onToggleComplete: (chapterId: string) => void;
  onToggleBookmark: (chapterId: string) => void;
  onUpdateQuizResult: (chapterId: string, result: QuizResult) => void;
  onSelectChapter: (chapterId: string) => void;
}

const SECTION_ANCHORS = [
  { id: 'step-analogy', labelEn: 'Visual intuition', labelBn: 'গল্পে মূল কথা' },
  { id: 'step-lab', labelEn: 'Interactive lab', labelBn: 'হাতেকলমে ল্যাব' },
  { id: 'step-concept', labelEn: 'Mechanism & math', labelBn: 'যুক্তি ও সূত্র' },
  { id: 'step-code', labelEn: 'Reference code', labelBn: 'পাইথন কোড' },
  { id: 'step-quiz', labelEn: 'Concept check', labelBn: 'ঝটপট কুইজ' },
];

export function ChapterView({
  chapter,
  isCompleted,
  isBookmarked,
  fontSize,
  quizResult,
  depthMode = 'student',
  prevChapter,
  nextChapter,
  onToggleComplete,
  onToggleBookmark,
  onUpdateQuizResult,
  onSelectChapter,
}: ChapterViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [isLabExpanded, setIsLabExpanded] = useState(false);
  const [showScrolly, setShowScrolly] = useState(!chapter.fullTextSource);
  const [inspectedMath, setInspectedMath] = useState<DrilldownPayload | null>(null);
  const [formulaInspect, setFormulaInspect] = useState<DrilldownPayload | null>(null);
  const [copiedKind, setCopiedKind] = useState<'apa' | 'bib' | 'link' | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  useEffect(() => {
    setInspectedMath(null);
    setFormulaInspect(null);
  }, [chapter.id]);

  const scrollySteps: ScrollyStepItem[] = useMemo(() => {
    const analogySteps: ScrollyStepItem[] = [
      {
        id: `${chapter.id}-scrolly-intro`,
        eyebrow: isBn ? 'মূল কাঠামো' : 'Pipeline Overview',
        title: chapter.analogy.title,
        body: chapter.analogy.keyTakeaway,
        badge: isBn ? 'ইনপুট → ফলাফল' : 'Input → Output',
        formulaLatex: chapter.coreConcept.formulas[0]?.latex,
        highlightNote: `${chapter.visualPipeline.input} → ${chapter.visualPipeline.engine} → ${chapter.visualPipeline.output}`,
      },
      ...chapter.analogy.sceneItems.slice(0, 3).map((item, i) => ({
        id: `${chapter.id}-scrolly-scene-${i}`,
        eyebrow: item.tag,
        title: item.label,
        body: item.mapsTo,
        badge: isBn ? 'রূপক ও বিজ্ঞান' : 'Intuition Map',
      })),
    ];

    const mechanismSteps: ScrollyStepItem[] = chapter.coreConcept.workflowSteps.map((ws, idx) => {
      const f = chapter.coreConcept.formulas[idx] ?? chapter.coreConcept.formulas[0];
      return {
        id: `${chapter.id}-scrolly-step-${ws.step}`,
        eyebrow: isBn ? `ধাপ ০${ws.step}` : `Mechanism Step 0${ws.step}`,
        title: ws.title,
        body: ws.description,
        badge: f ? f.label : undefined,
        formulaLatex: f?.latex,
      };
    });

    return [...analogySteps, ...mechanismSteps];
  }, [chapter, isBn]);

  const analogyStepCount = 1 + Math.min(3, chapter.analogy.sceneItems.length);
  const isBioinfoTrack = chapter.trackId === 'bioinformatics';

  const openStepInspector = (step: ScrollyStepItem) => {
    const matchedFormula =
      chapter.coreConcept.formulas.find((f) => f.latex === step.formulaLatex) ??
      chapter.coreConcept.formulas[0];
    setInspectedMath({
      badge: step.eyebrow ?? (isBn ? 'অধ্যায় বিশ্লেষণ' : 'Chapter Step'),
      title: step.title,
      subtitle: matchedFormula?.label ?? chapter.title,
      latex: step.formulaLatex ?? matchedFormula?.latex,
      summary: matchedFormula ? matchedFormula.explanation : step.body,
      computeSource: 'local',
      terms: [
        {
          label: isBn ? 'ইনপুট' : 'Input',
          value: chapter.visualPipeline.input,
        },
        {
          label: isBn ? 'ইঞ্জিন / প্রক্রিয়া' : 'Engine / Mechanism',
          value: chapter.visualPipeline.engine,
          isWinner: true,
        },
        {
          label: isBn ? 'আউটপুট' : 'Output',
          value: chapter.visualPipeline.output,
        },
      ],
    });
  };

  const {
    size: labWidth,
    isDragging: isResizingLab,
    sashProps: labSashProps,
  } = useResizablePane({
    storageKey: 'hle_pane_chapter_lab',
    defaultSize: 600,
    min: 340,
    max: 1040,
    orientation: 'vertical',
    invert: true,
  });

  const trackMeta = TRACKS.find((t) => t.id === chapter.trackId);

  const handleCopy = async (kind: 'apa' | 'bib' | 'link') => {
    const payload =
      kind === 'apa'
        ? formatChapterApa(chapter, trackMeta)
        : kind === 'bib'
          ? formatChapterBibtex(chapter, trackMeta)
          : getShareableUrl({ viewMode: 'chapter', chapterId: chapter.id });
    if (await copyToClipboard(payload)) {
      setCopiedKind(kind);
      setTimeout(() => setCopiedKind(null), 2000);
    }
  };

  const levelMeta = formatLevelLabel(chapter.level);
  const trackIndex = Math.max(
    0,
    TRACKS.findIndex((t) => t.id === chapter.trackId)
  );
  const activeTrack = TRACKS[trackIndex] ?? TRACKS[0];
  const volLabel = getLocalizedTrack(activeTrack, isBn ? 'bn' : 'en').englishTitle;
  const levelLabelText = isBn
    ? chapter.level === 'beginner'
      ? 'সহজ ধাপ'
      : chapter.level === 'intermediate'
      ? 'মাঝারি ধাপ'
      : 'উচ্চতর ধাপ'
    : levelMeta.label;

  if (chapter.comingSoon) {
    const meta = chapter.comingSoonMeta;
    return (
      <article
        key={chapter.id}
        className="chapter-enter book-justify page-wrap py-6 sm:py-10 space-y-6"
        style={{ fontSize: `${fontSize}px` }}
      >
        <div className="surface-card rounded-[16px] p-5 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[var(--ink-muted)] font-code tabular-nums">
              <span>
                {volLabel} · {isBn ? 'অধ্যায় ' : 'Ch. '}
                {String(chapter.number).padStart(2, '0')}
              </span>
              {meta?.unitLabel && (
                <>
                  <span className="opacity-40">/</span>
                  <span>{meta.unitLabel}</span>
                </>
              )}
            </div>
            <span className="rounded-full bg-[var(--accent-amber-soft)] px-3 py-1 font-code text-[11px] font-medium text-[var(--accent-amber)]">
              {isBn ? 'শীঘ্রই আসছে · Coming Soon' : 'Coming Soon · In Upload Queue'}
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="font-display max-w-[44ch] text-[28px] leading-[1.18] sm:text-[36px] text-[var(--ink-primary)]">
              {chapter.title}
            </h1>
            <p className="prose-reading max-w-[78ch] text-base text-[var(--ink-secondary)]">
              {chapter.coreConcept.summary}
            </p>
          </div>

          {meta && (
            <div className="grid gap-3 sm:grid-cols-3 pt-2">
              <div className="rounded-[12px] surface-tonal px-4 py-3">
                <div className="text-[11px] font-ui text-[var(--ink-muted)]">Curriculum Unit</div>
                <div className="mt-0.5 font-math text-sm font-medium text-[var(--ink-primary)]">
                  {meta.unitLabel}
                </div>
              </div>
              <div className="rounded-[12px] surface-tonal px-4 py-3">
                <div className="text-[11px] font-ui text-[var(--ink-muted)]">Word Count</div>
                <div className="mt-0.5 font-math text-sm font-medium text-[var(--ink-primary)] tabular-nums">
                  {meta.words.toLocaleString()} words
                </div>
              </div>
              <div className="rounded-[12px] surface-tonal px-4 py-3">
                <div className="text-[11px] font-ui text-[var(--ink-muted)]">Figures & Animations</div>
                <div className="mt-0.5 font-math text-sm font-medium text-[var(--accent-ink)] tabular-nums">
                  {meta.visuals} visual plates planned
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-3 hairline-t">
            <button
              type="button"
              onClick={() => onSelectChapter('futuyma-ch1')}
              className="btn-transition inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-xs font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--on-accent)',
              }}
            >
              <BookOpen className="h-4 w-4" strokeWidth={1.7} />
              <span>
                {isBn
                  ? 'অধ্যায় ১ পড়ুন: Evolutionary Biology (এখনই লাইভ)'
                  : 'Read Chapter 1: Evolutionary Biology (Live Now)'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>

            {prevChapter && (
              <button
                type="button"
                onClick={() => onSelectChapter(prevChapter.id)}
                className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>
                  Ch. {String(prevChapter.number).padStart(2, '0')} · {prevChapter.shortTitle}
                </span>
              </button>
            )}

            {nextChapter && (
              <button
                type="button"
                onClick={() => onSelectChapter(nextChapter.id)}
                className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
              >
                <span>
                  Ch. {String(nextChapter.number).padStart(2, '0')} · {nextChapter.shortTitle}
                </span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      key={chapter.id}
      className="chapter-enter book-justify page-wrap py-5 sm:py-10"
      style={{ fontSize: `${fontSize}px` }}
    >
      {/* Chapter Header */}
      <header className="mb-6 pb-5 sm:mb-10 sm:pb-8 hairline-b">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
            <span className="font-code tabular-nums">
              {volLabel} · {isBn ? 'অধ্যায় ' : 'Ch. '}
              {String(chapter.number).padStart(2, '0')}
            </span>
            <span className="opacity-40">/</span>
            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: levelMeta.dotColor }}
              />
              {levelLabelText}
            </span>
            <span className="opacity-40">/</span>
            <span className="font-code tabular-nums">
              {isBn
                ? `${chapter.estimatedMinutes} মিনিটের পড়া`
                : `${chapter.estimatedMinutes} min read`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <VoiceReaderBar
              sourceId={`chapter-${chapter.id}`}
              defaultVoiceLang="bn"
              getTextBn={async () => {
                if (isBn) return buildChapterSpeechText(chapter);
                const mod = await import('../data/bn');
                return buildChapterSpeechText(mod.getLocalizedChapter(chapter, 'bn'));
              }}
              getTextEn={async () => {
                if (!isBn) return buildChapterSpeechText(chapter);
                const mod = await import('../data/chapters');
                const enCh = mod.ALL_CHAPTERS.find((c) => c.id === chapter.id) ?? chapter;
                return buildChapterSpeechText(enCh);
              }}
            />
            <button
              type="button"
              onClick={() => handleCopy('apa')}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] px-2.5 text-xs font-medium surface-card text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title="Copy APA citation"
            >
              <Copy className="h-3 w-3" strokeWidth={1.6} />
              <span>{copiedKind === 'apa' ? (isBn ? 'কপি হয়েছে' : 'APA Copied') : 'APA'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy('bib')}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] px-2.5 text-xs font-medium surface-card text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title="Copy BibTeX entry"
            >
              <Copy className="h-3 w-3" strokeWidth={1.6} />
              <span>{copiedKind === 'bib' ? (isBn ? 'কপি হয়েছে' : 'BibTeX Copied') : 'BibTeX'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy('link')}
              className="btn-transition inline-flex h-9 items-center gap-1 rounded-[8px] px-2.5 text-xs font-medium surface-card text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title="Copy direct share link"
            >
              <Link2 className="h-3 w-3" strokeWidth={1.6} />
              <span>{copiedKind === 'link' ? (isBn ? 'লিঙ্ক কপি হয়েছে' : 'Copied') : isBn ? 'শেয়ার' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleBookmark(chapter.id)}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium surface-card text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              style={
                isBookmarked
                  ? { borderColor: 'var(--accent)', color: 'var(--ink-primary)' }
                  : undefined
              }
            >
              <Bookmark
                className="h-3.5 w-3.5"
                strokeWidth={1.6}
                style={
                  isBookmarked
                    ? { fill: 'var(--accent)', color: 'var(--accent)' }
                    : undefined
                }
              />
              <span>
                {isBookmarked
                  ? isBn
                    ? 'সেভ করা আছে'
                    : 'Saved'
                  : isBn
                  ? 'অধ্যায় সেভ করো'
                  : 'Save chapter'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleComplete(chapter.id)}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3.5 text-xs font-medium"
              style={
                isCompleted
                  ? {
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }
                  : {
                      backgroundColor: 'var(--ink-primary)',
                      color: 'var(--bg-card)',
                    }
              }
            >
              {isCompleted ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>{isBn ? 'পড়া শেষ' : 'Completed'}</span>
                </>
              ) : (
                <>
                  <Circle className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{isBn ? 'শেষ হয়েছে চিহ্ন দাও' : 'Mark complete'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Display Headline First */}
        <h1 className="font-display max-w-[44ch] text-[30px] leading-[1.15] sm:text-[38px] text-[var(--ink-primary)]">
          {chapter.title}
        </h1>
        <p className="prose-reading mt-3 max-w-[90ch] text-base text-[var(--ink-secondary)]">
          {chapter.subtitle}
        </p>

        {/* Unified Input -> Mechanism -> Output Strip */}
        <div className="mt-6 grid overflow-hidden rounded-[12px] surface-card divide-y divide-[var(--hairline)] sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
          <div className="px-4 py-3">
            <div className="text-xs text-[var(--ink-muted)]">
              {isBn ? 'ইনপুট' : 'Input'}
            </div>
            <div className="mt-0.5 text-sm font-medium text-[var(--ink-primary)]">
              {chapter.visualPipeline.input}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-xs text-[var(--ink-muted)]">
              {isBn ? 'পদ্ধতি' : 'Mechanism'}
            </div>
            <div className="mt-0.5 text-sm font-medium text-[var(--ink-primary)]">
              {chapter.visualPipeline.engine}
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-xs text-[var(--ink-muted)]">
              {isBn ? 'আউটপুট' : 'Output'}
            </div>
            <div className="mt-0.5 text-sm font-medium text-[var(--ink-primary)]">
              {chapter.visualPipeline.output}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          {chapter.sources && chapter.sources.length > 0 ? (
            <div className="min-w-0 max-w-md flex-1">
              <CollapsibleDropdown
                compact
                icon={<BookOpen className="h-3.5 w-3.5" strokeWidth={1.6} />}
                label={isBn ? 'তথ্যসূত্র ও মূল বই' : 'References & Sources'}
                countLabel={String(chapter.sources.length)}
              >
                <div className="flex flex-wrap gap-1.5">
                  {chapter.sources.map((src) => (
                    <span
                      key={src}
                      className="surface-tonal rounded-[6px] px-2.5 py-0.5 font-code text-xs text-[var(--ink-secondary)]"
                    >
                      {src}
                    </span>
                  ))}
                </div>
              </CollapsibleDropdown>
            </div>
          ) : (
            <div />
          )}

          {/* Section Jump Links */}
          <nav
            aria-label={isBn ? 'অধ্যায়ের অংশগুলো' : 'Chapter sections'}
            className="flex flex-wrap gap-1.5"
          >
            {SECTION_ANCHORS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => {
                  if (item.id === 'step-quiz') {
                    setQuizOpen(true);
                  }
                }}
                className="btn-transition inline-flex h-8 items-center rounded-[8px] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
              >
                {isBn ? item.labelBn : item.labelEn}
              </a>
            ))}
          </nav>
        </div>
      </header>

      {/* ============================================================
          MLU-EXPLAIN STYLE SCROLLYTELLING STAGE (ALL 25 CHAPTERS)
         ============================================================ */}
      <div className="mb-10 pb-8 border-b border-[var(--hairline)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-code text-xs text-[var(--accent-ink)]">
            <Layers className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>
              {isBn
                ? `ইন্টার‍্যাক্টিভ স্ক্রলিটেলিং ও সূত্র বিশ্লেষণ · ${scrollySteps.length} ধাপ`
                : `Interactive Scrollytelling & Math Drilldown · ${scrollySteps.length} Steps`}
            </span>
          </div>

          <button
            type="button"
            aria-expanded={showScrolly}
            onClick={() => setShowScrolly((v) => !v)}
            className="btn-transition rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
          >
            {showScrolly
              ? isBn
                ? 'স্ক্রল গাইড লুকাও'
                : 'Hide Guide'
              : isBn
                ? 'স্ক্রল গাইড দেখাও'
                : 'Show Scrollytelling Guide'}
          </button>
        </div>

        {showScrolly && (
          <ScrollyStage
            heading={
              isBn
                ? 'ধাপে ধাপে ধারণা ও প্রক্রিয়া (স্ক্রল বা ক্লিক করুন)'
                : 'Guided Visual Walkthrough (Scroll or Click Steps)'
            }
            subheading={chapter.subtitle}
            steps={scrollySteps}
            accentColor={isBioinfoTrack ? 'amber' : 'emerald'}
            isBn={isBn}
            onInspectStep={(_, step) => openStepInspector(step)}
            renderVisual={(activeIdx, activeStep) => {
              const showAnalogy = activeIdx < analogyStepCount;
              return (
                <div className="space-y-3">
                  {showAnalogy ? (
                    <AnalogyDiagram chapterId={chapter.id} />
                  ) : (
                    <MechanismDiagram chapterId={chapter.id} />
                  )}
                  <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2 font-code text-[11px] text-[var(--accent-ink)]">
                      <span>{activeStep.eyebrow ?? activeStep.title}</span>
                      <span>
                        {showAnalogy
                          ? isBn
                            ? 'দৃশ্যমান রূপক'
                            : 'Intuition Model'
                          : isBn
                            ? 'গাণিতিক প্রক্রিয়া'
                            : 'Mechanism View'}
                      </span>
                    </div>
                    <p className="prose-reading text-justify text-[12.5px] text-[var(--ink-secondary)]">
                      {activeStep.body}
                    </p>
                  </div>
                </div>
              );
            }}
          />
        )}

        {inspectedMath && (
          <DrilldownInspector
            payload={inspectedMath}
            onClose={() => setInspectedMath(null)}
            isBn={isBn}
          />
        )}
      </div>

      {/* ============================================================
          PRIMARY SPLIT WORKBENCH, Notes & Visuals Left | Live Lab Right
         ============================================================ */}
      <div
        className={
          isLabExpanded
            ? 'space-y-10'
            : 'chapter-workbench-grid grid gap-6 xl:items-start xl:gap-1'
        }
        style={
          !isLabExpanded
            ? ({ '--chapter-lab-w': `${labWidth}px` } as CSSProperties)
            : undefined
        }
      >
        {/* Left Reading Column */}
        <div className="min-w-0 space-y-12">
          {chapter.fullTextSource && (
            <FullBookChapterReader
              source={chapter.fullTextSource}
              chapterId={chapter.id}
            />
          )}

          <section id="step-analogy" className="scroll-mt-20 space-y-5">
            <h2 className="font-display text-2xl text-[var(--ink-primary)]">
              {isBn ? 'গল্পের ছলে মূল আইডিয়া' : 'Story & visual intuition'}
            </h2>

            <div className="surface-card rounded-[16px] p-5 sm:p-6 space-y-6">
              <div>
                <h3 className="heading-balance text-base font-medium text-[var(--ink-primary)]">
                  {chapter.analogy.title}
                </h3>
                <p className="prose-reading mt-2.5 text-[var(--ink-secondary)] whitespace-pre-line">
                  {chapter.analogy.story}
                </p>
              </div>

              <AnalogyDiagram chapterId={chapter.id} />

              <div className="grid divide-y divide-[var(--hairline)] overflow-hidden rounded-[10px] surface-tonal sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
                {chapter.analogy.sceneItems.map((item, idx) => (
                  <div key={idx} className="p-3.5">
                    <div className="font-code text-xs text-[var(--ink-muted)]">
                      {item.tag}
                    </div>
                    <div className="mt-0.5 text-sm font-medium text-[var(--ink-primary)]">
                      {item.label}
                    </div>
                    <div className="prose-reading mt-1 text-xs text-[var(--ink-secondary)]">
                      {item.mapsTo}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 hairline-t text-sm text-[var(--ink-secondary)]">
                <span className="mr-1.5 font-medium text-[var(--ink-primary)]">
                  {isBn ? 'মূল কথা:' : 'Key takeaway:'}
                </span>
                <span className="prose-reading">{chapter.analogy.keyTakeaway}</span>
              </div>
            </div>

            {chapter.video && (
              <div className="surface-card rounded-[16px] p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PlaySquare
                      className="h-4 w-4 shrink-0 text-[var(--accent)]"
                      strokeWidth={1.65}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--ink-primary)]">
                        {isBn ? 'ভিডিও সঙ্গী: ' : 'Video companion: '}
                        {chapter.video.title}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {chapter.video.channel}
                      </div>
                    </div>
                  </div>
                  <a
                    href={chapter.video.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium surface-tonal text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    <span>{isBn ? 'ইউটিউবে দেখো' : 'Watch on YouTube'}</span>
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </a>
                </div>

                <YouTubeEmbed
                  videoId={chapter.video.youtubeId}
                  startSeconds={chapter.video.startSeconds ?? 0}
                  title={chapter.video.title}
                />

                <p className="prose-reading text-xs text-[var(--ink-secondary)]">
                  {chapter.video.summary}
                </p>
              </div>
            )}
          </section>

          {/* Concept Blueprint & Math */}
          <section id="step-concept" className="scroll-mt-20 space-y-5">
            <h2 className="font-display text-2xl text-[var(--ink-primary)]">
              {isBn ? 'গাণিতিক যুক্তি ও নকশা' : 'Mechanism & math blueprint'}
            </h2>

            {depthMode === 'beginner' ? (
              <details className="surface-card rounded-[16px] p-5 sm:p-6">
                <summary className="cursor-pointer select-none text-sm font-medium text-[var(--accent-ink)]">
                  {isBn
                    ? 'গভীরের গণিত ও যুক্তি দেখো (ঐচ্ছিক)'
                    : 'Explore deeper mechanism and math (optional)'}
                </summary>
                <div className="mt-5 space-y-6">
                  <MechanismDiagram chapterId={chapter.id} />

                  <p className="prose-reading text-[var(--ink-secondary)] whitespace-pre-line">
                    {chapter.coreConcept.summary}
                  </p>

                  {chapter.coreConcept.formulas.length > 0 && (
                    <div className="space-y-3 pt-4 hairline-t">
                      <h3 className="heading-balance text-sm font-medium text-[var(--ink-primary)]">
                        {isBn ? 'গাণিতিক সূত্র (বিস্তারিত দেখতে ক্লিক করুন)' : 'Mathematical formulation (click any formula to inspect)'}
                      </h3>
                      <div className="grid gap-3 md:grid-cols-2">
                        {chapter.coreConcept.formulas.map((f, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setFormulaInspect({
                                badge: isBn ? `সূত্র ০${idx + 1}` : `Formula 0${idx + 1}`,
                                title: f.label,
                                subtitle: chapter.title,
                                latex: f.latex,
                                summary: f.explanation,
                                computeSource: 'local',
                              })
                            }
                            className="btn-transition rounded-[10px] border border-transparent p-4 surface-tonal text-left hover:border-[var(--accent)]"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                              <span>{f.label}</span>
                              <span className="inline-flex items-center gap-1 font-code text-[10.5px] text-[var(--accent-ink)]">
                                <Sigma className="h-3 w-3" />
                                <span>{isBn ? 'বিশ্লেষণ' : 'Inspect'}</span>
                              </span>
                            </div>
                            <MathFormula latex={f.latex} displayMode />
                            <p className="prose-reading mt-1 text-xs text-[var(--ink-muted)]">
                              {f.explanation}
                            </p>
                          </button>
                        ))}
                      </div>
                      {formulaInspect && (
                        <DrilldownInspector
                          payload={formulaInspect}
                          onClose={() => setFormulaInspect(null)}
                          isBn={isBn}
                        />
                      )}
                    </div>
                  )}

                  <div className="grid gap-4 pt-4 hairline-t sm:grid-cols-2">
                    {chapter.coreConcept.breakdowns.map((item, idx) => (
                      <div key={idx} id={`sub-concept-${idx}`} className="space-y-1 scroll-mt-24">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-sm font-medium text-[var(--ink-primary)]">
                            {item.title}
                          </h4>
                          {item.badge && (
                            <span className="font-code text-xs text-[var(--ink-muted)]">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="prose-reading text-sm text-[var(--ink-secondary)]">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 hairline-t">
                    <h3 className="heading-balance mb-3 text-sm font-medium text-[var(--ink-primary)]">
                      {isBn ? 'ধাপে ধাপে কাজের ধারা' : 'Step-by-step sequence'}
                    </h3>
                    <ol className="divide-y divide-[var(--hairline)] overflow-hidden rounded-[10px] surface-tonal">
                      {chapter.coreConcept.workflowSteps.map((ws) => (
                        <li
                          key={ws.step}
                          className="flex items-start gap-3 px-4 py-3"
                        >
                          <span className="mt-0.5 font-code text-xs tabular-nums text-[var(--accent-ink)]">
                            0{ws.step}
                          </span>
                          <div>
                            <div className="text-sm font-medium text-[var(--ink-primary)]">
                              {ws.title}
                            </div>
                            <p className="prose-reading text-xs text-[var(--ink-secondary)]">
                              {ws.description}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </details>
            ) : (
              <div className="surface-card rounded-[16px] p-5 sm:p-6 space-y-6">
                <MechanismDiagram chapterId={chapter.id} />

                <p className="prose-reading text-[var(--ink-secondary)] whitespace-pre-line">
                  {chapter.coreConcept.summary}
                </p>

                {chapter.coreConcept.formulas.length > 0 && (
                  <div className="space-y-3 pt-4 hairline-t">
                    <h3 className="heading-balance text-sm font-medium text-[var(--ink-primary)]">
                      {isBn ? 'গাণিতিক সূত্র (বিস্তারিত দেখতে ক্লিক করুন)' : 'Mathematical formulation (click any formula to inspect)'}
                    </h3>
                    <div className="grid gap-3 md:grid-cols-2">
                      {chapter.coreConcept.formulas.map((f, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setFormulaInspect({
                              badge: isBn ? `সূত্র ০${idx + 1}` : `Formula 0${idx + 1}`,
                              title: f.label,
                              subtitle: chapter.title,
                              latex: f.latex,
                              summary: f.explanation,
                              computeSource: 'local',
                            })
                          }
                          className="btn-transition rounded-[10px] border border-transparent p-4 surface-tonal text-left hover:border-[var(--accent)]"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                            <span>{f.label}</span>
                            <span className="inline-flex items-center gap-1 font-code text-[10.5px] text-[var(--accent-ink)]">
                              <Sigma className="h-3 w-3" />
                              <span>{isBn ? 'বিশ্লেষণ' : 'Inspect'}</span>
                            </span>
                          </div>
                          <MathFormula latex={f.latex} displayMode />
                          <p className="prose-reading mt-1 text-xs text-[var(--ink-muted)]">
                            {f.explanation}
                          </p>
                        </button>
                      ))}
                    </div>
                    {formulaInspect && (
                      <DrilldownInspector
                        payload={formulaInspect}
                        onClose={() => setFormulaInspect(null)}
                        isBn={isBn}
                      />
                    )}
                  </div>
                )}

                <div className="grid gap-4 pt-4 hairline-t sm:grid-cols-2">
                  {chapter.coreConcept.breakdowns.map((item, idx) => (
                    <div key={idx} id={`sub-concept-${idx}`} className="space-y-1 scroll-mt-24">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="text-sm font-medium text-[var(--ink-primary)]">
                          {item.title}
                        </h4>
                        {item.badge && (
                          <span className="font-code text-xs text-[var(--ink-muted)]">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="prose-reading text-sm text-[var(--ink-secondary)]">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-4 hairline-t">
                  <h3 className="heading-balance mb-3 text-sm font-medium text-[var(--ink-primary)]">
                    {isBn ? 'ধাপে ধাপে কাজের ধারা' : 'Step-by-step sequence'}
                  </h3>
                  <ol className="divide-y divide-[var(--hairline)] overflow-hidden rounded-[10px] surface-tonal">
                    {chapter.coreConcept.workflowSteps.map((ws) => (
                      <li
                        key={ws.step}
                        className="flex items-start gap-3 px-4 py-3"
                      >
                        <span className="mt-0.5 font-code text-xs tabular-nums text-[var(--accent-ink)]">
                          0{ws.step}
                        </span>
                        <div>
                          <div className="text-sm font-medium text-[var(--ink-primary)]">
                            {ws.title}
                          </div>
                          <p className="prose-reading text-xs text-[var(--ink-secondary)]">
                            {ws.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </section>
        </div>

        {!isLabExpanded && (
          <ResizeSash
            orientation="vertical"
            isDragging={isResizingLab}
            label={isBn ? 'ল্যাব ওয়ার্কবেঞ্চ চওড়া করো' : 'Resize live lab workbench'}
            className="hidden xl:flex xl:sticky xl:top-[76px] xl:h-[calc(100vh-5.75rem)]"
            {...labSashProps}
          />
        )}

        {/* Right Sticky Workbench Column */}
        <aside
          id="step-lab"
          aria-label={isBn ? 'হাতেকলমে ল্যাব ওয়ার্কবেঞ্চ' : 'Interactive simulation workbench'}
          className={
            isLabExpanded
              ? 'min-w-0 scroll-mt-20'
              : 'rail-scroll min-w-0 scroll-mt-20 xl:sticky xl:top-[76px] xl:max-h-[calc(100vh-5.75rem)] xl:overflow-y-auto xl:overscroll-contain xl:pr-1'
          }
        >
          <div className="mb-4 flex items-baseline justify-between gap-2 xl:sr-only">
            <h2 className="font-display text-2xl text-[var(--ink-primary)]">
              {isBn ? 'হাতেকলমে ল্যাব' : 'Interactive simulation lab'}
            </h2>
          </div>

          <LabFrame
            title={chapter.lab.title}
            subtitle={chapter.lab.subtitle}
            instructions={chapter.lab.instructions}
            isExpanded={isLabExpanded}
            onToggleExpand={() => setIsLabExpanded((v) => !v)}
          >
            <LabRenderer componentId={chapter.lab.componentId} />
          </LabFrame>
        </aside>
      </div>

      {/* ============================================================
          LOWER STUDIO, Reference Code & Concept Quiz
         ============================================================ */}
      <div className="mt-14 space-y-12 pt-10 hairline-t">
        <section id="step-code" className="scroll-mt-20 space-y-4">
          <h2 className="font-display text-2xl text-[var(--ink-primary)]">
            {isBn ? 'পাইথন কোডের নমুনা' : 'Reference implementation'}
          </h2>
          {depthMode === 'beginner' ? (
            <details className="surface-card rounded-[16px] p-5">
              <summary className="cursor-pointer select-none text-sm font-medium text-[var(--accent-ink)]">
                {isBn ? 'পাইথন কোড দেখো (ঐচ্ছিক)' : 'Explore reference Python code (optional)'}
              </summary>
              <div className="mt-4">
                <CodeBlock example={chapter.practicalExample} />
              </div>
            </details>
          ) : (
            <CodeBlock example={chapter.practicalExample} />
          )}
        </section>

        <section id="step-quiz" className="scroll-mt-20">
          <CollapsibleDropdown
            open={quizOpen}
            onOpenChange={setQuizOpen}
            icon={<HelpCircle className="h-4 w-4" strokeWidth={1.7} />}
            label={
              isBn
                ? 'অনুশীলন প্রশ্ন · ঝটপট পরীক্ষা'
                : 'Practice Questions · Concept Check'
            }
            countLabel={
              isBn
                ? `${chapter.quiz.length}টি প্রশ্ন`
                : `${chapter.quiz.length} questions`
            }
            metaBadge={
              quizResult
                ? isBn
                  ? `স্কোর ${quizResult.score}/${quizResult.total}`
                  : `Score ${quizResult.score}/${quizResult.total}`
                : undefined
            }
          >
            <QuizSection
              chapterId={chapter.id}
              questions={chapter.quiz}
              savedResult={quizResult}
              onUpdateResult={onUpdateQuizResult}
            />
          </CollapsibleDropdown>
        </section>
      </div>

      {/* Footer Completion + Prev/Next */}
      <footer className="mt-12 space-y-6 pt-8 hairline-t">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] p-5 surface-card">
          <div>
            <div className="text-base font-medium text-[var(--ink-primary)]">
              {isBn ? `অধ্যায় ${chapter.number}-এর অগ্রগতি` : `Chapter ${chapter.number} progress`}
            </div>
            <p className="prose-reading text-sm text-[var(--ink-secondary)]">
              {isBn
                ? 'তোমার ব্রাউজারেই কুইজ স্কোরসহ সব পড়া স্বয়ংক্রিয়ভাবে জমা থাকছে।'
                : 'Saved automatically in your browser alongside your quiz score.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleComplete(chapter.id)}
            className="btn-transition inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-medium"
            style={
              isCompleted
                ? {
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }
                : {
                    backgroundColor: 'var(--ink-primary)',
                    color: 'var(--bg-card)',
                  }
            }
          >
            <Check className="h-4 w-4" strokeWidth={1.85} />
            <span>
              {isCompleted
                ? isBn
                  ? 'পড়া শেষ'
                  : 'Completed'
                : isBn
                ? 'শেষ হয়েছে চিহ্ন দাও'
                : 'Mark complete'}
            </span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {prevChapter ? (
            <button
              type="button"
              onClick={() => onSelectChapter(prevChapter.id)}
              className="card-interactive btn-transition flex items-center gap-3 rounded-[12px] p-4 text-left surface-card hover:bg-[var(--bg-raised)]"
            >
              <ArrowLeft
                className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                strokeWidth={1.6}
              />
              <div className="min-w-0">
                <div className="font-code text-xs tabular-nums text-[var(--ink-muted)]">
                  {isBn ? 'আগের অধ্যায় · ' : 'Previous · Ch. '}
                  {String(prevChapter.number).padStart(2, '0')}
                </div>
                <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                  {prevChapter.shortTitle}
                </div>
              </div>
            </button>
          ) : (
            <div />
          )}

          {nextChapter && (
            <button
              type="button"
              onClick={() => onSelectChapter(nextChapter.id)}
              className="card-interactive btn-transition flex items-center justify-between gap-3 rounded-[12px] p-4 text-right surface-card hover:bg-[var(--bg-raised)]"
            >
              <div className="min-w-0 flex-1">
                <div className="font-code text-xs tabular-nums text-[var(--ink-muted)]">
                  {isBn ? 'পরের অধ্যায় · ' : 'Next · Ch. '}
                  {String(nextChapter.number).padStart(2, '0')}
                </div>
                <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                  {nextChapter.shortTitle}
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                strokeWidth={1.6}
              />
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
