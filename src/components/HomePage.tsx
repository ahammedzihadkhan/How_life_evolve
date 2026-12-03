import { ArrowRight, Compass, PlaySquare } from 'lucide-react';
import type { ChapterData, TrackId, TrackMeta } from '../types/textbook';
import { WrightFisherLab } from './labs/evolution/WrightFisherLab';

interface HomePageProps {
  tracks: TrackMeta[];
  chapters: ChapterData[];
  activeChapter: ChapterData;
  completedChapters: string[];
  onSelectChapter: (chapterId: string) => void;
  onSelectTrack: (trackId: TrackId) => void;
  onOpenRoadmap: () => void;
}

interface TopicCardSpec {
  id: string;
  title: string;
  meta: string;
  description: string;
  image: string;
  imageAlt: string;
  primaryTrack: TrackId;
  primaryLabel: string;
  secondaryChapter?: { id: string; label: string };
}

const TOPIC_SHOWCASE: TopicCardSpec[] = [
  {
    id: 'biology',
    title: 'Understanding Biology',
    meta: 'Molecular & cell basics · 10 chapters',
    description:
      'Start with zero biology background: see how cells store digital traits in DNA, fix copying mistakes, flip bacterial logic gates, and budget cellular ATP energy.',
    image: '/thumb-biology.jpg',
    imageAlt:
      'Macro crystal glass double helix beside a green cellular specimen slide on dark stone',
    primaryTrack: 'molbio',
    primaryLabel: 'Open Biology Basics',
    secondaryChapter: { id: 'cellbio-ch1', label: 'Open Cell Energy' },
  },
  {
    id: 'evolution',
    title: 'Understanding Evolution',
    meta: 'Natural selection, drift & trees · 5 chapters',
    description:
      'Watch camouflage shift survival odds instantaneously, test how pure luck shapes tiny populations, and trace shared ancestors backward through time.',
    image: '/thumb-evolution.jpg',
    imageAlt:
      'Veined green botanical leaf carrying camouflaged green beetle, tan beetle, and optical lens',
    primaryTrack: 'evolution',
    primaryLabel: 'Open Evolution Guides',
  },
  {
    id: 'bioinformetrics',
    title: 'Bioinformetrics',
    meta: 'Measuring scientific research · 8 chapters',
    description:
      'Separate from cells—analyze scientific discovery itself: citation networks, h-index math, co-author clusters, and research trend bursts.',
    image: '/thumb-bioinformetrics.jpg',
    imageAlt:
      'Optical glass prism and precision calipers resting on an archival citation network chart',
    primaryTrack: 'bioinformetrics',
    primaryLabel: 'Open Research Metrics',
  },
  {
    id: 'bioinformatics',
    title: 'Bioinformatics Algorithms',
    meta: 'DNA sequence software · 10 chapters',
    description:
      'Apply graph and dynamic-programming algorithms directly to life: sequence alignment matrices, BLAST hashing, genome assembly, and protein folding.',
    image: '/thumb-algorithms.jpg',
    imageAlt:
      'Brushed dark metal matrix grid refracting emerald and amber prism light beams',
    primaryTrack: 'bioinformatics',
    primaryLabel: 'Open DNA Algorithms',
  },
];

