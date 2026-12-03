import { useState } from 'react';

export function HumanEvoCasesLab() {
  const [caseTab, setCaseTab] = useState<'opsin' | 'hla' | 'microbiome'>('opsin');
  const [opsinSwap, setOpsinSwap] = useState(false);
  const [pathogenPressure, setPathogenPressure] = useState(0.3);
  const [antibioticShock, setAntibioticShock] = useState(false);

  const hlaEq = 0.5;
  const hlaHeteroFit = (1 + pathogenPressure * 0.5).toFixed(2);

  const gutTax = antibioticShock
    ? [
        { name: 'Opportunistic Enterococcus', pct: 76 },
        { name: 'Bacteroides', pct: 12 },
        { name: 'Faecalibacterium', pct: 6 },
        { name: 'Bifidobacterium', pct: 6 },
      ]
    : [
        { name: 'Bacteroides', pct: 34 },
        { name: 'Faecalibacterium', pct: 28 },
        { name: 'Bifidobacterium', pct: 22 },
        { name: 'Roseburia', pct: 16 },
      ];

  const shannon = -gutTax.reduce((s, t) => {
    const p = t.pct / 100;
    return s + (p > 0 ? p * Math.log(p) : 0);
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'opsin' as const, label: 'X-chr Opsin Trichromacy' },
          { id: 'hla' as const, label: 'HLA Balancing Selection' },
          { id: 'microbiome' as const, label: 'Human Microbiome Diversity' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setCaseTab(t.id)}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
              caseTab === t.id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {caseTab === 'opsin' ? (
        <div className="space-y-3">
          <div className="surface-raised flex flex-wrap items-center justify-between gap-2 rounded-[12px] p-4 text-xs">
            <span className="font-medium text-[var(--ink-primary)]">Simulate unequal X-linked tandem crossover deletion:</span>
            <button
              type="button"
              onClick={() => setOpsinSwap((v) => !v)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 font-medium ${
                opsinSwap
                  ? 'border-rose-500/40 bg-rose-500/10 text-[var(--semantic-neg)]'
                  : 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              }`}
            >
              {opsinSwap ? 'Unequal Deletion (Dichromat XY Male)' : 'Intact Red + Green Opsins (Trichromat)'}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="surface-card rounded-[12px] p-3.5">
              <div className="text-[var(--ink-muted)]">Autosomal Chr 7</div>
              <div className="mt-1 font-medium text-blue-600 dark:text-blue-400">OPN1SW Blue (420 nm)</div>
            </div>
            <div className="surface-card rounded-[12px] p-3.5">
              <div className="text-[var(--ink-muted)]">X-Chr Locus 1</div>
              <div className="mt-1 font-medium text-[var(--semantic-neg)]">OPN1LW Red (560 nm)</div>
            </div>
            <div className="surface-card rounded-[12px] p-3.5">
              <div className="text-[var(--ink-muted)]">X-Chr Tandem Locus 2</div>
              <div className="mt-1 font-medium text-[var(--semantic-pos)]">
                {opsinSwap ? 'Deleted by unequal crossover' : 'OPN1MW Green (530 nm)'}
              </div>
            </div>
          </div>
        </div>
      ) : caseTab === 'hla' ? (
        <div className="space-y-3">
          <div className="surface-raised rounded-[12px] p-4">
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Pathogen heterozygote fitness advantage</span>
              <span className="font-code text-[var(--accent)] tabular-nums">w_Aa = {hlaHeteroFit}</span>
            </div>
            <input type="range" min={0.05} max={0.6} step={0.05} value={pathogenPressure} onChange={(e) => setPathogenPressure(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>
          <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 text-xs">
            <div className="font-medium text-[var(--accent)]">Overdominant equilibrium p_hat = {hlaEq.toFixed(2)}</div>
            <p className="prose-reading mt-1 text-[var(--ink-secondary)]">
              Because heterozygotes recognize twice as many viral peptides, HLA polymorphisms persist across chimpanzee and human lineages for &gt;6 million years (Saitou Ch. 9).
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="surface-raised flex items-center justify-between rounded-[12px] p-4 text-xs">
            <span>Perturb gut holobiont ecosystem:</span>
            <button
              type="button"
              onClick={() => setAntibioticShock((v) => !v)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 font-medium ${
                antibioticShock
                  ? 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]'
                  : 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              }`}
            >
              {antibioticShock ? 'Broad-Spectrum Antibiotic Shock (Dysbiosis)' : 'Balanced Commensal State'}
            </button>
          </div>
          <div className="surface-card rounded-[12px] p-4 space-y-2 text-xs">
            {gutTax.map((t) => (
              <div key={t.name} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[var(--ink-primary)]">{t.name}</span>
                  <span className="font-code tabular-nums text-[var(--ink-secondary)]">{t.pct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                  <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${t.pct}%` }} />
                </div>
              </div>
            ))}
            <div className="pt-2 font-code font-medium text-[var(--accent)] tabular-nums">
              Shannon Diversity H′ = {shannon.toFixed(2)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
