import { useEffect, useState } from 'react';
import { Activity, GitBranch, Layers, Pause, Play } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';
import {
  SimulationSelect,
  SimulationWindow,
} from '../SimulationTemplate';
import {
  AnimatedGalapagosIslandDiagram,
  AnimatedInheritanceDiagram,
  AnimatedLamarckVsDarwinDiagram,
  AnimatedProximateUltimateDiagram,
  AnimatedSarsEvolutionDiagram,
} from '../../visuals/FutuymaVisuals';

type StudioTab = 'sars' | 'galapagos' | 'lamarck' | 'song' | 'mendel';

export function FutuymaCh1Lab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [tab, setTab] = useState<StudioTab>('sars');
  const [advantageS, setAdvantageS] = useState(0.45);
  const [generations, setGenerations] = useState(14);
  const [running, setRunning] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!running || tab !== 'sars' || !isInView) return;
    const id = window.setInterval(() => {
      setTick((t) => (t >= generations ? 0 : t + 1));
    }, 550);
    return () => window.clearInterval(id);
  }, [running, tab, generations, isInView]);

  const variantCurves = (() => {
    const rows: Array<{ g: number; p: number }> = [];
    let p = 0.02;
    for (let g = 0; g <= generations; g++) {
      rows.push({ g, p });
      p = (p * (1 + advantageS)) / (1 + advantageS * p);
    }
    return rows;
  })();

  const currentPoint = variantCurves[Math.min(tick, variantCurves.length - 1)] ?? variantCurves[0];

  const handleReset = () => {
    setAdvantageS(0.45);
    setGenerations(14);
    setTick(0);
    setRunning(true);
  };

  return (
    <div ref={viewRef}>
    <SimulationWindow
      bare
      eyebrow="Evolution (5th Ed.) · Chapter 1 Companion Studio"
      title={
        tab === 'sars'
          ? 'Animated Selection Waves & Logistic Takeover'
          : tab === 'galapagos'
            ? 'Galápagos Islands Adaptive Divergence Simulator'
            : tab === 'lamarck'
              ? 'Transformational (Lamarck) vs. Variational (Darwin)'
              : tab === 'song'
                ? 'Proximate vs. Ultimate Warbler Song Mechanics'
                : 'Blending Collapse vs. Mendelian Variance'
      }
      subtitle="Interactive animated companion synchronized with sections 1.1 through 1.6 of Futuyma & Kirkpatrick Chapter 1."
      onReset={handleReset}
      optionalLabel="Lab Options"
      optionalBadge={`s=${advantageS.toFixed(2)}`}
      optionalControls={
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="font-medium text-[var(--ink-secondary)]">
                Variant Selection Advantage (s)
              </span>
              <span className="font-math tabular-nums text-[var(--accent-ink)]">
                +{Math.round(advantageS * 100)}% per wave
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1.2}
              step={0.05}
              value={advantageS}
              onChange={(e) => setAdvantageS(Number(e.target.value))}
              className="w-full"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="font-medium text-[var(--ink-secondary)]">
                Generation Window
              </span>
              <span className="font-math tabular-nums text-[var(--accent-ink)]">
                {generations} waves
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={24}
              step={1}
              value={generations}
              onChange={(e) => {
                setGenerations(Number(e.target.value));
                setTick(0);
              }}
              className="w-full"
            />
          </label>
        </div>
      }
      metrics={[
        {
          label: 'Active Wave',
          value: `t = ${currentPoint.g}`,
          icon: <Activity className="h-3 w-3" />,
        },
        {
          label: 'Fit Variant Share',
          value: `${(currentPoint.p * 100).toFixed(1)}%`,
          tone: 'accent',
          icon: <GitBranch className="h-3 w-3" />,
        },
        {
          label: 'Blending Var Left',
          value: `${(Math.pow(0.5, currentPoint.g) * 100).toFixed(1)}%`,
          tone: 'warn',
        },
      ]}
    >
      {/* Sticky Simulation Selector Dropdown */}
      <div className="sticky top-0 z-20 -mx-1 px-1 py-1.5 bg-[var(--bg-card)]/95 backdrop-blur-sm border-b border-[var(--hairline)]">
        <SimulationSelect<StudioTab>
          ariaLabel="Chapter 1 Animation Studio Simulations"
          value={tab}
          onChange={setTab}
          fullWidth
          compact
          prefixIcon={<Layers className="h-3.5 w-3.5" strokeWidth={1.75} />}
          options={[
            {
              value: 'sars',
              label: '1.1 Variant Sweep & Tree',
              badge: 'Sec 1.1',
              description: 'SARS-CoV-2 lineage replacement & frequency takeover',
            },
            {
              value: 'song',
              label: '1.2 Proximate vs Ultimate',
              badge: 'Sec 1.2',
              description: 'Marsh vs. Grasshopper warbler audio & causes',
            },
            {
              value: 'galapagos',
              label: '1.4 Galápagos Islands',
              badge: 'Sec 1.4',
              description: 'Allopatric mockingbird & tortoise divergence simulator',
            },
            {
              value: 'lamarck',
              label: '1.4 Darwin vs Lamarck',
              badge: 'Sec 1.4',
              description: 'Transformational stretching vs. variational selection',
            },
            {
              value: 'mendel',
              label: '1.5 Mendel Genetics',
              badge: 'Sec 1.5',
              description: 'Blending inheritance collapse vs. particulate alleles',
            },
          ]}
        />
      </div>

      {tab === 'sars' && (
        <div className="space-y-4">
          <div className="rounded-[12px] surface-tonal p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--ink-primary)]">
                Parametric Takeover Curve (s = {advantageS.toFixed(2)})
              </span>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="btn-transition inline-flex h-7 items-center gap-1 rounded-[7px] px-2.5 text-[11px] font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }}
              >
                {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{running ? 'Pause' : 'Animate'}</span>
              </button>
            </div>

            <svg viewBox="0 0 360 120" className="w-full h-28 rounded-[8px] bg-[var(--bg-card)] border border-[var(--hairline)]">
              <line x1="28" y1="98" x2="344" y2="98" stroke="var(--hairline-strong)" />
              <line x1="28" y1="14" x2="28" y2="98" stroke="var(--hairline-strong)" />
              <path
                d={variantCurves
                  .map((pt, i) => {
                    const x = 28 + (pt.g / Math.max(1, generations)) * 316;
                    const y = 98 - pt.p * 82;
                    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2.4}
              />
              <circle
                cx={28 + (currentPoint.g / Math.max(1, generations)) * 316}
                cy={98 - currentPoint.p * 82}
                r={5}
                fill="var(--accent)"
                stroke="var(--bg-card)"
                strokeWidth={2}
              />
              <text x="24" y="18" textAnchor="end" fontSize="9" fill="var(--ink-muted)">
                1
              </text>
              <text x="24" y="98" textAnchor="end" fontSize="9" fill="var(--ink-muted)">
                0
              </text>
              <text x="344" y="112" textAnchor="end" fontSize="9" fill="var(--ink-muted)">
                Generation t = {currentPoint.g}
              </text>
            </svg>
          </div>

          <AnimatedSarsEvolutionDiagram />
        </div>
      )}

      {tab === 'galapagos' && <AnimatedGalapagosIslandDiagram />}
      {tab === 'lamarck' && <AnimatedLamarckVsDarwinDiagram />}
      {tab === 'song' && <AnimatedProximateUltimateDiagram />}
      {tab === 'mendel' && <AnimatedInheritanceDiagram />}
    </SimulationWindow>
    </div>
  );
}
