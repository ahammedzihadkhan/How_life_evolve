import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { useInViewport } from '../../hooks/useInViewport';
import {
  GALAPAGOS_CONTEXT_PATHS,
  GALAPAGOS_GRID,
  GALAPAGOS_ISLAND_PATHS,
  GALAPAGOS_VIEWBOX,
  SOUTH_AMERICA_INSET,
} from './galapagosMapData';

function AnimatedDiagramCard({
  badge,
  title,
  caption,
  isPlaying,
  onTogglePlay,
  onReset,
  controlsExtra,
  cardRef,
  isPausedByViewport = false,
  children,
}: {
  badge: string;
  title: string;
  caption: string;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset?: () => void;
  controlsExtra?: ReactNode;
  cardRef?: RefObject<HTMLElement | null>;
  isPausedByViewport?: boolean;
  children: ReactNode;
}) {
  return (
    <figure
      ref={cardRef}
      data-animated-explainer="true"
      data-viewport-paused={isPausedByViewport ? 'true' : undefined}
      style={{ overflowAnchor: 'none' }}
      className="my-6 min-w-0 max-w-full overflow-hidden rounded-[16px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-raised)] px-4 py-2.5">
        <div className="min-w-0 space-y-0.5">
          <div className="font-ui flex items-center gap-2 text-[11px] font-medium text-[var(--accent-ink)]">
            <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[var(--accent)]" />
            <span>{badge}</span>
          </div>
          <div className="font-display text-sm sm:text-base font-medium text-[var(--ink-primary)]">
            {title}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {controlsExtra}
          <button
            type="button"
            onClick={onTogglePlay}
            className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--on-accent)',
            }}
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.8} />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={1.8} />
            )}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset animation"
              className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          )}
        </div>
      </div>

      <div className="p-3 sm:p-4">{children}</div>

      <figcaption className="border-t border-[var(--hairline)] bg-[var(--bg-raised)] px-4 py-2 text-xs text-[var(--ink-secondary)]">
        {caption}
      </figcaption>
    </figure>
  );
}

/* =========================================================================
   1. Section 1.1: Animated SARS-CoV-2 Zoonotic Tree & Variant Selective Sweep
   ========================================================================= */
function logisticWave(t: number, start: number, rate: number) {
  if (t < start) return 0;
  return 1 / (1 + Math.exp(-rate * (t - (start + 4.5))));
}

interface SarsMilestone {
  id: number;
  month: number;
  dateLabel: string;
  shortLabel: string;
  title: string;
  explain: string;
}

const SARS_MILESTONES: SarsMilestone[] = [
  {
    id: 1,
    month: 1,
    dateLabel: 'Late 2019',
    shortLabel: '1. Origin',
    title: '1. First human infection',
    explain:
      'Every branch on the right traces back to this single starting point on the left: the first SARS-CoV-2 spillover into humans in late 2019.',
  },
  {
    id: 2,
    month: 9,
    dateLabel: 'Mid 2020',
    shortLabel: '2. Early',
    title: '2. Early strains diversify',
    explain:
      'As the virus copied inside millions of people, random spelling mistakes (mutations) created many grey sister branches that spread at similar speeds.',
  },
  {
    id: 3,
    month: 14.5,
    dateLabel: 'Early 2021',
    shortLabel: '3. Alpha',
    title: '3. Alpha outcompetes early strains',
    explain:
      'One branch (Alpha) gained spike mutations that spread faster. Because each carrier infected more people, natural selection made Alpha replace older strains.',
  },
  {
    id: 4,
    month: 20.5,
    dateLabel: 'Mid-Late 2021',
    shortLabel: '4. Delta',
    title: '4. Delta outcompetes Alpha',
    explain:
      'On a different upper branch, Delta evolved an even higher transmission advantage. In the wave chart below, Delta surges upward and crowds Alpha out.',
  },
  {
    id: 5,
    month: 28,
    dateLabel: 'Early 2022',
    shortLabel: '5. Omicron',
    title: '5. Omicron sweeps from an early 2020 branch',
    explain:
      'Notice the long amber stem: Omicron did not mutate from Delta. It split from an early 2020 ancestor, gained dozens of mutations, spread roughly 4x faster, and replaced Delta.',
  },
];

function getActiveSarsMilestone(month: number): SarsMilestone {
  if (month < 4) return SARS_MILESTONES[0];
  if (month < 12) return SARS_MILESTONES[1];
  if (month < 17.5) return SARS_MILESTONES[2];
  if (month < 24) return SARS_MILESTONES[3];
  return SARS_MILESTONES[4];
}

