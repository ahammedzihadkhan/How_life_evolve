import { useEffect, useMemo, useRef, useState } from 'react';

export function EvdStatisticsLab() {
  const [dbSizeMb, setDbSizeMb] = useState(50);
  const [matchProb, setMatchProb] = useState(0.25);
  const [mismatchPen, setMismatchPen] = useState(-3);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const metrics = useMemo(() => {
    const expScore = matchProb * 2 + (1 - matchProb) * mismatchPen;
    const isPhaseTransition = expScore >= 0;
    const nCells = dbSizeMb * 1_000_000;
    const headrun = Math.log(nCells * (1 - matchProb)) / Math.log(1 / matchProb);
    const muLoc = 22 + Math.log(Math.max(1, dbSizeMb)) * 2.1;
    return { expScore, isPhaseTransition, headrun, muLoc };
  }, [dbSizeMb, matchProb, mismatchPen]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = 215;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const padL = 36;
    const padR = 16;
    const padT = 22;
    const padB = 28;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const minX = 10;
    const maxX = 55;
    const beta = 3.2;
    const mu = metrics.muLoc;

    const evd = (x: number) => {
      const z = (x - mu) / beta;
      return (1 / beta) * Math.exp(-(z + Math.exp(-z)));
    };
    const gauss = (x: number) => {
      const sd = beta * 1.15;
      return (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mu) / sd) ** 2);
    };

    const maxY = 0.14;
    const toPx = (x: number, y: number) => ({
      x: padL + ((x - minX) / (maxX - minX)) * plotW,
      y: padT + plotH - Math.min(1, y / maxY) * plotH,
    });

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.16)' : 'rgba(120,117,110,0.16)';
    ctx.strokeRect(padL, padT, plotW, plotH);

    // Gaussian dashed curve
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    for (let x = minX; x <= maxX; x += 0.5) {
      const pt = toPx(x, gauss(x));
      if (x === minX) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = isDark ? '#a8a49c' : '#78756e';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);

    // Gumbel EVD solid curve
    ctx.beginPath();
    for (let x = minX; x <= maxX; x += 0.5) {
      const pt = toPx(x, evd(x));
      if (x === minX) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.fillStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.font = '11px IBM Plex Sans, sans-serif';
    ctx.fillText(', Gumbel EVD (Skewed Right Tail)', padL, 14);
    ctx.fillStyle = isDark ? '#a8a49c' : '#78756e';
    ctx.fillText('-- Symmetric Normal Bell', padL + 205, 14);
  }, [metrics]);

  return (
    <div className="space-y-4">
      <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-3">
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Search space (Mb cells)</span>
            <span className="font-code text-[var(--accent)] tabular-nums">{dbSizeMb}M</span>
          </div>
          <input type="range" min={1} max={500} step={10} value={dbSizeMb} onChange={(e) => setDbSizeMb(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Random match prob (p)</span>
            <span className="font-code tabular-nums">{matchProb.toFixed(2)}</span>
          </div>
          <input type="range" min={0.05} max={0.5} step={0.05} value={matchProb} onChange={(e) => setMatchProb(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Mismatch penalty (Match=+2)</span>
            <span className="font-code text-[var(--semantic-warn)] tabular-nums">{mismatchPen}</span>
          </div>
          <input type="range" min={-5} max={0} step={1} value={mismatchPen} onChange={(e) => setMismatchPen(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3">
        <canvas ref={canvasRef} className="block h-[215px] w-full" />
      </div>

      <div className="grid gap-3 md:grid-cols-2 text-xs">
        <div
          className={`rounded-[12px] border p-4 ${
            metrics.isPhaseTransition
              ? 'border-rose-500/40 bg-rose-500/10'
              : 'border-[var(--accent)]/30 bg-[var(--accent-soft)]'
          }`}
        >
          <div className="font-medium text-[var(--ink-primary)] tabular-nums">
            Expected Pair Score E[S] = {metrics.expScore.toFixed(2)} ({metrics.isPhaseTransition ? 'LINEAR PHASE VIOLATION' : 'Valid Logarithmic Phase'})
          </div>
          <p className="prose-reading mt-1 text-[var(--ink-secondary)]">
            {metrics.isPhaseTransition
              ? 'E[S] >= 0 breaks local sensitivity: random scores grow linearly O(n) and EVD assumptions collapse.'
              : 'Strict E[S] < 0 keeps random hits bounded logarithmically with clean Karlin-Altschul E-values.'}
          </p>
        </div>

        <div className="surface-raised rounded-[12px] p-4">
          <div className="text-[var(--ink-muted)]">Erdős-Rényi longest random exact streak</div>
          <div className="mt-1 text-lg font-medium text-[var(--ink-primary)] tabular-nums">{metrics.headrun.toFixed(1)} consecutive bp</div>
        </div>
      </div>
    </div>
  );
}
