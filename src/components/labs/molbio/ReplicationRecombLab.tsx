import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

const MATERNAL = ['A1', 'B1', 'C1', 'D1', 'E1'];
const PATERNAL = ['a2', 'b2', 'c2', 'd2', 'e2'];

export function ReplicationRecombLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [tab, setTab] = useState<'recomb' | 'rnai'>('recomb');
  const [chiasma, setChiasma] = useState(2);
  const [seedMatches, setSeedMatches] = useState(19);
  const [isPlaying, setIsPlaying] = useState(true);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!isPlaying || !isInView) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPhase((p) => (p + dt * 0.35) % 1);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [isPlaying, isInView]);

  const rec1 = [...MATERNAL.slice(0, chiasma), ...PATERNAL.slice(chiasma)];
  const rec2 = [...PATERNAL.slice(0, chiasma), ...MATERNAL.slice(chiasma)];

  const isSiRnaSlicing = seedMatches >= 20;
  const isMirnaBlock = seedMatches >= 7 && seedMatches < 20;
  const mRnaSurviving = isSiRnaSlicing ? 5 : isMirnaBlock ? 38 : 100;

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('recomb')}
            className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${tab === 'recomb'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
              : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
              }`}
          >
            Okazaki fork &amp; Holliday crossover
          </button>
          <button
            type="button"
            onClick={() => setTab('rnai')}
            className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${tab === 'rnai'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
              : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
              }`}
          >
            RISC siRNA / miRNA firewall
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((v) => !v)}
          className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
        >
          {isPlaying ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
          <span>{isPlaying ? 'Pause' : 'Animate'}</span>
        </button>
      </div>

      {tab === 'recomb' ? (
        <div className="space-y-4">
          <div className="surface-card overflow-x-auto rounded-[12px] p-3">
            <svg viewBox="0 0 600 104" className="mx-auto block w-full max-w-[600px]">
              {/* Unzipping replication fork traveling left-to-right */}
              <line x1={30} y1={32} x2={250 + phase * 120} y2={32} stroke="var(--accent)" strokeWidth={3} />
              <text x={95} y={20} fontSize="10" fill="var(--accent)" fontWeight="500">Leading 5′→3′ (Continuous)</text>
              <line x1={250 + phase * 120} y1={32} x2={560} y2={52} stroke="var(--hairline-strong)" strokeWidth={2.5} />
              <line x1={250 + phase * 120} y1={72} x2={560} y2={52} stroke="var(--hairline-strong)" strokeWidth={2.5} />
              <polygon points={`${246 + phase * 120},42 ${266 + phase * 120},52 ${246 + phase * 120},62`} fill="#d97706" />

              {/* Discontinuous Okazaki back-stitched fragments */}
              {[0, 1, 2].map((chunk) => {
                const start = 40 + chunk * 78;
                const active = start < 220 + phase * 120;
                return active ? (
                  <g key={chunk}>
                    <line x1={start} y1={72} x2={start + 62} y2={72} stroke="#d97706" strokeWidth={3} strokeDasharray="6 2" />
                    <text x={start + 31} y={92} textAnchor="middle" fontSize="9" className="font-code" fill="var(--semantic-warn)">Okazaki {chunk + 1}</text>
                  </g>
                ) : null;
              })}
            </svg>
          </div>

          <div className="surface-raised rounded-[12px] p-4">
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Holliday junction chiasma position (between locus {chiasma} and {chiasma + 1})</span>
              <span className="font-code text-[var(--accent)] tabular-nums">Index {chiasma} / 4</span>
            </div>
            <input type="range" min={1} max={4} value={chiasma} onChange={(e) => setChiasma(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>

          <div className="surface-card rounded-[12px] p-4 space-y-3 font-code text-xs">
            <div>
              <div className="mb-1 text-[var(--ink-muted)]">Recombinant Gamete 1 (Maternal[:{chiasma}] + Paternal[{chiasma}:])</div>
              <div className="flex flex-wrap gap-1.5">
                {rec1.map((allele, idx) => (
                  <span
                    key={idx}
                    className={`rounded-[6px] border px-2.5 py-1 font-medium ${idx < chiasma
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]'
                      }`}
                  >
                    {allele}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[var(--ink-muted)]">Recombinant Gamete 2 (Paternal[:{chiasma}] + Maternal[{chiasma}:])</div>
              <div className="flex flex-wrap gap-1.5">
                {rec2.map((allele, idx) => (
                  <span
                    key={idx}
                    className={`rounded-[6px] border px-2.5 py-1 font-medium ${idx >= chiasma
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]'
                      }`}
                  >
                    {allele}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="surface-raised rounded-[12px] p-4">
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Guide-RNA / Target 3′ UTR base-pair complementarity (out of 22 nt)</span>
              <span className="font-code text-[var(--accent)] tabular-nums">{seedMatches} / 22 nt paired</span>
            </div>
            <input type="range" min={3} max={22} value={seedMatches} onChange={(e) => setSeedMatches(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>

          <div className="surface-card overflow-x-auto rounded-[12px] p-3">
            <svg viewBox="0 0 600 96" className="mx-auto block w-full max-w-[600px]">
              {/* Moving cytosolic mRNA hit by RISC */}
              {isSiRnaSlicing && phase > 0.55 ? (
                <g>
                  <line x1={40} y1={56} x2={250} y2={56} stroke="#dc2626" strokeWidth={3} />
                  <line x1={310} y1={56} x2={520} y2={68} stroke="#dc2626" strokeWidth={3} />
                  <text x={280} y={40} textAnchor="middle" fontSize="11" fill="#dc2626" fontWeight="500">Ago2 Sliced mRNA Packet</text>
                </g>
              ) : (
                <g>
                  <line x1={40} y1={56} x2={550} y2={56} stroke="var(--accent)" strokeWidth={3} />
                  {(isSiRnaSlicing || isMirnaBlock) && (
                    <g transform={`translate(${180 + phase * 110}, 56)`}>
                      <rect x={-35} y={-18} width={70} height={32} rx={12} fill="#d97706" opacity={0.9} />
                      <text x={0} y={2} textAnchor="middle" fontSize="10" fill="#ffffff" fontWeight="500">RISC</text>
                    </g>
                  )}
                </g>
              )}
            </svg>
          </div>

          <div className="grid gap-3 md:grid-cols-2 text-xs">
            <div className="surface-card rounded-[12px] p-4">
              <div className="text-[var(--ink-muted)]">Active Argonaute / RISC mechanism</div>
              <div className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
                {isSiRnaSlicing
                  ? 'siRNA Endonucleolytic Slicing (Ago2 cuts mRNA)'
                  : isMirnaBlock
                    ? 'miRNA Seed Repression (Translation stalled & P-body decay)'
                    : 'No Specific Binding (Target translated normally)'}
              </div>
            </div>
            <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
              <div className="text-[var(--accent)]">Surviving cytoplasmic protein expression</div>
              <div className="mt-1 text-lg font-medium text-[var(--ink-primary)] tabular-nums">{mRnaSurviving}% of baseline</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
