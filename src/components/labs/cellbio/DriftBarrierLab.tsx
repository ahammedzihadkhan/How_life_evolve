import { useEffect, useMemo, useRef, useState } from 'react';

const REF_POINTS = [
  { label: 'Virus', logNe: 9.2, logMu: -4.2 },
  { label: 'Bacteria', logNe: 8.2, logMu: -9.8 },
  { label: 'Yeast', logNe: 7.0, logMu: -9.4 },
  { label: 'Fly', logNe: 6.1, logMu: -8.5 },
  { label: 'Human', logNe: 4.1, logMu: -7.9 },
];

export function DriftBarrierLab() {
  const [logNe, setLogNe] = useState(6.0);
  const [logL, setLogL] = useState(7.3); // 20 Mb coding/functional

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const eqMetrics = useMemo(() => {
    const ne = Math.pow(10, logNe);
    const L = Math.pow(10, logL);
    const barrierDeltaS = 1 / (2 * ne);
    const logMuPred = Math.max(-11.0, Math.min(-5.5, -4.5 - 0.65 * (logNe + (logL - 7.0) * 0.4)));
    const muPred = Math.pow(10, logMuPred);
    const genomeErrorRate = muPred * L;
    return { ne, L, barrierDeltaS, logMuPred, muPred, genomeErrorRate };
  }, [logNe, logL]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const padL = 48;
    const padR = 20;
    const padT = 20;
    const padB = 30;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const mapX = (ln: number) => padL + ((ln - 3.5) / 6.0) * plotW;
    const mapY = (lm: number) => padT + plotH - ((lm + 11) / 7.5) * plotH;

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.16)' : 'rgba(120,117,110,0.16)';
    ctx.strokeRect(padL, padT, plotW, plotH);

    // Drift barrier regression slope line across cellular life
    ctx.beginPath();
    ctx.moveTo(mapX(3.8), mapY(-7.6));
    ctx.lineTo(mapX(8.6), mapY(-10.1));
    ctx.strokeStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    REF_POINTS.forEach((pt) => {
      const px = mapX(pt.logNe);
      const py = mapY(pt.logMu);
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
      ctx.fill();
      ctx.font = '10px IBM Plex Sans, sans-serif';
      ctx.fillText(pt.label, px + 6, py + 3);
    });

    // Current simulated organism
    const cx = mapX(logNe);
    const cy = mapY(eqMetrics.logMuPred);
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#d97706';
    ctx.fill();

    ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText('log10(Ne) Small Mammals (4) → Bacteria (8.5)', padL + 8, height - 8);
  }, [logNe, eqMetrics]);

  return (
    <div className="space-y-4">
      <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Effective population size (log10 Ne)</span>
            <span className="font-code text-[var(--accent)] tabular-nums">10^{logNe.toFixed(1)}</span>
          </div>
          <input type="range" min={3.8} max={8.8} step={0.1} value={logNe} onChange={(e) => setLogNe(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Functional coding genome size (log10 bp)</span>
            <span className="font-code text-[var(--semantic-warn)] tabular-nums">10^{logL.toFixed(1)} bp</span>
          </div>
          <input type="range" min={6.0} max={8.3} step={0.1} value={logL} onChange={(e) => setLogL(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3">
        <canvas ref={canvasRef} className="block h-[220px] w-full" />
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 text-xs">
        <div className="surface-raised rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">Drift threshold 1 / (2Ne)</div>
          <div className="mt-0.5 font-code text-base font-medium text-[var(--ink-primary)] tabular-nums">{eqMetrics.barrierDeltaS.toExponential(1)}</div>
        </div>
        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3">
          <div className="text-[var(--accent)]">Predicted equilibrium mu*</div>
          <div className="mt-0.5 font-code text-base font-medium text-[var(--ink-primary)] tabular-nums">{eqMetrics.muPred.toExponential(2)} / bp</div>
        </div>
        <div className="surface-raised rounded-[12px] p-3">
          <div className="text-[var(--ink-muted)]">Genome mutations / copy</div>
          <div className="mt-0.5 font-code text-base font-medium text-[var(--semantic-warn)] tabular-nums">{eqMetrics.genomeErrorRate.toFixed(3)}</div>
        </div>
      </div>
    </div>
  );
}
