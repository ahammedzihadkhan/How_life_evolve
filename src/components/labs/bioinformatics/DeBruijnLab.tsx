import { useMemo, useState } from 'react';
import { RotateCcw, StepForward } from 'lucide-react';

const PRESETS = [
  { id: 'repeat', label: 'Tandem Repeat Tangle (k=3 tangled, k=5 clean)', seq: 'ATGGATGCAATGGTAG' },
  { id: 'simple', label: 'Simple Unbranched Contig', seq: 'CATGATCGCTAGGCTA' },
];

export function DeBruijnLab() {
  const [seq, setSeq] = useState(PRESETS[0].seq);
  const [k, setK] = useState(3);
  const [walkStep, setWalkStep] = useState(0);

  const clean = useMemo(() => seq.toUpperCase().replace(/[^ATGC]/g, '').slice(0, 22) || 'ATGGATGCAATGG', [seq]);

  const graph = useMemo(() => {
    const kLen = Math.min(k, clean.length - 1);
    const nodeSet = new Set<string>();
    const edges: { from: string; to: string; kmer: string; idx: number }[] = [];

    for (let i = 0; i <= clean.length - kLen; i++) {
      const kmer = clean.slice(i, i + kLen);
      const from = kmer.slice(0, kLen - 1);
      const to = kmer.slice(1);
      nodeSet.add(from);
      nodeSet.add(to);
      edges.push({ from, to, kmer, idx: i });
    }

    const uniqueNodes = Array.from(nodeSet);
    const outDegree: Record<string, number> = {};
    const inDegree: Record<string, number> = {};
    edges.forEach((e) => {
      outDegree[e.from] = (outDegree[e.from] ?? 0) + 1;
      inDegree[e.to] = (inDegree[e.to] ?? 0) + 1;
    });

    const width = 560;
    const height = 280;
    const cx = width / 2;
    const cy = height / 2;
    const rx = 205;
    const ry = 98;

    const coords: Record<string, { x: number; y: number }> = {};
    uniqueNodes.forEach((nd, idx) => {
      const angle = (idx / uniqueNodes.length) * Math.PI * 2 - Math.PI / 2;
      coords[nd] = { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
    });

    const repeats = uniqueNodes.filter((n) => (outDegree[n] ?? 0) > 1 || (inDegree[n] ?? 0) > 1);
    return { nodes: uniqueNodes, edges, coords, repeats, width, height, outDegree };
  }, [clean, k]);

  const maxWalk = graph.edges.length;
  const effectiveWalk = Math.min(walkStep, maxWalk);
  const assembled = useMemo(() => {
    if (effectiveWalk === 0) return '';
    let str = graph.edges[0]?.from ?? '';
    for (let i = 0; i < effectiveWalk; i++) {
      const e = graph.edges[i];
      if (e) str += e.to.slice(-1);
    }
    return str;
  }, [graph.edges, effectiveWalk]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSeq(p.seq);
                setWalkStep(0);
              }}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${seq === p.seq
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWalkStep((w) => Math.min(maxWalk, w + 1))}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:opacity-90"
          >
            <StepForward className="h-4 w-4" strokeWidth={1.5} />
            <span>Eulerian step +1</span>
          </button>
          <button
            type="button"
            onClick={() => setWalkStep(maxWalk)}
            className="btn-transition surface-raised inline-flex min-h-9 items-center rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            Assemble all
          </button>
          <button
            type="button"
            onClick={() => setWalkStep(0)}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
            Target genome fragment (chopped into k-mers)
          </label>
          <input
            type="text"
            value={seq}
            onChange={(e) => {
              setSeq(e.target.value);
              setWalkStep(0);
            }}
            className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs uppercase text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="surface-raised rounded-[12px] p-3">
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>k-mer size (k)</span>
            <span className="text-[var(--accent)] tabular-nums">
              k = {k} (nodes = {k - 1}-mer)
            </span>
          </div>
          <input
            type="range"
            min={3}
            max={6}
            value={k}
            onChange={(e) => {
              setK(Number(e.target.value));
              setWalkStep(0);
            }}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="surface-card overflow-x-auto rounded-[12px] p-3">
        <svg viewBox={`0 0 ${graph.width} ${graph.height}`} className="mx-auto block w-full max-w-[580px]">
          <defs>
            <marker id="dbg-arrow" markerWidth="8" markerHeight="8" refX="19" refY="3" orient="auto">
              <path d="M0,0 L0,6 L7,3 z" fill="#78756e" />
            </marker>
            <marker id="dbg-arrow-active" markerWidth="8" markerHeight="8" refX="19" refY="3" orient="auto">
              <path d="M0,0 L0,6 L7,3 z" fill="#1b6b56" />
            </marker>
          </defs>

          {graph.edges.map((e, idx) => {
            const p1 = graph.coords[e.from];
            const p2 = graph.coords[e.to];
            if (!p1 || !p2) return null;
            const visited = idx < effectiveWalk;
            const isCurrent = idx === effectiveWalk - 1;
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const offset = ((idx % 3) - 1) * 14 + 12;
            const cx = mx - dy * 0.14 + offset * 0.25;
            const cy = my + dx * 0.14 + offset * 0.25;

            return (
              <path
                key={`${e.from}-${e.to}-${idx}`}
                d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
                fill="none"
                stroke={isCurrent ? '#d97706' : visited ? 'var(--accent)' : '#8c887e'}
                strokeWidth={isCurrent ? 3 : visited ? 2.4 : 1.4}
                strokeOpacity={visited ? 0.95 : 0.45}
                markerEnd={visited ? 'url(#dbg-arrow-active)' : 'url(#dbg-arrow)'}
              />
            );
          })}

          {graph.nodes.map((nd) => {
            const pos = graph.coords[nd];
            const isRepeat = graph.repeats.includes(nd);
            return (
              <g key={nd} transform={`translate(${pos.x}, ${pos.y})`}>
                <circle
                  r={20}
                  fill={isRepeat ? 'rgba(217,119,6,0.14)' : 'var(--bg-card)'}
                  stroke={isRepeat ? '#d97706' : 'var(--accent)'}
                  strokeWidth={2}
                />
                <text textAnchor="middle" dy="4" fill="var(--ink-primary)" className="font-code text-[10px] font-medium">
                  {nd}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="surface-raised rounded-[12px] p-4 text-xs">
          <div className="mb-1 font-medium text-[var(--ink-primary)] tabular-nums">
            Graph analysis ({graph.nodes.length} nodes, {graph.edges.length} edges)
          </div>
          <p className="prose-reading text-[var(--ink-secondary)]">
            {graph.repeats.length > 0
              ? `Amber repeat hubs detected (${graph.repeats.join(', ')}). Increase k to untangle the crossroads.`
              : 'Zero repeat hubs: the graph untangled into a clean linear path.'}
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 text-xs">
          <div className="mb-1 font-medium text-[var(--accent)] tabular-nums">
            Assembled contig (step {effectiveWalk}/{maxWalk})
          </div>
          <div className="font-code break-all text-sm font-medium text-[var(--ink-primary)]">
            {assembled || 'Click "Eulerian step +1" above to walk the edges.'}
          </div>
        </div>
      </div>
    </div>
  );
}
