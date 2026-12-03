import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Flower2, Leaf, Mountain, Pause, Play, RefreshCw, StepForward, Sun } from 'lucide-react';

function mulberry32(seed: number) {
  let t = seed + 0x6d2b79f5;
  return () => {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type MorphTrait = 'green' | 'tan' | 'slate' | 'crimson';
type EnvironmentId = 'leaf' | 'sand' | 'rock' | 'autumn';
type LabMode = 'arena' | 'drift';

interface EnvironmentSpec {
  id: EnvironmentId;
  label: string;
  favoredTrait: MorphTrait;
  survivorName: string;
  groundDesc: string;
  selectionDesc: string;
  pillText: string;
  isDarkSurface: boolean;
}

interface MorphSpec {
  id: MorphTrait;
  label: string;
  fill: string;
  stroke: string;
  chartColor: string;
}

const MORPHS: Record<MorphTrait, MorphSpec> = {
  green: {
    id: 'green',
    label: 'Leaf Green',
    fill: '#2e8042',
    stroke: '#164521',
    chartColor: '#369952',
  },
  tan: {
    id: 'tan',
    label: 'Desert Tan',
    fill: '#e2ac42',
    stroke: '#7e5410',
    chartColor: '#d99b26',
  },
  slate: {
    id: 'slate',
    label: 'Volcanic Slate',
    fill: '#474f59',
    stroke: '#1f242b',
    chartColor: '#64748b',
  },
  crimson: {
    id: 'crimson',
    label: 'Autumn Crimson',
    fill: '#c94a3d',
    stroke: '#6e1e17',
    chartColor: '#dc4f41',
  },
};

const MORPH_ORDER: MorphTrait[] = ['green', 'tan', 'slate', 'crimson'];

const ENVIRONMENTS: Record<EnvironmentId, EnvironmentSpec> = {
  leaf: {
    id: 'leaf',
    label: 'Green Leaf',
    favoredTrait: 'green',
    survivorName: 'Leaf Green',
    groundDesc: 'Veined emerald leaf canopy',
    selectionDesc: 'Leaf Green beetles blend into chlorophyll veins while Tan, Slate, and Crimson stand out.',
    pillText: '#ecfccb',
    isDarkSurface: true,
  },
  sand: {
    id: 'sand',
    label: 'Dry Sand',
    favoredTrait: 'tan',
    survivorName: 'Desert Tan',
    groundDesc: 'Sunlit golden desert dunes',
    selectionDesc: 'Desert Tan beetles vanish into bright sand ripples while Green, Slate, and Crimson stand out.',
    pillText: '#1f1b16',
    isDarkSurface: false,
  },
  rock: {
    id: 'rock',
    label: 'Volcanic Rock',
    favoredTrait: 'slate',
    survivorName: 'Volcanic Slate',
    groundDesc: 'Dark fractured basalt stone',
    selectionDesc: 'Volcanic Slate beetles hide along charcoal stone cracks while brighter morphs get spotted.',
    pillText: '#e2e8f0',
    isDarkSurface: true,
  },
  autumn: {
    id: 'autumn',
    label: 'Autumn Canopy',
    favoredTrait: 'crimson',
    survivorName: 'Autumn Crimson',
    groundDesc: 'Warm russet & crimson foliage',
    selectionDesc: 'Autumn Crimson beetles blend into fallen red leaves while Green, Tan, and Slate stand out.',
    pillText: '#ffedd5',
    isDarkSurface: true,
  },
};

const ENV_ORDER: EnvironmentId[] = ['leaf', 'sand', 'rock', 'autumn'];

interface BeetleAgent {
  trait: MorphTrait;
  x: number;
  y: number;
  vx: number;
  vy: number;
  alive: boolean;
  marked: boolean;
  angle: number;
}

interface GenerationSnapshot {
  green: number;
  tan: number;
  slate: number;
  crimson: number;
}

function measureShares(agents: BeetleAgent[]): GenerationSnapshot {
  const total = Math.max(1, agents.length);
  return {
    green: agents.filter((b) => b.trait === 'green').length / total,
    tan: agents.filter((b) => b.trait === 'tan').length / total,
    slate: agents.filter((b) => b.trait === 'slate').length / total,
    crimson: agents.filter((b) => b.trait === 'crimson').length / total,
  };
}

function spawnDiverseBeetles(count: number, seedNum: number): BeetleAgent[] {
  const rng = mulberry32(seedNum);
  return Array.from({ length: count }, (_, i) => {
    const vx = (rng() - 0.5) * 0.13;
    const vy = (rng() - 0.5) * 0.09;
    // Diverse starting mix across all 4 traits
    const trait = MORPH_ORDER[i % MORPH_ORDER.length];
    return {
      trait,
      x: 0.07 + rng() * 0.86,
      y: 0.17 + rng() * 0.69,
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
  envId: EnvironmentId,
  selStrength: number,
  seedNum: number
): BeetleAgent[] {
  const rng = mulberry32(seedNum);
  const favored = ENVIRONMENTS[envId].favoredTrait;
  const killTarget = Math.max(2, Math.floor(agents.length * 0.36));

  const scored = agents.map((b, idx) => {
    const isCamouflaged = b.trait === favored;
    const risk = isCamouflaged
      ? Math.max(0.02, 0.25 - selStrength * 0.23)
      : 0.25 + selStrength * 0.72;
    return { idx, caughtScore: risk + rng() * 0.4 };
  });

  scored.sort((a, b) => b.caughtScore - a.caughtScore);
  const markedSet = new Set(scored.slice(0, killTarget).map((x) => x.idx));
  return agents.map((b, idx) => ({ ...b, marked: markedSet.has(idx) }));
}

export function WrightFisherLab() {
  const [mode, setMode] = useState<LabMode>('arena');

  // === Mode 1: Multi-Environment Natural Selection Simulator ===
  const [envId, setEnvId] = useState<EnvironmentId>('leaf');
  const [popSize, setPopSize] = useState(28);
  const [predationS, setPredationS] = useState(0.8);
  const [mutRate, setMutRate] = useState(0.06);
  const [arenaPlaying, setArenaPlaying] = useState(true);
  const [arenaGen, setArenaGen] = useState(1);
  const [history, setHistory] = useState<GenerationSnapshot[]>([
    { green: 0.25, tan: 0.25, slate: 0.25, crimson: 0.25 },
  ]);

  const arenaCanvasRef = useRef<HTMLCanvasElement>(null);
  const agentsRef = useRef<BeetleAgent[]>(
    choosePrey(spawnDiverseBeetles(28, 101), 'leaf', 0.8, 202)
  );
  const phaseRef = useRef(0.15);
  const genRef = useRef(1);

  const activeEnv = ENVIRONMENTS[envId];

  const resetArena = (nextEnv = envId, nextN = popSize, nextSel = predationS) => {
    const seeded = spawnDiverseBeetles(nextN, nextN * 17 + nextEnv.length * 31);
    agentsRef.current = choosePrey(seeded, nextEnv, nextSel, Date.now() % 100000);
    phaseRef.current = 0.08;
    genRef.current = 1;
    setArenaGen(1);
    setHistory([measureShares(seeded)]);
  };

  const handleSwitchEnvironment = (nextEnv: EnvironmentId) => {
    setEnvId(nextEnv);
    // Keep current beetles alive in the new environment so old winners suddenly face new selective pressure!
    agentsRef.current = choosePrey(
      agentsRef.current.map((b) => ({ ...b, alive: true })),
      nextEnv,
      predationS,
      Date.now() % 100000
    );
    phaseRef.current = 0.08;
  };

  const advanceArenaGeneration = () => {
    const survivors = agentsRef.current.filter((b) => !b.marked && b.alive);
    const pool = survivors.length > 0 ? survivors : agentsRef.current;
    const rng = mulberry32(genRef.current * 997 + popSize * 31 + envId.charCodeAt(0));
    const nextAgents: BeetleAgent[] = [];

    for (let i = 0; i < popSize; i++) {
      const parent = pool[Math.floor(rng() * pool.length)];
      let childTrait = parent.trait;
      if (rng() < mutRate) {
        const alternatives = MORPH_ORDER.filter((m) => m !== parent.trait);
        childTrait = alternatives[Math.floor(rng() * alternatives.length)];
      }
      const vx = (rng() - 0.5) * 0.13;
      const vy = (rng() - 0.5) * 0.09;
      nextAgents.push({
        trait: childTrait,
        x: Math.min(0.93, Math.max(0.07, parent.x + (rng() - 0.5) * 0.16)),
        y: Math.min(0.86, Math.max(0.17, parent.y + (rng() - 0.5) * 0.16)),
        vx,
        vy,
        alive: true,
        marked: false,
        angle: Math.atan2(vy, vx),
      });
    }

    const snap = measureShares(nextAgents);
    agentsRef.current = choosePrey(nextAgents, envId, predationS, genRef.current * 733 + popSize);
    genRef.current += 1;
    setArenaGen(genRef.current);
    setHistory((prev) => [...prev.slice(-29), snap]);
  };

  // Smooth 60fps Arena loop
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
      const h = 300;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.scale(dpr, dpr);

      const env = ENVIRONMENTS[envId];

      // Draw distinct procedural habitat textures
      if (envId === 'leaf') {
        const grad = ctx.createRadialGradient(w * 0.35, h * 0.35, 22, w * 0.5, h * 0.5, w * 0.78);
        grad.addColorStop(0, '#368047');
        grad.addColorStop(0.55, '#256032');
        grad.addColorStop(1, '#174021');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.strokeStyle = 'rgba(196, 244, 184, 0.30)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.56);
        ctx.bezierCurveTo(w * 0.35, h * 0.48, w * 0.7, h * 0.52, w, h * 0.45);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(196, 244, 184, 0.16)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 7; i++) {
          const sx = w * (0.08 + i * 0.14);
          const sy = h * (0.55 - i * 0.015);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + w * 0.08, sy - h * 0.22, sx + w * 0.16, 8);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + w * 0.08, sy + h * 0.22, sx + w * 0.15, h - 8);
          ctx.stroke();
        }
        ctx.restore();
      } else if (envId === 'sand') {
        const sandGrad = ctx.createLinearGradient(0, 0, w, h);
        sandGrad.addColorStop(0, '#efe2c2');
        sandGrad.addColorStop(0.55, '#e2cf9e');
        sandGrad.addColorStop(1, '#d3ba83');
        ctx.fillStyle = sandGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(128, 92, 34, 0.14)';
        ctx.lineWidth = 1.6;
        for (let r = 24; r < h; r += 32) {
          ctx.beginPath();
          ctx.moveTo(0, r);
          ctx.bezierCurveTo(w * 0.32, r - 10, w * 0.68, r + 10, w, r - 2);
          ctx.stroke();
        }
      } else if (envId === 'rock') {
        const rockGrad = ctx.createRadialGradient(w * 0.6, h * 0.4, 24, w * 0.5, h * 0.5, w * 0.8);
        rockGrad.addColorStop(0, '#505863');
        rockGrad.addColorStop(0.55, '#3b424b');
        rockGrad.addColorStop(1, '#262b32');
        ctx.fillStyle = rockGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.12)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 9; i++) {
          const x0 = (w / 9) * i + 18;
          ctx.beginPath();
          ctx.moveTo(x0, 0);
          ctx.lineTo(x0 - 28, h * 0.45);
          ctx.lineTo(x0 + 22, h);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Autumn crimson forest canopy floor
        const autGrad = ctx.createRadialGradient(w * 0.4, h * 0.4, 20, w * 0.5, h * 0.5, w * 0.8);
        autGrad.addColorStop(0, '#c84b3e');
        autGrad.addColorStop(0.55, '#a4362c');
        autGrad.addColorStop(1, '#73211b');
        ctx.fillStyle = autGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.strokeStyle = 'rgba(254, 215, 170, 0.16)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const lx = w * (0.1 + i * 0.16);
          const ly = h * (0.25 + (i % 2) * 0.42);
          ctx.beginPath();
          ctx.ellipse(lx, ly, 38, 18, (i % 3) * 0.45 - 0.3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      const norm = phaseRef.current / CYCLE;
      const inVariation = norm < 0.34;
      const inPredation = norm >= 0.34 && norm < 0.75;
      const inRepro = norm >= 0.75;
      const predT = inPredation ? (norm - 0.34) / 0.41 : 0;
      const markedList = agentsRef.current.filter((b) => b.marked);

      const camouSample = agentsRef.current.find(
        (b) => b.alive && !b.marked && b.trait === env.favoredTrait
      );
      const exposedSample = agentsRef.current.find(
        (b) => b.alive && b.trait !== env.favoredTrait
      );

      agentsRef.current.forEach((b) => {
        if (!b.alive) return;
        const px = b.x * w;
        const py = b.y * h;
        const spec = MORPHS[b.trait];

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(b.angle);

        if (inRepro) {
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.strokeStyle = env.isDarkSurface
            ? 'rgba(248, 245, 239, 0.38)'
            : 'rgba(46, 91, 68, 0.42)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 6.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = spec.fill;
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = spec.stroke;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(9.5, 0, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = spec.stroke;
        ctx.fill();
        ctx.restore();

        if (inPredation && b.marked) {
          const mIdx = markedList.indexOf(b);
          const triggerT = (mIdx + 0.3) / Math.max(1, markedList.length);
          if (predT >= triggerT - 0.18 && predT <= triggerT + 0.1) {
            ctx.beginPath();
            ctx.arc(px, py, 16, 0, Math.PI * 2);
            ctx.strokeStyle = envId === 'autumn' ? '#fef08a' : '#ef4444';
            ctx.lineWidth = 2.2;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      });

      ctx.font = '600 12px "Host Grotesk", sans-serif';
      ctx.textAlign = 'center';
      if (inVariation) {
        if (camouSample) {
          ctx.fillStyle = env.isDarkSurface ? '#ecfccb' : '#165947';
          ctx.fillText(
            `${MORPHS[camouSample.trait].label} blends in`,
            camouSample.x * w,
            Math.max(42, camouSample.y * h - 18)
          );
        }
        if (exposedSample) {
          ctx.fillStyle = env.isDarkSurface ? '#fde047' : '#991b1b';
          ctx.fillText(
            `${MORPHS[exposedSample.trait].label} stands out`,
            exposedSample.x * w,
            Math.min(h - 14, exposedSample.y * h + 22)
          );
        }
      } else if (inRepro && camouSample) {
        ctx.fillStyle = env.isDarkSurface ? '#ecfccb' : '#165947';
        ctx.fillText(
          `${env.survivorName} survivor reproduces`,
          camouSample.x * w,
          Math.max(42, camouSample.y * h - 18)
        );
      }

      if (inPredation && markedList.length > 0) {
        const idx = Math.min(markedList.length - 1, Math.floor(predT * markedList.length));
        const prey = markedList[idx];
        const localT = (predT * markedList.length) % 1;
        const bx = prey.x * w + (0.5 - localT) * 76;
        const by = Math.max(24, prey.y * h - 34 - Math.sin(localT * Math.PI) * 16);

        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = env.isDarkSurface ? '#f8f5ef' : '#22261f';
        ctx.beginPath();
        ctx.moveTo(-22, -5);
        ctx.quadraticCurveTo(-7, -18, 0, -2);
        ctx.quadraticCurveTo(7, -18, 22, -5);
        ctx.quadraticCurveTo(7, -7, 0, 5);
        ctx.quadraticCurveTo(-7, -7, -22, -5);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = env.isDarkSurface ? '#fef08a' : '#b91c1c';
        ctx.fillText(
          `Eats ${MORPHS[prey.trait].label}`,
          prey.x * w,
          Math.max(18, prey.y * h - 18)
        );
      }

      // Stage pill top-left
      ctx.textAlign = 'left';
      const stageTxt = inVariation
        ? `Step 1 · Diverse Variation: 4 morphs on ${env.label}`
        : inPredation
        ? `Step 2 · Selection (s = ${predationS.toFixed(2)}): Bird spots contrasting colors`
        : `Step 3 · Inheritance: ${env.survivorName} survivors pass genes`;
      const tw = ctx.measureText(stageTxt).width + 20;
      ctx.fillStyle = env.isDarkSurface ? 'rgba(18, 22, 19, 0.78)' : 'rgba(248, 245, 239, 0.88)';
      ctx.beginPath();
      ctx.roundRect(12, 10, tw, 26, 7);
      ctx.fill();
      ctx.fillStyle = env.pillText;
      ctx.fillText(stageTxt, 22, 27);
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
          if (b.x < 0.07 || b.x > 0.93) b.vx *= -1;
          if (b.y < 0.17 || b.y > 0.86) b.vy *= -1;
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
  }, [mode, arenaPlaying, envId, predationS, popSize, mutRate]);

  // === Mode 2: 12-Lineage Wright-Fisher Algebraic Drift ===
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
    const height = 240;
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
      ctx.strokeStyle = isDark ? 'rgba(84,185,134,0.45)' : 'rgba(46,91,68,0.45)';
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
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText('1.0', 12, padT + 6);
    ctx.fillText('0.0', 12, padT + plotH);
    ctx.fillText(`Gen 0 → Gen ${limit} / ${sim.gens} (2Ne Binomial Drift)`, padL + 8, height - 8);
  }, [mode, sim, genLimit]);

  const latestSnap = history[history.length - 1] ?? {
    green: 0.25,
    tan: 0.25,
    slate: 0.25,
    crimson: 0.25,
  };

  return (
    <div className="space-y-4">
      {/* Top Mode & Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-[8px] border border-[var(--hairline)] p-0.5 surface-tonal">
          <button
            type="button"
            onClick={() => setMode('arena')}
            className={`btn-transition rounded-[6px] px-3 py-1.5 text-xs font-medium ${
              mode === 'arena'
                ? 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            4-Environment Selection Arena
          </button>
          <button
            type="button"
            onClick={() => setMode('drift')}
            className={`btn-transition rounded-[6px] px-3 py-1.5 text-xs font-medium ${
              mode === 'drift'
                ? 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            12-Lineage Drift Algebra
          </button>
        </div>

        {mode === 'arena' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setArenaPlaying((p) => !p)}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--on-accent)]"
            >
              {arenaPlaying ? (
                <Pause className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <Play className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span>{arenaPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                advanceArenaGeneration();
                phaseRef.current = 0.08;
              }}
              className="btn-transition surface-tonal inline-flex h-9 items-center gap-1 rounded-[8px] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <StepForward className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Next gen</span>
            </button>

            <button
              type="button"
              onClick={() => resetArena()}
              title="Reset diverse 4-morph population"
              aria-label="Reset population"
              className="btn-transition surface-tonal inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Reseed 4 morphs</span>
            </button>
          </div>
        )}
      </div>

      {mode === 'arena' ? (
        <div className="space-y-4">
          {/* 4 Distinct Environment Switcher — Each Background Selects a Different Survivor */}
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {ENV_ORDER.map((id) => {
              const env = ENVIRONMENTS[id];
              const favMorph = MORPHS[env.favoredTrait];
              const active = envId === id;
              const EnvIcon =
                id === 'leaf'
                  ? Leaf
                  : id === 'sand'
                  ? Sun
                  : id === 'rock'
                  ? Mountain
                  : Flower2;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSwitchEnvironment(id)}
                  className="btn-transition flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2.5 text-left"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--accent)',
                          boxShadow: 'inset 3px 0 0 var(--accent)',
                        }
                      : {
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--hairline)',
                        }
                  }
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                      <EnvIcon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.7} />
                      <span className="truncate">{env.label}</span>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                      Survivor: {env.survivorName}
                    </div>
                  </div>
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border"
                    style={{
                      backgroundColor: favMorph.fill,
                      borderColor: favMorph.stroke,
                    }}
                    title={`${favMorph.label} survives here`}
                  />
                </button>
              );
            })}
          </div>

          {/* Control Sliders */}
          <div className="surface-tonal grid gap-4 rounded-[12px] p-4 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Predation Selection (s)</span>
                <span className="font-code text-[var(--accent)] tabular-nums">
                  {predationS.toFixed(2)}
                </span>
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
                  agentsRef.current = choosePrey(
                    agentsRef.current,
                    envId,
                    v,
                    genRef.current * 41
                  );
                }}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Population Size (N · Drift)</span>
                <span className="font-code tabular-nums">{popSize} beetles</span>
              </div>
              <input
                type="range"
                min={12}
                max={52}
                step={4}
                value={popSize}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPopSize(v);
                  resetArena(envId, v, predationS);
                }}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Random Mutation Rate</span>
                <span className="font-code text-[var(--semantic-warn)] tabular-nums">
                  {Math.round(mutRate * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.2}
                step={0.01}
                value={mutRate}
                onChange={(e) => setMutRate(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          {/* Live Habitat Simulation Canvas */}
          <canvas
            ref={arenaCanvasRef}
            aria-label={`Live Natural Selection ${activeEnv.label} Beetle Simulation`}
            className="block h-[300px] w-full rounded-[12px]"
          />

          {/* Live 3-Step Natural Selection Explainer Strip */}
          <div className="grid gap-3 md:grid-cols-3 text-xs">
            <div className="surface-tonal rounded-[10px] p-3.5">
              <div className="font-medium text-[var(--ink-primary)]">
                1. Four Random Variations
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                All 4 color morphs (Green, Tan, Slate, Crimson) roam together. Mutations ({Math.round(mutRate * 100)}%) keep regenerating variation even after one color wins.
              </p>
            </div>
            <div className="surface-tonal rounded-[10px] p-3.5">
              <div className="font-medium text-[var(--ink-primary)]">
                2. Environment Sets the Filter
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {predationS < 0.1
                  ? 'Selection is near zero—predators catch prey purely by luck (Genetic Drift).'
                  : activeEnv.selectionDesc}
              </p>
            </div>
            <div className="surface-tonal rounded-[10px] p-3.5">
              <div className="font-medium text-[var(--ink-primary)]">
                3. Different Ground = Different Survivor
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                Try switching habitats mid-run: today&apos;s <strong className="font-medium text-[var(--ink-primary)]">{activeEnv.survivorName}</strong> winner becomes an easy target the moment the ground changes.
              </p>
            </div>
          </div>

          {/* Live Trait Shares + Multi-Morph Generation Curves */}
          <div className="space-y-3 pt-2 hairline-t text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[var(--ink-primary)]">
                Generation {arenaGen} · Live population share ({activeEnv.label} favors{' '}
                {activeEnv.survivorName})
              </span>
              <div className="flex flex-wrap items-center gap-3 font-code tabular-nums">
                {MORPH_ORDER.map((m) => (
                  <span key={m} className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: MORPHS[m].chartColor }}
                    />
                    <span>
                      {MORPHS[m].label.split(' ')[1]} {Math.round(latestSnap[m] * 100)}%
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Stacked Proportional Share Bar */}
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
              {MORPH_ORDER.map((m) => (
                <div
                  key={m}
                  style={{
                    width: `${latestSnap[m] * 100}%`,
                    backgroundColor: MORPHS[m].chartColor,
                    transition: 'width 220ms var(--ease-ui)',
                  }}
                />
              ))}
            </div>

            {/* 4-Morph Multi-Line Trajectory Chart */}
            <svg viewBox="0 0 680 84" className="h-[84px] w-full rounded-[8px] surface-tonal">
              <line
                x1={10}
                y1={42}
                x2={670}
                y2={42}
                stroke="var(--hairline)"
                strokeDasharray="4 4"
              />
              {MORPH_ORDER.map((m) => {
                const isFavored = m === activeEnv.favoredTrait;
                return (
                  <polyline
                    key={m}
                    fill="none"
                    stroke={MORPHS[m].chartColor}
                    strokeWidth={isFavored ? 2.4 : 1.5}
                    opacity={isFavored ? 1 : 0.72}
                    points={history
                      .map((snap, idx) => {
                        const x = 12 + (idx / Math.max(1, history.length - 1)) * 656;
                        const y = 74 - snap[m] * 64;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                );
              })}
            </svg>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[var(--ink-secondary)]">
              12 Monte Carlo diploid lineages · |4·Ne·s| ={' '}
              <strong className="font-code text-[var(--ink-primary)]">
                {Math.abs(4 * ne * selS).toFixed(1)}
              </strong>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!playing && genLimit >= sim.gens) setGenLimit(0);
                  setPlaying((p) => !p);
                }}
                className="btn-transition surface-tonal inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium text-[var(--ink-primary)]"
              >
                {playing ? (
                  <Pause className="h-4 w-4" strokeWidth={1.6} />
                ) : (
                  <Play className="h-4 w-4" strokeWidth={1.6} />
                )}
                <span>
                  {playing ? 'Pause' : genLimit >= sim.gens ? 'Replay Gen 0→90' : 'Play race'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeed((s) => s + 1);
                  setGenLimit(0);
                  setPlaying(true);
                }}
                className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--on-accent)]"
              >
                <Flame className="h-4 w-4" strokeWidth={1.6} />
                <span>Resimulate 12 lineages</span>
              </button>
            </div>
          </div>

          <div className="surface-tonal grid gap-3 rounded-[12px] p-4 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Effective size (Ne)</span>
                <span className="font-code text-[var(--accent)] tabular-nums">
                  {ne} ({2 * ne} chr)
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={250}
                step={5}
                value={ne}
                onChange={(e) => setNe(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Initial allele freq (p0)</span>
                <span className="font-code tabular-nums">{p0.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.85}
                step={0.05}
                value={p0}
                onChange={(e) => setP0(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Selection (s)</span>
                <span className="font-code text-[var(--semantic-warn)] tabular-nums">
                  {selS >= 0 ? `+${selS.toFixed(3)}` : selS.toFixed(3)}
                </span>
              </div>
              <input
                type="range"
                min={-0.04}
                max={0.08}
                step={0.005}
                value={selS}
                onChange={(e) => setSelS(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="rounded-[12px] surface-tonal p-3">
            <canvas ref={canvasRef} className="block h-[240px] w-full" />
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-[10px] bg-[var(--accent-soft)] p-3">
              <div className="text-[var(--accent-ink)]">Kimura P_fix analytical</div>
              <div className="mt-0.5 text-base font-medium text-[var(--ink-primary)] tabular-nums">
                {(sim.kimuraPfix * 100).toFixed(1)}%
              </div>
            </div>
            <div className="surface-tonal rounded-[10px] p-3">
              <div className="text-[var(--ink-muted)]">Fixed by Gen 90</div>
              <div className="mt-0.5 text-base font-medium text-[var(--semantic-pos)] tabular-nums">
                {sim.fixedCount} / 12
              </div>
            </div>
            <div className="surface-tonal rounded-[10px] p-3">
              <div className="text-[var(--ink-muted)]">Lost to drift</div>
              <div className="mt-0.5 text-base font-medium text-[var(--semantic-neg)] tabular-nums">
                {sim.lostCount} / 12
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
