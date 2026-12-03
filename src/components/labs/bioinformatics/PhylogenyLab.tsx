import { useMemo, useState } from 'react';
import { RotateCcw, StepForward } from 'lucide-react';

const SPECIES_PRESET = [
  { id: 'Human', label: 'Human', seq: 'ATGCCGTTAGCGATCA' },
  { id: 'Chimp', label: 'Chimp', seq: 'ATGCCGTTAGCGATGA' },
  { id: 'Gorilla', label: 'Gorilla', seq: 'ATGCCGCTAGCGATGA' },
  { id: 'Orangutan', label: 'Orangutan', seq: 'ATGCTGCTAGCTATGA' },
  { id: 'Mouse', label: 'Mouse', seq: 'ATGGTGGTAGTTACCA' },
];

interface TreeNode {
  id: string;
  label: string;
  height: number;
  left?: { node: TreeNode; branch: number };
  right?: { node: TreeNode; branch: number };
  size: number;
}

function jukesCantor(p: number): number {
  const safeP = Math.min(p, 0.72);
  return -0.75 * Math.log(1 - (4 / 3) * safeP);
}

export function PhylogenyLab() {
  const [useJC, setUseJC] = useState(true);
  const [method, setMethod] = useState<'UPGMA' | 'NJ'>('UPGMA');
  const [stepLimit, setStepLimit] = useState(4);
  const [extraMouseDiv, setExtraMouseDiv] = useState(0);

  const distData = useMemo(() => {
    const n = SPECIES_PRESET.length;
    const mat: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let diff = 0;
        const s1 = SPECIES_PRESET[i].seq;
        const s2 = SPECIES_PRESET[j].seq;
        for (let k = 0; k < s1.length; k++) {
          if (s1[k] !== s2[k]) diff++;
        }
        let p = diff / s1.length;
        if (i === 4 || j === 4) {
          p = Math.min(0.68, p + extraMouseDiv * 0.05);
        }
        const d = useJC ? jukesCantor(p) : p;
        mat[i][j] = d;
        mat[j][i] = d;
      }
    }
    return mat;
  }, [useJC, extraMouseDiv]);

  const { rootTree, logs } = useMemo(() => {
    const n = SPECIES_PRESET.length;
    let nodes: TreeNode[] = SPECIES_PRESET.map((sp) => ({
      id: sp.id,
      label: sp.label,
      height: 0,
      size: 1,
    }));
    let D = distData.map((row) => [...row]);
    const stepLogs: string[] = [];

    const maxSteps = Math.min(stepLimit, n - 1);
    for (let step = 0; step < maxSteps && nodes.length > 1; step++) {
      const m = nodes.length;
      let minI = 0;
      let minJ = 1;
      let bestVal = Infinity;

      if (method === 'UPGMA' || m <= 2) {
        for (let i = 0; i < m; i++) {
          for (let j = i + 1; j < m; j++) {
            if (D[i][j] < bestVal) {
              bestVal = D[i][j];
              minI = i;
              minJ = j;
            }
          }
        }
      } else {
        const rowSums = D.map((r) => r.reduce((a, b) => a + b, 0));
        for (let i = 0; i < m; i++) {
          for (let j = i + 1; j < m; j++) {
            const q = (m - 2) * D[i][j] - rowSums[i] - rowSums[j];
            if (q < bestVal) {
              bestVal = q;
              minI = i;
              minJ = j;
            }
          }
        }
      }

      const nodeA = nodes[minI];
      const nodeB = nodes[minJ];
      const distAB = D[minI][minJ];

      let branchA = distAB / 2;
      let branchB = distAB / 2;
      let newHeight = Math.max(nodeA.height, nodeB.height) + distAB / 2;

      if (method === 'UPGMA') {
        newHeight = distAB / 2;
        branchA = Math.max(0.02, newHeight - nodeA.height);
        branchB = Math.max(0.02, newHeight - nodeB.height);
      } else if (m > 2) {
        const rowSums = D.map((r) => r.reduce((a, b) => a + b, 0));
        branchA = Math.max(0.02, 0.5 * distAB + (rowSums[minI] - rowSums[minJ]) / (2 * (m - 2)));
        branchB = Math.max(0.02, distAB - branchA);
        newHeight = Math.max(nodeA.height + branchA, nodeB.height + branchB);
      }

      const merged: TreeNode = {
        id: `(${nodeA.id},${nodeB.id})`,
        label: '',
        height: newHeight,
        left: { node: nodeA, branch: branchA },
        right: { node: nodeB, branch: branchB },
        size: nodeA.size + nodeB.size,
      };

      stepLogs.push(
        `Step ${step + 1}: Merged [${nodeA.label || nodeA.id}] + [${nodeB.label || nodeB.id}] (d = ${distAB.toFixed(3)})`
      );

      const keepIdx = Array.from({ length: m }, (_, k) => k).filter((k) => k !== minI && k !== minJ);
      const nextNodes = [...keepIdx.map((k) => nodes[k]), merged];
      const nextD: number[][] = Array.from({ length: nextNodes.length }, () => Array(nextNodes.length).fill(0));

      for (let i = 0; i < keepIdx.length; i++) {
        for (let j = i + 1; j < keepIdx.length; j++) {
          nextD[i][j] = D[keepIdx[i]][keepIdx[j]];
          nextD[j][i] = nextD[i][j];
        }
        const k = keepIdx[i];
        const newDist =
          method === 'UPGMA'
            ? (D[minI][k] * nodeA.size + D[minJ][k] * nodeB.size) / (nodeA.size + nodeB.size)
            : 0.5 * (D[minI][k] + D[minJ][k] - distAB);
        nextD[i][keepIdx.length] = Math.max(0, newDist);
        nextD[keepIdx.length][i] = Math.max(0, newDist);
      }

      nodes = nextNodes;
      D = nextD;
    }

    return { rootTree: nodes, logs: stepLogs };
  }, [distData, method, stepLimit]);

  const svgElements = useMemo(() => {
    const width = 540;
    const height = 270;
    const leaves: { node: TreeNode; y: number }[] = [];
    let yCursor = 34;

    function assignLeaves(n: TreeNode) {
      if (!n.left && !n.right) {
        leaves.push({ node: n, y: yCursor });
        yCursor += 48;
        return;
      }
      if (n.left) assignLeaves(n.left.node);
      if (n.right) assignLeaves(n.right.node);
    }

    rootTree.forEach(assignLeaves);
    const maxH = Math.max(0.35, ...rootTree.map((t) => t.height));
    const mapX = (h: number) => 380 - (h / maxH) * 320;

    const lines: { x1: number; y1: number; x2: number; y2: number; label?: string }[] = [];
    const texts: { x: number; y: number; text: string }[] = [];

    function drawNode(n: TreeNode): number {
      if (!n.left || !n.right) {
        const lf = leaves.find((l) => l.node.id === n.id)!;
        texts.push({ x: 392, y: lf.y + 4, text: n.label });
        return lf.y;
      }
      const ly = drawNode(n.left.node);
      const ry = drawNode(n.right.node);
      const xParent = mapX(n.height);
      const xLeft = mapX(n.left.node.height);
      const xRight = mapX(n.right.node.height);

      lines.push({ x1: xParent, y1: ly, x2: xParent, y2: ry });
      lines.push({ x1: xParent, y1: ly, x2: xLeft, y2: ly, label: n.left.branch.toFixed(2) });
      lines.push({ x1: xParent, y1: ry, x2: xRight, y2: ry, label: n.right.branch.toFixed(2) });
      return (ly + ry) / 2;
    }

    rootTree.forEach(drawNode);
    return { width, height, lines, texts };
  }, [rootTree]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['UPGMA', 'NJ'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
                method === m
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                  : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {m === 'UPGMA' ? 'UPGMA (molecular clock)' : 'Neighbor-Joining (NJ)'}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setUseJC((v) => !v)}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${
              useJC
                ? 'border-amber-500/40 bg-amber-500/10 text-[var(--semantic-warn)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]'
            }`}
          >
            Jukes-Cantor correction: {useJC ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStepLimit((s) => Math.min(4, s + 1))}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)] hover:opacity-90"
          >
            <StepForward className="h-4 w-4" strokeWidth={1.5} />
            <span>Cluster step</span>
          </button>
          <button
            type="button"
            onClick={() => setStepLimit(0)}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="surface-raised rounded-[12px] p-4">
        <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
          <span>Mouse branch acceleration (rate heterogeneity)</span>
          <span className="font-medium text-[var(--accent)] tabular-nums">
            +{extraMouseDiv * 5}%
          </span>
        </div>
        <input type="range" min={0} max={4} value={extraMouseDiv} onChange={(e) => setExtraMouseDiv(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
      </div>

      <div className="surface-card overflow-x-auto rounded-[12px] p-3">
        <svg viewBox={`0 0 ${svgElements.width} ${svgElements.height}`} className="mx-auto block w-full max-w-[560px]">
          {svgElements.lines.map((ln, idx) => (
            <g key={idx}>
              <line x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} stroke="var(--accent)" strokeWidth={2.5} />
              {ln.label && (
                <text x={(ln.x1 + ln.x2) / 2} y={ln.y1 - 5} textAnchor="middle" fill="var(--ink-muted)" className="font-code text-[10px]">
                  {ln.label}
                </text>
              )}
            </g>
          ))}
          {svgElements.texts.map((t, idx) => (
            <text key={idx} x={t.x} y={t.y} fill="var(--ink-primary)" className="text-[12px] font-medium">
              {t.text}
            </text>
          ))}
        </svg>
      </div>

      <div className="surface-raised rounded-[12px] p-4 text-xs">
        <div className="mb-1.5 font-medium text-[var(--ink-primary)]">
          Clustering log ({method})
        </div>
        {logs.length === 0 ? (
          <div className="text-[var(--ink-muted)]">
            Click &ldquo;Cluster step&rdquo; to merge taxa iteratively.
          </div>
        ) : (
          <ul className="space-y-1 font-code text-[var(--ink-secondary)]">
            {logs.map((lg, i) => (
              <li key={i}>{lg}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
