import { useMemo, useState } from 'react';
import { Plus, RotateCcw, TrendingUp } from 'lucide-react';

const DEFAULT_PAPERS = [52, 41, 29, 18, 14, 11, 8, 5, 2, 1];

export function HIndexSimulatorLab() {
  const [citations, setCitations] = useState<number[]>(DEFAULT_PAPERS);
  const [showGCore, setShowGCore] = useState(true);

  const metrics = useMemo(() => {
    const sorted = [...citations].sort((a, b) => b - a);
    let h = 0;
    let cumSum = 0;
    let g = 0;
    for (let i = 0; i < sorted.length; i++) {
      const rank = i + 1;
      if (sorted[i] >= rank) h = rank;
      cumSum += sorted[i];
      if (cumSum >= rank * rank) g = rank;
    }
    const i10 = sorted.filter((c) => c >= 10).length;
    const total = sorted.reduce((a, b) => a + b, 0);
    const mean = sorted.length > 0 ? total / sorted.length : 0;
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length === 0 ? 0 : sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

    return { sorted, h, g, i10, total, mean, median };
  }, [citations]);

  function updatePaper(idx: number, delta: number) {
    setCitations((prev) => {
      const sortedIdx = [...prev].sort((a, b) => b - a);
      sortedIdx[idx] = Math.max(0, sortedIdx[idx] + delta);
      return sortedIdx;
    });
  }

  const maxBar = Math.max(20, ...metrics.sorted);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCitations((prev) => [...prev, 12])}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:opacity-90"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            <span>Add paper (+12 cites)</span>
          </button>

          <button
            type="button"
            onClick={() => setCitations((prev) => [600, ...prev.slice(1)])}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-[var(--semantic-warn)] hover:bg-amber-500/15"
          >
            <TrendingUp className="h-4 w-4" strokeWidth={1.5} />
            <span>Inject 1 superstar paper (600 cites)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGCore((v) => !v)}
            className="btn-transition surface-raised min-h-9 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            g-index highlight: {showGCore ? 'On' : 'Off'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCitations(DEFAULT_PAPERS)}
          className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
          <span>Reset</span>
        </button>
      </div>

      <div className="surface-card rounded-[12px] p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>Use + / − below any bar to edit citations</span>
          <span>Moss = h-core · Amber = g-core expansion</span>
        </div>

        <div className="relative flex min-h-[210px] items-end gap-2 overflow-x-auto pb-2 pt-4">
          {metrics.sorted.slice(0, 14).map((c, idx) => {
            const rank = idx + 1;
            const inH = rank <= metrics.h;
            const inG = showGCore && rank <= metrics.g;
            const barHeight = Math.max(8, Math.round((c / maxBar) * 145));

            return (
              <div key={idx} className="flex min-w-[44px] flex-1 flex-col items-center justify-end gap-1.5">
                <span className="font-code text-[11px] font-medium text-[var(--ink-primary)] tabular-nums">{c}</span>
                <div
                  style={{ height: `${barHeight}px` }}
                  className={`w-full max-w-[38px] rounded-t-[4px] transition-[height,background-color] duration-200 ${inH ? 'bg-[var(--accent)]' : inG ? 'bg-amber-500' : 'bg-[var(--hairline-strong)]'
                    }`}
                />
                <span className="text-[11px] font-medium text-[var(--ink-muted)] tabular-nums">#{rank}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => updatePaper(idx, -3)}
                    aria-label={`Decrease paper ${rank} citations`}
                    className="btn-transition surface-raised h-6 w-6 rounded-[4px] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePaper(idx, 3)}
                    aria-label={`Increase paper ${rank} citations`}
                    className="btn-transition surface-raised h-6 w-6 rounded-[4px] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3">
          <div className="text-xs text-[var(--accent)]">h-index</div>
          <div className="mt-0.5 text-xl font-medium text-[var(--ink-primary)] tabular-nums">{metrics.h}</div>
        </div>
        <div className="rounded-[12px] border border-amber-500/30 bg-amber-500/10 p-3">
          <div className="text-xs text-[var(--semantic-warn)]">g-index</div>
          <div className="mt-0.5 text-xl font-medium text-[var(--ink-primary)] tabular-nums">{metrics.g}</div>
        </div>
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-xs text-[var(--ink-muted)]">i10-index</div>
          <div className="mt-0.5 text-xl font-medium text-[var(--ink-primary)] tabular-nums">{metrics.i10}</div>
        </div>
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-xs text-[var(--ink-muted)]">Mean (skewed)</div>
          <div className="mt-0.5 text-xl font-medium text-[var(--ink-primary)] tabular-nums">{metrics.mean.toFixed(1)}</div>
        </div>
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-xs text-[var(--ink-muted)]">Median</div>
          <div className="mt-0.5 text-xl font-medium text-[var(--ink-primary)] tabular-nums">{metrics.median.toFixed(1)}</div>
        </div>
      </div>
    </div>
  );
}
