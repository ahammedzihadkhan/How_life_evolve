import { useEffect, useMemo, useState } from 'react';
import { Globe, Pause, Play, RefreshCw } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';
import { computeCoalescent, type CoalescentRes } from '../../../db/computeClient';
import { DrilldownInspector, type DrilldownPayload } from '../../DrilldownInspector';

function seededRng(seed: number) {
  let s = seed * 7919 + 104729;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

interface CoalNode {
  id: number;
  x: number;
  t: number;
  left?: CoalNode;
  right?: CoalNode;
  muts: number;
}

interface InternalCoalNode {
  id: number;
  x: number;
  t: number;
  lineagesK: number;
  waitObserved: number;
  expectedWait: number;
  leftMuts: number;
  rightMuts: number;
}

export function CoalescentTreeLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [nSamples, setNSamples] = useState(6);
  const [theta, setTheta] = useState(5.0);
  const [seed, setSeed] = useState(3);
  const [traceFrac, setTraceFrac] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [apiCoal, setApiCoal] = useState<CoalescentRes | null>(null);
  const [apiBusy, setApiBusy] = useState(false);
  const [apiStatusNote, setApiStatusNote] = useState<string | null>(null);

  const tree = useMemo(() => {
    const rng = seededRng(seed * 31 + nSamples * 17 + Math.round(theta * 10));
    const width = 560;
    const padX = 48;
    const stepX = (width - padX * 2) / Math.max(1, nSamples - 1);

    let active: CoalNode[] = Array.from({ length: nSamples }, (_, i) => ({
      id: i + 1,
      x: padX + i * stepX,
      t: 0,
      muts: 0,
    }));

    let currentTime = 0;
    let totalBranch = 0;
    let totalMuts = 0;
    let nextId = nSamples + 1;
    const internalNodes: InternalCoalNode[] = [];

    while (active.length > 1) {
      const k = active.length;
      const rate = (k * (k - 1)) / 2;
      const wait = -Math.log(Math.max(1e-6, rng())) / rate;
      currentTime += wait;
      totalBranch += k * wait;

      const idx1 = Math.floor(rng() * k);
      let idx2 = Math.floor(rng() * (k - 1));
      if (idx2 >= idx1) idx2++;

      const n1 = active[idx1];
      const n2 = active[idx2];

      const drawMuts = (len: number) => {
        const expected = (theta / 2) * len;
        let m = 0;
        let p = Math.exp(-expected);
        let sum = p;
        const u = rng();
        while (u > sum && m < 15) {
          m++;
          p = (p * expected) / m;
          sum += p;
        }
        return m;
      };

      n1.muts = drawMuts(currentTime - n1.t);
      n2.muts = drawMuts(currentTime - n2.t);
      totalMuts += n1.muts + n2.muts;

      const parent: CoalNode = {
        id: nextId++,
        x: (n1.x + n2.x) / 2,
        t: currentTime,
        left: n1,
        right: n2,
        muts: 0,
      };
      internalNodes.push({
        id: parent.id,
        x: parent.x,
        t: parent.t,
        lineagesK: k,
        waitObserved: wait,
        expectedWait: 1 / rate,
        leftMuts: n1.muts,
        rightMuts: n2.muts,
      });

      active = active.filter((_, idx) => idx !== idx1 && idx !== idx2);
      active.push(parent);
    }

    const root = active[0];
    const maxT = Math.max(0.5, root.t);
    const harmonic = Array.from({ length: nSamples - 1 }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b, 0);
    const watterson = totalMuts / harmonic;

    const edges: { x1: number; y1: number; x2: number; y2: number; muts: number }[] = [];
    const mapY = (t: number) => 210 - (t / maxT) * 170;

    function walk(node: CoalNode) {
      if (!node.left || !node.right) return;
      const py = mapY(node.t);
      const ly = mapY(node.left.t);
      const ry = mapY(node.right.t);
      edges.push({ x1: node.left.x, y1: ly, x2: node.left.x, y2: py, muts: node.left.muts });
      edges.push({ x1: node.right.x, y1: ry, x2: node.right.x, y2: py, muts: node.right.muts });
      edges.push({ x1: node.left.x, y1: py, x2: node.right.x, y2: py, muts: 0 });
      walk(node.left);
      walk(node.right);
    }
    walk(root);

    return { root, internalNodes, edges, maxT, totalBranch, totalMuts, watterson, mapY };
  }, [nSamples, theta, seed]);

  const activeNode =
    tree.internalNodes.find((n) => n.id === selectedNodeId) ??
    tree.internalNodes[tree.internalNodes.length - 1];

  const runFastApiCoalescent = async () => {
    setApiBusy(true);
    setApiStatusNote(null);
    const res = await computeCoalescent({
      sample_size: nSamples,
      theta,
      seed,
    });
    setApiBusy(false);
    if (res.ok && res.data) {
      setApiCoal(res.data);
      setApiStatusNote(
        `FastAPI verified: pi=${res.data.pi.toFixed(2)}, Tajima D=${res.data.tajimaD.toFixed(3)}`
      );
    } else {
      setApiCoal(null);
      setApiStatusNote('FastAPI backend offline; displaying local Kingman coalescent math.');
    }
  };

  const nodeDrilldown: DrilldownPayload = useMemo(() => {
    const k = activeNode.lineagesK;
    const pairs = (k * (k - 1)) / 2;
    const isRoot = activeNode.id === tree.root.id;
    return {
      badge: isRoot ? `MRCA Node #${activeNode.id}` : `Coalescent Event k=${k}`,
      computeSource: apiCoal ? 'fastapi' : 'local',
      title: `Kingman Coalescence at k = ${k} Active Lineages`,
      subtitle: 'Click any internal amber/emerald node circle on the tree to inspect its waiting time and Poisson mutations.',
      latex: `E[T_{${k}}] = \\frac{1}{\\binom{${k}}{2}} = \\frac{2}{${k} \\times ${k - 1}} = ${activeNode.expectedWait.toFixed(3)}\\;(2N_e)`,
      terms: [
        {
          label: 'Observed vs Expected Wait',
          value: `${activeNode.waitObserved.toFixed(3)} vs ${activeNode.expectedWait.toFixed(3)}`,
          note: `${pairs} unordered pairs competing`,
          isWinner: true,
        },
        {
          label: 'Child Branch SNPs',
          value: `${activeNode.leftMuts} + ${activeNode.rightMuts} = ${activeNode.leftMuts + activeNode.rightMuts}`,
          note: 'Poisson(branch × theta/2)',
        },
        {
          label: apiCoal ? 'FastAPI Tajima D / pi' : 'Watterson thetaW',
          value: apiCoal
            ? `D = ${apiCoal.tajimaD.toFixed(3)} (pi=${apiCoal.pi.toFixed(2)})`
            : `${tree.watterson.toFixed(2)} (S=${tree.totalMuts})`,
          note: apiCoal ? `T_MRCA = ${apiCoal.mrcaTime.toFixed(2)}` : 'S / harmonic(n-1)',
          tone: 'amber',
        },
      ],
      summary: `With ${k} surviving ancestral lineages, there are ${pairs} possible pairs that can merge next, giving an exponential waiting rate of ${pairs}.`,
    };
  }, [activeNode, tree.root.id, tree.watterson, tree.totalMuts, apiCoal]);

  useEffect(() => {
    if (!playing || !isInView) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTraceFrac((prev) => {
        const next = prev + dt * 0.42;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, isInView]);

  const cutoffY = tree.mapY(traceFrac * tree.root.t);

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-[var(--ink-secondary)]">
          Green dots mark mutations dropped along coalescent intervals · Time cursor:{' '}
          <strong className="font-code text-[var(--accent)] tabular-nums">
            {(traceFrac * tree.root.t).toFixed(2)} × 2Ne
          </strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!playing && traceFrac >= 0.99) setTraceFrac(0);
              setPlaying((p) => !p);
            }}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
          >
            {playing ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
            <span>{playing ? 'Pause trace' : 'Animate backward trace'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSeed((s) => s + 1);
              setSelectedNodeId(null);
              setApiCoal(null);
              setTraceFrac(0);
              setPlaying(true);
            }}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--on-accent)] hover:opacity-90"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
            <span>Generate new genealogy</span>
          </button>
          <button
            type="button"
            disabled={apiBusy}
            onClick={runFastApiCoalescent}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:border-[var(--accent)] disabled:opacity-50"
          >
            <Globe className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{apiBusy ? 'Computing...' : "Compute Tajima's D (FastAPI)"}</span>
          </button>
        </div>
      </div>

      {apiStatusNote && (
        <div className="font-code text-[11px] text-[var(--ink-muted)]">{apiStatusNote}</div>
      )}

      <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Sampled sequences (n leaves)</span>
            <span className="font-code text-[var(--accent)] tabular-nums">n = {nSamples}</span>
          </div>
          <input type="range" min={4} max={10} value={nSamples} onChange={(e) => setNSamples(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Population mutation theta = 4Ne·mu</span>
            <span className="font-code text-[var(--semantic-warn)] tabular-nums">theta = {theta.toFixed(1)}</span>
          </div>
          <input type="range" min={1.0} max={12.0} step={0.5} value={theta} onChange={(e) => setTheta(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
        </div>
      </div>

      <div className="surface-card overflow-x-auto rounded-[12px] p-3">
        <svg viewBox="0 0 560 235" className="mx-auto block w-full max-w-[560px]">
          {tree.edges.map((e, idx) => {
            const isHorizontal = Math.abs(e.y1 - e.y2) < 0.5;
            if (isHorizontal && e.y1 < cutoffY) return null;
            const clippedY2 = Math.max(e.y2, cutoffY);
            if (!isHorizontal && e.y1 < cutoffY) return null;
            return (
              <g key={idx}>
                <line x1={e.x1} y1={e.y1} x2={e.x2} y2={isHorizontal ? e.y2 : clippedY2} stroke="var(--hairline-strong)" strokeWidth={2} />
                {Array.from({ length: e.muts }).map((_, mi) => {
                  const frac = (mi + 1) / (e.muts + 1);
                  const mx = e.x1 + (e.x2 - e.x1) * frac;
                  const my = e.y1 + (e.y2 - e.y1) * frac;
                  if (my < cutoffY) return null;
                  return <circle key={mi} cx={mx} cy={my} r={4} fill="var(--accent)" />;
                })}
              </g>
            );
          })}
          {traceFrac < 0.99 && (
            <g>
              <line x1={26} y1={cutoffY} x2={534} y2={cutoffY} stroke="var(--accent)" strokeWidth={1.5} strokeDasharray="4 4" />
              <text x={30} y={Math.max(14, cutoffY - 5)} fill="var(--accent)" className="font-code text-[10px]">
                tracing back t = {(traceFrac * tree.root.t).toFixed(2)}
              </text>
            </g>
          )}
          {Array.from({ length: nSamples }).map((_, i) => {
            const x = 48 + i * ((560 - 96) / Math.max(1, nSamples - 1));
            return (
              <text key={i} x={x} y={228} textAnchor="middle" fill="var(--ink-secondary)" className="font-code text-[10px]">
                S{i + 1}
              </text>
            );
          })}
          {traceFrac >= 0.98 && (
            <g>
              {tree.internalNodes.map((node) => {
                const isSelected = node.id === activeNode.id;
                const isRoot = node.id === tree.root.id;
                const ny = tree.mapY(node.t);
                return (
                  <g
                    key={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect coalescent node k=${node.lineagesK}`}
                    onClick={() => setSelectedNodeId(node.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNodeId(node.id);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={node.x}
                      cy={ny}
                      r={isSelected ? 8 : 6}
                      fill={isSelected ? 'rgba(217,119,6,0.22)' : 'transparent'}
                      stroke={isSelected ? '#d97706' : 'transparent'}
                      strokeWidth={1.5}
                    />
                    <circle
                      cx={node.x}
                      cy={ny}
                      r={isRoot ? 5 : 4}
                      fill={isRoot ? '#d97706' : 'var(--accent)'}
                    />
                  </g>
                );
              })}
              <text x={tree.root.x} y={tree.mapY(tree.root.t) - 12} textAnchor="middle" fill="var(--semantic-warn)" className="font-code text-[10px] font-medium">
                MRCA ({tree.root.t.toFixed(2)} x 2Ne)
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 text-xs">
        <div className="surface-raised rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">T_MRCA height</div>
          <div className="mt-0.5 text-base font-medium text-[var(--ink-primary)] tabular-nums">{tree.root.t.toFixed(2)} (2Ne)</div>
        </div>
        <div className="surface-raised rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">Segregating SNPs (S)</div>
          <div className="mt-0.5 text-base font-medium text-[var(--accent)] tabular-nums">{tree.totalMuts} sites</div>
        </div>
        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3">
          <div className="text-[var(--accent)]">Watterson thetaW</div>
          <div className="mt-0.5 text-base font-medium text-[var(--ink-primary)] tabular-nums">{tree.watterson.toFixed(2)} (true {theta.toFixed(1)})</div>
        </div>
      </div>

      <DrilldownInspector payload={nodeDrilldown} />
    </div>
  );
}
