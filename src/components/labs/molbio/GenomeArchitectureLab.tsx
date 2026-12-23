import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

const GENOME_SLICES = [
  { id: 'exon', label: 'Protein-coding exons (~1.5%)', pct: 1.5, color: 'var(--accent)', note: 'Crucial ~20,000 genes under strong purifying selection.' },
  { id: 'intron', label: 'Introns (~26%)', pct: 26, color: 'rgba(27,107,86,0.35)', note: 'Spliced-out spacers housing enhancers & microRNAs.' },
  { id: 'te', label: 'LINE / SINE / LTR transposons (~45%)', pct: 45, color: '#d97706', note: 'Ancient copy-paste genomic quines (over 1M Alu copies alone).' },
  { id: 'het', label: 'Centromeres / Simple Repeats (~27.5%)', pct: 27.5, color: 'var(--hairline-strong)', note: 'Structural heterochromatin, telomeres & satellite arrays.' },
];

export function GenomeArchitectureLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [activeSlice, setActiveSlice] = useState(GENOME_SLICES[0]);
  const [dupCount, setDupCount] = useState(1);
  const [teCopies, setTeCopies] = useState(1);
  const [isCopying, setIsCopying] = useState(false);

  useEffect(() => {
    if (!isCopying || !isInView) return;
    const id = window.setInterval(() => {
      setTeCopies((c) => {
        if (c >= 12) {
          setIsCopying(false);
          return 12;
        }
        return c + 1;
      });
    }, 380);
    return () => window.clearInterval(id);
  }, [isCopying, isInView]);

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="surface-card rounded-[12px] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>Click any fraction of the 3.1 Gb human genome</span>
          <span className="font-code tabular-nums">3,100,000,000 bp</span>
        </div>

        <div className="flex h-10 w-full overflow-hidden rounded-[8px] border border-[var(--hairline-strong)]">
          {GENOME_SLICES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSlice(s)}
              title={s.label}
              style={{ width: `${Math.max(4, s.pct)}%`, backgroundColor: s.color }}
              className={`btn-transition h-full border-r border-[var(--bg-card)] last:border-r-0 ${
                activeSlice.id === s.id ? 'opacity-100 ring-2 ring-inset ring-[var(--ink-primary)]' : 'opacity-80 hover:opacity-100'
              }`}
            />
          ))}
        </div>

        <div className="rounded-[8px] surface-raised p-3 text-xs">
          <div className="font-medium text-[var(--ink-primary)]">{activeSlice.label}</div>
          <p className="prose-reading mt-1 text-[var(--ink-secondary)]">{activeSlice.note}</p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="surface-raised rounded-[12px] p-4 space-y-2.5">
          <div className="flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Whole-genome duplication (0R → 2R Vertebrate)</span>
            <span className="font-code text-[var(--accent)] tabular-nums">{Math.pow(2, dupCount)}× Hox clusters</span>
          </div>
          <input type="range" min={0} max={2} value={dupCount} onChange={(e) => setDupCount(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {Array.from({ length: Math.pow(2, dupCount) }).map((_, i) => (
              <span key={i} className="btn-transition rounded-[6px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1 font-code text-[11px] font-medium text-[var(--accent)]">
                HOX{String.fromCharCode(65 + i)}
              </span>
            ))}
          </div>
        </div>

        <div className="surface-raised rounded-[12px] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
            <span>Retrotransposon copy-paste burst</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (teCopies >= 12) setTeCopies(1);
                  setIsCopying((v) => !v);
                }}
                className="btn-transition inline-flex items-center gap-1 rounded-[6px] bg-[var(--accent)] px-2.5 py-1 text-[11px] font-medium text-[var(--on-accent)]"
              >
                {isCopying ? <Pause className="h-3 w-3" strokeWidth={1.5} /> : <Play className="h-3 w-3" strokeWidth={1.5} />}
                <span>{isCopying ? 'Pause' : 'Copy-paste Alu'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCopying(false);
                  setTeCopies(1);
                }}
                className="btn-transition surface-card rounded-[6px] px-2 py-1 text-[11px] text-[var(--ink-secondary)]"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 pt-1">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className={`btn-transition flex h-6 w-9 items-center justify-center rounded-[4px] border font-code text-[10px] ${
                  idx < teCopies
                    ? 'border-amber-500/50 bg-amber-500/20 text-[var(--semantic-warn)]'
                    : 'surface-card text-[var(--ink-muted)] opacity-50'
                }`}
              >
                {idx < teCopies ? 'ALU' : '·'}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
