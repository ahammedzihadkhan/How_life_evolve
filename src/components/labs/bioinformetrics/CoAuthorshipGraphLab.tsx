import { useMemo, useState } from 'react';
import { RotateCcw, UserMinus } from 'lucide-react';

interface AuthorNode {
  id: string;
  name: string;
  lab: string;
  x: number;
  y: number;
}

const AUTHORS: AuthorNode[] = [
  { id: 'A1', name: 'Dr. Rahim', lab: 'Genomics Lab', x: 95, y: 70 },
  { id: 'A2', name: 'Sumaiya', lab: 'Genomics Lab', x: 75, y: 165 },
  { id: 'A3', name: 'Tanvir', lab: 'Genomics Lab', x: 165, y: 120 },
  { id: 'A4', name: 'Nusrat', lab: 'Genomics Lab', x: 120, y: 225 },
  { id: 'B1', name: 'Dr. Karim (Bridge)', lab: 'Cross-Domain', x: 275, y: 135 },
  { id: 'C1', name: 'Mehedi', lab: 'AI-Biology', x: 385, y: 80 },
  { id: 'C2', name: 'Farhana', lab: 'AI-Biology', x: 390, y: 195 },
  { id: 'C3', name: 'Sakib', lab: 'AI-Biology', x: 470, y: 135 },
  { id: 'C4', name: 'Mithila', lab: 'AI-Biology', x: 475, y: 230 },
];

const INITIAL_EDGES: [string, string][] = [
  ['A1', 'A2'],
  ['A1', 'A3'],
  ['A2', 'A3'],
  ['A2', 'A4'],
  ['A3', 'A4'],
  ['A3', 'B1'],
  ['B1', 'C1'],
  ['B1', 'C2'],
  ['C1', 'C2'],
  ['C1', 'C3'],
  ['C2', 'C3'],
  ['C2', 'C4'],
  ['C3', 'C4'],
];