export function AnimatedSarsEvolutionDiagram() {
  const { ref: cardRef, isInView } = useInViewport<HTMLElement>();
  const [month, setMonth] = useState(28);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || !isInView) return;
    const id = window.setInterval(() => {
      setMonth((m) => (m >= 28 ? 0.5 : Number((m + 0.35).toFixed(2))));
    }, 110);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  const alphaCum = logisticWave(month, 9, 0.72);
  const deltaCum = logisticWave(month, 15, 0.85);
  const omicronCum = logisticWave(month, 21, 1.05);

  const omicronShare = omicronCum;
  const deltaShare = Math.max(0, (1 - omicronShare) * deltaCum);
  const alphaShare = Math.max(0, (1 - omicronShare - deltaShare) * alphaCum);
  const earlyShare = Math.max(0, 1 - alphaShare - deltaShare - omicronShare);

  const activeMilestone = getActiveSarsMilestone(month);

  const startX = 28;
  const endX = 615;
  const clipX = startX + (Math.min(28, Math.max(0, month)) / 28) * (endX - startX);

  const jumpToMilestone = (targetMonth: number) => {
    setPlaying(false);
    setMonth(targetMonth);
  };

  return (
    <AnimatedDiagramCard
      cardRef={cardRef}
      isPausedByViewport={!isInView}
      badge="Animated Explainer · Section 1.1 (Figure 1.3)"
      title="SARS-CoV-2 Family Tree and Natural Selection Waves"
      caption="Time flows from left to right (2020 to 2022). Click steps 1 through 5 or drag the slider to watch new variants branch on the tree and replace older waves below."
      isPlaying={playing}
      onTogglePlay={() => {
        if (!playing && month >= 28) setMonth(0.5);
        setPlaying((p) => !p);
      }}
      onReset={() => {
        setPlaying(false);
        setMonth(1);
      }}
    >
      <div className="space-y-3">
        {/* Compact Milestone Selector + Dedicated Status Line (zero wrap jitter) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Evolutionary milestones">
            {SARS_MILESTONES.map((step) => {
              const isSelected = activeMilestone.id === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => jumpToMilestone(step.month)}
                  className="btn-transition rounded-[7px] border px-2.5 py-1 text-xs font-medium"
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: 'var(--on-accent)',
                          borderColor: 'var(--accent)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          color: 'var(--ink-secondary)',
                          borderColor: 'var(--hairline)',
                        }
                  }
                >
                  {step.shortLabel}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-math tabular-nums text-[var(--ink-muted)]">
            <span className="font-medium text-[var(--ink-secondary)]">
              {activeMilestone.dateLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Month {String(Math.round(month)).padStart(2, '0')} / 28
            </span>
          </div>
        </div>

        {/* Synchronized Tree + Frequency Wave SVG */}
        <div className="w-full overflow-hidden">
          <svg
            viewBox="0 0 640 275"
            className="h-auto w-full rounded-[10px] surface-tonal"
            role="img"
            aria-label="Synchronized SARS-CoV-2 phylogenetic tree and variant frequency waves"
          >
            <defs>
              <clipPath id="sars-fig13-time-clip">
                <rect x={0} y={0} width={Math.max(40, clipX)} height={275} />
              </clipPath>
            </defs>

            <text x={10} y={16} fontSize={12} fontWeight={600} fill="var(--ink-muted)">
              Family Tree (mutations branch left to right)
            </text>
            <text x={10} y={184} fontSize={12} fontWeight={600} fill="var(--ink-muted)">
              Share of Infections
            </text>

            {/* Shared Time Grid Lines */}
            <line x1={28} y1={24} x2={28} y2={248} stroke="var(--hairline)" strokeDasharray="3 3" />
            <line x1={250} y1={24} x2={250} y2={248} stroke="var(--hairline)" strokeDasharray="3 3" />
            <line x1={470} y1={24} x2={470} y2={248} stroke="var(--hairline)" strokeDasharray="3 3" />
            <line x1={615} y1={24} x2={615} y2={248} stroke="var(--hairline)" strokeDasharray="3 3" />

            <g clipPath="url(#sars-fig13-time-clip)">
              {/* Root (1) to Main Trunk */}
              <path
                d="M 28 74 H 48 V 46 H 260 M 48 74 V 114 H 105"
                fill="none"
                stroke="#64748b"
                strokeWidth={2.6}
                strokeLinecap="round"
              />

              {/* Early Strains (2) grey sub-branches */}
              <g stroke="#64748b" strokeWidth={1.4} opacity={0.75} fill="none">
                <path d="M 48 46 H 390" />
                <path d="M 70 46 V 34 H 310" />
                <path d="M 95 46 V 56 H 345" />
                <path d="M 105 114 H 360" />
                <path d="M 125 114 V 100 H 335" />
                <path d="M 140 114 V 128 H 310" />
              </g>
              <g fill="#64748b" opacity={0.9}>
                <circle cx={28} cy={74} r={4.5} />
                <circle cx={115} cy={34} r={2.5} />
                <circle cx={170} cy={34} r={2.5} />
                <circle cx={250} cy={34} r={2.5} />
                <circle cx={150} cy={46} r={2.5} />
                <circle cx={220} cy={46} r={2.5} />
                <circle cx={330} cy={46} r={2.5} />
                <circle cx={185} cy={56} r={2.5} />
                <circle cx={280} cy={56} r={2.5} />
                <circle cx={190} cy={100} r={2.5} />
                <circle cx={275} cy={100} r={2.5} />
                <circle cx={205} cy={128} r={2.5} />
                <circle cx={285} cy={128} r={2.5} />
              </g>

              {/* Alpha Clade (3) */}
              <g>
                <path
                  d="M 240 114 H 265 V 106 H 410 M 265 114 V 122 H 418 M 295 114 H 425"
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
                <rect x={258} y={101} width={172} height={25} rx={6} fill="#6366f1" opacity={0.16} />
                <g fill="#6366f1">
                  <circle cx={315} cy={106} r={3} />
                  <circle cx={355} cy={106} r={3} />
                  <circle cx={410} cy={106} r={3} />
                  <circle cx={340} cy={114} r={3} />
                  <circle cx={388} cy={114} r={3} />
                  <circle cx={425} cy={114} r={3} />
                  <circle cx={368} cy={122} r={3} />
                  <circle cx={418} cy={122} r={3} />
                </g>
                <text x={434} y={118} fontSize={12} fontWeight={600} fill="#6366f1">
                  Alpha
                </text>
              </g>

              {/* Delta Clade (4) */}
              <g>
                <path
                  d="M 200 56 H 325 V 70 H 505 M 325 70 V 84 H 515 M 365 70 V 58 H 495 M 385 84 V 93 H 508"
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
                <rect x={318} y={53} width={205} height={44} rx={8} fill="#0284c7" opacity={0.16} />
                <g fill="#0284c7">
                  <circle cx={385} cy={58} r={3} />
                  <circle cx={445} cy={58} r={3} />
                  <circle cx={495} cy={58} r={3} />
                  <circle cx={370} cy={70} r={3} />
                  <circle cx={425} cy={70} r={3} />
                  <circle cx={475} cy={70} r={3} />
                  <circle cx={505} cy={70} r={3} />
                  <circle cx={410} cy={84} r={3} />
                  <circle cx={465} cy={84} r={3} />
                  <circle cx={515} cy={84} r={3} />
                  <circle cx={450} cy={93} r={3} />
                  <circle cx={508} cy={93} r={3} />
                </g>
                <text x={528} y={78} fontSize={12} fontWeight={600} fill="#0284c7">
                  Delta
                </text>
              </g>

              {/* Omicron Clade (5) - Long stem from early 2020 sister ancestor */}
              <g>
                <path
                  d="M 88 114 V 147 H 455 V 133 H 592 M 455 147 H 602 M 455 147 V 161 H 596 M 495 147 V 140 H 585 M 510 161 V 169 H 590"
                  fill="none"
                  stroke="#d97706"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                />
                <rect x={448} y={128} width={158} height={45} rx={8} fill="#d97706" opacity={0.18} />
                <g fill="#d97706">
                  <circle cx={490} cy={133} r={3} />
                  <circle cx={545} cy={133} r={3} />
                  <circle cx={592} cy={133} r={3} />
                  <circle cx={525} cy={140} r={3} />
                  <circle cx={585} cy={140} r={3} />
                  <circle cx={485} cy={147} r={3} />
                  <circle cx={535} cy={147} r={3} />
                  <circle cx={572} cy={147} r={3} />
                  <circle cx={602} cy={147} r={3} />
                  <circle cx={505} cy={161} r={3} />
                  <circle cx={555} cy={161} r={3} />
                  <circle cx={596} cy={161} r={3} />
                  <circle cx={545} cy={169} r={3} />
                  <circle cx={590} cy={169} r={3} />
                </g>
                <text x={436} y={161} textAnchor="end" fontSize={12} fontWeight={600} fill="#b45309">
                  Omicron (early 2020 sister branch)
                </text>
              </g>

              {/* Frequency Stacked Area Waves (Baseline y=248) */}
              <path
                d="M 28 248 L 65 212 L 140 196 L 220 196 L 300 210 L 370 240 L 430 248 Z"
                fill="#64748b"
                opacity={0.3}
              />
              <path
                d="M 190 248 C 230 248, 250 200, 285 200 C 320 200, 340 244, 385 248 Z"
                fill="#6366f1"
                opacity={0.72}
              />
              <path
                d="M 305 248 C 345 246, 360 194, 415 194 C 470 194, 500 194, 535 248 Z"
                fill="#0284c7"
                opacity={0.72}
              />
              <path
                d="M 480 248 C 508 246, 520 194, 550 194 H 615 V 248 Z"
                fill="#d97706"
                opacity={0.82}
              />
            </g>

            {/* Vertical Playhead Line */}
            <line x1={clipX} y1={22} x2={clipX} y2={250} stroke="var(--accent)" strokeWidth={2} />

            {/* Clickable Milestone Number Circles */}
            {[
              { id: 1, month: 1, x: 28, y: 74, stroke: 'var(--ink-primary)' },
              { id: 2, month: 9, x: 155, y: 34, stroke: '#64748b' },
              { id: 3, month: 14.5, x: 300, y: 110, stroke: '#6366f1' },
              { id: 4, month: 20.5, x: 425, y: 70, stroke: '#0284c7' },
              { id: 5, month: 28, x: 540, y: 147, stroke: '#d97706' },
            ].map((node) => {
              const reached = month >= node.month - 1.5;
              const isCurrent = activeMilestone.id === node.id;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => jumpToMilestone(node.month)}
                  className="cursor-pointer"
                  opacity={reached ? 1 : 0.35}
                >
                  <circle
                    r={isCurrent ? 11.5 : 10}
                    fill="var(--bg-card)"
                    stroke={node.stroke}
                    strokeWidth={isCurrent ? 2.4 : 1.6}
                  />
                  <text
                    y={4}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={700}
                    fill="var(--ink-primary)"
                  >
                    {node.id}
                  </text>
                </g>
              );
            })}

            {/* Bottom Shared Axis */}
            <line x1={28} y1={248} x2={615} y2={248} stroke="var(--hairline-strong)" strokeWidth={1.5} />
            <text x={28} y={266} fontSize={12} fill="var(--ink-muted)">
              2020
            </text>
            <text x={250} y={266} textAnchor="middle" fontSize={12} fill="var(--ink-muted)">
              2021
            </text>
            <text x={615} y={266} textAnchor="end" fontSize={12} fill="var(--ink-muted)">
              2022
            </text>
          </svg>
        </div>

        {/* Live Share Readout */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-math tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#64748b]" />
            Early {Math.round(earlyShare * 100)}%
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#6366f1]" />
            Alpha {Math.round(alphaShare * 100)}%
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0284c7]" />
            Delta {Math.round(deltaShare * 100)}%
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d97706]" />
            Omicron {Math.round(omicronShare * 100)}%
          </span>
        </div>

        {/* Timeline Scrubber */}
        <input
          type="range"
          min={0}
          max={28}
          step={0.5}
          value={month}
          aria-label="Pandemic timeline month"
          onChange={(e) => {
            setPlaying(false);
            setMonth(Number(e.target.value));
          }}
          className="w-full"
        />

        {/* Easy Active Step Takeaway */}
        <div className="rounded-[10px] border border-[var(--hairline)] surface-tonal p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="min-w-0 truncate font-semibold text-[var(--ink-primary)]">
              {activeMilestone.title}
            </span>
            <span className="hidden sm:inline shrink-0 font-code text-[11px] text-[var(--ink-muted)]">
              Click 1–5 or scrub
            </span>
          </div>
          <p className="prose-reading min-h-[3.5rem] text-xs leading-relaxed text-[var(--ink-secondary)]">
            {activeMilestone.explain}
          </p>
        </div>
      </div>
    </AnimatedDiagramCard>
  );
}

/* =========================================================================
   2. Section 1.2: Animated Proximate vs. Ultimate Warbler Song Diagram
   ========================================================================= */
