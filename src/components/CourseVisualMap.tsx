import { ArrowRight, Check, Cpu, Database, FlaskConical, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData, TrackId, TrackMeta } from '../types/textbook';
import { formatLevelLabel } from '../utils/textbook';

interface CourseVisualMapProps {
  tracks: TrackMeta[];
  chapters: ChapterData[];
  activeChapterId: string;
  completedChapters: string[];
  onSelectChapter: (chapterId: string) => void;
  onClose: () => void;
  onOpenProof?: () => void;
  onOpenWorkbench?: () => void;
}

const CS_LENS_BY_TRACK: Record<TrackId, { en: string; bn: string }> = {
  molbio: {
    en: 'CS Lens: 4-letter digital encoding, ECC proofreading, boolean operons',
    bn: 'CS উপমা: ৪-অক্ষরের ডিজিটাল কোড, প্রুফরিডিং ও বুলিয়ান সুইচ',
  },
  evolution: {
    en: 'CS Lens: Markov chains, Wright-Fisher sampling, backward coalescent DAGs',
    bn: 'CS উপমা: মার্কভ চেইন, রাইট-ফিশার স্যাম্পলিং ও ব্যাকওয়ার্ড ট্রি',
  },
  cellbio: {
    en: 'CS Lens: ATP power budgets, hardware noise vs. Drift-Barrier optimization',
    bn: 'CS উপমা: হার্ডওয়্যার শক্তি বাজেট ও ড্রিফট-ব্যারিয়ার অপ্টিমাইজেশন',
  },
  bioinformatics: {
    en: 'CS Lens: Dynamic programming, k-mer hashing, De Bruijn graphs, Viterbi HMMs',
    bn: 'CS উপমা: ডাইনামিক প্রোগ্রামিং, k-mer হ্যাশিং, গ্রাফ ও HMM',
  },
  bioinformetrics: {
    en: 'CS Lens: Search IR (BM25/TF-IDF), co-author networks, power laws, burst state machines',
    bn: 'CS উপমা: সার্চ র‍্যাংকিং, লেখক নেটওয়ার্ক, পাওয়ার-ল ও বার্স্ট ডিটেকশন',
  },
};