export function CoAuthorshipGraphLab() {
  const [metric, setMetric] = useState<'degree' | 'betweenness' | 'closeness'>('betweenness');
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string>('B1');
  const [extraBridge, setExtraBridge] = useState(false);

  const activeData = useMemo(() => {
    const activeNodes = AUTHORS.filter((n) => !removedIds.includes(n.id));
    const activeSet = new Set(activeNodes.map((n) => n.id));
    const allEdges = extraBridge ? [...INITIAL_EDGES, ['A1', 'C1'] as [string, string]] : INITIAL_EDGES;
    const edges = allEdges.filter(([u, v]) => activeSet.has(u) && activeSet.has(v));

    const adj: Record<string, string[]> = {};
    activeNodes.forEach((n) => (adj[n.id] = []));
    edges.forEach(([u, v]) => {
      adj[u].push(v);
      adj[v].push(u);
    });

    const betweenness: Record<string, number> = {};
    const closeness: Record<string, number> = {};
    activeNodes.forEach((n) => {
      betweenness[n.id] = 0;
      closeness[n.id] = 0;
    });

    let reachablePairs = 0;
    let sumDist = 0;

    for (const s of activeNodes) {
      const stack: string[] = [];
      const pred: Record<string, string[]> = {};
      const sigma: Record<string, number> = {};
      const dist: Record<string, number> = {};
      activeNodes.forEach((n) => {
        pred[n.id] = [];
        sigma[n.id] = 0;
        dist[n.id] = -1;
      });
      sigma[s.id] = 1;
      dist[s.id] = 0;
      const queue = [s.id];

      while (queue.length > 0) {
        const v = queue.shift()!;
        stack.push(v);
        for (const w of adj[v]) {
          if (dist[w] < 0) {
            queue.push(w);
            dist[w] = dist[v] + 1;
          }
          if (dist[w] === dist[v] + 1) {
            sigma[w] += sigma[v];
            pred[w].push(v);
          }
        }
      }

      let distSum = 0;
      let reach = 0;
      activeNodes.forEach((t) => {
        if (t.id !== s.id && dist[t.id] > 0) {
          reachablePairs++;
          sumDist += dist[t.id];
          distSum += dist[t.id];
          reach++;
        }
      });
      closeness[s.id] = distSum > 0 ? reach / distSum : 0;

      const delta: Record<string, number> = {};
      activeNodes.forEach((n) => (delta[n.id] = 0));
      while (stack.length > 0) {
        const w = stack.pop()!;
        for (const v of pred[w]) {
          delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
        }
        if (w !== s.id) betweenness[w] += delta[w] / 2;
      }
    }

    const visited = new Set<string>();
    let components = 0;
    for (const n of activeNodes) {
      if (visited.has(n.id)) continue;
      components++;
      const q = [n.id];
      visited.add(n.id);
      while (q.length > 0) {
        const u = q.shift()!;
        for (const v of adj[u]) {
          if (!visited.has(v)) {
            visited.add(v);
            q.push(v);
          }
        }
      }
    }

    const avgPath = reachablePairs > 0 ? sumDist / reachablePairs : 0;
    return { activeNodes, edges, adj, betweenness, closeness, components, avgPath };
  }, [removedIds, extraBridge]);

  const selectedAuthor = AUTHORS.find((a) => a.id === selectedId) ?? AUTHORS[4];
  const isSelectedRemoved = removedIds.includes(selectedAuthor.id);

  function getScore(id: string): number {
    if (metric === 'degree') return activeData.adj[id]?.length ?? 0;
    if (metric === 'betweenness') return activeData.betweenness[id] ?? 0;
    return activeData.closeness[id] ?? 0;
  }

  const maxScore = Math.max(0.01, ...activeData.activeNodes.map((n) => getScore(n.id)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'degree' as const, label: 'Degree (direct ties)' },
            { id: 'betweenness' as const, label: 'Betweenness (bridges)' },
            { id: 'closeness' as const, label: 'Closeness (reach)' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetric(m.id)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${metric === m.id
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                  : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
                }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setExtraBridge((v) => !v)}
            className="btn-transition min-h-9 rounded-[8px] border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-[var(--semantic-warn)] hover:bg-amber-500/15"
          >
            {extraBridge ? 'Remove backup edge (A1–C1)' : '+ Add backup bridge (A1–C1)'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRemovedIds([]);
              setExtraBridge(false);
            }}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="surface-card overflow-x-auto rounded-[12px] p-3">
        <svg viewBox="0 0 550 265" className="mx-auto block w-full max-w-[560px]">
          {activeData.edges.map(([u, v]) => {
            const n1 = AUTHORS.find((a) => a.id === u)!;
            const n2 = AUTHORS.find((a) => a.id === v)!;
            const hl = u === selectedId || v === selectedId;
            return (
              <line
                key={`${u}-${v}`}
                x1={n1.x}
                y1={n1.y}
                x2={n2.x}
                y2={n2.y}
                stroke={hl ? '#1b6b56' : '#8c887e'}
                strokeWidth={hl ? 2.8 : 1.5}
                strokeOpacity={hl ? 0.9 : 0.45}
              />
            );
          })}

          {AUTHORS.map((nd) => {
            const removed = removedIds.includes(nd.id);
            const score = removed ? 0 : getScore(nd.id);
            const ratio = score / maxScore;
            const radius = removed ? 12 : 14 + ratio * 13;
            const isSel = nd.id === selectedId;

            return (
              <g key={nd.id} onClick={() => setSelectedId(nd.id)} className="cursor-pointer">
                <circle
                  cx={nd.x}
                  cy={nd.y}
                  r={radius}
                  fill={removed ? '#d6d2c8' : ratio > 0.65 ? '#d97706' : '#1b6b56'}
                  fillOpacity={removed ? 0.35 : 0.92}
                  stroke={isSel ? '#2563eb' : 'var(--bg-card)'}
                  strokeWidth={isSel ? 3 : 1.5}
                />
                <text x={nd.x} y={nd.y + 4} textAnchor="middle" className="pointer-events-none fill-white text-[10px] font-medium">
                  {nd.id}
                </text>
                <text x={nd.x} y={nd.y + radius + 12} textAnchor="middle" fill="var(--ink-secondary)" className="pointer-events-none text-[10px] font-medium">
                  {nd.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="surface-raised rounded-[12px] p-4 text-xs">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-medium text-[var(--ink-primary)]">
              Selected: {selectedAuthor.name} ({selectedAuthor.lab})
            </span>
            <button
              type="button"
              onClick={() =>
                setRemovedIds((prev) =>
                  prev.includes(selectedAuthor.id) ? prev.filter((id) => id !== selectedAuthor.id) : [...prev, selectedAuthor.id]
                )
              }
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-[var(--semantic-neg)] hover:bg-rose-500/15"
            >
              <UserMinus className="h-4 w-4" strokeWidth={1.5} />
              <span>{isSelectedRemoved ? 'Restore node' : 'Remove node'}</span>
            </button>
          </div>

          {!isSelectedRemoved ? (
            <div className="font-code text-[var(--ink-secondary)] tabular-nums">
              Degree: {activeData.adj[selectedAuthor.id]?.length ?? 0} | Betweenness:{' '}
              {(activeData.betweenness[selectedAuthor.id] ?? 0).toFixed(1)} | Closeness:{' '}
              {(activeData.closeness[selectedAuthor.id] ?? 0).toFixed(2)}
            </div>
          ) : (
            <div className="text-[var(--semantic-neg)]">This researcher is currently removed from the graph.</div>
          )}
        </div>

        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 text-xs">
          <div className="font-medium text-[var(--accent)] tabular-nums">
            Connected components: {activeData.components} · Avg path length: {activeData.avgPath.toFixed(2)}
          </div>
          <p className="prose-reading mt-1 text-[var(--ink-secondary)]">
            {activeData.components > 1
              ? 'Fragmented: removing the bridge researcher split the scientific network into isolated islands.'
              : 'All labs remain connected. Try removing Dr. Karim (B1) to observe bridge fragility.'}
          </p>
        </div>
      </div>
    </div>
  );
}
