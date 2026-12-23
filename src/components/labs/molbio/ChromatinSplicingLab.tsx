import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

export function ChromatinSplicingLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [tab, setTab] = useState<'chromatin' | 'splicing'>('splicing');
  const [acetylation, setAcetylation] = useState(72);
  const [enhancerLoop, setEnhancerLoop] = useState(true);

  const [donorIntact, setDonorIntact] = useState(true);
  const [skipExon2, setSkipExon2] = useState(false);
  const [includeExon3Alt, setIncludeExon3Alt] = useState(true);
  const [spliceStep, setSpliceStep] = useState(2); // 0: Pre-mRNA, 1: Lariat Loop, 2: Spliced
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying || !isInView) return;
    const id = window.setInterval(() => {
      setSpliceStep((s) => {
        if (s >= 2) {
          setIsPlaying(false);
          return 2;
        }
        return s + 1;
      });
    }, 950);
    return () => window.clearInterval(id);
  }, [isPlaying, isInView]);

  const chromatinRate = useMemo(() => {
    const access = Math.max(0, (acetylation - 20) / 80);
    return Math.round(access * (enhancerLoop ? 100 : 18));
  }, [acetylation, enhancerLoop]);

  const isoformResult = useMemo(() => {
    if (!donorIntact) {
      return {
        blocks: ['Exon 1 (42 aa)', 'Intron 1 Retained [STOP]'],
        aaLen: 51,
        note: '5′ GU splice-donor mutation breaks U1 recognition, premature intronic STOP truncates protein.',
        healthy: false,
      };
    }
    const list = ['Exon 1 (42 aa)'];
    let aa = 42;
    if (!skipExon2) {
      list.push('Exon 2 (Transmembrane 38 aa)');
      aa += 38;
    }
    if (includeExon3Alt) {
      list.push('Exon 3 (Kinase Tail 54 aa)');
      aa += 54;
    } else {
      list.push('Exon 4 (Soluble Tail 29 aa)');
      aa += 29;
    }
    return {
      blocks: list,
      aaLen: aa,
      note: skipExon2
        ? 'Cassette Exon 2 skipped -> Cytosolic variant compiled without membrane anchor.'
        : 'Canonical exon joining compiles full-length membrane-bound receptor.',
      healthy: true,
    };
  }, [donorIntact, skipExon2, includeExon3Alt]);

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('splicing')}
            className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${
              tab === 'splicing'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
            }`}
          >
            Alternative splicing isoform compiler
          </button>
          <button
            type="button"
            onClick={() => setTab('chromatin')}
            className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${
              tab === 'chromatin'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
            }`}
          >
            Histone HAT / Enhancer looping
          </button>
        </div>

        {tab === 'splicing' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSpliceStep(0);
                setIsPlaying(true);
              }}
              className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)] hover:opacity-90"
            >
              {isPlaying ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
              <span>{isPlaying ? 'Splicing...' : 'Animate lariat'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setSpliceStep(0);
              }}
              className="btn-transition surface-raised inline-flex min-h-9 items-center rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>

      {tab === 'splicing' ? (
        <div className="space-y-4">
          <div className="surface-raised flex flex-wrap gap-2 rounded-[12px] p-3.5">
            <button
              type="button"
              onClick={() => setDonorIntact((v) => !v)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                donorIntact
                  ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-rose-500/40 bg-rose-500/10 text-[var(--semantic-neg)]'
              }`}
            >
              5′ Splice Donor: {donorIntact ? 'GU (Intact)' : 'AU (Mutated)'}
            </button>
            <button
              type="button"
              onClick={() => setSkipExon2((v) => !v)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                skipExon2
                  ? 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]'
                  : 'surface-card text-[var(--ink-secondary)]'
              }`}
            >
              Cassette Exon 2: {skipExon2 ? 'Skipped' : 'Included'}
            </button>
            <button
              type="button"
              onClick={() => setIncludeExon3Alt((v) => !v)}
              className="btn-transition surface-card min-h-9 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              3′ Isoform Choice: {includeExon3Alt ? 'Exon 3 (Kinase)' : 'Exon 4 (Soluble)'}
            </button>
          </div>

          <div className="surface-card rounded-[12px] p-4 space-y-3">
            <svg viewBox="0 0 600 120" className="mx-auto block w-full max-w-[600px]">
              {/* Animated Pre-mRNA Lariat Stage */}
              <rect x={40} y={66} width={115} height={32} rx={6} fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={97} y={86} textAnchor="middle" fontSize="11" className="font-code" fill="var(--ink-primary)">Exon 1</text>

              {spliceStep === 0 && (
                <g>
                  <line x1={155} y1={82} x2={325} y2={82} stroke="#d97706" strokeWidth={2.5} strokeDasharray="4 3" />
                  <text x={240} y={72} textAnchor="middle" fontSize="10" className="font-code" fill="var(--semantic-warn)">
                    {donorIntact ? 'Intron (5′-GU ... A ... 3′-AG)' : 'Mutated 5′-AU (U1 fails!)'}
                  </text>
                </g>
              )}

              {spliceStep === 1 && (
                <g>
                  <path d="M 155 82 C 190 22, 260 22, 240 62 C 230 82, 290 82, 325 82" fill="none" stroke="#d97706" strokeWidth={2.5} />
                  <circle cx={240} cy={62} r={5} fill="var(--accent)" />
                  <text x={225} y={22} textAnchor="middle" fontSize="10" fill="var(--semantic-warn)" fontWeight="500">
                    {donorIntact ? '2′-OH Lariat Loop Excision' : 'Intron Retained (No Cut)'}
                  </text>
                </g>
              )}

              {spliceStep === 2 && donorIntact && (
                <g>
                  <path d="M 155 82 L 325 82" stroke="var(--accent)" strokeWidth={3} />
                  <circle cx={240} cy={30} r={14} fill="none" stroke="#d97706" strokeDasharray="3 2" opacity={0.5} />
                  <text x={240} y={34} textAnchor="middle" fontSize="9" fill="var(--ink-muted)" opacity={0.75}>Lariat dropped</text>
                </g>
              )}

              <rect
                x={spliceStep === 2 && donorIntact ? 185 : 325}
                y={66}
                width={130}
                height={32}
                rx={6}
                className="btn-transition"
                fill={skipExon2 ? 'var(--bg-raised)' : 'var(--accent-soft)'}
                stroke={skipExon2 ? 'var(--hairline-strong)' : 'var(--accent)'}
              />
              <text
                x={(spliceStep === 2 && donorIntact ? 185 : 325) + 65}
                y={86}
                textAnchor="middle"
                fontSize="11"
                className="font-code"
                fill="var(--ink-primary)"
              >
                {skipExon2 ? 'Skipped Exon 2' : 'Exon 2'}
              </text>

              <rect
                x={spliceStep === 2 && donorIntact ? 335 : 475}
                y={66}
                width={105}
                height={32}
                rx={6}
                className="btn-transition"
                fill="var(--accent-soft)"
                stroke="var(--accent)"
              />
              <text
                x={(spliceStep === 2 && donorIntact ? 335 : 475) + 52}
                y={86}
                textAnchor="middle"
                fontSize="11"
                className="font-code"
                fill="var(--ink-primary)"
              >
                {includeExon3Alt ? 'Exon 3' : 'Exon 4'}
              </text>
            </svg>

            <div className="flex flex-wrap items-center justify-between text-xs text-[var(--ink-muted)]">
              <span>Compiled mature mRNA structure</span>
              <span className="font-code tabular-nums text-[var(--ink-primary)]">Length: {isoformResult.aaLen} amino acids</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {isoformResult.blocks.map((b, i) => (
                <div
                  key={i}
                  className={`rounded-[8px] border px-3 py-2 font-code text-xs font-medium ${
                    isoformResult.healthy
                      ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--ink-primary)]'
                      : 'border-rose-500/40 bg-rose-500/10 text-[var(--semantic-neg)]'
                  }`}
                >
                  {b}
                </div>
              ))}
            </div>
            <p className="prose-reading text-xs text-[var(--ink-secondary)]">{isoformResult.note}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="surface-raised rounded-[12px] p-4">
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Histone Lysine Acetylation (HAT vs HDAC)</span>
                <span className="text-[var(--accent)] tabular-nums">{acetylation}% open</span>
              </div>
              <input type="range" min={0} max={100} value={acetylation} onChange={(e) => setAcetylation(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>

            <div className="surface-raised flex items-center justify-between rounded-[12px] p-4">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">Mediator + Cohesin Enhancer Loop</span>
              <button
                type="button"
                onClick={() => setEnhancerLoop((v) => !v)}
                className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                  enhancerLoop
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'surface-card text-[var(--ink-muted)]'
                }`}
              >
                {enhancerLoop ? 'Looped to Promoter' : 'Unlooped'}
              </button>
            </div>
          </div>

          <div className="surface-card rounded-[12px] p-4">
            <div className="mb-2 flex justify-between text-xs text-[var(--ink-secondary)]">
              <span>Nucleosome spacing across TATA box</span>
              <span className="font-code font-medium text-[var(--accent)] tabular-nums">Pol II Output: {chromatinRate}% max</span>
            </div>
            <div className="flex items-center justify-around py-4">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="btn-transition flex h-10 w-10 items-center justify-center rounded-full border font-code text-[11px]"
                  style={{
                    borderColor: acetylation > 45 ? 'var(--accent)' : 'var(--hairline-strong)',
                    backgroundColor: acetylation > 45 ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    transform: `translateX(${((acetylation - 50) / 14) * (idx - 2)}px) scale(${acetylation > 45 ? 1 : 1.06})`,
                  }}
                >
                  H4
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
