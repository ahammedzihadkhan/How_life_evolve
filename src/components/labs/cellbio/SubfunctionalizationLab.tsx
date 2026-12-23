import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

const TISSUES = ['Brain enhancer', 'Gut enhancer', 'Muscle enhancer'];
const WALK_STEPS: Array<{ a: boolean[]; b: boolean[] }> = [
  { a: [true, true, true], b: [true, true, true] },
  { a: [true, false, true], b: [true, true, true] },
  { a: [true, false, true], b: [false, true, true] },
  { a: [true, false, false], b: [false, true, true] },
];

export function SubfunctionalizationLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [copyA, setCopyA] = useState([true, false, true]);
  const [copyB, setCopyB] = useState([false, true, true]);
  const [codingA, setCodingA] = useState(true);
  const [codingB, setCodingB] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || !isInView) return;
    let stepIdx = 0;
    setCodingA(true);
    setCodingB(true);
    setCopyA(WALK_STEPS[0].a);
    setCopyB(WALK_STEPS[0].b);
    const id = window.setInterval(() => {
      stepIdx++;
      if (stepIdx >= WALK_STEPS.length) {
        setPlaying(false);
        return;
      }
      setCopyA(WALK_STEPS[stepIdx].a);
      setCopyB(WALK_STEPS[stepIdx].b);
    }, 850);
    return () => window.clearInterval(id);
  }, [playing, isInView]);

  const status = useMemo(() => {
    const anyDead = !codingA || !codingB || !copyA.some(Boolean) || !copyB.some(Boolean);
    const covered = TISSUES.every((_, idx) => (codingA && copyA[idx]) || (codingB && copyB[idx]));
    const redundantLeft = TISSUES.some((_, idx) => codingA && codingB && copyA[idx] && copyB[idx]);

    if (!covered) {
      return {
        label: 'Lethal loss (Purifying selection rejects mutant)',
        tone: 'border-rose-500/40 bg-rose-500/10 text-[var(--semantic-neg)]',
        detail: 'At least one essential tissue domain lacks an active functional gene copy.',
      };
    }
    if (anyDead) {
      return {
        label: 'Nonfunctionalization (Pseudogene)',
        tone: 'surface-raised text-[var(--ink-secondary)]',
        detail: 'One paralog became a dead pseudogene while the remaining ancestral copy handles all tissues.',
      };
    }
    if (!redundantLeft) {
      return {
        label: 'DDC Subfunctionalized Lock-In',
        tone: 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]',
        detail: 'Purely degenerative enhancer knockouts partitioned ancestral domains so neither paralog can ever be deleted.',
      };
    }
    return {
      label: 'Partial Redundancy State (Transitional)',
      tone: 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]',
      detail: 'Redundant motifs still buffer mutations; strike another orthogonal enhancer to reach full DDC lock-in.',
    };
  }, [copyA, copyB, codingA, codingB]);

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[var(--ink-secondary)]">
          Click regulatory motifs below to simulate neutral degenerative knockout mutations
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)] hover:opacity-90"
          >
            {playing ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
            <span>{playing ? 'Pause walk' : 'Animate DDC lock-in'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setCopyA([true, true, true]);
              setCopyB([true, true, true]);
              setCodingA(true);
              setCodingB(true);
            }}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            <span>Fresh duplication (All Active)</span>
          </button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {[
          { label: 'Paralog Copy A', arr: copyA, setArr: setCopyA, coding: codingA, setCoding: setCodingA },
          { label: 'Paralog Copy B', arr: copyB, setArr: setCopyB, coding: codingB, setCoding: setCodingB },
        ].map((cp) => (
          <div key={cp.label} className="surface-card rounded-[12px] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink-primary)]">{cp.label}</span>
              <button
                type="button"
                onClick={() => cp.setCoding(!cp.coding)}
                className={`btn-transition rounded-[6px] border px-2 py-0.5 font-code text-[11px] ${
                  cp.coding ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-rose-500/40 bg-rose-500/10 text-[var(--semantic-neg)]'
                }`}
              >
                Exon CDS: {cp.coding ? 'Intact' : 'Nonsense Null'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {TISSUES.map((t, idx) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => cp.setArr(cp.arr.map((v, i) => (i === idx ? !v : v)))}
                  className={`btn-transition rounded-[8px] border px-2 py-2 text-[11px] font-medium ${
                    cp.arr[idx] && cp.coding
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                      : 'surface-raised text-[var(--ink-muted)] line-through'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className={`rounded-[12px] border p-4 text-xs ${status.tone}`}>
        <div className="font-medium">{status.label}</div>
        <p className="prose-reading mt-1 text-[var(--ink-secondary)]">{status.detail}</p>
      </div>
    </div>
  );
}
