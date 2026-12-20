import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Dna,
  ExternalLink,
  FlaskConical,
  HelpCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
} from 'lucide-react';
import { getEvolutionProof, getGlossary, getStage0Lessons } from '../content/loader';
import { useLanguage } from '../context/LanguageContext';
import { CollapsibleDropdown } from './CollapsibleDropdown';
import { SimulationSelect, SimulationSegmentedMenu } from './labs/SimulationTemplate';
import { YouTubeEmbed } from './YouTubeEmbed';
import { AntibioticResistanceLab } from './labs/evolution/AntibioticResistanceLab';
import { DnaTypoTreeLab } from './labs/evolution/DnaTypoTreeLab';
import { LteeSimulationLab } from './labs/evolution/LteeSimulationLab';
import { Neanderthal3DLab } from './labs/evolution/Neanderthal3DLab';
import { PrimateTreeLab } from './labs/evolution/PrimateTreeLab';

export type ProofSectionTab = 'stage0' | 'experiments' | 'evidence' | 'myths' | 'glossary';

interface EvolutionProofViewProps {
  initialTab?: ProofSectionTab;
  onGoHome: () => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenRoadmap: () => void;
}

function Stage0MiniDiagram({ visualType, mutated }: { visualType: string; mutated: boolean }) {
  if (visualType === 'cells') {
    return (
      <svg viewBox="0 0 220 90" className="w-full max-w-[220px]" aria-hidden="true">
        <rect x="8" y="14" width="60" height="62" rx="10" fill="var(--bg-raised)" stroke="var(--accent)" strokeWidth="1.5" />
        <circle cx="38" cy="45" r="14" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="84" y="49" fontSize="14" fill="var(--ink-muted)">x37T</text>
        <g transform="translate(128,16)">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={c * 24}
                y={r * 19}
                width="20"
                height="15"
                rx="4"
                fill="var(--accent-soft)"
                stroke="var(--accent)"
                strokeWidth="1"
              />
            ))
          )}
        </g>
      </svg>
    );
  }
  if (visualType === 'dna') {
    const letters = ['A', 'T', 'G', 'C', 'A', 'A', 'T', 'G'];
    return (
      <div className="flex flex-wrap gap-1.5 font-code text-xs">
        {letters.map((ch, i) => (
          <span
            key={i}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] font-medium text-[var(--accent-ink)]"
          >
            {ch}
          </span>
        ))}
      </div>
    );
  }
  if (visualType === 'mutation') {
    const base = ['A', 'T', 'G', 'G', 'C', 'T', 'A', 'G'];
    return (
      <div className="space-y-1.5 font-code text-xs">
        <div className="flex gap-1">
          {base.map((ch, i) => (
            <span
              key={i}
              className="inline-flex h-6 w-6 items-center justify-center rounded bg-[var(--bg-raised)] text-[var(--ink-secondary)]"
            >
              {ch}
            </span>
          ))}
        </div>
        <div className="flex gap-1">
          {base.map((ch, i) => {
            const val = mutated && i === 4 ? 'A' : ch;
            const changed = mutated && i === 4;
            return (
              <span
                key={i}
                className="inline-flex h-6 w-6 items-center justify-center rounded font-medium"
                style={
                  changed
                    ? { backgroundColor: 'var(--semantic-warn)', color: '#1b1d1a' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
                }
              >
                {val}
              </span>
            );
          })}
        </div>
      </div>
    );
  }
  if (visualType === 'branching') {
    return (
      <svg viewBox="0 0 220 90" className="w-full max-w-[220px]" aria-hidden="true">
        <path d="M20 45 L90 45 L165 20 M90 45 L165 70" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="20" cy="45" r="6" fill="var(--accent)" />
        <circle cx="90" cy="45" r="5" fill="var(--accent-ink)" />
        <circle cx="165" cy="20" r="6" fill="var(--semantic-pos)" />
        <circle cx="165" cy="70" r="6" fill="var(--semantic-warn)" />
        <text x="176" y="24" fontSize="10" fill="var(--ink-primary)">Lineage A</text>
        <text x="176" y="74" fontSize="10" fill="var(--ink-primary)">Lineage B</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 90" className="w-full max-w-[220px]" aria-hidden="true">
      <rect x="8" y="10" width="204" height="70" rx="10" fill="var(--accent-soft)" />
      <circle cx="52" cy="45" r="10" fill="var(--semantic-pos)" />
      <circle cx="105" cy="45" r="10" fill="var(--semantic-pos)" />
      <circle cx="160" cy="45" r="10" fill="var(--semantic-warn)" stroke="var(--semantic-neg)" strokeWidth="2" />
    </svg>
  );
}

export function EvolutionProofView({
  initialTab = 'stage0',
  onGoHome,
  onSelectChapter,
  onOpenRoadmap,
}: EvolutionProofViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [tab, setTab] = useState<ProofSectionTab>(initialTab);
  const [activeLabFocus, setActiveLabFocus] = useState<
    'all' | 'primate' | 'neanderthal' | 'ltee' | 'antibiotic' | 'typo'
  >('all');
  const [activeStep, setActiveStep] = useState(0);
  const [typoSimulated, setTypoSimulated] = useState(true);
  const [glossaryQuery, setGlossaryQuery] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const stage0Lessons = getStage0Lessons(lang);
  const { evidencePillars, myths } = getEvolutionProof(lang);
  const glossary = getGlossary(lang);

  const currentLesson = stage0Lessons[activeStep] ?? stage0Lessons[0];
  const filteredGlossary = glossary.filter((item) => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.term.toLowerCase().includes(q) ||
      item.plainMeaning.toLowerCase().includes(q) ||
      item.analogy.toLowerCase().includes(q)
    );
  });

  const tabs: Array<{ id: ProofSectionTab; labelEn: string; labelBn: string }> = [
    { id: 'stage0', labelEn: 'Stage 0 · Biology in 5 Min', labelBn: 'ধাপ ০ · ৫ মিনিটে মূল ধারণা' },
    { id: 'experiments', labelEn: 'Live Proof Labs', labelBn: 'হাতেকলমে পরীক্ষা' },
    { id: 'evidence', labelEn: '6 Pillars of Proof', labelBn: 'বিবর্তনের ৬ অকাট্য প্রমাণ' },
    { id: 'myths', labelEn: '10 Myths Debunked', labelBn: '১০টি ভুল ধারণার জবাব' },
    { id: 'glossary', labelEn: 'Zero-Jargon Glossary', labelBn: 'সহজ শব্দকোষ' },
  ];

  return (
    <div className="mx-auto w-full max-w-[1160px] px-2.5 py-3.5 sm:px-6 sm:py-8 space-y-5 sm:space-y-6 chapter-enter">
      {/* Header */}
      <header className="surface-card rounded-[16px] p-3.5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isBn ? 'হোমপেজ (প্রাকৃতিক নির্বাচন)' : 'Home (Natural Selection)'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenRoadmap}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
          >
            <span>{isBn ? 'CS -> বায়োইনফরমেটিক্স রোডম্যাপ' : 'CS -> Bioinformatics Roadmap'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-[11px] font-code text-[var(--accent-ink)]">
            <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[var(--accent)]" />
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {isBn
                ? 'পূর্বজ্ঞান ছাড়াই সবার জন্য বিবর্তন ও প্রমাণভিত্তিক বিজ্ঞান'
                : 'Zero-Biology Background Required · Evidence-First Guide'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn
              ? 'কেন বিবর্তন সত্য, এবং এটি ছাড়া আধুনিক চিকিৎসা ও প্রাণবিজ্ঞান অচল'
              : 'Why Evolution Is True, and Why Modern Life Science Depends on It'}
          </h1>
          <p className="prose-reading max-w-[70ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
            {isBn
              ? 'জীববিজ্ঞানের কোনো কঠিন পরিভাষা ছাড়াই ৫ মিনিটে মূল যুক্তি বুঝে নিন, লাইভ পরীক্ষায় ফলাফল দেখুন, আর গবেষণাপত্রের তথ্যসূত্র-সহ ১০টি প্রচলিত ভুল ধারণার উত্তর জানুন।'
              : 'Start from everyday analogies in five minutes, run live bacterial and DNA ancestry experiments yourself, and inspect peer-reviewed answers to the ten most common myths.'}
          </p>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="pt-2 border-t border-[var(--hairline)]">
          <SimulationSegmentedMenu<ProofSectionTab>
            ariaLabel={isBn ? 'বিবর্তন প্রমাণ বিভাগসমূহ' : 'Evolution proof sections'}
            value={tab}
            onChange={setTab}
            fullWidthMobile
            options={tabs.map((item) => ({
              value: item.id,
              label: isBn ? item.labelBn : item.labelEn,
            }))}
          />
        </div>
      </header>

      {/* ============================================================
          TAB 1: STAGE 0 · BIOLOGY IN 5 MINUTES
         ============================================================ */}
      {tab === 'stage0' && currentLesson && (
        <section className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-5">
            {stage0Lessons.map((lesson, idx) => {
              const active = idx === activeStep;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className="btn-transition rounded-[12px] p-3 text-left border"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--ink-primary)',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  <div className="font-code text-[10px] text-[var(--accent-ink)]">
                    {isBn ? `ধাপ ${lesson.step}` : `Step ${lesson.step}`}
                  </div>
                  <div className="mt-1 line-clamp-2 text-xs font-medium">{lesson.title}</div>
                </button>
              );
            })}
          </div>

          <div className="surface-card rounded-[16px] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
              <span className="rounded-full bg-[var(--bg-raised)] px-3 py-1 font-code text-[11px] text-[var(--accent-ink)]">
                {currentLesson.analogyLabel}
              </span>
              <span className="font-code text-xs text-[var(--ink-muted)]">
                {activeStep + 1} / {stage0Lessons.length}
              </span>
            </div>

            <div className="grid gap-6 md:grid-cols-3 md:items-center">
              <div className="md:col-span-2 space-y-3">
                <h2 className="font-display text-xl sm:text-2xl text-[var(--ink-primary)]">
                  {currentLesson.title}
                </h2>
                <p className="prose-reading text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {currentLesson.summary}
                </p>
                <div className="rounded-[10px] bg-[var(--bg-raised)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <strong className="text-[var(--ink-primary)]">
                    {isBn ? 'দৈনন্দিন উদাহরণ: ' : 'Everyday Picture: '}
                  </strong>
                  {currentLesson.everydayExample}
                </div>
                <div className="flex items-start gap-2 text-xs font-medium text-[var(--accent-ink)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{currentLesson.takeaway}</span>
                </div>
              </div>

              <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-card)] p-4 flex flex-col items-center justify-center gap-3">
                <Stage0MiniDiagram visualType={currentLesson.visualType} mutated={typoSimulated} />
                {currentLesson.visualType === 'mutation' && (
                  <button
                    type="button"
                    onClick={() => setTypoSimulated((v) => !v)}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] font-medium text-[var(--accent-ink)]"
                  >
                    <Shuffle className="h-3 w-3" />
                    {typoSimulated
                      ? isBn
                        ? 'আসল কপি দেখো'
                        : 'Show Original Copy'
                      : isBn
                        ? 'বানান ভুল (Typo) দেখাও'
                        : 'Trigger Copy Typo'}
                  </button>
                )}
                {currentLesson.visualType === 'selection' && (
                  <button
                    type="button"
                    onClick={onGoHome}
                    className="btn-transition rounded-[8px] px-3 py-1.5 text-[11px] font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    {isBn ? 'হোমপেজ ল্যাব চালাও' : 'Run Home Selection Lab'}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--hairline)]">
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                className="btn-transition rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] disabled:opacity-40"
              >
                {isBn ? 'আগের ধাপ' : 'Previous Step'}
              </button>

              {activeStep < stage0Lessons.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => Math.min(stage0Lessons.length - 1, s + 1))}
                  className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-4 py-1.5 text-xs font-medium"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <span>{isBn ? 'পরের ধাপ' : 'Next Step'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTab('experiments')}
                  className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-4 py-1.5 text-xs font-medium"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <span>{isBn ? 'লাইভ পরীক্ষাগুলোতে যাও' : 'Try Live Proof Experiments'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          TAB 2: LIVE PROOF EXPERIMENTS
         ============================================================ */}
      {tab === 'experiments' && (
        <section className="space-y-5">
          {/* Unified Selective Dropdown Lab Switcher */}
          <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-[14px] p-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-code text-[11px] text-[var(--ink-muted)]">
                {isBn ? 'ফোকাস ল্যাব:' : 'Focus lab:'}
              </span>
              <SimulationSelect<'all' | 'primate' | 'neanderthal' | 'ltee' | 'antibiotic' | 'typo'>
                ariaLabel={isBn ? 'ল্যাব নির্বাচন করুন' : 'Select interactive proof lab'}
                value={activeLabFocus}
                onChange={setActiveLabFocus}
                prefixIcon={<FlaskConical className="h-3.5 w-3.5" />}
                options={[
                  {
                    value: 'all',
                    label: isBn ? 'সব ৫টি লাইভ ল্যাব একসাথে' : 'All 5 Live Proof Labs',
                    badge: '5',
                    description: isBn ? 'প্রাইমেট, ৩ডি নিয়ান্ডারথাল, LTEE, অ্যান্টিবায়োটিক ও ডিএনএ' : 'Primate tree, 3D Neanderthal, LTEE, antibiotic & DNA typos',
                  },
                  {
                    value: 'primate',
                    label: isBn ? 'প্রাইমেট বৃক্ষ ও ক্রোমোজোম ২ (40 Ma)' : 'Primate Tree & Chr 2 (40 Ma)',
                    badge: '40 Ma',
                  },
                  {
                    value: 'neanderthal',
                    label: isBn ? '৩ডি নিয়ান্ডারথাল বনাম হোমো স্যাপিয়েন্স' : '3D Neanderthal vs Sapiens',
                    badge: 'CT Scans',
                  },
                  {
                    value: 'ltee',
                    label: isBn ? 'লেনস্কি LTEE পরীক্ষা (৭৫,০০০+ প্রজন্ম)' : 'LTEE Evolution (75,000+ Gen)',
                    badge: '80k gen',
                  },
                  {
                    value: 'antibiotic',
                    label: isBn ? 'অ্যান্টিবায়োটিক সুপারবাগ ল্যাব' : 'Antibiotic Resistance Dish',
                    badge: '12 days',
                  },
                  {
                    value: 'typo',
                    label: isBn ? 'অভিন্ন ডিএনএ বানান ভুল বৃক্ষ' : 'Shared DNA Copy-Typo Tree',
                    badge: 'Genomics',
                  },
                ]}
              />
            </div>
            <span className="font-code text-[11px] text-[var(--ink-muted)] tabular-nums">
              {activeLabFocus === 'all'
                ? isBn
                  ? '৫টির মধ্যে ৫টি দেখাচ্ছে'
                  : 'Showing 5 of 5 labs'
                : isBn
                  ? '৫টির মধ্যে ১টি ফোকাসড'
                  : 'Focused on 1 of 5 labs'}
            </span>
          </div>

          {(activeLabFocus === 'all' || activeLabFocus === 'primate') && (
            <div className="surface-card-lifted rounded-[16px] p-5 sm:p-6">
              <PrimateTreeLab />
            </div>
          )}
          {(activeLabFocus === 'all' || activeLabFocus === 'neanderthal') && (
            <div className="surface-card-lifted rounded-[16px] p-3.5 sm:p-6">
              <Neanderthal3DLab />
            </div>
          )}
          {(activeLabFocus === 'all' || activeLabFocus === 'ltee') && (
            <div className="space-y-4">
              <div className="surface-card-lifted rounded-[16px] p-5 sm:p-6">
                <LteeSimulationLab />
              </div>

              <div className="surface-card rounded-[16px] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-code text-[var(--accent-ink)]">
                      {isBn
                        ? 'ভিডিও ও উইকিপিডিয়া আর্কাইভ · ৫৯৮ সেকেন্ড (৯:৫৮) থেকে'
                        : 'Documentary Companion · Veritasium (starts at 9:58)'}
                    </div>
                    <h3 className="font-display text-base sm:text-lg text-[var(--ink-primary)]">
                      {isBn
                        ? 'দ্য লংগেস্ট-রানিং ইভোলিউশন এক্সপেরিমেন্ট'
                        : 'The Longest-Running Evolution Experiment'}
                    </h3>
                  </div>
                  <a
                    href="https://en.wikipedia.org/wiki/E._coli_long-term_evolution_experiment"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]"
                  >
                    <span>{isBn ? 'উইকিপিডিয়া LTEE নিবন্ধ' : 'Wikipedia LTEE Article'}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <YouTubeEmbed
                  videoId="w4sLAQvEH-M"
                  startSeconds={598}
                  title="The Longest-Running Evolution Experiment by Veritasium"
                />
              </div>
            </div>
          )}
          {(activeLabFocus === 'all' || activeLabFocus === 'antibiotic') && (
            <div className="surface-card-lifted rounded-[16px] p-5 sm:p-6">
              <AntibioticResistanceLab />
            </div>
          )}
          {(activeLabFocus === 'all' || activeLabFocus === 'typo') && (
            <div className="surface-card-lifted rounded-[16px] p-5 sm:p-6">
              <DnaTypoTreeLab />
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTab('evidence')}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <span>{isBn ? '৬টি অকাট্য প্রমাণ দেখো' : 'Read the 6 Pillars of Proof'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* ============================================================
          TAB 3: 6 PILLARS OF HARD EVIDENCE
         ============================================================ */}
      {tab === 'evidence' && (
        <section className="grid gap-4 md:grid-cols-2">
          {evidencePillars.map((pillar, idx) => (
            <article
              key={pillar.id}
              className="surface-card rounded-[16px] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="font-code text-[11px] text-[var(--accent-ink)]">
                  {isBn ? `প্রমাণ ${idx + 1}` : `Evidence Pillar ${idx + 1}`}
                </div>
                <h2 className="font-display text-lg text-[var(--ink-primary)]">{pillar.title}</h2>
                <p className="rounded-[8px] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium leading-relaxed text-[var(--accent-ink)]">
                  {pillar.headlineFact}
                </p>
                <p className="prose-reading text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {pillar.explanation}
                </p>
                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  <strong className="text-[var(--ink-primary)]">
                    {isBn ? 'কেন জরুরি: ' : 'Why it matters: '}
                  </strong>
                  {pillar.whyItMatters}
                </p>
                {pillar.id === 'real-time-evolution' && (
                  <button
                    type="button"
                    onClick={() => setTab('experiments')}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    <span>
                      {isBn
                        ? '৭৫,০০০ প্রজন্মের LTEE সিমুলেশন চালাও'
                        : 'Run 75,000-Gen LTEE Simulation'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--hairline)]">
                <CollapsibleDropdown
                  compact
                  label="References"
                  countLabel={String(pillar.citations.length)}
                >
                  <div className="space-y-1.5">
                    {pillar.citations.map((cit) => (
                      <div key={cit.num} className="text-[11px] leading-snug text-[var(--ink-secondary)]">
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
            </article>
          ))}
        </section>
      )}

      {/* ============================================================
          TAB 4: TOP 10 MYTHS DEBUNKED
         ============================================================ */}
      {tab === 'myths' && (
        <section className="space-y-4">
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border p-4"
            style={{
              backgroundColor: 'var(--accent-amber-soft)',
              borderColor: 'rgba(217, 119, 6, 0.35)',
            }}
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-amber)]" strokeWidth={1.8} />
              <div className="space-y-0.5">
                <div className="font-display text-sm sm:text-base font-medium text-[var(--ink-primary)]">
                  {isBn ? 'বিবর্তন মিথ বাস্টার (১০টি প্রচলিত ভুল ধারণা)' : 'Evolution Myth Busters (10 Common Misconceptions)'}
                </div>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {isBn
                    ? 'প্রতিটি প্রচলিত মিথের বিপরীতে সরাসরি বৈজ্ঞানিক প্রমাণ ও পরীক্ষা নিচে দেওয়া হলো।'
                    : 'Each misconception is paired directly with peer-reviewed evidence and interactive simulations.'}
                </p>
              </div>
            </div>
          </div>

          {myths.map((item, idx) => (
            <article
              key={item.id}
              className="surface-card rounded-[16px] border border-[var(--accent-amber)]/35 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--semantic-neg)]/30 bg-[var(--semantic-neg)]/10 px-2 py-0.5 font-code text-[10.5px] font-medium text-[var(--semantic-neg)]">
                    <HelpCircle className="h-3 w-3" />
                    {isBn ? `ভুল ধারণা #${idx + 1}` : `Common Myth #${idx + 1}`}
                  </span>
                  <h2 className="font-display text-lg text-[var(--ink-primary)]">
                    &ldquo;{item.myth}&rdquo;
                  </h2>
                </div>
              </div>

              <div className="rounded-[10px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3 text-xs font-medium leading-relaxed text-[var(--accent-ink)]">
                <strong className="mr-1">
                  {isBn ? 'বৈজ্ঞানিক বাস্তবতা:' : 'Reality:'}
                </strong>
                {item.shortAnswer}
              </div>

              <p className="prose-reading text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
                {item.evidenceStory}
              </p>

              {item.photo && (
                <figure className="rounded-[12px] border border-[var(--hairline)] overflow-hidden bg-[var(--bg-raised)]">
                  <img
                    src={item.photo.src}
                    alt={item.photo.alt}
                    loading="lazy"
                    className="w-full max-h-[300px] object-cover"
                  />
                  <figcaption className="p-3 space-y-1 border-t border-[var(--hairline)]">
                    <p className="prose-reading text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {item.photo.caption}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      {item.photo.credit}
                    </p>
                  </figcaption>
                </figure>
              )}

              {item.realLifeExamples && item.realLifeExamples.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="font-display text-sm font-medium text-[var(--ink-primary)]">
                    {isBn ? 'দৈনন্দিন জীবনে বিবর্তনের ৪টি বাস্তব উদাহরণ' : 'Four Real-Life Examples'}
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {item.realLifeExamples.map((ex) => (
                      <div
                        key={ex.title}
                        className="surface-tonal rounded-[10px] border border-[var(--hairline)] p-3 space-y-1.5"
                      >
                        <div className="font-code text-[10.5px] font-medium text-[var(--accent-ink)]">
                          {ex.domain}
                        </div>
                        <div className="font-display text-sm font-medium text-[var(--ink-primary)]">
                          {ex.title}
                        </div>
                        <p className="prose-reading text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {ex.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {item.id === 'monkeys-still-here' && (
                <div>
                  <button
                    type="button"
                    onClick={() => setTab('experiments')}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    <span>
                      {isBn
                        ? 'প্রাইমেট বিবর্তন বৃক্ষ সিমুলেশন চালাও'
                        : 'Run Interactive Primate Family Tree Simulation'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {item.id === 'never-observed' && (
                <div>
                  <button
                    type="button"
                    onClick={() => setTab('experiments')}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    <span>
                      {isBn
                        ? '৭৫,০০০ প্রজন্মের LTEE পরীক্ষা চালাও'
                        : 'Run 75,000-Generation LTEE Lab'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {item.id === 'does-not-affect-daily-life' && (
                <div>
                  <button
                    type="button"
                    onClick={() => setTab('experiments')}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    <span>
                      {isBn
                        ? 'অ্যান্টিবায়োটিক প্রতিরোধ সিমুলেশন চালাও'
                        : 'Run Antibiotic Resistance Simulation'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-[var(--hairline)]">
                <CollapsibleDropdown
                  compact
                  label="References"
                  countLabel={String(item.citations.length)}
                >
                  <div className="space-y-1.5">
                    {item.citations.map((cit) => (
                      <div key={cit.num} className="text-[11px] text-[var(--ink-secondary)]">
                        <span className="font-code font-medium text-[var(--accent-ink)] mr-1.5">
                          [{cit.num}]
                        </span>
                        <a
                          href={cit.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--accent-ink)] underline"
                        >
                          {cit.text}
                        </a>
                      </div>
                    ))}
                  </div>
                </CollapsibleDropdown>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* ============================================================
          TAB 5: ZERO-JARGON BILINGUAL GLOSSARY
         ============================================================ */}
      {tab === 'glossary' && (
        <section className="space-y-4">
          <div className="surface-card rounded-[14px] p-4 flex items-center gap-2.5">
            <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder={
                isBn
                  ? 'যেকোনো শব্দ খুঁজুন (যেমন: DNA, জেনেটিক ড্রিফট, HMM)...'
                  : 'Search any biology or bioinformatics term (e.g. DNA, Drift, HMM)...'
              }
              className="w-full bg-transparent text-sm text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGlossary.map((entry) => (
              <div key={entry.id} className="surface-card rounded-[14px] p-4 space-y-2">
                <div className="flex items-center gap-1.5 font-display text-base text-[var(--ink-primary)]">
                  <Dna className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{entry.term}</span>
                </div>
                <p className="prose-reading text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {entry.plainMeaning}
                </p>
                <div className="rounded-[8px] bg-[var(--bg-raised)] px-2.5 py-1.5 text-[11px] text-[var(--ink-muted)]">
                  <strong className="text-[var(--accent-ink)]">
                    {isBn ? 'সহজ উপমা: ' : 'Analogy: '}
                  </strong>
                  {entry.analogy}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Graduation Strip */}
      <footer className="surface-card rounded-[14px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
          <FlaskConical className="h-4 w-4 text-[var(--accent)]" />
          <span>
            {isBn
              ? 'মূল ধারণা পরিষ্কার হলে গভীর বিবর্তন ও বায়োইনফরমেটিক্স অধ্যায় শুরু করতে পারেন।'
              : 'Ready to explore deeper chapters? Open Natural Selection Ch. 01 or the full CS-to-Bioinformatics Roadmap.'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectChapter('evo-ch1')}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-xs font-medium"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{isBn ? 'অধ্যায় ১ খোলো' : 'Open Ch. 01'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
