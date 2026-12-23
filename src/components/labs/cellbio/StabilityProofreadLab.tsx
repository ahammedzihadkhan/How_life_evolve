import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

const GATE_STAGES = [
  { id: 0, label: '1. Codon-Anticodon Docking', detail: 'Cognate and near-cognate tRNAs bind A-site; initial ΔΔG favors cognate by f0.' },
  { id: 1, label: '2. First Thermal Filter (k_off #1)', detail: 'Near-cognate tRNA lacks exact H-bonds and drops off early at rate e^(+ΔΔG/RT).' },
  { id: 2, label: '3. GTP Hydrolysis Energy Gate', detail: 'EF-Tu hydrolyzes GTP→GDP, paying irreversible ATP-class energy to reset the timer.' },
  { id: 3, label: '4. Second Kinetic Check (k_off #2)', detail: 'Surviving misfits get checked a SECOND independent time, squaring fidelity to f0².' },
];

export function StabilityProofreadLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [deltaG, setDeltaG] = useState(-6.8);
  const [ddgBind, setDdgBind] = useState(2.8);
  const [twoStepGtp, setTwoStepGtp] = useState(true);
  const [stage, setStage] = useState(3);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || !isInView) return;
    const id = window.setInterval(() => {
      setStage((prev) => (prev + 1) % GATE_STAGES.length);
    }, 1050);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  const calc = useMemo(() => {
    const rt = 0.6;
    const pFold = 1 / (1 + Math.exp(deltaG / rt));
    const unfoldedPct = (1 - pFold) * 100;
    const f0 = Math.exp(-ddgBind / rt);
    const netError = twoStepGtp ? f0 * f0 : f0;
    return { pFold, unfoldedPct, f0, netError };
  }, [deltaG, ddgBind, twoStepGtp]);

  const cogX = 56 + stage * 138;
  const nearRejectedAtGate1 = stage >= 1;
  const nearPassesGate1 = !twoStepGtp ? stage >= 2 : stage >= 2;
  const nearRejectedAtGate2 = twoStepGtp && stage >= 3;

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="surface-card rounded-[12px] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-[var(--ink-primary)]">
              Animated Hopfield Kinetic Proofreading Pipeline
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">
              {GATE_STAGES[stage].label}: {GATE_STAGES[stage].detail}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="btn-transition inline-flex min-h-8 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--on-accent)]"
            >
              {playing ? <Pause className="h-3.5 w-3.5" strokeWidth={1.5} /> : <Play className="h-3.5 w-3.5" strokeWidth={1.5} />}
              <span>{playing ? 'Pause' : 'Animate GTP gate'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStage((s) => (s + 1) % GATE_STAGES.length);
              }}
              className="btn-transition surface-raised inline-flex min-h-8 items-center gap-1 rounded-[8px] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Step</span>
            </button>
          </div>
        </div>

        <svg viewBox="0 0 560 138" className="mx-auto block w-full max-w-[560px]">
          {[
            { x: 18, w: 108, label: 'Dock A-site', active: stage === 0 },
            { x: 152, w: 112, label: 'Reject #1 (f0)', active: stage === 1 },
            { x: 290, w: 116, label: twoStepGtp ? 'GTP Hydrolysis' : 'No GTP Gate', active: stage === 2 },
            { x: 432, w: 112, label: twoStepGtp ? 'Reject #2 (f0²)' : 'Peptide Bond', active: stage === 3 },
          ].map((box, idx) => (
            <g key={idx}>
              <rect
                x={box.x}
                y={22}
                width={box.w}
                height={62}
                rx={8}
                fill={box.active ? 'var(--accent-soft)' : 'var(--bg-raised)'}
                stroke={box.active ? 'var(--accent)' : 'var(--hairline-strong)'}
                strokeWidth={box.active ? 1.8 : 1}
              />
              <text x={box.x + box.w / 2} y={40} textAnchor="middle" fill="var(--ink-primary)" className="font-code text-[9.5px] font-medium">
                {box.label}
              </text>
              {idx < 3 && (
                <line x1={box.x + box.w} y1={53} x2={box.x + box.w + 26} y2={53} stroke="var(--hairline-strong)" strokeWidth={1.5} />
              )}
            </g>
          ))}
          {/* Cognate tRNA packet (teal) */}
          <circle cx={cogX} cy={63} r={7} fill="var(--accent)" />
          <text x={cogX} y={102} textAnchor="middle" fill="var(--accent)" className="font-code text-[9px]">
            Cognate
          </text>
          {/* Near-cognate packet (amber/rose) */}
          <circle
            cx={nearRejectedAtGate2 ? 488 : nearPassesGate1 ? (twoStepGtp ? 348 : 488) : 208}
            cy={nearRejectedAtGate2 || (stage === 1 && nearRejectedAtGate1) ? 116 : 63}
            r={6}
            fill={twoStepGtp && stage === 3 ? 'var(--semantic-neg)' : 'var(--semantic-warn)'}
          />
          <text
            x={nearRejectedAtGate2 ? 488 : stage >= 2 ? 348 : 208}
            y={nearRejectedAtGate2 || stage === 1 ? 131 : 80}
            textAnchor="middle"
            fill={twoStepGtp && stage === 3 ? 'var(--semantic-neg)' : 'var(--semantic-warn)'}
            className="font-code text-[9px]"
          >
            {twoStepGtp && stage === 3 ? 'Misfit ejected' : !twoStepGtp && stage >= 2 ? 'Escapes into protein' : 'Near-cognate'}
          </text>
        </svg>
      </div>
      <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Protein folding stability (Delta G)</span>
            <span className="font-code text-[var(--accent)] tabular-nums">{deltaG.toFixed(1)} kcal/mol</span>
          </div>
          <input type="range" min={-15.0} max={-1.0} step={0.2} value={deltaG} onChange={(e) => setDeltaG(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          <div className="mt-2 font-code text-xs text-[var(--ink-primary)] tabular-nums">
            Folded: {(calc.pFold * 100).toFixed(4)}% · Unfolded: {calc.unfoldedPct.toExponential(2)}%
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Cognate vs near-cognate binding gap (DeltaDelta G)</span>
            <span className="font-code text-[var(--semantic-warn)] tabular-nums">{ddgBind.toFixed(1)} kcal/mol</span>
          </div>
          <input type="range" min={1.2} max={4.2} step={0.2} value={ddgBind} onChange={(e) => setDdgBind(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setTwoStepGtp((v) => !v)}
              className={`btn-transition min-h-8 rounded-[8px] border px-3 py-1 text-xs font-medium ${
                twoStepGtp
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                  : 'surface-card text-[var(--ink-secondary)]'
              }`}
            >
              Hopfield 2-Step GTP Proofreading: {twoStepGtp ? 'Active (f0^2)' : 'Off (Boltzmann equilibrium f0)'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 text-xs">
        <div className="surface-card rounded-[12px] p-4">
          <div className="text-[var(--ink-muted)]">Marginal stability verdict</div>
          <p className="prose-reading mt-1 text-[var(--ink-secondary)]">
            {deltaG > -3.5
              ? 'Critical unfolding risk (>0.3% misfolded toxic aggregates). Selection pushes stability back down below -5.'
              : deltaG > -8.5
              ? 'Natural marginal plateau (~ -5 to -8 kcal/mol): tiny stability gains drop below the 1/Ne drift barrier.'
              : 'Hyper-stable zone: extra stabilization below -10 offers <10^-7 gain, erased quickly by average +1 kcal/mol destabilizing mutations.'}
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
          <div className="text-[var(--accent)]">Ribosomal tRNA error rate</div>
          <div className="mt-1 font-code text-lg font-medium text-[var(--ink-primary)] tabular-nums">
            {calc.netError.toExponential(2)} (1 in {Math.round(1 / calc.netError).toLocaleString()} codons)
          </div>
        </div>
      </div>
    </div>
  );
}
