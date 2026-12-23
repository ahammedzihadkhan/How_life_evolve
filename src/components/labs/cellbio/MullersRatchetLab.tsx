import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RefreshCw } from 'lucide-react';
import { useInViewport } from '../../../hooks/useInViewport';

function mulberry32(seed: number) {
  let t = seed + 0x6d2b79f5;
  return () => {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function MullersRatchetLab() {
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [popN, setPopN] = useState(70);
  const [mutU, setMutU] = useState(0.28);
  const [selS, setSelS] = useState(0.08);
  const [seed, setSeed] = useState(2);
  const [genLimit, setGenLimit] = useState(70);
  const [playing, setPlaying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const sim = useMemo(() => {
    const rng = mulberry32(seed * 53 + popN + Math.round(mutU * 100) + Math.round(selS * 100));
    let pop = Array(popN).fill(0);
    const minTrace = [0];
    const meanTrace = [0];
    const gens = 70;

    for (let g = 0; g < gens; g++) {
      const weights = pop.map((k) => Math.pow(1 - selS, k));
      const wSum = weights.reduce((a, b) => a + b, 0) || 1;
      const nextPop: number[] = [];
      for (let i = 0; i < popN; i++) {
        let target = rng() * wSum;
        let pick = 0;
        for (let j = 0; j < popN; j++) {
          target -= weights[j];
          if (target <= 0) {
            pick = pop[j];
            break;
          }
        }
        // Poisson draw
        const L = Math.exp(-mutU);
        let p = 1.0;
        let m = 0;
        while (p > L && m < 10) {
          p *= rng();
          m++;
        }
        nextPop.push(pick + Math.max(0, m - 1));
      }
      pop = nextPop;
      minTrace.push(Math.min(...pop));
      meanTrace.push(pop.reduce((a, b) => a + b, 0) / popN);
    }

    const haighN0 = popN * Math.exp(-mutU / selS);
    return { minTrace, meanTrace, haighN0, clicks: minTrace[minTrace.length - 1], gens };
  }, [popN, mutU, selS, seed]);

  useEffect(() => {
    if (!playing || !isInView) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (now - last >= 55) {
        last = now;
        setGenLimit((prev) => {
          if (prev >= sim.gens) {
            setPlaying(false);
            return sim.gens;
          }
          return prev + 2;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, isInView, sim.gens]);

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

    const padL = 42;
    const padR = 16;
    const padT = 22;
    const padB = 28;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const limit = Math.min(sim.gens, genLimit);
    const maxMuts = Math.max(8, ...sim.meanTrace, ...sim.minTrace) * 1.1;

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.16)' : 'rgba(120,117,110,0.16)';
    ctx.strokeRect(padL, padT, plotW, plotH);

    // Mean load line
    const meanSlice = sim.meanTrace.slice(0, limit + 1);
    ctx.beginPath();
    meanSlice.forEach((v, g) => {
      const x = padL + (g / sim.gens) * plotW;
      const y = padT + plotH - (v / maxMuts) * plotH;
      if (g === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isDark ? '#d99b38' : '#b45309';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Ratchet clicks (least-loaded minimum class) step line
    const minSlice = sim.minTrace.slice(0, limit + 1);
    ctx.beginPath();
    minSlice.forEach((v, g) => {
      const x = padL + (g / sim.gens) * plotW;
      const y = padT + plotH - (v / maxMuts) * plotH;
      if (g === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isDark ? '#e5484d' : '#dc2626';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const curX = padL + (limit / sim.gens) * plotW;
    const curMinY = padT + plotH - (minSlice[minSlice.length - 1] / maxMuts) * plotH;
    ctx.beginPath();
    ctx.arc(curX, curMinY, 4, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#e5484d' : '#dc2626';
    ctx.fill();

    ctx.fillStyle = isDark ? '#e5484d' : '#dc2626';
    ctx.font = '11px Arial, sans-serif';
    ctx.fillText(`, Ratchet Clicks (${minSlice[minSlice.length - 1]})`, padL, 14);
    ctx.fillStyle = isDark ? '#d99b38' : '#b45309';
    ctx.fillText(`, Mean Load (Gen ${limit}/${sim.gens})`, padL + 205, 14);
  }, [sim, genLimit]);

  return (
    <div ref={viewRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[var(--ink-secondary)]">
          Asexual organelles (mtDNA) with zero recombination accumulate irreversible deleterious clicks
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!playing && genLimit >= sim.gens) setGenLimit(0);
              setPlaying((p) => !p);
            }}
            className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
          >
            {playing ? <Pause className="h-4 w-4" strokeWidth={1.5} /> : <Play className="h-4 w-4" strokeWidth={1.5} />}
            <span>{playing ? 'Pause' : genLimit >= sim.gens ? 'Replay clicks' : 'Play ratchet'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSeed((s) => s + 1);
              setGenLimit(0);
              setPlaying(true);
            }}
            className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--on-accent)] hover:opacity-90"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
            <span>Run fresh ratchet</span>
          </button>
        </div>
      </div>

      <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-3">
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Clonal size (N)</span>
            <span className="font-code tabular-nums">{popN}</span>
          </div>
          <input type="range" min={20} max={250} step={10} value={popN} onChange={(e) => setPopN(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Mutation influx (U)</span>
            <span className="font-code text-[var(--semantic-neg)] tabular-nums">{mutU.toFixed(2)}</span>
          </div>
          <input type="range" min={0.05} max={0.65} step={0.03} value={mutU} onChange={(e) => setMutU(Number(e.target.value))} className="w-full accent-[var(--semantic-neg)]" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Deleterious penalty (s)</span>
            <span className="font-code text-[var(--semantic-warn)] tabular-nums">{selS.toFixed(2)}</span>
          </div>
          <input type="range" min={0.02} max={0.2} step={0.02} value={selS} onChange={(e) => setSelS(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3">
        <canvas ref={canvasRef} className="block h-[215px] w-full" />
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="surface-raised rounded-[12px] p-3.5">
          <div className="text-[var(--ink-muted)]">Haigh least-loaded pool n_0 = N·exp(-U/s)</div>
          <div className="mt-0.5 font-code text-base font-medium text-[var(--ink-primary)] tabular-nums">{sim.haighN0.toFixed(1)} individuals</div>
        </div>
        <div className={`rounded-[12px] border p-3.5 ${sim.clicks > 0 ? 'border-rose-500/40 bg-rose-500/10' : 'border-[var(--accent)]/30 bg-[var(--accent-soft)]'}`}>
          <div className="text-[var(--ink-muted)]">Ratchet clicks after 70 generations</div>
          <div className="mt-0.5 font-code text-base font-medium text-[var(--ink-primary)] tabular-nums">{sim.clicks} irreversible clicks</div>
        </div>
      </div>
    </div>
  );
}