export function HomePage({
  tracks,
  chapters,
  activeChapter,
  completedChapters,
  onSelectChapter,
  onSelectTrack,
  onOpenRoadmap,
}: HomePageProps) {
  return (
    <div className="page-wrap py-6 sm:py-8 lg:py-10 space-y-16 chapter-enter">
      {/* ============================================================
          FULL-WIDTH NATURAL SELECTION COVER — Narrative Header + Full Interactive Lab
         ============================================================ */}
      <section
        aria-label="Natural Selection Cover"
        className="relative isolate overflow-hidden rounded-[20px] p-5 sm:p-8 lg:p-9 space-y-7"
        style={{
          backgroundColor: 'var(--inv-bg)',
          color: 'var(--inv-ink)',
          border: '1px solid var(--inv-hairline)',
        }}
      >
        <picture>
          <img
            src="/thumb-evolution.jpg"
            alt=""
            aria-hidden="true"
            className="hero-plate-settle pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-22 select-none"
          />
        </picture>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(24, 29, 23, 0.90) 0%, rgba(24, 29, 23, 0.96) 100%)',
          }}
        />

        {/* Top Full-Span Cover Intro Row */}
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <h1 className="font-display text-[36px] leading-[1.03] tracking-[-0.035em] text-[#f8f5ef] sm:text-[46px] lg:text-[50px]">
              <span className="block overflow-hidden">
                <span className="hero-line-reveal">Natural Selection,</span>
              </span>
              <span className="block overflow-hidden">
                <span className="hero-line-reveal-delay">Filtered by the Environment.</span>
              </span>
            </h1>

            <p className="prose-reading max-w-[68ch] text-[15px] leading-relaxed text-[#cfd6ce] sm:text-[16px]">
              Evolution has no blueprint—different habitats favor different survivors. Switch
              between <strong className="font-medium text-[#f8f5ef]">Green Leaf</strong>,{' '}
              <strong className="font-medium text-[#f8f5ef]">Dry Sand</strong>,{' '}
              <strong className="font-medium text-[#f8f5ef]">Volcanic Rock</strong>, and{' '}
              <strong className="font-medium text-[#f8f5ef]">Autumn Canopy</strong> below to watch
              who blends in and who gets spotted.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 lg:items-end shrink-0">
            <div className="font-code text-xs tabular-nums text-[#a6cfb5]">
              {tracks.length} volumes · {chapters.length} live simulations ·{' '}
              {completedChapters.length}/{chapters.length} done
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelectChapter('evo-ch1')}
                className="btn-transition inline-flex h-11 items-center gap-2 rounded-[10px] px-5 text-[13px] font-medium"
                style={{
                  backgroundColor: 'var(--inv-accent)',
                  color: 'var(--inv-on-accent)',
                }}
              >
                <PlaySquare className="h-4 w-4" strokeWidth={1.75} />
                <span>Open Ch. 01 + Video</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectChapter(activeChapter.id)}
                className="btn-transition inline-flex h-11 items-center gap-1.5 rounded-[10px] px-4 text-[13px] font-medium text-[#efe9e0] hover:bg-white/10"
                style={{ border: '1px solid rgba(239, 233, 224, 0.24)' }}
              >
                <span>Resume {activeChapter.shortTitle}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                onClick={onOpenRoadmap}
                className="btn-transition inline-flex h-11 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium text-[#cfd6ce] hover:text-[#f8f5ef]"
              >
                <Compass className="h-4 w-4" strokeWidth={1.6} />
                <span>Syllabus</span>
              </button>
            </div>
          </div>
        </div>

        {/* Full-Width Playable 4-Environment Natural Selection Simulator */}
        <div
          id="natural-selection-live"
          className="relative z-10 w-full rounded-[16px] bg-[var(--bg-card)] p-4 sm:p-6 text-[var(--ink-primary)]"
          style={{ border: '1px solid var(--hairline-strong)' }}
        >
          <WrightFisherLab />
        </div>
      </section>

      {/* ============================================================
          TOPIC OVERVIEW — Pure Macro Thumbnails + Concise Descriptions
         ============================================================ */}
      <section aria-label="Study areas" className="space-y-6 pb-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 hairline-b">
          <div className="space-y-1">
            <h2 className="font-display text-[28px] leading-[1.15] text-[var(--ink-primary)] sm:text-[34px]">
              Study areas
            </h2>
            <p className="prose-reading max-w-[60ch] text-[15px] text-[var(--ink-secondary)]">
              Pick a topic card below to start reading with live visual experiments, Python code,
              and self-checks—no prior biology needed.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenRoadmap}
            className="btn-transition inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-ink)] hover:underline"
          >
            <span>Browse all {chapters.length} chapters</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {TOPIC_SHOWCASE.map((topic) => (
            <article
              key={topic.id}
              className="group card-interactive surface-card flex flex-col overflow-hidden rounded-[16px]"
            >
              <button
                type="button"
                onClick={() => onSelectTrack(topic.primaryTrack)}
                aria-label={`Open ${topic.title}`}
                className="relative aspect-[16/9] w-full overflow-hidden bg-[#181d17] text-left"
              >
                <img
                  src={topic.image}
                  alt={topic.imageAlt}
                  className="m-zoom-img h-full w-full object-cover"
                />
              </button>

              <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[var(--ink-muted)]">
                    {topic.meta}
                  </div>
                  <h3 className="font-display text-2xl text-[var(--ink-primary)]">
                    {topic.title}
                  </h3>
                  <p className="prose-reading max-w-[52ch] text-[15px] text-[var(--ink-secondary)]">
                    {topic.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-4 hairline-t">
                  <button
                    type="button"
                    onClick={() => onSelectTrack(topic.primaryTrack)}
                    className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }}
                  >
                    <span>{topic.primaryLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>

                  {topic.secondaryChapter && (
                    <button
                      type="button"
                      onClick={() => onSelectChapter(topic.secondaryChapter!.id)}
                      className="btn-transition surface-raised inline-flex h-10 items-center rounded-[8px] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-deep)]"
                    >
                      {topic.secondaryChapter.label}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
