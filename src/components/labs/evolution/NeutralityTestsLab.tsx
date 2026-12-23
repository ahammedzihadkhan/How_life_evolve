import { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

const PRESETS = [
  { id: 'neutral', label: 'Neutral Equilibrium', sfs: [12, 6, 4, 3, 2, 2, 1, 1, 1] },
  { id: 'sweep', label: 'Selective Sweep (Singletons)', sfs: [24, 3, 1, 0, 0, 0, 0, 0, 0] },
  { id: 'hla', label: 'HLA Balancing Selection', sfs: [2, 2, 3, 6, 10, 5, 2, 1, 1] },
];

export function NeutralityTestsLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [presetId, setPresetId] = useState('neutral');
  const [sfs, setSfs] = useState<number[]>(PRESETS[0].sfs);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || !isInView) return;
    const order = ['neutral', 'sweep', 'hla'];
    const id = window.setInterval(() => {
      setPresetId((cur) => {
        const nextIdx = (order.indexOf(cur) + 1) % order.length;
        const nextPreset = PRESETS[nextIdx];
        setSfs([...nextPreset.sfs]);
        return nextPreset.id;
      });
    }, 1350);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  const stats = useMemo(() => {
    const n = 10;
    const S = sfs.reduce((a, b) => a + b, 0);
    const a1 = Array.from({ length: n - 1 }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b, 0);
    const thetaW = S / a1;
    const pi = sfs.reduce((sum, cnt, idx) => {
      const k = idx + 1;
      return sum + cnt * ((2 * k * (n - k)) / (n * (n - 1)));
    }, 0);
    const approxSd = Math.max(0.6, Math.sqrt(Math.max(1, S)) * 0.45);
    const tajimaD = (pi - thetaW) / approxSd;

    const regime =
      tajimaD < -1.1
        ? 'Singleton excess (D < 0), Selective Sweep or Recent Population Growth'
        : tajimaD > 1.1
          ? 'Intermediate-frequency excess (D > 0), Balancing Selection (e.g. HLA) or Bottleneck'
          : 'Matches 1/i Neutral Coalescent Expectation (D ≈ 0)';

    return { S, thetaW, pi, tajimaD, regime };
  }, [sfs]);

  const maxBin = Math.max(10, ...sfs);

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                setPresetId(p.id);
                setSfs([...p.sfs]);
              }}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${presetId === p.id
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
        >
          {playing ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
          <span>{playing ? 'Pause cycle' : 'Animate regime transitions'}</span>
        </button>
      </div>

      <div className="surface-card rounded-[12px] p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>Unfolded Site Frequency Spectrum (n = 10 chromosomes)</span>
          <span>Click + / − to adjust SNP count per bin</span>
        </div>
        <div className="flex min-h-[165px] items-end gap-2 pt-3">
          {sfs.map((val, idx) => {
            const h = Math.max(6, Math.round((val / maxBin) * 105));
            const isSingleton = idx === 0;
            const isMid = idx >= 3 && idx <= 5;
            return (
              <div key={idx} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="font-code text-[11px] tabular-nums text-[var(--ink-primary)]">{val}</span>
                <div
                  style={{ height: `${h}px` }}
                  className={`w-full max-w-[36px] rounded-t-[4px] transition-[height] duration-300 ease-out ${isSingleton ? 'bg-amber-500' : isMid ? 'bg-[var(--accent)]' : 'bg-[var(--hairline-strong)]'
                    }`}
                />
                <span className="font-code text-[10px] text-[var(--ink-muted)]">{idx + 1}/10</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setSfs((prev) => prev.map((v, i) => (i === idx ? Math.max(0, v - 2) : v)))}
                    className="btn-transition surface-raised h-5 w-5 rounded text-[10px]"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => setSfs((prev) => prev.map((v, i) => (i === idx ? Math.min(35, v + 2) : v)))}
                    className="btn-transition surface-raised h-5 w-5 rounded text-[10px]"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 text-xs">
        <div className="surface-raised rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">Watterson thetaW</div>
          <div className="mt-0.5 text-base font-medium text-[var(--ink-primary)] tabular-nums">{stats.thetaW.toFixed(2)}</div>
        </div>
        <div className="surface-raised rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">Pairwise diversity pi</div>
          <div className="mt-0.5 text-base font-medium text-[var(--accent)] tabular-nums">{stats.pi.toFixed(2)}</div>
        </div>
        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3">
          <div className="text-[var(--accent)]">Estimated Tajima D</div>
          <div className="mt-0.5 text-base font-medium text-[var(--ink-primary)] tabular-nums">{stats.tajimaD >= 0 ? `+${stats.tajimaD.toFixed(2)}` : stats.tajimaD.toFixed(2)}</div>
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3.5 text-xs text-[var(--ink-secondary)]">
        <strong className="font-medium text-[var(--ink-primary)]">Diagnostic verdict:</strong> {stats.regime}
      </div>
    </div>
  );
}