function formatAudioClock(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function AnimatedProximateUltimateDiagram() {
  const { ref: cardRef, isInView } = useInViewport<HTMLElement>();
  const [lens, setLens] = useState<'proximate' | 'ultimate'>('proximate');
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState(0);
  const [activeBird, setActiveBird] = useState<'marsh' | 'grasshopper' | null>(null);
  const [audioTimes, setAudioTimes] = useState<
    Record<'marsh' | 'grasshopper', { current: number; duration: number }>
  >({
    marsh: { current: 0, duration: 0 },
    grasshopper: { current: 0, duration: 0 },
  });

  const marshAudioRef = useRef<HTMLAudioElement | null>(null);
  const grassAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!playing || !isInView) return;
    const id = window.setInterval(() => {
      setPhase((p) => (p + 0.22) % (Math.PI * 20));
    }, 60);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  useEffect(() => {
    const mEl = marshAudioRef.current;
    const gEl = grassAudioRef.current;
    return () => {
      mEl?.pause();
      gEl?.pause();
    };
  }, []);

  const toggleBirdAudio = (bird: 'marsh' | 'grasshopper') => {
    const target = bird === 'marsh' ? marshAudioRef.current : grassAudioRef.current;
    const other = bird === 'marsh' ? grassAudioRef.current : marshAudioRef.current;
    if (!target) return;

    if (other && !other.paused) {
      other.pause();
    }

    if (activeBird === bird && !target.paused) {
      target.pause();
      setActiveBird(null);
      return;
    }

    target.currentTime = target.ended ? 0 : target.currentTime;
    setActiveBird(bird);
    setPlaying(true);
    void target.play().catch(() => {
      setActiveBird(null);
    });
  };

  const seekBirdAudio = (bird: 'marsh' | 'grasshopper', timeSec: number) => {
    const target = bird === 'marsh' ? marshAudioRef.current : grassAudioRef.current;
    if (!target) return;
    target.currentTime = timeSec;
    setAudioTimes((prev) => ({
      ...prev,
      [bird]: { ...prev[bird], current: timeSec },
    }));
  };

  const makeWave = (complex: boolean) => {
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const x = 18 + t * 244;
      const env = Math.sin(t * Math.PI);
      const yOffset = complex
        ? Math.sin(t * 28 + phase) * 18 + Math.cos(t * 47 - phase * 1.3) * 11
        : Math.sin(t * 70 + phase * 1.8) * 9 * (0.4 + 0.6 * Math.abs(Math.sin(t * 8)));
      const y = 62 + yOffset * env;
      pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const birds: Array<{
    id: 'marsh' | 'grasshopper';
    name: string;
    nucleus: string;
    axisLabel: string;
    src: string;
    stroke: string;
    complex: boolean;
    credit: string;
    audioRef: typeof marshAudioRef;
  }> = [
    {
      id: 'marsh',
      name: 'Marsh Warbler (Acrocephalus palustris)',
      nucleus: 'Large brain nucleus',
      axisLabel: '0 - 8 kHz varied repertoire',
      src: './audio/marsh-warbler.mp3',
      stroke: 'var(--accent)',
      complex: true,
      credit: 'Field recording: Robert Petersen (XC562719, CC BY-SA 4.0)',
      audioRef: marshAudioRef,
    },
    {
      id: 'grasshopper',
      name: 'Grasshopper Warbler (Locustella naevia)',
      nucleus: 'Smaller brain nucleus',
      axisLabel: 'Rapid repeated insect-like pulse',
      src: './audio/grasshopper-warbler.mp3',
      stroke: '#d97706',
      complex: false,
      credit: 'Field recording: Tommy Andriollo (XC552143, CC BY-SA 4.0)',
      audioRef: grassAudioRef,
    },
  ];

  return (
    <AnimatedDiagramCard
      cardRef={cardRef}
      isPausedByViewport={!isInView}
      badge="Animated Explainer · Section 1.2 (Figure 1.4)"
      title="Why Does a Male Marsh Warbler Sing?"
      caption="Cell biology & neurobiology answer the immediate mechanistic question (proximate), while evolutionary biology answers the historical selective advantage (ultimate)."
      isPlaying={playing}
      onTogglePlay={() => setPlaying((p) => !p)}
      controlsExtra={
        <div className="inline-flex rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setLens('proximate')}
            className="rounded-[6px] px-2.5 py-1 font-medium"
            style={
              lens === 'proximate'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            Proximate
          </button>
          <button
            type="button"
            onClick={() => setLens('ultimate')}
            className="rounded-[6px] px-2.5 py-1 font-medium"
            style={
              lens === 'ultimate'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            Ultimate
          </button>
        </div>
      }
    >
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(230px,1fr))]">
        {birds.map((bird) => {
          const isSoundPlaying = activeBird === bird.id;
          const timeInfo = audioTimes[bird.id];
          const progressFrac =
            timeInfo.duration > 0 ? Math.min(1, timeInfo.current / timeInfo.duration) : 0;
          const playheadX = 18 + progressFrac * 244;

          return (
            <div
              key={bird.id}
              className="rounded-[12px] surface-tonal p-3 space-y-2.5 border"
              style={{
                borderColor: isSoundPlaying ? 'var(--accent)' : 'var(--hairline)',
              }}
            >
              <audio
                ref={bird.audioRef}
                preload="metadata"
                src={bird.src}
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  setAudioTimes((prev) => ({
                    ...prev,
                    [bird.id]: { ...prev[bird.id], duration: dur },
                  }));
                }}
                onTimeUpdate={(e) => {
                  const cur = e.currentTarget.currentTime;
                  const dur = e.currentTarget.duration;
                  setAudioTimes((prev) => ({
                    ...prev,
                    [bird.id]: { current: cur, duration: dur || prev[bird.id].duration },
                  }));
                }}
                onEnded={() => {
                  setActiveBird((cur) => (cur === bird.id ? null : cur));
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                <span className="font-medium text-[var(--ink-primary)]">{bird.name}</span>
                <span
                  className="font-math text-[10px]"
                  style={{
                    color: bird.complex ? 'var(--accent-ink)' : 'var(--ink-muted)',
                  }}
                >
                  {bird.nucleus}
                </span>
              </div>

              <svg
                viewBox="0 0 280 110"
                className="w-full h-24 rounded-[8px] bg-[var(--bg-card)] border border-[var(--hairline)]"
              >
                <line x1="18" y1="62" x2="262" y2="62" stroke="var(--hairline)" />
                <path
                  d={makeWave(bird.complex)}
                  fill="none"
                  stroke={bird.stroke}
                  strokeWidth={isSoundPlaying ? 2.4 : 1.9}
                />
                {isSoundPlaying && timeInfo.duration > 0 && (
                  <line
                    x1={playheadX}
                    y1="14"
                    x2={playheadX}
                    y2="98"
                    stroke="var(--ink-primary)"
                    strokeWidth="1.4"
                    strokeDasharray="3 2"
                  />
                )}
                <text x="18" y="18" fontSize="9" fill="var(--ink-muted)">
                  {bird.axisLabel}
                </text>
              </svg>

              {/* Real Field Recording Player Controls */}
              <div className="rounded-[9px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 py-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleBirdAudio(bird.id)}
                    aria-label={
                      isSoundPlaying ? `Pause ${bird.name} song` : `Play real ${bird.name} song`
                    }
                    className="btn-transition inline-flex h-7 shrink-0 items-center gap-1 rounded-[7px] px-2.5 text-[11px] font-medium"
                    style={
                      isSoundPlaying
                        ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                        : {
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-ink)',
                          }
                    }
                  >
                    {isSoundPlaying ? (
                      <Pause className="h-3 w-3" strokeWidth={2} />
                    ) : (
                      <Volume2 className="h-3 w-3" strokeWidth={2} />
                    )}
                    <span>{isSoundPlaying ? 'Pause' : 'Play Real Song'}</span>
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={timeInfo.duration > 0 ? timeInfo.duration : 100}
                    step={0.1}
                    value={timeInfo.current}
                    disabled={timeInfo.duration <= 0}
                    onChange={(e) => seekBirdAudio(bird.id, Number(e.target.value))}
                    aria-label={`${bird.name} audio position`}
                    className="min-w-0 flex-1"
                  />

                  <span className="shrink-0 font-code text-[10px] tabular-nums text-[var(--ink-muted)]">
                    {formatAudioClock(timeInfo.current)} / {formatAudioClock(timeInfo.duration)}
                  </span>
                </div>
                <div className="text-[10px] text-[var(--ink-muted)]">{bird.credit}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 min-h-[3rem] rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
        {lens === 'proximate' ? (
          <>
            <strong className="font-medium text-[var(--accent-ink)]">Proximate Cause (How it sings now): </strong>
            Spring daylight triggers testosterone secretion, activating the enlarged brain song nucleus and vibrating membranes inside the syrinx to modulate pitch across frequencies.
          </>
        ) : (
          <>
            <strong className="font-medium text-[var(--accent-ink)]">Ultimate Cause (Why evolution built it): </strong>
            In past generations, female marsh warblers preferentially mated with males singing complex songs, boosting those males’ reproductive output and spreading alleles for larger song nuclei.
          </>
        )}
      </div>
    </AnimatedDiagramCard>
  );
}

/* =========================================================================
   3. Section 1.4: Animated Lamarck vs. Darwin 3-Generation Simulator
   ========================================================================= */
function GiraffeFigure({
  cx,
  heightM,
  canopyY,
  bodyFill,
  spotFill,
  alive = true,
  stretchArrow = false,
  statusMark,
}: {
  cx: number;
  heightM: number;
  canopyY: number;
  bodyFill: string;
  spotFill: string;
  alive?: boolean;
  stretchArrow?: boolean;
  statusMark?: 'check' | 'cross';
}) {
  const shoulderY = 92;
  const headY = shoulderY - heightM * 24;
  const neckTopY = headY + 3.5;

  return (
    <g opacity={alive ? 1 : 0.28}>
      <line x1={cx - 8} y1={102} x2={cx - 9} y2={114} stroke={bodyFill} strokeWidth={2.4} strokeLinecap="round" />
      <line x1={cx - 2} y1={102} x2={cx - 2} y2={114} stroke={bodyFill} strokeWidth={2.2} strokeLinecap="round" />
      <line x1={cx + 5} y1={102} x2={cx + 6} y2={114} stroke={bodyFill} strokeWidth={2.4} strokeLinecap="round" />
      <ellipse cx={cx - 1} cy={97} rx={11} ry={6.5} fill={bodyFill} />
      <path
        d={`M ${cx + 2} ${shoulderY} L ${cx + 5} ${neckTopY} L ${cx + 10} ${neckTopY} L ${cx + 8} ${shoulderY + 2} Z`}
        fill={bodyFill}
      />
      <circle cx={cx + 5.8} cy={(shoulderY + neckTopY) * 0.52} r={1.6} fill={spotFill} opacity={0.7} />
      <circle cx={cx - 3} cy={96.5} r={2} fill={spotFill} opacity={0.65} />
      <ellipse cx={cx + 9.5} cy={headY + 2} rx={5.2} ry={3} fill={bodyFill} />
      <line x1={cx + 6.5} y1={headY - 1} x2={cx + 6} y2={headY - 4} stroke={spotFill} strokeWidth={1.3} strokeLinecap="round" />
      <line x1={cx + 9} y1={headY - 1} x2={cx + 9.5} y2={headY - 4} stroke={spotFill} strokeWidth={1.3} strokeLinecap="round" />

      <text
        x={cx}
        y={125}
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="600"
        fill={alive ? 'var(--ink-secondary)' : 'var(--semantic-neg)'}
      >
        {heightM.toFixed(1)}m
      </text>

      {stretchArrow && (
        <g stroke="#d97706" strokeWidth={1.4} fill="none">
          <line x1={cx + 17} y1={neckTopY + 12} x2={cx + 17} y2={Math.max(canopyY + 2, headY)} />
          <path d={`M ${cx + 14.5} ${Math.max(canopyY + 5, headY + 3)} L ${cx + 17} ${Math.max(canopyY + 1, headY - 1)} L ${cx + 19.5} ${Math.max(canopyY + 5, headY + 3)}`} />
        </g>
      )}

      {statusMark === 'check' && (
        <text x={cx + 15} y={headY + 4} fontSize="10" fontWeight="700" fill="var(--semantic-pos)">
          ✓
        </text>
      )}
      {statusMark === 'cross' && (
        <text x={cx + 15} y={headY + 4} fontSize="10" fontWeight="700" fill="var(--semantic-neg)">
          ✗
        </text>
      )}
    </g>
  );
}

export function AnimatedLamarckVsDarwinDiagram() {
  const { ref: cardRef, isInView } = useInViewport<HTMLElement>();
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [canopyHeight, setCanopyHeight] = useState(2.3);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || !isInView) return;
    const id = window.setInterval(() => {
      setStage((s) => (s >= 3 ? 1 : ((s + 1) as 1 | 2 | 3)));
    }, 2400);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  const lamarckTarget = Number(Math.max(2.0, canopyHeight + 0.1).toFixed(1));
  const lamarckHeights =
    stage === 1
      ? [2.0, 2.0, 2.0, 2.0]
      : [lamarckTarget, lamarckTarget, lamarckTarget, lamarckTarget];
  const lamarckMean = lamarckHeights.reduce((a, b) => a + b, 0) / lamarckHeights.length;
  const lamarckDelta = stage === 1 ? 0 : Number((lamarckTarget - 2.0).toFixed(1));

  const darwinGen1 = [1.6, 2.0, 2.4, 2.8];
  const darwinSurvivors = darwinGen1.filter((h) => h >= canopyHeight);
  const survivorMean =
    darwinSurvivors.length > 0
      ? darwinSurvivors.reduce((a, b) => a + b, 0) / darwinSurvivors.length
      : 2.8;
  const darwinGen2 = [-0.15, -0.05, 0.05, 0.15].map((offset) =>
    Number(Math.min(2.9, Math.max(1.5, survivorMean + offset)).toFixed(1))
  );

  const darwinIndividuals =
    stage === 3
      ? darwinGen2.map((h) => ({ h, alive: true }))
      : darwinGen1.map((h) => ({
          h,
          alive: stage === 1 ? true : h >= canopyHeight,
        }));
  const darwinMean =
    stage === 2
      ? survivorMean
      : darwinIndividuals.reduce((a, b) => a + b.h, 0) / darwinIndividuals.length;

  const canopyY = 92 - canopyHeight * 24;
  const slotX = [42, 102, 162, 222];

  return (
    <AnimatedDiagramCard
      cardRef={cardRef}
      isPausedByViewport={!isInView}
      badge="Animated Explainer · Section 1.4 (Figure 1.6)"
      title="Transformational (Lamarck) vs. Variational Evolution (Darwin)"
      caption="Lamarck proposed that all individuals transform during their own lifetimes and pass acquired traits to offspring (disproven). Darwin showed individuals do not change their inherited traits; instead, selective survival shifts population averages across generations."
      isPlaying={playing}
      onTogglePlay={() => setPlaying((p) => !p)}
      onReset={() => {
        setPlaying(false);
        setCanopyHeight(2.3);
        setStage(1);
      }}
      controlsExtra={
        <div className="inline-flex flex-wrap rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] p-0.5 font-math text-[11px] tabular-nums">
          {(
            [
              { id: 1, label: '1. Gen 1 Young' },
              { id: 2, label: '2. Gen 1 Adults' },
              { id: 3, label: '3. Gen 2 Offspring' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                setStage(s.id);
              }}
              className="rounded-[6px] px-2 py-1"
              style={
                stage === s.id
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { color: 'var(--ink-secondary)' }
              }
            >
              {s.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-medium text-[var(--ink-primary)] shrink-0">
            Acacia canopy height:
          </span>
          <input
            type="range"
            min={1.8}
            max={2.7}
            step={0.1}
            value={canopyHeight}
            aria-label="Acacia canopy threshold height in meters"
            onChange={(e) => {
              setPlaying(false);
              setCanopyHeight(Number(e.target.value));
            }}
            className="min-w-[130px] flex-1"
          />
          <span className="font-math tabular-nums text-[var(--accent-ink)] shrink-0">
            {canopyHeight.toFixed(1)} m leaves
          </span>
        </div>

        <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
          <div className="min-w-0 rounded-[12px] surface-tonal p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-medium text-[var(--ink-primary)]">
                (A) Lamarck: Transformational Model
              </div>
              <span className="shrink-0 rounded bg-[var(--bg-card)] px-1.5 py-0.5 font-code text-[10px] text-[var(--semantic-neg)] hairline-all">
                Disproven
              </span>
            </div>

            <svg
              viewBox="0 0 280 132"
              className="w-full h-auto rounded-[8px] bg-[var(--bg-card)] border border-[var(--hairline)]"
              role="img"
              aria-label="Lamarck hypothesis showing uniform individuals stretching necks during life and passing longer necks to offspring"
            >
              <rect x={12} y={8} width={256} height={Math.max(10, canopyY - 8)} rx={5} fill="#059669" opacity={0.12} />
              <line x1={12} y1={canopyY} x2={268} y2={canopyY} stroke="#059669" strokeWidth={1.3} strokeDasharray="4 3" />
              <text x={18} y={Math.max(18, canopyY - 4)} fontSize="9" fontWeight="600" fill="#059669">
                Acacia leaves ({canopyHeight.toFixed(1)}m)
              </text>
              <line x1={12} y1={114} x2={268} y2={114} stroke="var(--hairline-strong)" />

              {lamarckHeights.map((h, idx) => (
                <GiraffeFigure
                  key={idx}
                  cx={slotX[idx]}
                  heightM={h}
                  canopyY={canopyY}
                  bodyFill="#d97706"
                  spotFill="#78350f"
                  stretchArrow={stage === 2 && lamarckDelta > 0}
                />
              ))}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-math tabular-nums">
              <span className="text-[var(--ink-secondary)]">
                Mean: <strong className="text-[var(--ink-primary)]">{lamarckMean.toFixed(2)}m</strong>
              </span>
              <span className="text-[var(--semantic-warn)]">
                Lifetime change: +{lamarckDelta.toFixed(1)}m
              </span>
              <span className="text-[var(--ink-muted)]">Survive: 4/4</span>
            </div>

            <p className="min-h-[2.75rem] text-[11px] leading-snug text-[var(--ink-secondary)]">
              {stage === 1
                ? 'Gen 1 starts uniform. Lamarck assumed every organism has the same starting potential.'
                : stage === 2
                  ? 'All 4 individuals transform within one lifetime by stretching to reach high leaves.'
                  : 'Supposedly born with longer necks, though somatic stretching cannot alter germline DNA.'}
            </p>
          </div>

          <div className="min-w-0 rounded-[12px] surface-tonal p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-medium text-[var(--accent-ink)]">
                (B) Darwin: Variational Evolution
              </div>
              <span className="shrink-0 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-code text-[10px] text-[var(--accent-ink)]">
                Confirmed
              </span>
            </div>

            <svg
              viewBox="0 0 280 132"
              className="w-full h-auto rounded-[8px] bg-[var(--bg-card)] border border-[var(--hairline)]"
              role="img"
              aria-label="Darwin variational model showing pre-existing variation, survival of taller variants, and shifted offspring mean"
            >
              <rect x={12} y={8} width={256} height={Math.max(10, canopyY - 8)} rx={5} fill="#059669" opacity={0.12} />
              <line x1={12} y1={canopyY} x2={268} y2={canopyY} stroke="#059669" strokeWidth={1.3} strokeDasharray="4 3" />
              <text x={18} y={Math.max(18, canopyY - 4)} fontSize="9" fontWeight="600" fill="#059669">
                Acacia leaves ({canopyHeight.toFixed(1)}m)
              </text>
              <line x1={12} y1={114} x2={268} y2={114} stroke="var(--hairline-strong)" />

              {darwinIndividuals.map((ind, idx) => (
                <GiraffeFigure
                  key={idx}
                  cx={slotX[idx]}
                  heightM={ind.h}
                  canopyY={canopyY}
                  bodyFill={ind.alive ? '#0f766e' : '#94a3b8'}
                  spotFill={ind.alive ? '#134e4a' : '#475569'}
                  alive={ind.alive}
                  statusMark={stage === 2 ? (ind.alive ? 'check' : 'cross') : undefined}
                />
              ))}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-math tabular-nums">
              <span className="text-[var(--ink-secondary)]">
                Mean: <strong className="text-[var(--accent-ink)]">{darwinMean.toFixed(2)}m</strong>
              </span>
              <span className="text-[var(--accent-ink)]">Lifetime change: 0.0m</span>
              <span className="text-[var(--ink-muted)]">
                Reproduce: {stage === 2 ? `${darwinSurvivors.length}/4` : stage === 1 ? '4/4' : `${darwinSurvivors.length}→4`}
              </span>
            </div>

            <p className="min-h-[2.75rem] text-[11px] leading-snug text-[var(--ink-secondary)]">
              {stage === 1
                ? 'Gen 1 starts with heritable genetic variation from 1.6m to 2.8m before food runs scarce.'
                : stage === 2
                  ? `No individual stretches (0.0m lifetime change). Only ${darwinSurvivors.length} of 4 reach ${canopyHeight.toFixed(1)}m and breed.`
                  : `Gen 2 offspring inherit taller genes from survivors (population mean rises to ${darwinMean.toFixed(2)}m).`}
            </p>
          </div>
        </div>
      </div>
    </AnimatedDiagramCard>
  );
}

/* =========================================================================
   3B. Section 1.4: Interactive Galapagos Islands Allopatric Divergence Simulator
   ========================================================================= */
interface GalapagosIslandSpec {
  id: 'isabela' | 'san-cristobal' | 'floreana' | 'espanola';
  islandName: string;
  habitat: string;
  birdSpecies: string;
  birdPhoto: string;
  birdTrait: string;
  tortoiseShell: string;
  tortoisePhoto: string;
  x: number;
  y: number;
  r: number;
  paths: string[];
  labelX: number;
  labelY: number;
  labelAnchor?: 'start' | 'middle' | 'end';
  secondaryLabel?: { text: string; x: number; y: number };
  color: string;
  divergenceMax: number;
}

const GALAPAGOS_ISLANDS: GalapagosIslandSpec[] = [
  {
    id: 'isabela',
    islandName: 'Isabela & Santa Cruz',
    habitat: 'Central Highlands & Coastal Scrub',
    birdSpecies: 'Mimus parvulus (Galápagos mockingbird)',
    birdPhoto: './books/evolution-5th-edition/assets/ch01/photos/08_figure-1-7_p31_sub-03.webp',
    birdTrait: 'Medium generalist beak foraging across humid highland scrub and insects.',
    tortoiseShell: 'Domed shell (low ground vegetation)',
    tortoisePhoto: './books/evolution-5th-edition/assets/ch01/photos/09_figure-1-8_p32_sub-01.webp',
    x: GALAPAGOS_ISLAND_PATHS.santaCruz.cx,
    y: GALAPAGOS_ISLAND_PATHS.santaCruz.cy,
    r: 22,
    paths: [GALAPAGOS_ISLAND_PATHS.isabela.d, GALAPAGOS_ISLAND_PATHS.santaCruz.d],
    labelX: 78,
    labelY: 199,
    labelAnchor: 'middle',
    secondaryLabel: {
      text: 'Santa Cruz',
      x: GALAPAGOS_ISLAND_PATHS.santaCruz.cx,
      y: 174.5,
    },
    color: '#0f766e',
    divergenceMax: 18,
  },
  {
    id: 'san-cristobal',
    islandName: 'San Cristóbal',
    habitat: 'Eastern Rocky Dry Coast',
    birdSpecies: 'Mimus melanotis (San Cristóbal mockingbird)',
    birdPhoto: './books/evolution-5th-edition/assets/ch01/photos/08_figure-1-7_p31_sub-04.webp',
    birdTrait: 'Pronounced dark ear patch and slender bill for rocky-shore arthropods and seeds.',
    tortoiseShell: 'Intermediate-domed shell',
    tortoisePhoto: './books/evolution-5th-edition/assets/ch01/photos/09_figure-1-8_p32_sub-01.webp',
    x: GALAPAGOS_ISLAND_PATHS.sanCristobal.cx,
    y: GALAPAGOS_ISLAND_PATHS.sanCristobal.cy,
    r: 18,
    paths: [GALAPAGOS_ISLAND_PATHS.sanCristobal.d],
    labelX: GALAPAGOS_ISLAND_PATHS.sanCristobal.cx,
    labelY: 150,
    labelAnchor: 'middle',
    color: '#0284c7',
    divergenceMax: 24,
  },
  {
    id: 'floreana',
    islandName: 'Floreana',
    habitat: 'Southern Arid Opuntia Cactus Scrub',
    birdSpecies: 'Mimus trifasciatus (Floreana mockingbird)',
    birdPhoto: './books/evolution-5th-edition/assets/ch01/photos/08_figure-1-7_p31_sub-05.webp',
    birdTrait: 'Stouter frame with dense breast spotting tuned to dry cactus thickets.',
    tortoiseShell: 'Saddleback shell (reaches high cactus pads)',
    tortoisePhoto: './books/evolution-5th-edition/assets/ch01/photos/09_figure-1-8_p32_sub-02.webp',
    x: GALAPAGOS_ISLAND_PATHS.floreana.cx,
    y: GALAPAGOS_ISLAND_PATHS.floreana.cy,
    r: 12,
    paths: [GALAPAGOS_ISLAND_PATHS.floreana.d],
    labelX: GALAPAGOS_ISLAND_PATHS.floreana.cx,
    labelY: 229,
    labelAnchor: 'middle',
    color: '#d97706',
    divergenceMax: 31,
  },
  {
    id: 'espanola',
    islandName: 'Española',
    habitat: 'Southeastern Desert Rim',
    birdSpecies: 'Mimus macdonaldi (Española mockingbird)',
    birdPhoto: './books/evolution-5th-edition/assets/ch01/photos/08_figure-1-7_p31_sub-06.webp',
    birdTrait: 'Longest curved bill among Galápagos mockingbirds for desert prey and seabird eggs.',
    tortoiseShell: 'Extreme saddleback shell (tall neck extension)',
    tortoisePhoto: './books/evolution-5th-edition/assets/ch01/photos/09_figure-1-8_p32_sub-02.webp',
    x: GALAPAGOS_ISLAND_PATHS.espanola.cx,
    y: GALAPAGOS_ISLAND_PATHS.espanola.cy,
    r: 11,
    paths: [GALAPAGOS_ISLAND_PATHS.espanola.d],
    labelX: GALAPAGOS_ISLAND_PATHS.espanola.cx,
    labelY: 234,
    labelAnchor: 'middle',
    color: '#b45309',
    divergenceMax: 37,
  },
];

export function AnimatedGalapagosIslandDiagram() {
  const { ref: cardRef, isInView } = useInViewport<HTMLElement>();
  const [timeMa, setTimeMa] = useState(2.0);
  const [playing, setPlaying] = useState(false);
  const [isolation, setIsolation] = useState<'isolated' | 'mixed'>('isolated');
  const [selectedId, setSelectedId] = useState<GalapagosIslandSpec['id']>('espanola');

  useEffect(() => {
    if (!playing || !isInView) return;
    const id = window.setInterval(() => {
      setTimeMa((prev) => {
        if (prev >= 2.5) {
          setPlaying(false);
          return 2.5;
        }
        return Number(Math.min(2.5, prev + 0.1).toFixed(1));
      });
    }, 220);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  const activeIsland =
    GALAPAGOS_ISLANDS.find((isl) => isl.id === selectedId) ?? GALAPAGOS_ISLANDS[0];
  const progress = Math.min(1, timeMa / 2.5);
  const isolationMultiplier = isolation === 'isolated' ? 1 : 0.18;
  const effectiveDivergence = Math.round(
    activeIsland.divergenceMax * progress * isolationMultiplier
  );

  return (
    <AnimatedDiagramCard
      cardRef={cardRef}
      isPausedByViewport={!isInView}
      badge="Interactive Simulation · Section 1.4 (Figures 1.7 & 1.8)"
      title="Galápagos Islands Adaptive Divergence Simulator"
      caption="A single ancestral Mimus mockingbird flock dispersed from mainland Ecuador across isolated volcanic islands. Low migration plus distinct island habitats split one ancestor into four island mockingbird species and domed vs. saddleback tortoise forms."
      isPlaying={playing}
      onTogglePlay={() => {
        if (timeMa >= 2.5 && !playing) setTimeMa(0);
        setPlaying((p) => !p);
      }}
      onReset={() => {
        setPlaying(false);
        setTimeMa(0);
        setIsolation('isolated');
      }}
      controlsExtra={
        <div className="inline-flex rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setIsolation('isolated')}
            className="rounded-[6px] px-2.5 py-1 font-medium"
            style={
              isolation === 'isolated'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            Ocean Isolation
          </button>
          <button
            type="button"
            onClick={() => setIsolation('mixed')}
            className="rounded-[6px] px-2.5 py-1 font-medium"
            style={
              isolation === 'mixed'
                ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { color: 'var(--ink-secondary)' }
            }
          >
            Frequent Gene Flow
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        {/* Colonization Time Scrubber */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-medium text-[var(--ink-primary)] shrink-0">
            Time after Ecuador colonization:
          </span>
          <input
            type="range"
            min={0}
            max={2.5}
            step={0.1}
            value={timeMa}
            aria-label="Years after mainland colonization in millions of years"
            onChange={(e) => {
              setPlaying(false);
              setTimeMa(Number(e.target.value));
            }}
            className="min-w-[140px] flex-1"
          />
          <span className="font-math text-xs font-medium tabular-nums text-[var(--accent-ink)] shrink-0">
            {timeMa.toFixed(1)} Myr elapsed
          </span>
        </div>

        <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(290px,1fr))] items-start">
          {/* Interactive Archipelago Map */}
          <div className="min-w-0 rounded-[12px] surface-tonal p-2.5 space-y-2">
            <svg
              viewBox={GALAPAGOS_VIEWBOX}
              className="w-full h-auto rounded-[8px] bg-[var(--bg-card)] border border-[var(--hairline)]"
              role="img"
              aria-label="Interactive Galápagos Islands cartographic map showing colonization from mainland Ecuador and island divergence"
            >
              <defs>
                <linearGradient id="galapagos-ocean-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="var(--bg-raised)" stopOpacity="0.46" />
                  <stop offset="100%" stopColor="var(--bg-raised)" stopOpacity="0.18" />
                </linearGradient>
                <clipPath id="south-america-inset-clip">
                  <rect
                    x={SOUTH_AMERICA_INSET.x}
                    y={SOUTH_AMERICA_INSET.y}
                    width={SOUTH_AMERICA_INSET.w}
                    height={SOUTH_AMERICA_INSET.h}
                    rx="6"
                  />
                </clipPath>
              </defs>

              <text x="12" y="15" fontSize="9.5" fontWeight="600" fill="var(--ink-secondary)">
                Galápagos Archipelago (~1,000 km west of Ecuador)
              </text>

              {/* Main Ocean Frame */}
              <rect
                x="10"
                y="21"
                width="284"
                height="222"
                rx="6"
                fill="url(#galapagos-ocean-grad)"
                stroke="var(--hairline)"
                strokeWidth="0.9"
              />

              {/* Latitude & Longitude Graticule */}
              <line
                x1="12"
                y1={GALAPAGOS_GRID.equatorY}
                x2="292"
                y2={GALAPAGOS_GRID.equatorY}
                stroke="var(--hairline-strong)"
                strokeWidth="0.85"
                strokeDasharray="3 3"
              />
              <text x="14" y={GALAPAGOS_GRID.equatorY - 3} fontSize="7" fill="var(--ink-muted)">
                0° Equator
              </text>

              <line
                x1="12"
                y1={GALAPAGOS_GRID.lat1SY}
                x2="292"
                y2={GALAPAGOS_GRID.lat1SY}
                stroke="var(--hairline)"
                strokeWidth="0.7"
                strokeDasharray="2 3"
              />
              <text x="14" y={GALAPAGOS_GRID.lat1SY - 3} fontSize="7" fill="var(--ink-muted)">
                1°S
              </text>

              <line
                x1={GALAPAGOS_GRID.lon91WX}
                y1="23"
                x2={GALAPAGOS_GRID.lon91WX}
                y2="241"
                stroke="var(--hairline)"
                strokeWidth="0.7"
                strokeDasharray="2 3"
              />
              <text x={GALAPAGOS_GRID.lon91WX - 3} y="31" textAnchor="end" fontSize="6.8" fill="var(--ink-muted)">
                91°W
              </text>

              <line
                x1={GALAPAGOS_GRID.lon90WX}
                y1="23"
                x2={GALAPAGOS_GRID.lon90WX}
                y2="241"
                stroke="var(--hairline)"
                strokeWidth="0.7"
                strokeDasharray="2 3"
              />
              <text x={GALAPAGOS_GRID.lon90WX + 3} y="31" fontSize="6.8" fill="var(--ink-muted)">
                90°W
              </text>

              {/* Compass North Arrow */}
              <g transform="translate(278, 36)">
                <path d="M 0 -7 L -2.5 1 L 0 -1 L 2.5 1 Z" fill="var(--ink-muted)" />
                <text x="0" y="9" textAnchor="middle" fontSize="7" fontWeight="600" fill="var(--ink-muted)">
                  N
                </text>
              </g>

              {/* Real Cartographic Context Islands */}
              {GALAPAGOS_CONTEXT_PATHS.map((ctx) => (
                <g key={ctx.name}>
                  <path
                    d={ctx.d}
                    fill="var(--bg-raised)"
                    stroke="var(--hairline-strong)"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                  {ctx.labelX !== null && ctx.labelY !== null && ctx.anchor && (
                    <text
                      x={ctx.labelX}
                      y={ctx.labelY}
                      textAnchor={ctx.anchor}
                      fontSize="7"
                      fill="var(--ink-muted)"
                    >
                      {ctx.name}
                    </text>
                  )}
                </g>
              ))}

              {/* Real WGS84 South America / Ecuador Inset (Top Right) */}
              <g clipPath="url(#south-america-inset-clip)">
                <rect
                  x={SOUTH_AMERICA_INSET.x}
                  y={SOUTH_AMERICA_INSET.y}
                  width={SOUTH_AMERICA_INSET.w}
                  height={SOUTH_AMERICA_INSET.h}
                  fill="var(--bg-raised)"
                  fillOpacity="0.38"
                />
                {SOUTH_AMERICA_INSET.neighborPaths.map((d, idx) => (
                  <path
                    key={`nbr-${idx}`}
                    d={d}
                    fill="var(--bg-card)"
                    stroke="var(--hairline-strong)"
                    strokeWidth="0.8"
                    strokeLinejoin="round"
                  />
                ))}
                {SOUTH_AMERICA_INSET.ecuadorPaths.map((d, idx) => (
                  <path
                    key={`ecu-${idx}`}
                    d={d}
                    fill="var(--accent)"
                    fillOpacity="0.22"
                    stroke="var(--accent)"
                    strokeWidth="1.05"
                    strokeLinejoin="round"
                  />
                ))}
                {/* True Galápagos Locator inside Inset */}
                <rect
                  x={SOUTH_AMERICA_INSET.galapagosCenterX - 4.5}
                  y={SOUTH_AMERICA_INSET.galapagosCenterY - 3.5}
                  width="9"
                  height="7"
                  rx="1.5"
                  fill="var(--accent)"
                  fillOpacity="0.16"
                  stroke="var(--accent)"
                  strokeWidth="0.9"
                />
                <text
                  x={SOUTH_AMERICA_INSET.galapagosCenterX + 2}
                  y={SOUTH_AMERICA_INSET.galapagosCenterY - 6.5}
                  textAnchor="middle"
                  fontSize="6.8"
                  fill="var(--accent-ink)"
                >
                  Galápagos
                </text>
                <circle
                  cx={SOUTH_AMERICA_INSET.ecuadorCoastX}
                  cy={SOUTH_AMERICA_INSET.ecuadorCoastY}
                  r="2.4"
                  fill="var(--accent)"
                />
                <text
                  x={SOUTH_AMERICA_INSET.ecuadorCoastX + 20}
                  y={SOUTH_AMERICA_INSET.ecuadorCoastY - 3}
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="var(--ink-primary)"
                >
                  Ecuador
                </text>
                <text
                  x={SOUTH_AMERICA_INSET.ecuadorCoastX + 20}
                  y={SOUTH_AMERICA_INSET.ecuadorCoastY + 6.5}
                  textAnchor="middle"
                  fontSize="6.3"
                  fill="var(--ink-muted)"
                >
                  (Ancestor)
                </text>
                <text x="394" y="138" textAnchor="middle" fontSize="7" fill="var(--ink-muted)">
                  South
                </text>
                <text x="394" y="147" textAnchor="middle" fontSize="7" fill="var(--ink-muted)">
                  America
                </text>
                <text x="328" y="164" textAnchor="middle" fontSize="6.8" fill="var(--ink-muted)">
                  Pacific Ocean
                </text>
              </g>
              <rect
                x={SOUTH_AMERICA_INSET.x}
                y={SOUTH_AMERICA_INSET.y}
                width={SOUTH_AMERICA_INSET.w}
                height={SOUTH_AMERICA_INSET.h}
                rx="6"
                fill="none"
                stroke="var(--hairline-strong)"
                strokeWidth="0.95"
              />

              {/* Inter-island Dispersal Paths */}
              {GALAPAGOS_ISLANDS.slice(1).map((isl) => (
                <line
                  key={`link-${isl.id}`}
                  x1={GALAPAGOS_ISLAND_PATHS.santaCruz.cx}
                  y1={GALAPAGOS_ISLAND_PATHS.santaCruz.cy}
                  x2={isl.x}
                  y2={isl.y}
                  stroke={isolation === 'mixed' ? 'var(--accent)' : 'var(--hairline-strong)'}
                  strokeWidth={isolation === 'mixed' ? '1.6' : '0.95'}
                  strokeDasharray="3 3"
                  opacity={progress > 0.12 ? 0.85 : 0.2}
                />
              ))}

              {/* Colonization Arc from Mainland Ecuador Coast to Archipelago */}
              <path
                d={`M ${SOUTH_AMERICA_INSET.ecuadorCoastX} ${SOUTH_AMERICA_INSET.ecuadorCoastY} Q 242 48 ${GALAPAGOS_ISLAND_PATHS.santaCruz.cx} ${GALAPAGOS_ISLAND_PATHS.santaCruz.cy}`}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.55"
                strokeDasharray={isolation === 'mixed' ? '2 2' : '5 3.5'}
              />
              {(() => {
                const t = Math.min(1, progress * 3);
                const oneMinus = 1 - t;
                const p0x = SOUTH_AMERICA_INSET.ecuadorCoastX;
                const p0y = SOUTH_AMERICA_INSET.ecuadorCoastY;
                const p1x = 242;
                const p1y = 48;
                const p2x = GALAPAGOS_ISLAND_PATHS.santaCruz.cx;
                const p2y = GALAPAGOS_ISLAND_PATHS.santaCruz.cy;
                const dotX = oneMinus * oneMinus * p0x + 2 * oneMinus * t * p1x + t * t * p2x;
                const dotY = oneMinus * oneMinus * p0y + 2 * oneMinus * t * p1y + t * t * p2y;
                return <circle cx={dotX} cy={dotY} r="2.8" fill="var(--accent)" />;
              })()}

              {/* Clickable Studied Islands */}
              {GALAPAGOS_ISLANDS.map((isl) => {
                const isSelected = isl.id === activeIsland.id;
                const islandDivRatio = Math.min(1, progress * isolationMultiplier);
                const colonized = progress > 0.05 || isl.id === 'isabela';
                const fillColor = !colonized
                  ? 'var(--bg-raised)'
                  : islandDivRatio > 0.45
                    ? isl.color
                    : '#52796f';
                return (
                  <g
                    key={isl.id}
                    onClick={() => setSelectedId(isl.id)}
                    className="cursor-pointer"
                  >
                    {isl.paths.map((p, idx) => (
                      <g key={idx}>
                        <path
                          d={p}
                          fill="transparent"
                          stroke="transparent"
                          strokeWidth="10"
                          strokeLinejoin="round"
                        />
                        {isSelected && (
                          <path
                            d={p}
                            fill="none"
                            stroke={isl.color}
                            strokeWidth="4.2"
                            strokeOpacity="0.24"
                            strokeLinejoin="round"
                          />
                        )}
                        <path
                          d={p}
                          fill={fillColor}
                          fillOpacity={colonized ? 0.28 + islandDivRatio * 0.46 : 0.55}
                          stroke={isSelected ? 'var(--ink-primary)' : isl.color}
                          strokeWidth={isSelected ? 1.8 : 1.1}
                          strokeLinejoin="round"
                        />
                      </g>
                    ))}
                    <text
                      x={isl.labelX}
                      y={isl.labelY}
                      textAnchor={isl.labelAnchor ?? 'middle'}
                      fontSize="8.2"
                      fontWeight={isSelected ? 700 : 600}
                      fill={isSelected ? 'var(--ink-primary)' : 'var(--ink-secondary)'}
                    >
                      {isl.islandName.split(' &')[0]}
                    </text>
                    {isl.secondaryLabel && (
                      <text
                        x={isl.secondaryLabel.x}
                        y={isl.secondaryLabel.y}
                        textAnchor="middle"
                        fontSize="7.8"
                        fontWeight={isSelected ? 700 : 600}
                        fill={isSelected ? 'var(--ink-primary)' : 'var(--ink-secondary)'}
                      >
                        {isl.secondaryLabel.text}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* True-Scale 50 km Scale Bar (Bottom Left inside Ocean Frame) */}
              <g>
                <path
                  d={`M 18 232 L 18 236 L ${(18 + GALAPAGOS_GRID.scaleBar50kmPx).toFixed(1)} 236 L ${(18 + GALAPAGOS_GRID.scaleBar50kmPx).toFixed(1)} 232`}
                  fill="none"
                  stroke="var(--ink-muted)"
                  strokeWidth="1"
                />
                <text
                  x={18 + GALAPAGOS_GRID.scaleBar50kmPx / 2}
                  y="229"
                  textAnchor="middle"
                  fontSize="7.2"
                  fill="var(--ink-muted)"
                >
                  50 km
                </text>
              </g>

              <text x="12" y="255" fontSize="8.2" fill="var(--ink-muted)">
                {isolation === 'isolated'
                  ? 'Isolated islands diverge into distinct species over time'
                  : 'Frequent flights homogenize island gene pools'}
              </text>
            </svg>

            <div className="flex flex-wrap gap-1.5">
              {GALAPAGOS_ISLANDS.map((isl) => (
                <button
                  key={isl.id}
                  type="button"
                  onClick={() => setSelectedId(isl.id)}
                  className="rounded-[7px] border px-2.5 py-1 text-[11px] font-medium"
                  style={
                    isl.id === activeIsland.id
                      ? {
                          backgroundColor: 'var(--accent)',
                          borderColor: 'var(--accent)',
                          color: 'var(--on-accent)',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  {isl.islandName}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Island Mockingbird + Tortoise Adaptation Card */}
          <div className="min-w-0 rounded-[12px] surface-tonal p-3 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-display text-sm font-medium text-[var(--ink-primary)]">
                  {activeIsland.islandName}
                </div>
                <div className="text-[11px] text-[var(--accent-ink)]">{activeIsland.habitat}</div>
              </div>
              <span className="shrink-0 rounded bg-[var(--bg-card)] px-2 py-0.5 font-code text-[10.5px] font-medium text-[var(--ink-primary)] hairline-all tabular-nums">
                Divergence: {effectiveDivergence}%
              </span>
            </div>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(135px,1fr))] gap-2.5">
              <div className="min-w-0 rounded-[9px] border border-[var(--hairline)] bg-[var(--bg-card)] p-2 space-y-1.5">
                <img
                  src={activeIsland.birdPhoto}
                  alt={activeIsland.birdSpecies}
                  className="h-24 w-full rounded-[6px] object-cover"
                />
                <div className="min-h-[1.75rem] text-[11px] font-medium text-[var(--ink-primary)] leading-tight">
                  {progress < 0.25 || isolation === 'mixed'
                    ? 'Ancestral Mimus colonist'
                    : activeIsland.birdSpecies}
                </div>
                <p className="min-h-[2.5rem] text-[10.5px] leading-snug text-[var(--ink-secondary)]">
                  {activeIsland.birdTrait}
                </p>
              </div>

              <div className="rounded-[9px] border border-[var(--hairline)] bg-[var(--bg-card)] p-2 space-y-1.5">
                <img
                  src={activeIsland.tortoisePhoto}
                  alt={activeIsland.tortoiseShell}
                  className="h-24 w-full rounded-[6px] object-cover"
                />
                <div className="min-h-[1.75rem] text-[11px] font-medium text-[var(--ink-primary)] leading-tight">
                  Chelonoidis nigra
                </div>
                <p className="min-h-[2.5rem] text-[10.5px] leading-snug text-[var(--ink-secondary)]">
                  {activeIsland.tortoiseShell}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AnimatedDiagramCard>
  );
}

/* =========================================================================
   4. Section 1.5: Animated Blending vs. Particulate Inheritance
   ========================================================================= */
export function AnimatedInheritanceDiagram() {
  const { ref: cardRef, isInView } = useInViewport<HTMLElement>();
  const [gen, setGen] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || !isInView) return;
    const id = window.setInterval(() => {
      setGen((g) => (g >= 6 ? 0 : g + 1));
    }, 1100);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  const blendingVar = Math.pow(0.5, gen);
  const mendelSamples = ['#11181c', '#11181c', '#94a3b8', '#f8fafc', '#11181c', '#f8fafc'];

  return (
    <AnimatedDiagramCard
      cardRef={cardRef}
      isPausedByViewport={!isInView}
      badge="Animated Explainer · Section 1.5 (Darwin’s Missing Genetics)"
      title="Why Blending Inheritance Destroys Variation & Why Mendel Fixed It"
      caption="Under paint-like blending, genetic variance halves every generation until selection runs out of variation. Particulate genes (alleles) stay intact across generations."
      isPlaying={playing}
      onTogglePlay={() => setPlaying((p) => !p)}
      onReset={() => {
        setPlaying(false);
        setGen(0);
      }}
      controlsExtra={
        <span className="rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 py-1 font-math text-xs tabular-nums text-[var(--ink-primary)]">
          Gen {gen}
        </span>
      }
    >
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(230px,1fr))]">
        <div className="rounded-[12px] surface-tonal p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--ink-primary)]">Paint Blending Hypothesis</span>
            <span className="font-math tabular-nums text-[var(--semantic-neg)]">
              Var = {(blendingVar * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex items-center gap-2 py-2">
            {Array.from({ length: 6 }).map((_, i) => {
              const t = gen === 0 ? (i % 2 === 0 ? 15 : 92) : 53 + (i % 2 === 0 ? -1 : 1) * Math.round(35 * blendingVar);
              return (
                <div
                  key={i}
                  className="h-8 flex-1 rounded-[8px] border border-[var(--hairline-strong)] transition-colors duration-300"
                  style={{ backgroundColor: `hsl(160, 6%, ${t}%)` }}
                />
              );
            })}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
            <div
              className="h-full rounded-full bg-[var(--semantic-neg)] transition-[width] duration-300"
              style={{ width: `${Math.max(4, blendingVar * 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-[12px] surface-tonal p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--accent-ink)]">Mendelian Particulate Genes</span>
            <span className="font-math tabular-nums text-[var(--semantic-pos)]">Var = 100.0%</span>
          </div>
          <div className="flex items-center gap-2 py-2">
            {mendelSamples.map((_, i) => {
              const rotatedColor = mendelSamples[(i + gen) % mendelSamples.length];
              return (
                <div
                  key={i}
                  className="h-8 flex-1 rounded-[8px] border border-[var(--hairline-strong)] transition-colors duration-300"
                  style={{ backgroundColor: rotatedColor }}
                />
              );
            })}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
            <div
              className="h-full rounded-full bg-[var(--semantic-pos)] transition-[width] duration-300"
              style={{ width: '100%' }}
            />
          </div>
        </div>
      </div>
    </AnimatedDiagramCard>
  );
}

/* =========================================================================
   5. Section 1.6: Animated Evolutionary Synthesis Convergence Diagram
   ========================================================================= */
export function AnimatedModernSynthesisDiagram() {
  const { ref: cardRef, isInView } = useInViewport<HTMLElement>();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || !isInView) return;
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % 4);
    }, 1700);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  const stages = [
    {
      label: '1859 · Darwin & Wallace',
      detail: 'Natural selection + common descent replace special creation, yet lacked the genetic mechanism.',
    },
    {
      label: '1866 / 1900 · Mendel Rediscovered',
      detail: 'Discrete alleles preserve variance; mutation provides raw variation rather than replacing selection.',
    },
    {
      label: '1930s-1940s · Modern Synthesis',
      detail: 'Fisher, Haldane, Wright, Dobzhansky, Mayr, and Simpson unite genetics, systematics & paleontology.',
    },
    {
      label: '1968-Now · Neutral Theory & Genomics',
      detail: 'Kimura neutral drift theory, evo-devo, and whole-genome phylogenies expand evolutionary science.',
    },
  ];

  return (
    <AnimatedDiagramCard
      cardRef={cardRef}
      isPausedByViewport={!isInView}
      badge="Animated Explainer · Section 1.6 (Box 1.1 & Evolutionary Synthesis)"
      title="How Genetics & Natural Selection Converged into Modern Evolutionary Biology"
      caption="The Modern Synthesis showed how the same population processes (mutation, selection, drift, gene flow) generate both microevolution within species and macroevolution above the species level."
      isPlaying={playing}
      onTogglePlay={() => setPlaying((p) => !p)}
    >
      <div className="space-y-3">
        <div className="grid gap-2 grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
          {stages.map((st, idx) => {
            const active = idx === step;
            return (
              <button
                key={st.label}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStep(idx);
                }}
                className="btn-transition rounded-[10px] border p-2.5 text-left"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--hairline)',
                      }
                }
              >
                <div className="font-math text-[10px] font-medium text-[var(--accent-ink)]">
                  0{idx + 1}
                </div>
                <div className="mt-0.5 text-xs font-medium text-[var(--ink-primary)]">
                  {st.label.split(' · ')[1]}
                </div>
              </button>
            );
          })}
        </div>

        <div className="min-h-[3.5rem] rounded-[10px] surface-tonal px-3.5 py-2.5 text-xs">
          <div className="font-medium text-[var(--ink-primary)]">{stages[step].label}</div>
          <p className="mt-0.5 text-[var(--ink-secondary)]">{stages[step].detail}</p>
        </div>
      </div>
    </AnimatedDiagramCard>
  );
}

/* =========================================================================
   Bespoke Natural-History Monograph Plates for AnalogyDiagram / MechanismDiagram
   ========================================================================= */
interface PlateStep {
  index: string;
  title: string;
  detail: string;
}

function MonographPlate({
  src,
  alt,
  caption,
  steps,
}: {
  src: string;
  alt: string;
  caption: string;
  steps: PlateStep[];
}) {
  return (
    <figure className="overflow-hidden rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-card)]">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#151b22]">
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
          loading="eager"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, transparent 68%, rgba(21, 27, 34, 0.55) 100%)',
          }}
        />
      </div>

      <div className="grid grid-cols-1 divide-y divide-[var(--hairline)] border-t border-[var(--hairline)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {steps.map((step) => (
          <div key={step.index} className="space-y-1 p-4">
            <div className="font-code text-xs tabular-nums text-[var(--ink-muted)]">
              {step.index}
            </div>
            <div className="text-sm font-medium text-[var(--ink-primary)]">
              {step.title}
            </div>
            <div
              className="text-left text-xs leading-relaxed text-[var(--ink-secondary)]"
              style={{ textAlign: 'left', hyphens: 'none' }}
            >
              {step.detail}
            </div>
          </div>
        ))}
      </div>

      <figcaption className="border-t border-[var(--hairline)] bg-[var(--bg-raised)] px-4 py-2.5 text-xs text-[var(--ink-muted)]">
        {caption}
      </figcaption>
    </figure>
  );
}

export function FutuymaAnalogySvg({ chapterId }: { chapterId: string }) {
  if (chapterId === 'futuyma-ch1') {
    return (
      <MonographPlate
        src="./visuals/futuyma-ch1-arc.jpg"
        alt="Scientific monograph plate showing a coronavirus sphere with selection wave silhouettes, garden pea pods with chromosomes, and a branching phylogenetic tree"
        caption="Chapter 1 arc: real-time viral selection and historical common descent unified by genetics"
        steps={[
          {
            index: '01',
            title: 'SARS-CoV-2 waves',
            detail: 'Faster-spreading variants replace older strains when s > 0',
          },
          {
            index: '02',
            title: 'Darwin and Mendel',
            detail: 'Particulate inheritance preserves variation for selection',
          },
          {
            index: '03',
            title: 'Tree of life',
            detail: 'Microevolution scales → macroevolution',
          },
        ]}
      />
    );
  }
  return (
    <figure className="overflow-hidden rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium text-[var(--ink-primary)]">
          Evolution (5th Edition) archival edition
        </span>
        <span className="font-code tabular-nums text-[var(--ink-muted)]">
          Queued for upload
        </span>
      </div>
      <figcaption className="mt-1 text-[var(--ink-muted)]">
        Verbatim chapter text and bespoke illustrations will appear here once uploaded
      </figcaption>
    </figure>
  );
}

export function FutuymaMechanismSvg({ chapterId }: { chapterId: string }) {
  if (chapterId === 'futuyma-ch1') {
    return (
      <MonographPlate
        src="./visuals/futuyma-ch1-method.jpg"
        alt="Scientific monograph plate showing a songbird anatomical cross-section with cellular rings, a singing warbler with acoustic ripple arcs, and sedimentary fossil strata transitioning into a DNA helix"
        caption="Hypothetico-deductive test: proximate physiology paired with ultimate evolutionary prediction"
        steps={[
          {
            index: '01',
            title: 'Proximate mechanism',
            detail: 'Genes, hormones, and neural circuits drive immediate behavior',
          },
          {
            index: '02',
            title: 'Ultimate selection',
            detail: 'Differential reproductive success shapes traits across generations',
          },
          {
            index: '03',
            title: 'Empirical evidence',
            detail: 'Fossil strata, anatomy, and DNA sequences test each prediction',
          },
        ]}
      />
    );
  }
  return <FutuymaAnalogySvg chapterId={chapterId} />;
}
