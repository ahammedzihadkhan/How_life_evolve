import { ArrowRight, Check, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { ChapterData, TrackMeta } from '../types/textbook';
import { formatLevelLabel } from '../utils/textbook';

interface CourseVisualMapProps {
  tracks: TrackMeta[];
  chapters: ChapterData[];
  activeChapterId: string;
  completedChapters: string[];
  onSelectChapter: (chapterId: string) => void;
  onClose: () => void;
}

export function CourseVisualMap({
  tracks,
  chapters,
  activeChapterId,
  completedChapters,
  onSelectChapter,
  onClose,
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

      <div className="space-y-6">{tracks.map(renderTrackGraph)}</div>
    </div>
  );
}
