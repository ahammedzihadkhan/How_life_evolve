import { useEffect, useMemo, useRef, useState } from 'react';
import { Leaf, Pause, Play, RefreshCw, StepForward } from 'lucide-react';

function mulberry32(seed: number) {
  let t = seed + 0x6d2b79f5;
  return () => {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface BeetleAgent {
  trait: 'green' | 'tan';
  x: number;
  y: number;
  vx: number;
  vy: number;
  alive: boolean;
  marked: boolean;
  angle: number;
}

type LabMode = 'arena' | 'drift';
type HabitatKind = 'dark' | 'light';

function spawnArenaBeetles(count: number, greenShare: number, seedNum: number): BeetleAgent[] {
  const rng = mulberry32(seedNum);
  const greenCount = Math.round(count * greenShare);
  return Array.from({ length: count }, (_, i) => {
    const vx = (rng() - 0.5) * 0.12;
    const vy = (rng() - 0.5) * 0.08;
    return {
      trait: i < greenCount ? 'green' : 'tan',
      x: 0.08 + rng() * 0.84,
      y: 0.18 + rng() * 0.68,
      vx,
      vy,
      alive: true,
      marked: false,
      angle: Math.atan2(vy, vx),
    };
  });
}

function choosePrey(
  agents: BeetleAgent[],
  habitat: HabitatKind,
  selStrength: number,
  seedNum: number
): BeetleAgent[] {
  const rng = mulberry32(seedNum);
  const exposedTrait = habitat === 'dark' ? 'tan' : 'green';
  const killTarget = Math.max(2, Math.floor(agents.length * 0.35));

  const scored = agents.map((b, idx) => {
    const isExposed = b.trait === exposedTrait;
    const risk = isExposed ? 0.25 + selStrength * 0.72 : Math.max(0.03, 0.25 - selStrength * 0.22);
    return { idx, caughtScore: risk + rng() * 0.45 };
  });

  scored.sort((a, b) => b.caughtScore - a.caughtScore);
  const markedSet = new Set(scored.slice(0, killTarget).map((x) => x.idx));
  return agents.map((b, idx) => ({ ...b, marked: markedSet.has(idx) }));
}

export function WrightFisherLab() {
  const [mode, setMode] = useState<LabMode>('arena');

  // === Mode 1: Natural Selection Organism Simulator State ===
  const [habitat, setHabitat] = useState<HabitatKind>('dark');
  const [popSize, setPopSize] = useState(22);
  const [predationS, setPredationS] = useState(0.75);
  const [mutRate, setMutRate] = useState(0.04);
  const [arenaPlaying, setArenaPlaying] = useState(true);
  const [arenaGen, setArenaGen] = useState(1);
  const [history, setHistory] = useState<number[]>([0.23]);

  const arenaCanvasRef = useRef<HTMLCanvasElement>(null);
  const agentsRef = useRef<BeetleAgent[]>(
    choosePrey(spawnArenaBeetles(22, 0.23, 101), 'dark', 0.75, 202)
  );
  const phaseRef = useRef(0.15);
  const genRef = useRef(1);

  const resetArena = (nextHabitat = habitat, nextN = popSize, nextSel = predationS) => {
    const startShare = nextHabitat === 'dark' ? 0.23 : 0.77;
    const seeded = spawnArenaBeetles(nextN, startShare, nextN * 17 + (nextHabitat === 'dark' ? 3 : 9));
    agentsRef.current = choosePrey(seeded, nextHabitat, nextSel, Date.now() % 100000);
    phaseRef.current = 0.1;
    genRef.current = 1;
    setArenaGen(1);
    setHistory([startShare]);
  };

  const advanceArenaGeneration = () => {
    const survivors = agentsRef.current.filter((b) => !b.marked && b.alive);
    const pool = survivors.length > 0 ? survivors : agentsRef.current;
    const rng = mulberry32(genRef.current * 997 + popSize * 31);
    const nextAgents: BeetleAgent[] = [];

    for (let i = 0; i < popSize; i++) {
      const parent = pool[Math.floor(rng() * pool.length)];
      let childTrait = parent.trait;
      if (rng() < mutRate) {
        childTrait = parent.trait === 'green' ? 'tan' : 'green';
      }
      const vx = (rng() - 0.5) * 0.12;
      const vy = (rng() - 0.5) * 0.08;
      nextAgents.push({
        trait: childTrait,
        x: Math.min(0.92, Math.max(0.08, parent.x + (rng() - 0.5) * 0.16)),
        y: Math.min(0.86, Math.max(0.18, parent.y + (rng() - 0.5) * 0.16)),
        vx,
        vy,
        alive: true,
        marked: false,
        angle: Math.atan2(vy, vx),
      });
    }

    const greenFrac = nextAgents.filter((b) => b.trait === 'green').length / nextAgents.length;
    agentsRef.current = choosePrey(nextAgents, habitat, predationS, genRef.current * 733 + popSize);
    genRef.current += 1;
    setArenaGen(genRef.current);
    setHistory((prev) => [...prev.slice(-29), greenFrac]);
  };

  // Smooth 60fps Arena animation loop
  useEffect(() => {
    if (mode !== 'arena') return;
    let raf = 0;
    let last = performance.now();
    const CYCLE = 4.6;

    const drawFrame = () => {
      const canvas = arenaCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = 250;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.scale(dpr, dpr);

      const isLeafHabitat = habitat === 'dark';

      if (isLeafHabitat) {
        // Lush botanical green leaf surface gradient
        const grad = ctx.createRadialGradient(w * 0.35, h * 0.3, 18, w * 0.5, h * 0.5, w * 0.75);
        grad.addColorStop(0, '#327842');
        grad.addColorStop(0.55, '#255c32');
        grad.addColorStop(1, '#184023');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Subtle leaf blade curved boundary & central midrib vein
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 240, 174, 0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.56);
        ctx.bezierCurveTo(w * 0.35, h * 0.48, w * 0.7, h * 0.52, w, h * 0.45);
        ctx.stroke();

        // Branching lateral leaf veins & delicate reticulated sub-veins
        ctx.strokeStyle = 'rgba(186, 240, 174, 0.16)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const sx = w * (0.1 + i * 0.155);
          const sy = h * (0.55 - i * 0.015);
          // Upper lateral vein
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + w * 0.08, sy - h * 0.22, sx + w * 0.16, 8);
          ctx.stroke();
          // Lower lateral vein
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + w * 0.08, sy + h * 0.22, sx + w * 0.15, h - 8);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Dry sunlit sand habitat gradient
        const sandGrad = ctx.createLinearGradient(0, 0, w, h);
        sandGrad.addColorStop(0, '#ede2c5');
        sandGrad.addColorStop(1, '#dac89e');
        ctx.fillStyle = sandGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(120, 92, 42, 0.10)';
        ctx.lineWidth = 1.4;
        for (let r = 28; r < h; r += 34) {
          ctx.beginPath();
          ctx.moveTo(12, r);
          ctx.bezierCurveTo(w * 0.35, r - 8, w * 0.65, r + 8, w - 12, r);
          ctx.stroke();
        }
      }

      const norm = phaseRef.current / CYCLE;
      const inVariation = norm < 0.34;
      const inPredation = norm >= 0.34 && norm < 0.75;
      const inRepro = norm >= 0.75;
      const predT = inPredation ? (norm - 0.34) / 0.41 : 0;
      const markedList = agentsRef.current.filter((b) => b.marked);

      // Pick 1 camouflaged example beetle & 1 contrasting example beetle to label clearly
      const favoredTrait = isLeafHabitat ? 'green' : 'tan';
      const camouSample = agentsRef.current.find((b) => b.alive && !b.marked && b.trait === favoredTrait);
      const exposedSample = agentsRef.current.find((b) => b.alive && b.trait !== favoredTrait);

      agentsRef.current.forEach((b) => {
        if (!b.alive) return;
        const px = b.x * w;
        const py = b.y * h;
        const isGreen = b.trait === 'green';

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(b.angle);

        // Glow ring on reproducing survivors during Phase 3
        if (inRepro) {
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.strokeStyle = isLeafHabitat ? 'rgba(186, 240, 174, 0.42)' : 'rgba(22, 121, 86, 0.35)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 6.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = isGreen ? '#2d7d40' : '#e6aa38';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = isGreen ? '#164521' : '#85560c';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(9, 0, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = isGreen ? '#164521' : '#85560c';
        ctx.fill();
        ctx.restore();

        if (inPredation && b.marked) {
          const mIdx = markedList.indexOf(b);
          const triggerT = (mIdx + 0.3) / Math.max(1, markedList.length);
          if (predT >= triggerT - 0.18 && predT <= triggerT + 0.1) {
            ctx.beginPath();
            ctx.arc(px, py, 15, 0, Math.PI * 2);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      });

      // Explanatory on-canvas visual callouts
      ctx.font = '600 12px IBM Plex Sans, sans-serif';
      ctx.textAlign = 'center';
      if (inVariation) {
        if (camouSample) {
          const cx = camouSample.x * w;
          const cy = Math.max(38, camouSample.y * h - 18);
          ctx.fillStyle = isLeafHabitat ? '#d9f99d' : '#165947';
          ctx.fillText('Hidden color', cx, cy);
        }
        if (exposedSample) {
          const ex = exposedSample.x * w;
          const ey = Math.min(h - 14, exposedSample.y * h + 22);
          ctx.fillStyle = isLeafHabitat ? '#fde047' : '#b91c1c';
          ctx.fillText('Stands out', ex, ey);
        }
      } else if (inRepro && camouSample) {
        const cx = camouSample.x * w;
        const cy = Math.max(38, camouSample.y * h - 18);
        ctx.fillStyle = isLeafHabitat ? '#d9f99d' : '#165947';
        ctx.fillText('Survivor passes traits', cx, cy);
      }

      // Predator silhouette swooping across active prey
      if (inPredation && markedList.length > 0) {
        const idx = Math.min(markedList.length - 1, Math.floor(predT * markedList.length));
        const prey = markedList[idx];
        const localT = (predT * markedList.length) % 1;
        const bx = prey.x * w + (0.5 - localT) * 70;
        const by = Math.max(24, prey.y * h - 32 - Math.sin(localT * Math.PI) * 16);

        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = isLeafHabitat ? '#f4f1ea' : '#24221e';
        ctx.beginPath();
        ctx.moveTo(-22, -5);
        ctx.quadraticCurveTo(-7, -18, 0, -2);
        ctx.quadraticCurveTo(7, -18, 22, -5);
        ctx.quadraticCurveTo(7, -7, 0, 5);
        ctx.quadraticCurveTo(-7, -7, -22, -5);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#fef08a';
        if (!isLeafHabitat) ctx.fillStyle = '#dc2626';
        ctx.fillText('Spotted easy target', prey.x * w, Math.max(18, prey.y * h - 18));
      }

      // Top-left crisp pill backdrop for stage caption
      ctx.textAlign = 'left';
      const stageTxt = inVariation
        ? 'Step 1 · Variation: Green & tan traits coexist randomly'
        : inPredation
        ? `Step 2 · Selection: Bird eats contrasting beetles (s = ${predationS.toFixed(2)})`
        : 'Step 3 · Inheritance: Survivors reproduce for next gen';
      const tw = ctx.measureText(stageTxt).width + 18;
      ctx.fillStyle = isLeafHabitat ? 'rgba(15, 34, 20, 0.72)' : 'rgba(255, 252, 245, 0.82)';
      ctx.beginPath();
      ctx.roundRect(10, 8, tw, 24, 6);
      ctx.fill();
      ctx.fillStyle = isLeafHabitat ? '#ecfccb' : '#1f1b16';
      ctx.fillText(stageTxt, 19, 24);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (arenaPlaying) {
        phaseRef.current += dt;
        if (phaseRef.current >= CYCLE) {
          phaseRef.current = 0;
          advanceArenaGeneration();
        }
        const norm = phaseRef.current / CYCLE;

        agentsRef.current.forEach((b) => {
          if (!b.alive) return;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < 0.08 || b.x > 0.92) b.vx *= -1;
          if (b.y < 0.18 || b.y > 0.86) b.vy *= -1;
          b.angle = Math.atan2(b.vy, b.vx);
        });

        if (norm >= 0.34 && norm < 0.75) {
          const predT = (norm - 0.34) / 0.41;
          const markedList = agentsRef.current.filter((b) => b.marked);
          markedList.forEach((b, idx) => {
            if (b.alive && predT >= (idx + 0.75) / Math.max(1, markedList.length)) {
              b.alive = false;
            }
          });
        }
      }

      drawFrame();
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, arenaPlaying, habitat, predationS, popSize, mutRate]);

  // === Mode 2: 12-Lineage Wright-Fisher Algebraic Drift State ===
  const [ne, setNe] = useState(60);
  const [p0, setP0] = useState(0.2);
  const [selS, setSelS] = useState(0.02);
  const [seed, setSeed] = useState(1);
  const [genLimit, setGenLimit] = useState(90);
  const [playing, setPlaying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const sim = useMemo(() => {
    const rng = mulberry32(seed * 97 + ne * 13 + Math.round(p0 * 100) + Math.round(selS * 1000));
    const gens = 90;
    const replicates = 12;
    const paths: number[][] = [];
    let fixedCount = 0;
    let lostCount = 0;

    for (let r = 0; r < replicates; r++) {
      let p = p0;
      const arr = [p];
      for (let g = 0; g < gens; g++) {
        if (p <= 0 || p >= 1) {
          arr.push(p);
          continue;
        }
        const wBar = 1 + 2 * selS * p;
        const pExp = Math.max(0, Math.min(1, (p * (1 + selS * (1 + p))) / wBar));
        let hits = 0;
        const nChrom = 2 * ne;
        for (let c = 0; c < nChrom; c++) {
          if (rng() < pExp) hits++;
        }
        p = hits / nChrom;
        arr.push(p);
      }
      if (p >= 1) fixedCount++;
      if (p <= 0) lostCount++;
      paths.push(arr);
    }

    const ns4 = 4 * ne * selS;
    const kimuraPfix = Math.abs(ns4) < 1e-4 ? p0 : (1 - Math.exp(-ns4 * p0)) / (1 - Math.exp(-ns4));
    return { paths, gens, fixedCount, lostCount, kimuraPfix };
  }, [ne, p0, selS, seed]);

  useEffect(() => {
    if (mode !== 'drift' || !playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (now - last >= 45) {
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
  }, [mode, playing, sim.gens]);

  useEffect(() => {
    if (mode !== 'drift') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = 225;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const padL = 42;
    const padR = 14;
    const padT = 18;
    const padB = 28;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const limit = Math.min(sim.gens, genLimit);

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.16)' : 'rgba(120,117,110,0.16)';
    ctx.strokeRect(padL, padT, plotW, plotH);

    if (limit < sim.gens) {
      const curX = padL + (limit / sim.gens) * plotW;
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(curX, padT);
      ctx.lineTo(curX, padT + plotH);
      ctx.strokeStyle = isDark ? 'rgba(76,195,138,0.45)' : 'rgba(27,107,86,0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    sim.paths.forEach((traj, idx) => {
      const slice = traj.slice(0, limit + 1);
      const last = traj[traj.length - 1];
      const curP = slice[slice.length - 1];
      const color =
        last >= 0.99
          ? isDark ? '#54b986' : '#2e5b44'
          : last <= 0.01
          ? isDark ? 'rgba(240,110,110,0.7)' : 'rgba(185,28,28,0.6)'
          : isDark ? `rgba(224,166,59,${0.5 + (idx % 3) * 0.15})` : `rgba(154,91,7,${0.55 + (idx % 3) * 0.15})`;

      ctx.beginPath();
      slice.forEach((p, g) => {
        const x = padL + (g / sim.gens) * plotW;
        const y = padT + plotH - p * plotH;
        if (g === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = last >= 0.99 ? 2.2 : 1.5;
      ctx.stroke();

      const headX = padL + (limit / sim.gens) * plotW;
      const headY = padT + plotH - curP * plotH;
      ctx.beginPath();
      ctx.arc(headX, headY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });

    ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText('1.0', 12, padT + 6);
    ctx.fillText('0.0', 12, padT + plotH);
    ctx.fillText(`Gen 0 → Gen ${limit} / ${sim.gens} (2Ne Binomial Drift)`, padL + 8, height - 8);
  }, [mode, sim, genLimit]);

  const latestGreenPct = Math.round((history[history.length - 1] ?? 0.23) * 100);

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-[8px] border border-[var(--hairline)] p-0.5 surface-raised">
          <button
            type="button"
            onClick={() => setMode('arena')}
            className={`btn-transition rounded-[6px] px-3 py-1.5 text-xs font-medium ${
              mode === 'arena'
                ? 'bg-[var(--bg-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            Organism Selection Arena
          </button>
          <button
            type="button"
            onClick={() => setMode('drift')}
            className={`btn-transition rounded-[6px] px-3 py-1.5 text-xs font-medium ${
              mode === 'drift'
                ? 'bg-[var(--bg-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            12-Lineage Drift Algebra
          </button>
        </div>

        {mode === 'arena' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setArenaPlaying((p) => !p)}
              className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)]"
            >
              {arenaPlaying ? <Pause className="h-3.5 w-3.5" strokeWidth={1.5} /> : <Play className="h-3.5 w-3.5" strokeWidth={1.5} />}
              <span>{arenaPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextH: HabitatKind = habitat === 'dark' ? 'light' : 'dark';
                setHabitat(nextH);
                agentsRef.current = choosePrey(agentsRef.current, nextH, predationS, Date.now() % 10000);
              }}
              className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
            >
              <Leaf className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.5} />
              <span>{habitat === 'dark' ? 'Habitat: Green Leaf' : 'Habitat: Dry Sand'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                advanceArenaGeneration();
                phaseRef.current = 0.1;
              }}
              className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
            >
              <StepForward className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Next gen</span>
            </button>
            <button
              type="button"
              onClick={() => resetArena()}
              className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>

      {mode === 'arena' ? (
        <div className="space-y-4">
          <div className="surface-tonal grid gap-3 rounded-[12px] p-4 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Predation Selection (s)</span>
                <span className="font-code text-[var(--accent)] tabular-nums">{predationS.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={predationS}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPredationS(v);
                  agentsRef.current = choosePrey(agentsRef.current, habitat, v, genRef.current * 41);
                }}
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Population Size (N · Drift)</span>
                <span className="font-code tabular-nums">{popSize} beetles</span>
              </div>
              <input
                type="range"
                min={8}
                max={48}
                step={2}
                value={popSize}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPopSize(v);
                  resetArena(habitat, v, predationS);
                }}
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Random Mutation Rate</span>
                <span className="font-code text-[var(--semantic-warn)] tabular-nums">{Math.round(mutRate * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.15}
                step={0.01}
                value={mutRate}
                onChange={(e) => setMutRate(Number(e.target.value))}
                className="w-full accent-[var(--semantic-warn)]"
              />
            </div>
          </div>

          <div className="space-y-3">
            <canvas
              ref={arenaCanvasRef}
              aria-label="Live Natural Selection Beetle Green Leaf Simulation"
              className="block h-[250px] w-full rounded-[12px]"
            />

            {/* Step-by-step live explainer box inside simulation */}
            <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
              <div className="surface-tonal rounded-[10px] p-3">
                <div className="font-medium text-[var(--ink-primary)]">1. Random Variation</div>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Beetles are born either leaf-green or tan before seeing the predator. Mutations ({Math.round(mutRate * 100)}%) occasionally flip colors randomly.
                </p>
              </div>
              <div className="surface-tonal rounded-[10px] p-3">
                <div className="font-medium text-[var(--ink-primary)]">2. Environmental Filter</div>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {predationS < 0.1
                    ? 'Selection is near zero—the bird picks completely by random luck (Genetic Drift).'
                    : habitat === 'dark'
                    ? 'On the green leaf, tan beetles stand out easily while green beetles blend into the veins.'
                    : 'On dry pale sand, green beetles stand out starkly while tan beetles camouflage cleanly.'}
                </p>
              </div>
              <div className="surface-tonal rounded-[10px] p-3">
                <div className="font-medium text-[var(--ink-primary)]">3. Heritable Shift</div>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {popSize <= 14
                    ? `Small population (N = ${popSize}): random bad luck can still bump curve frequencies unpredictably.`
                    : `Survivors copy their color genes to Gen ${arenaGen + 1}, shifting the curve toward camouflage without any beetle planning it.`}
                </p>
              </div>
            </div>
          </div>

          {/* Generation Trait Trend */}
          <div className="pt-2 hairline-t space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[var(--ink-primary)]">
                Generation {arenaGen} · Green share: {latestGreenPct}% vs Tan share: {100 - latestGreenPct}%
              </span>
              <span className="font-code text-[var(--ink-muted)]">
                {predationS < 0.1 ? 'Pure RNG Genetic Drift (s ≈ 0)' : habitat === 'dark' ? 'Green Leaf selects Green' : 'Dry Sand selects Tan'}
              </span>
            </div>
            <svg viewBox="0 0 560 72" className="w-full h-[72px] rounded-[8px] surface-tonal">
              <line x1={8} y1={36} x2={552} y2={36} stroke="var(--hairline)" strokeDasharray="4 4" />
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2}
                points={history
                  .map((val, idx) => {
                    const x = 10 + (idx / Math.max(1, history.length - 1)) * 540;
                    const y = 62 - val * 52;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
            </svg>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[var(--ink-secondary)]">
              12 Monte Carlo diploid lineages · |4·Ne·s| = <strong className="font-code text-[var(--ink-primary)]">{Math.abs(4 * ne * selS).toFixed(1)}</strong>
            </div>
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
                <span>{playing ? 'Pause' : genLimit >= sim.gens ? 'Replay Gen 0→90' : 'Play race'}</span>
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
                <span>Resimulate 12 lineages</span>
              </button>
            </div>
          </div>

          <div className="surface-tonal grid gap-3 rounded-[12px] p-4 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Effective size (Ne)</span>
                <span className="font-code text-[var(--accent)] tabular-nums">{ne} ({2 * ne} chr)</span>
              </div>
              <input type="range" min={15} max={250} step={5} value={ne} onChange={(e) => setNe(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Initial allele freq (p0)</span>
                <span className="font-code tabular-nums">{p0.toFixed(2)}</span>
              </div>
              <input type="range" min={0.05} max={0.85} step={0.05} value={p0} onChange={(e) => setP0(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Selection (s)</span>
                <span className="font-code text-[var(--semantic-warn)] tabular-nums">{selS >= 0 ? `+${selS.toFixed(3)}` : selS.toFixed(3)}</span>
              </div>
              <input type="range" min={-0.04} max={0.08} step={0.005} value={selS} onChange={(e) => setSelS(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
            </div>
          </div>

          <div className="rounded-[12px] surface-tonal p-3">
            <canvas ref={canvasRef} className="block h-[225px] w-full" />
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-[10px] bg-[var(--accent-soft)] p-3">
              <div className="text-[var(--accent-ink)]">Kimura P_fix analytical</div>
              <div className="mt-0.5 text-base font-medium text-[var(--ink-primary)] tabular-nums">{(sim.kimuraPfix * 100).toFixed(1)}%</div>
            </div>
            <div className="surface-tonal rounded-[10px] p-3">
              <div className="text-[var(--ink-muted)]">Fixed by Gen 90</div>
              <div className="mt-0.5 text-base font-medium text-[var(--semantic-pos)] tabular-nums">{sim.fixedCount} / 12</div>
            </div>
            <div className="surface-tonal rounded-[10px] p-3">
              <div className="text-[var(--ink-muted)]">Lost to drift</div>
              <div className="mt-0.5 text-base font-medium text-[var(--semantic-neg)] tabular-nums">{sim.lostCount} / 12</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
