import { useMemo, useState } from 'react';

export function CellularBudgetLab() {
  const [organism, setOrganism] = useState<'bacteria' | 'mammal'>('bacteria');
  const [exonLen, setExonLen] = useState(1200);
  const [intronLen, setIntronLen] = useState(0);
  const [protCopies, setProtCopies] = useState(4000);

  const budget = useMemo(() => {
    const cellTotalAtp = organism === 'bacteria' ? 2.5e10 : 1.0e15;
    const neDriftFloor = organism === 'bacteria' ? 1e-8 : 1e-4;
    const cDna = (exonLen + intronLen) * 101;
    const cRna = (exonLen + intronLen) * 30 * 25;
    const cProt = Math.round(exonLen / 3) * protCopies * 32;
    const total = cDna + cRna + cProt;
    const sc = total / cellTotalAtp;
    const visibleToSelection = sc > neDriftFloor;
    return { cDna, cRna, cProt, total, sc, neDriftFloor, visibleToSelection };
  }, [organism, exonLen, intronLen, protCopies]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setOrganism('bacteria');
            setIntronLen(0);
          }}
          className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${
            organism === 'bacteria'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
              : 'surface-card text-[var(--ink-secondary)]'
          }`}
        >
          E. coli cell (C_T = 2.5×10^10 ATP · Ne ~ 10^8)
        </button>
        <button
          type="button"
          onClick={() => {
            setOrganism('mammal');
            setIntronLen(15000);
          }}
          className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${
            organism === 'mammal'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
              : 'surface-card text-[var(--ink-secondary)]'
          }`}
        >
          Human somatic cell (C_T = 10^15 ATP · Ne ~ 10^4)
        </button>
      </div>

      <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-3">
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Exon coding bp</span>
            <span className="font-code tabular-nums">{exonLen} bp</span>
          </div>
          <input type="range" min={300} max={4500} step={300} value={exonLen} onChange={(e) => setExonLen(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Intron length added</span>
            <span className="font-code text-[var(--semantic-warn)] tabular-nums">{intronLen.toLocaleString()} bp</span>
          </div>
          <input type="range" min={0} max={30000} step={500} value={intronLen} onChange={(e) => setIntronLen(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Protein copies / cell</span>
            <span className="font-code text-[var(--accent)] tabular-nums">{protCopies.toLocaleString()}</span>
          </div>
          <input type="range" min={100} max={25000} step={500} value={protCopies} onChange={(e) => setProtCopies(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 text-xs">
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">DNA replication bill</div>
          <div className="mt-0.5 font-code text-base font-medium text-[var(--ink-primary)] tabular-nums">{(budget.cDna / 1e6).toFixed(2)}M ATP</div>
        </div>
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">mRNA synthesis bill</div>
          <div className="mt-0.5 font-code text-base font-medium text-[var(--semantic-warn)] tabular-nums">{(budget.cRna / 1e6).toFixed(2)}M ATP</div>
        </div>
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">Protein translation bill</div>
          <div className="mt-0.5 font-code text-base font-medium text-[var(--accent)] tabular-nums">{(budget.cProt / 1e6).toFixed(2)}M ATP</div>
        </div>
      </div>

      <div
        className={`rounded-[12px] border p-4 text-xs ${
          budget.visibleToSelection
            ? 'border-[var(--accent)]/30 bg-[var(--accent-soft)]'
            : 'surface-raised'
        }`}
      >
        <div className="font-medium text-[var(--ink-primary)] tabular-nums">
          Selective cost s_c = ΔC / C_cell = {budget.sc.toExponential(2)} vs Drift Floor {budget.neDriftFloor.toExponential(0)}
        </div>
        <p className="prose-reading mt-1 text-[var(--ink-secondary)]">
          {budget.visibleToSelection
            ? 'Above drift barrier: natural selection actively prunes extraneous energy load (and introns if spurious).'
            : 'Beneath drift barrier: bioenergetic cost is invisible to selection inside this giant energy budget, letting bloated introns drift harmlessly.'}
        </p>
      </div>
    </div>
  );
}
