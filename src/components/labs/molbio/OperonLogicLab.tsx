import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

export function OperonLogicLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [mode, setMode] = useState<'lac' | 'trp'>('lac');
  const [lactose, setLactose] = useState(true);
  const [glucose, setGlucose] = useState(false);
  const [trpLevel, setTrpLevel] = useState(15);
  const [isAnimating, setIsAnimating] = useState(true);
  const [phase, setPhase] = useState(0);

  const lacIBound = !lactose;
  const capBound = !glucose;
  const lacOutput = lacIBound ? 1 : capBound ? 100 : 6;

  const trpRBound = trpLevel >= 65;
  const attenuatorHalted = trpLevel >= 40;
  const trpOutput = trpRBound && attenuatorHalted ? 1 : attenuatorHalted ? 12 : 700;

  useEffect(() => {
    if (!isAnimating || !isInView) return;
    let frameId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = mode === 'lac' ? (lacIBound ? 0 : capBound ? 0.55 : 0.16) : attenuatorHalted ? 0.48 : 0.18;
      setPhase((p) => (p + dt * speed) % 1);
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [isAnimating, isInView, mode, lacIBound, capBound, attenuatorHalted]);

  const rnapX = 185 + phase * 375;
  const rnapX2 = 185 + ((phase + 0.5) % 1) * 375;

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('lac')}
            className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${
              mode === 'lac'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
            }`}
          >
            Inducible lac operon (AND gate)
          </button>
          <button
            type="button"
            onClick={() => setMode('trp')}
            className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${
              mode === 'trp'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
            }`}
          >
            Repressible trp operon + attenuator
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsAnimating((v) => !v)}
          className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          {isAnimating ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
          <span>{isAnimating ? 'Pause stream' : 'Animate RNAP'}</span>
        </button>
      </div>

      {mode === 'lac' ? (
        <div className="space-y-4">
          <div className="surface-raised flex flex-wrap gap-3 rounded-[12px] p-4">
            <button
              type="button"
              onClick={() => setLactose((v) => !v)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                lactose
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'surface-card text-[var(--ink-muted)]'
              }`}
            >
              Lactose: {lactose ? 'Present (Allolactose inducer)' : 'Absent'}
            </button>
            <button
              type="button"
              onClick={() => setGlucose((v) => !v)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                glucose
                  ? 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]'
                  : 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              }`}
            >
              Glucose: {glucose ? 'High (cAMP suppressed)' : 'Low (cAMP spikes -> CAP active)'}
            </button>
          </div>

          <div className="surface-card overflow-x-auto rounded-[12px] p-4">
            <svg viewBox="0 0 600 142" className="mx-auto block w-full max-w-[600px]">
              <line x1={20} y1={86} x2={580} y2={86} stroke="var(--hairline-strong)" strokeWidth={4} />
              <rect x={40} y={70} width={85} height={32} rx={6} fill={capBound ? 'var(--accent-soft)' : 'var(--bg-raised)'} stroke={capBound ? 'var(--accent)' : 'var(--hairline-strong)'} />
              <text x={82} y={90} textAnchor="middle" fontSize="11" fill="var(--ink-primary)">CAP Site</text>

              <rect x={140} y={70} width={95} height={32} rx={6} fill="var(--bg-raised)" stroke="var(--hairline-strong)" />
              <text x={187} y={90} textAnchor="middle" fontSize="11" fill="var(--ink-primary)">Promoter P</text>

              <rect x={250} y={70} width={85} height={32} rx={6} fill={lacIBound ? 'rgba(220,38,38,0.16)' : 'var(--bg-raised)'} stroke={lacIBound ? '#dc2626' : 'var(--hairline-strong)'} />
              <text x={292} y={90} textAnchor="middle" fontSize="11" fill="var(--ink-primary)">Operator O</text>

              <rect x={355} y={70} width={205} height={32} rx={6} fill={lacOutput >= 50 ? 'var(--accent-soft)' : 'var(--bg-raised)'} stroke={lacOutput >= 50 ? 'var(--accent)' : 'var(--hairline-strong)'} />
              <text x={457} y={90} textAnchor="middle" fontSize="11" className="font-code" fill="var(--ink-primary)">lacZ · lacY · lacA</text>

              {capBound && (
                <g>
                  <circle cx={82} cy={42} r={16} fill="var(--accent)" />
                  <text x={82} y={46} textAnchor="middle" fontSize="10" fill="var(--on-accent)" fontWeight="500">CAP</text>
                </g>
              )}
              {lacIBound && (
                <g>
                  <rect x={264} y={34} width={56} height={26} rx={6} fill="#dc2626" />
                  <text x={292} y={51} textAnchor="middle" fontSize="10" fill="#ffffff" fontWeight="500">LacI Block</text>
                </g>
              )}

              {/* Moving RNA Polymerase packets when Operator is Open */}
              {!lacIBound && (
                <g>
                  <g transform={`translate(${rnapX}, 62)`}>
                    <rect x={-16} y={-12} width={32} height={22} rx={10} fill="var(--accent)" />
                    <text x={0} y={3} textAnchor="middle" fontSize="9" fill="var(--on-accent)" fontWeight="500">Pol</text>
                    <path d="M -8 -14 Q -18 -24 -10 -32" fill="none" stroke="#d97706" strokeWidth={2} />
                  </g>
                  {capBound && (
                    <g transform={`translate(${rnapX2}, 62)`}>
                      <rect x={-16} y={-12} width={32} height={22} rx={10} fill="var(--accent)" />
                      <text x={0} y={3} textAnchor="middle" fontSize="9" fill="var(--on-accent)" fontWeight="500">Pol</text>
                      <path d="M -8 -14 Q -18 -24 -10 -32" fill="none" stroke="#d97706" strokeWidth={2} />
                    </g>
                  )}
                </g>
              )}
            </svg>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 text-xs">
            <div className="surface-raised rounded-[12px] p-3">
              <div className="text-[var(--ink-muted)]">Operator state</div>
              <div className="mt-0.5 font-medium text-[var(--ink-primary)]">{lacIBound ? 'Blocked by LacI' : 'Open (!LacI)'}</div>
            </div>
            <div className="surface-raised rounded-[12px] p-3">
              <div className="text-[var(--ink-muted)]">cAMP activator</div>
              <div className="mt-0.5 font-medium text-[var(--ink-primary)]">{capBound ? 'CAP Bound' : 'Idle'}</div>
            </div>
            <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3">
              <div className="text-[var(--accent)]">mRNA throughput</div>
              <div className="mt-0.5 text-base font-medium text-[var(--ink-primary)] tabular-nums">{lacOutput}× basal</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="surface-raised rounded-[12px] p-4">
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Intracellular Tryptophan concentration</span>
              <span className="text-[var(--accent)] tabular-nums">{trpLevel}% saturation</span>
            </div>
            <input type="range" min={0} max={100} value={trpLevel} onChange={(e) => setTrpLevel(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>

          <div className="surface-card overflow-x-auto rounded-[12px] p-4">
            <svg viewBox="0 0 600 116" className="mx-auto block w-full max-w-[600px]">
              <line x1={30} y1={72} x2={570} y2={72} stroke="var(--hairline-strong)" strokeWidth={3} />
              {[1, 2, 3, 4].map((reg, idx) => {
                const rx = 110 + idx * 100;
                const pairedTerminator = attenuatorHalted && (reg === 3 || reg === 4);
                const pairedAnti = !attenuatorHalted && (reg === 2 || reg === 3);
                return (
                  <g key={reg}>
                    <rect
                      x={rx}
                      y={58}
                      width={62}
                      height={26}
                      rx={6}
                      fill={pairedAnti ? 'var(--accent-soft)' : pairedTerminator ? 'rgba(220,38,38,0.14)' : 'var(--bg-raised)'}
                      stroke={pairedAnti ? 'var(--accent)' : pairedTerminator ? '#dc2626' : 'var(--hairline-strong)'}
                    />
                    <text x={rx + 31} y={75} textAnchor="middle" fontSize="10" className="font-code" fill="var(--ink-primary)">
                      Region {reg}
                    </text>
                  </g>
                );
              })}

              {/* Moving translating Ribosome across Trp codons */}
              <g transform={`translate(${attenuatorHalted ? 175 + phase * 68 : 138 + Math.sin(phase * Math.PI * 2) * 4}, 38)`}>
                <ellipse cx={0} cy={0} rx={24} ry={12} fill="#d97706" />
                <text x={0} y={4} textAnchor="middle" fontSize="9" fill="#ffffff" fontWeight="500">
                  {attenuatorHalted ? 'Fast Ribo' : 'Stalled Trp'}
                </text>
              </g>
              <text x={440} y={32} textAnchor="middle" fontSize="11" fontWeight="500" fill={attenuatorHalted ? '#dc2626' : 'var(--accent)'}>
                {attenuatorHalted ? '3:4 Terminator Hairpin -> Halts' : '2:3 Antiterminator Loop -> Read-through'}
              </text>
            </svg>
          </div>

          <div className="grid gap-3 md:grid-cols-3 text-xs">
            <div className="surface-card rounded-[12px] p-4">
              <div className="text-[var(--ink-muted)]">Tier 1 · TrpR repressor</div>
              <div className="mt-1 font-medium text-[var(--ink-primary)]">
                {trpRBound ? 'Locked onto Operator (~70x drop)' : 'Apo-repressor free (Operator clear)'}
              </div>
            </div>
            <div className="surface-card rounded-[12px] p-4">
              <div className="text-[var(--ink-muted)]">Tier 2 · Leader RNA loop</div>
              <div className="mt-1 font-medium text-[var(--semantic-warn)]">
                {attenuatorHalted ? '3:4 Terminator Hairpin (RNAP aborts)' : '2:3 Antiterminator (Ribosome stalls on Trp)'}
              </div>
            </div>
            <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
              <div className="text-[var(--accent)]">Combined trpEDCBA output</div>
              <div className="mt-1 text-lg font-medium text-[var(--ink-primary)] tabular-nums">{trpOutput}×</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
