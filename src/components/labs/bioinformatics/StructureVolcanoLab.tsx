import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

const HP_PRESET = 'HPHPPHHPHPPH';

interface Point2D {
  x: number;
  y: number;
}

function foldHpGreedyRandom(
  seq: string,
  seed: number
): { coords: Point2D[]; contacts: [number, number][]; energy: number } {
  const dirs = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 0, y: -1 },
  ];

  let bestCoords: Point2D[] = [];
  let bestContacts: [number, number][] = [];
  let bestEnergy = 1;

  let rng = seed * 9301 + 49297;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return rng / 2147483647;
  };

  for (let trial = 0; trial < 240; trial++) {
    const coords: Point2D[] = [{ x: 0, y: 0 }];
    const occupied = new Set<string>(['0,0']);
    let valid = true;

    for (let i = 1; i < seq.length; i++) {
      const prev = coords[i - 1];
      const candidates = dirs
        .map((d) => ({ x: prev.x + d.x, y: prev.y + d.y }))
        .filter((p) => !occupied.has(`${p.x},${p.y}`));

      if (candidates.length === 0) {
        valid = false;
        break;
      }

      let chosen = candidates[Math.floor(rand() * candidates.length)];
      if (seq[i] === 'H') {
        let bestH = -1;
        for (const cand of candidates) {
          let adjH = 0;
          for (let j = 0; j < i - 1; j++) {
            if (seq[j] === 'H') {
              const dist = Math.abs(coords[j].x - cand.x) + Math.abs(coords[j].y - cand.y);
              if (dist === 1) adjH++;
            }
          }
          if (adjH > bestH && rand() > 0.2) {
            bestH = adjH;
            chosen = cand;
          }
        }
      }

      coords.push(chosen);
      occupied.add(`${chosen.x},${chosen.y}`);
    }

    if (!valid) continue;

    const contacts: [number, number][] = [];
    for (let i = 0; i < seq.length; i++) {
      if (seq[i] !== 'H') continue;
      for (let j = i + 2; j < seq.length; j++) {
        if (seq[j] !== 'H') continue;
        const manhattan = Math.abs(coords[i].x - coords[j].x) + Math.abs(coords[i].y - coords[j].y);
        if (manhattan === 1) contacts.push([i, j]);
      }
    }

    const energy = -contacts.length;
    if (energy < bestEnergy) {
      bestEnergy = energy;
      bestCoords = coords;
      bestContacts = contacts;
    }
  }

  return { coords: bestCoords, contacts: bestContacts, energy: bestEnergy };
}

interface GenePoint {
  symbol: string;
  log2fc: number;
  negLog10P: number;
  ctrlExpr: number;
  treatExpr: number;
}

const VOLCANO_GENES: GenePoint[] = (() => {
  const named = [
    { symbol: 'TP53', log2fc: 2.65, negLog10P: 5.4, ctrlExpr: 24, treatExpr: 151 },
    { symbol: 'BRCA1', log2fc: -2.4, negLog10P: 4.8, ctrlExpr: 180, treatExpr: 34 },
    { symbol: 'EGFR', log2fc: 3.1, negLog10P: 6.2, ctrlExpr: 35, treatExpr: 300 },
    { symbol: 'MYC', log2fc: 1.9, negLog10P: 3.9, ctrlExpr: 60, treatExpr: 224 },
    { symbol: 'BCL2', log2fc: -2.1, negLog10P: 5.1, ctrlExpr: 145, treatExpr: 33 },
    { symbol: 'VEGFA', log2fc: 2.25, negLog10P: 4.1, ctrlExpr: 45, treatExpr: 214 },
    { symbol: 'PTEN', log2fc: -1.75, negLog10P: 3.5, ctrlExpr: 128, treatExpr: 38 },
  ];

  const list: GenePoint[] = [...named];
  let seed = 42;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 130; i++) {
    const fc = (rnd() - 0.5) * 6.4;
    const baseP = Math.abs(fc) * (0.6 + rnd() * 1.3) + rnd() * 1.6;
    const ctrl = Math.round(30 + rnd() * 120);
    const treat = Math.max(4, Math.round(ctrl * Math.pow(2, fc)));
    list.push({
      symbol: `GENE_${i + 101}`,
      log2fc: Number(fc.toFixed(2)),
      negLog10P: Number(Math.min(7.2, baseP).toFixed(2)),
      ctrlExpr: ctrl,
      treatExpr: treat,
    });
  }
  return list;
})();