export function CourseVisualMap({
  tracks,
  chapters,
  activeChapterId,
  completedChapters,
  onSelectChapter,
  onClose,
  onOpenProof,
  onOpenWorkbench,
}: CourseVisualMapProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const renderTrackGraph = (track: TrackMeta) => {
    const list = chapters.filter((c) => c.trackId === track.id);
    const tiers: Array<{
      key: ChapterData['level'];
      titleEn: string;
      titleBn: string;
    }> = [
      { key: 'beginner', titleEn: 'Foundations', titleBn: 'শুরুর ধাপ' },
      { key: 'intermediate', titleEn: 'Intermediate', titleBn: 'মাঝারি ধাপ' },
      { key: 'advanced', titleEn: 'Advanced', titleBn: 'গভীর ধাপ' },
    ];

    const svgWidth = Math.max(760, list.length * 86);
    const doneInTrack = list.filter((c) => completedChapters.includes(c.id)).length;

    return (
      <section
        key={track.id}
        className="surface-card rounded-[16px] p-6 space-y-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 hairline-b">
          <div className="space-y-1">
            <h2 className="font-display text-2xl text-[var(--ink-primary)]">
              {track.title}
            </h2>
            <p className="prose-reading max-w-[68ch] text-sm text-[var(--ink-secondary)]">
              {track.description}
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent-soft)] px-2.5 py-1 font-code text-[11px] text-[var(--accent-ink)]">
              <Cpu className="h-3 w-3 shrink-0" />
              <span>{isBn ? CS_LENS_BY_TRACK[track.id].bn : CS_LENS_BY_TRACK[track.id].en}</span>
            </div>
          </div>
          <span className="font-code text-xs tabular-nums text-[var(--ink-muted)]">
            {doneInTrack}/{list.length} {isBn ? 'সম্পন্ন' : 'complete'}
          </span>
        </div>

        {/* Open Tonal SVG Node Chain */}
        <div className="overflow-x-auto rounded-[12px] surface-tonal px-4 py-4">
          <svg
            viewBox={`0 0 ${svgWidth} 96`}
            className="h-24 w-full min-w-[620px]"
            role="img"
            aria-label={`${track.englishTitle} chapter dependency chain`}
          >
            {list.map((ch, idx) => {
              const stepW = svgWidth / list.length;
              const cx = stepW * idx + stepW / 2;
              const cy = 36;
              const nextCx =
                idx < list.length - 1 ? stepW * (idx + 1) + stepW / 2 : null;
              const done = completedChapters.includes(ch.id);
              const active = ch.id === activeChapterId;

              return (
                <g key={ch.id}>
                  {nextCx !== null && (
                    <line
                      x1={cx + 16}
                      y1={cy}
                      x2={nextCx - 16}
                      y2={cy}
                      stroke={done ? 'var(--accent)' : 'var(--hairline-strong)'}
                      strokeWidth={1.6}
                    />
                  )}
                  <g
                    onClick={() => {
                      onSelectChapter(ch.id);
                      onClose();
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={active ? 17 : 15}
                      fill={
                        done || active ? 'var(--accent)' : 'var(--bg-card)'
                      }
                      stroke={
                        active
                          ? 'var(--ink-primary)'
                          : done
                          ? 'var(--accent)'
                          : 'var(--hairline-strong)'
                      }
                      strokeWidth={active ? 2.2 : 1.4}
                    />
                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fill={done || active ? 'var(--on-accent)' : 'var(--ink-primary)'}
                      className="font-code text-xs"
                      fontWeight={500}
                    >
                      {ch.number}
                    </text>
                    <text
                      x={cx}
                      y={74}
                      textAnchor="middle"
                      fill="var(--ink-secondary)"
                      className="text-xs"
                    >
                      {ch.shortTitle.slice(0, 14)}
                      {ch.shortTitle.length > 14 ? '…' : ''}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Tiered Chapter Launchers */}
        <div className="grid gap-5 md:grid-cols-3">
          {tiers.map((tier) => {
            const tierChapters = list.filter((c) => c.level === tier.key);
            if (tierChapters.length === 0) return null;
            return (
              <div key={tier.key} className="space-y-2.5">
                <div className="text-xs font-medium text-[var(--ink-muted)]">
                  {isBn ? tier.titleBn : tier.titleEn}
                </div>
                <div className="space-y-2">
                  {tierChapters.map((ch) => {
                    const done = completedChapters.includes(ch.id);
                    const active = ch.id === activeChapterId;
                    const lvl = formatLevelLabel(ch.level);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          onSelectChapter(ch.id);
                          onClose();
                        }}
                        className="card-interactive btn-transition w-full rounded-[10px] p-3.5 text-left hairline-all hover:bg-[var(--bg-raised)]"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--bg-raised)',
                                borderColor: 'var(--accent)',
                              }
                            : { backgroundColor: 'var(--bg-page)' }
                        }
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-code text-xs tabular-nums text-[var(--ink-muted)]">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: lvl.dotColor }}
                            />
                            {isBn ? 'অধ্যায় ' : 'Ch. '}
                            {String(ch.number).padStart(2, '0')}
                          </span>
                          {done && (
                            <Check
                              className="h-3.5 w-3.5"
                              strokeWidth={1.8}
                              style={{ color: 'var(--semantic-pos)' }}
                            />
                          )}
                        </div>
                        <div className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
                          {ch.shortTitle}
                        </div>
                        <div className="mt-1 flex items-center gap-1 font-code text-xs text-[var(--ink-muted)]">
                          <span className="truncate">{ch.visualPipeline.input}</span>
                          <ArrowRight className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                          <span className="truncate">{ch.visualPipeline.output}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="page-wrap py-8 sm:py-10 space-y-8 chapter-enter">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 hairline-b">
        <div className="space-y-1">
          <h1 className="font-display text-[32px] leading-[1.15] text-[var(--ink-primary)] sm:text-[38px]">
            {isBn ? 'পুরো কোর্সের রোডম্যাপ' : 'Course roadmap'}
          </h1>
          <p className="prose-reading text-sm text-[var(--ink-secondary)]">
            {isBn
              ? `${tracks.length}টি খণ্ডের ${chapters.length}টি ইন্টার‍্যাক্টিভ অধ্যায়ের যেকোনোটিতে সরাসরি ঢুকে পড়ো।`
              : `Jump into any chapter across all ${tracks.length} volumes (${chapters.length} interactive chapters total).`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium surface-card text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{isBn ? 'রোডম্যাপ বন্ধ করো' : 'Close roadmap'}</span>
        </button>
      </div>

      {/* CS-to-Deep-Evolution-to-Bioinformetrics Master Pipeline Strip */}
      <section
        aria-label={isBn ? 'CS থেকে বায়োইনফরমেট্রিক্স রোডম্যাপ ধাপ' : 'CS to Bioinformetrics Pipeline'}
        className="grid gap-3 md:grid-cols-5"
      >
        {[
          {
            stage: 'Stage 0-1',
            icon: ShieldCheck,
            titleEn: 'Evolution Proof Hub',
            titleBn: 'বিবর্তন প্রমাণ হাব',
            subEn: 'Zero bio needed -> 10 myths',
            subBn: 'পূর্বজ্ঞান ছাড়াই ১০টি মিথ খণ্ডন',
            action: onOpenProof,
          },
          {
            stage: 'Stage 2',
            icon: FlaskConical,
            titleEn: 'Deep Evolution (V1-V3)',
            titleBn: 'গভীর বিবর্তন (V1-V3)',
            subEn: 'DNA typos, drift, ATP hardware',
            subBn: 'ডিএনএ, ড্রিফট ও কোষের বাজেট',
            action: () => onSelectChapter('evo-ch1'),
          },
          {
            stage: 'Stage 3',
            icon: Cpu,
            titleEn: 'Bioinfo Algorithms (V4)',
            titleBn: 'বায়োইনফো অ্যালগরিদম (V4)',
            subEn: 'DP, BLAST, De Bruijn, HMMs',
            subBn: 'DP, ব্লাস্ট, গ্রাফ ও HMM',
            action: () => onSelectChapter('bioinfo-ch1'),
          },
          {
            stage: 'Stage 4',
            icon: Database,
            titleEn: 'Bioinformetrics (V5)',
            titleBn: 'বায়োইনফরমেট্রিক্স (V5)',
            subEn: 'BM25, Bradford, h-index, bursts',
            subBn: 'BM25, ব্র্যাডফোর্ড ও বার্স্ট',
            action: () => onSelectChapter('met-ch1'),
          },
          {
            stage: 'Stage 5',
            icon: Database,
            titleEn: 'Live Research Workbench',
            titleBn: 'লাইভ রিসার্চ ওয়ার্কবেঞ্চ',
            subEn: 'Real OpenAlex citation analytics',
            subBn: 'OpenAlex লাইভ পেপার বিশ্লেষণ',
            action: onOpenWorkbench,
          },
        ].map((step) => {
          const Icon = step.icon;
          return (
            <button
              key={step.stage}
              type="button"
              disabled={!step.action}
              onClick={() => step.action?.()}
              className="surface-card btn-transition rounded-[12px] p-3.5 text-left hover:border-[var(--accent)] disabled:opacity-75"
            >
              <div className="flex items-center justify-between text-[10px] font-code text-[var(--accent-ink)]">
                <span>{step.stage}</span>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1.5 text-xs font-medium text-[var(--ink-primary)]">
                {isBn ? step.titleBn : step.titleEn}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                {isBn ? step.subBn : step.subEn}
              </div>
            </button>
          );
        })}
      </section>

      <div className="space-y-6">{tracks.map(renderTrackGraph)}</div>
    </div>
  );
}
