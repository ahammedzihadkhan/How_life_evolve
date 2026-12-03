import { useMemo, useState } from 'react';

interface PaperNode {
  id: string;
  label: string;
  topic: 'Genomics' | 'AI-Structure';
  refs: string[];
  citers: string[];
  x: number;
  y: number;
}

const PAPERS: PaperNode[] = [
  { id: 'P1', label: 'AlphaFold2 (2021)', topic: 'AI-Structure', refs: ['R1', 'R2', 'R3', 'R4'], citers: ['C1', 'C2', 'C3', 'C4', 'C5'], x: 110, y: 80 },
  { id: 'P2', label: 'RoseTTAFold (2021)', topic: 'AI-Structure', refs: ['R1', 'R2', 'R3', 'R5'], citers: ['C1', 'C2', 'C3', 'C6'], x: 205, y: 120 },
  { id: 'P3', label: 'ESMFold (2023)', topic: 'AI-Structure', refs: ['R2', 'R3', 'R6'], citers: ['C2', 'C3', 'C4', 'C7'], x: 125, y: 195 },
  { id: 'P4', label: 'DESeq2 RNA-Seq (2014)', topic: 'Genomics', refs: ['R7', 'R8', 'R9'], citers: ['C8', 'C9', 'C10', 'C11'], x: 385, y: 85 },
  { id: 'P5', label: 'Seurat scRNA-Seq (2019)', topic: 'Genomics', refs: ['R7', 'R8', 'R10'], citers: ['C8', 'C9', 'C10', 'C5'], x: 445, y: 185 },
  { id: 'P6', label: 'Scanpy Atlas (2018)', topic: 'Genomics', refs: ['R8', 'R10', 'R11'], citers: ['C9', 'C10', 'C11', 'C5'], x: 335, y: 200 },
];

export function ScienceMappingLab() {
  const [mode, setMode] = useState<'coupling' | 'cocitation'>('coupling');
  const [normType, setNormType] = useState<'raw' | 'jaccard' | 'cosine'>('cosine');
  const [threshold, setThreshold] = useState(0.25);
  const [selectedPair, setSelectedPair] = useState<[string, string]>(['P1', 'P2']);

  const edges = useMemo(() => {
    const list: { u: string; v: string; raw: number; norm: number; shared: string[] }[] = [];
    for (let i = 0; i < PAPERS.length; i++) {
      for (let j = i + 1; j < PAPERS.length; j++) {
        const a = PAPERS[i];
        const b = PAPERS[j];
        const setA = mode === 'coupling' ? a.refs : a.citers;
        const setB = mode === 'coupling' ? b.refs : b.citers;
        const shared = setA.filter((x) => setB.includes(x));
        const raw = shared.length;
        if (raw === 0) continue;

        let norm = raw;
        if (normType === 'jaccard') {
          const union = new Set([...setA, ...setB]).size;
          norm = raw / union;
        } else if (normType === 'cosine') {
          norm = raw / Math.sqrt(setA.length * setB.length);
        } else {
          norm = raw / 5;
        }
        list.push({ u: a.id, v: b.id, raw, norm, shared });
      }
    }
    return list;
  }, [mode, normType]);

  const visibleEdges = edges.filter((e) => e.norm >= threshold);

  const inspectedEdge = edges.find(
    (e) => (e.u === selectedPair[0] && e.v === selectedPair[1]) || (e.u === selectedPair[1] && e.v === selectedPair[0])
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('coupling')}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${mode === 'coupling'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
              }`}
          >
            Bibliographic coupling (shared refs)
          </button>
          <button
            type="button"
            onClick={() => setMode('cocitation')}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${mode === 'cocitation'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
              }`}
          >
            Co-citation network (shared citers)
          </button>
        </div>

        <div className="flex gap-1.5">
          {(['cosine', 'jaccard', 'raw'] as const).map((nt) => (
            <button
              key={nt}
              type="button"
              onClick={() => setNormType(nt)}
              className={`btn-transition rounded-[8px] border px-2.5 py-1 text-xs font-medium capitalize ${normType === nt
                ? 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]'
                : 'surface-card text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
            >
              {nt}
            </button>
          ))}
        </div>
      </div>

      <div className="surface-raised rounded-[12px] p-3.5">
        <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
          <span>Similarity threshold</span>
          <span className="text-[var(--accent)] tabular-nums">
            ≥ {threshold.toFixed(2)} ({visibleEdges.length} edges visible)
          </span>
        </div>
        <input type="range" min={0.1} max={0.85} step={0.05} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
      </div>

      <div className="surface-card overflow-x-auto rounded-[12px] p-3">
        <svg viewBox="0 0 550 250" className="mx-auto block w-full max-w-[560px]">
          <ellipse cx={150} cy={135} rx={115} ry={95} fill="rgba(27, 107, 86, 0.08)" stroke="rgba(27, 107, 86, 0.28)" strokeDasharray="4 4" />
          <ellipse cx={390} cy={145} rx={115} ry={92} fill="rgba(217, 119, 6, 0.08)" stroke="rgba(217, 119, 6, 0.28)" strokeDasharray="4 4" />

          {visibleEdges.map((e) => {
            const p1 = PAPERS.find((p) => p.id === e.u)!;
            const p2 = PAPERS.find((p) => p.id === e.v)!;
            const isSel = (e.u === selectedPair[0] && e.v === selectedPair[1]) || (e.u === selectedPair[1] && e.v === selectedPair[0]);
            return (
              <g key={`${e.u}-${e.v}`} onClick={() => setSelectedPair([e.u, e.v])} className="cursor-pointer">
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={isSel ? '#2563eb' : '#1b6b56'} strokeWidth={1.5 + e.norm * 5} strokeOpacity={isSel ? 0.95 : 0.48} />
                <text x={(p1.x + p2.x) / 2} y={(p1.y + p2.y) / 2 - 4} textAnchor="middle" fill="var(--ink-secondary)" className="font-code text-[10px] font-medium">
                  {e.norm.toFixed(2)}
                </text>
              </g>
            );
          })}

          {PAPERS.map((p) => {
            const isClusterA = p.topic === 'AI-Structure';
            return (
              <g key={p.id}>
                <circle cx={p.x} cy={p.y} r={18} fill={isClusterA ? '#1b6b56' : '#b45309'} stroke="var(--bg-card)" strokeWidth={2} />
                <text x={p.x} y={p.y + 4} textAnchor="middle" className="font-code fill-white text-[11px] font-medium">
                  {p.id}
                </text>
                <text x={p.x} y={p.y + 30} textAnchor="middle" fill="var(--ink-primary)" className="text-[10px] font-medium">
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 text-xs">
        {inspectedEdge ? (
          <div>
            <div className="font-medium text-[var(--accent)]">
              Edge ({inspectedEdge.u} ↔ {inspectedEdge.v}), {' '}
              {mode === 'coupling' ? 'Shared outgoing references' : 'Shared incoming citers'}:{' '}
              <span className="font-code">{inspectedEdge.shared.join(', ')}</span>
            </div>
            <p className="prose-reading mt-1 text-[var(--ink-secondary)]">
              Raw overlap: {inspectedEdge.raw} · {normType} score: {inspectedEdge.norm.toFixed(3)}. Notice how co-citation reveals cross-cluster bridge paper C5.
            </p>
          </div>
        ) : (
          <span className="text-[var(--ink-secondary)]">
            Click any edge connecting two papers to inspect shared references or citers.
          </span>
        )}
      </div>
    </div>
  );
}