export function StructureVolcanoLab() {
  const [tab, setTab] = useState<'fold' | 'volcano'>('fold');
  const [hpSeq, setHpSeq] = useState(HP_PRESET);
  const [foldSeed, setFoldSeed] = useState(7);

  const [fcCutoff, setFcCutoff] = useState(1.2);
  const [pCutoff, setPCutoff] = useState(2.0);
  const [selectedGene, setSelectedGene] = useState<GenePoint>(VOLCANO_GENES[0]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const cleanHp = useMemo(() => hpSeq.toUpperCase().replace(/[^HP]/g, '').slice(0, 18) || 'HPHPPHHPHPPH', [hpSeq]);
  const foldResult = useMemo(() => foldHpGreedyRandom(cleanHp, foldSeed), [cleanHp, foldSeed]);

  const volcanoCounts = useMemo(() => {
    let up = 0,
      down = 0,
      ns = 0;
    for (const g of VOLCANO_GENES) {
      if (g.negLog10P >= pCutoff && g.log2fc >= fcCutoff) up++;
      else if (g.negLog10P >= pCutoff && g.log2fc <= -fcCutoff) down++;
      else ns++;
    }
    return { up, down, ns };
  }, [fcCutoff, pCutoff]);

  useEffect(() => {
    if (tab !== 'volcano') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = 270;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const padL = 44;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const mapX = (fc: number) => padL + ((fc + 4) / 8) * plotW;
    const mapY = (nlp: number) => padT + plotH - (nlp / 7.8) * plotH;

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.2)' : 'rgba(120,117,110,0.22)';
    ctx.strokeRect(padL, padT, plotW, plotH);

    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = isDark ? '#fbbf24' : '#b45309';
    ctx.lineWidth = 1.3;
    const py = mapY(pCutoff);
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(padL + plotW, py);
    ctx.stroke();

    for (const bound of [-fcCutoff, fcCutoff]) {
      const px = mapX(bound);
      ctx.beginPath();
      ctx.moveTo(px, padT);
      ctx.lineTo(px, padT + plotH);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    for (const g of VOLCANO_GENES) {
      const x = mapX(g.log2fc);
      const y = mapY(g.negLog10P);
      const isUp = g.negLog10P >= pCutoff && g.log2fc >= fcCutoff;
      const isDown = g.negLog10P >= pCutoff && g.log2fc <= -fcCutoff;
      const isSel = selectedGene.symbol === g.symbol;

      ctx.beginPath();
      ctx.arc(x, y, isSel ? 6 : 3.8, 0, Math.PI * 2);
      ctx.fillStyle = isUp
        ? '#e11d48'
        : isDown
          ? '#2563eb'
          : isDark
            ? 'rgba(168,164,156,0.45)'
            : 'rgba(120,117,110,0.45)';
      ctx.fill();
      if (isSel) {
        ctx.strokeStyle = isDark ? '#f2efe9' : '#1b1a17';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText('log2(Fold Change)', padL + plotW / 2 - 50, height - 8);
  }, [tab, fcCutoff, pCutoff, selectedGene]);

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const padL = 44;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = rect.width - padL - padR;
    const plotH = 270 - padT - padB;

    let closest = VOLCANO_GENES[0];
    let minD = Infinity;
    for (const g of VOLCANO_GENES) {
      const gx = padL + ((g.log2fc + 4) / 8) * plotW;
      const gy = padT + plotH - (g.negLog10P / 7.8) * plotH;
      const dist = Math.hypot(gx - clickX, gy - clickY);
      if (dist < minD) {
        minD = dist;
        closest = g;
      }
    }
    setSelectedGene(closest);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('fold')}
          className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${tab === 'fold'
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
            }`}
        >
          2D HP protein folding &amp; contact map
        </button>
        <button
          type="button"
          onClick={() => setTab('volcano')}
          className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${tab === 'volcano'
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
            }`}
        >
          RNA-Seq volcano plot explorer
        </button>
      </div>

      {tab === 'fold' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                HP sequence (H = hydrophobic, P = polar)
              </label>
              <input
                type="text"
                value={hpSeq}
                onChange={(e) => setHpSeq(e.target.value)}
                className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs uppercase text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setFoldSeed((s) => s + 1)}
              className="btn-transition inline-flex min-h-10 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
              <span>Optimize fold</span>
            </button>
          </div>

          <div className="grid items-center gap-4 md:grid-cols-2">
            <div className="surface-card rounded-[12px] p-3">
              {(() => {
                const coords = foldResult.coords;
                if (coords.length === 0) return null;
                const xs = coords.map((c) => c.x);
                const ys = coords.map((c) => c.y);
                const minX = Math.min(...xs) - 1;
                const maxX = Math.max(...xs) + 1;
                const minY = Math.min(...ys) - 1;
                const maxY = Math.max(...ys) + 1;
                const span = Math.max(maxX - minX, maxY - minY, 4);
                const scale = 220 / span;
                const toPx = (p: Point2D) => ({ x: 20 + (p.x - minX) * scale, y: 20 + (p.y - minY) * scale });

                return (
                  <svg viewBox="0 0 260 260" className="mx-auto block w-full max-w-[260px]">
                    {foldResult.contacts.map(([i, j], idx) => {
                      const p1 = toPx(coords[i]);
                      const p2 = toPx(coords[j]);
                      return <line key={idx} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#f59e0b" strokeWidth={2.5} strokeDasharray="4 3" />;
                    })}

                    <polyline
                      fill="none"
                      stroke="#78756e"
                      strokeWidth={3}
                      points={coords.map((c) => {
                        const p = toPx(c);
                        return `${p.x},${p.y}`;
                      }).join(' ')}
                    />

                    {coords.map((c, idx) => {
                      const p = toPx(c);
                      const isH = cleanHp[idx] === 'H';
                      return (
                        <g key={idx}>
                          <circle cx={p.x} cy={p.y} r={11} fill={isH ? '#1b6b56' : '#efece4'} stroke={isH ? '#4cc38a' : '#8c887e'} strokeWidth={2} />
                          <text x={p.x} y={p.y + 4} textAnchor="middle" fill={isH ? '#ffffff' : '#252420'} className="font-code text-[10px] font-medium">
                            {cleanHp[idx]}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                );
              })()}
            </div>

            <div className="space-y-3">
              <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 text-xs">
                <div className="font-medium text-[var(--accent)] tabular-nums">
                  Free energy E: {foldResult.energy} (H–H contacts: {foldResult.contacts.length})
                </div>
                <p className="prose-reading mt-1 text-[var(--ink-secondary)]">
                  Teal &lsquo;H&rsquo; residues cluster inward to shield against water (hydrophobic core), while warm &lsquo;P&rsquo; residues face outward.
                </p>
              </div>

              <div className="surface-card rounded-[12px] p-3">
                <div className="mb-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                  Residue contact map (amber = H–H contact)
                </div>
                <div
                  className="mx-auto grid max-w-[200px] gap-[2px]"
                  style={{ gridTemplateColumns: `repeat(${cleanHp.length}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: cleanHp.length * cleanHp.length }).map((_, idx) => {
                    const r = Math.floor(idx / cleanHp.length);
                    const c = idx % cleanHp.length;
                    const isDiag = r === c;
                    const isContact = foldResult.contacts.some(([a, b]) => (a === r && b === c) || (a === c && b === r));
                    return (
                      <div
                        key={idx}
                        className={`aspect-square rounded-[2px] ${isContact ? 'bg-amber-500' : isDiag ? 'bg-[var(--accent)]' : 'bg-[var(--bg-raised)]'
                          }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Fold change cutoff (|log2FC|)</span>
                <span className="text-[var(--semantic-warn)] tabular-nums">≥ {fcCutoff.toFixed(1)}</span>
              </div>
              <input type="range" min={0.5} max={2.8} step={0.1} value={fcCutoff} onChange={(e) => setFcCutoff(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>FDR significance (-log10 p_adj)</span>
                <span className="text-[var(--accent)] tabular-nums">
                  ≥ {pCutoff.toFixed(1)} (p ≤ {Math.pow(10, -pCutoff).toExponential(1)})
                </span>
              </div>
              <input type="range" min={1.0} max={4.5} step={0.2} value={pCutoff} onChange={(e) => setPCutoff(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
          </div>

          <div className="surface-card rounded-[12px] p-3">
            <canvas ref={canvasRef} onClick={handleCanvasClick} className="block h-[270px] w-full cursor-pointer" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="surface-raised flex items-center justify-around rounded-[12px] p-3 text-center text-xs">
              <div>
                <div className="text-base font-medium text-[var(--semantic-neg)] tabular-nums">{volcanoCounts.up}</div>
                <div className="text-[var(--ink-secondary)]">Up-regulated</div>
              </div>
              <div>
                <div className="text-base font-medium text-blue-600 dark:text-blue-400 tabular-nums">{volcanoCounts.down}</div>
                <div className="text-[var(--ink-secondary)]">Down-regulated</div>
              </div>
              <div>
                <div className="text-base font-medium text-[var(--ink-muted)] tabular-nums">{volcanoCounts.ns}</div>
                <div className="text-[var(--ink-secondary)]">Not significant</div>
              </div>
            </div>

            <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3 text-xs">
              <div className="font-medium text-[var(--ink-primary)]">
                Selected gene: <span className="font-code text-[var(--accent)]">{selectedGene.symbol}</span>
              </div>
              <div className="mt-1 font-code text-[var(--ink-secondary)] tabular-nums">
                log2FC: {selectedGene.log2fc} | -log10(p): {selectedGene.negLog10P} | Ctrl: {selectedGene.ctrlExpr} → Treat: {selectedGene.treatExpr}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
