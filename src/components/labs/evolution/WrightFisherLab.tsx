import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Dna,
  Droplets,
  Flame,
  Flower2,
  Leaf,
  Mountain,
  Pause,
  Play,
  RefreshCw,
  Shuffle,
  StepForward,
  Sun,
} from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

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
type PredatorMode = 'bird' | 'chameleon' | 'both';
type HazardMode = 'none' | 'drought' | 'flood' | 'wildfire';

interface EnvironmentSpec {
  id: EnvironmentId;
  label: string;
  labelBn: string;
  favoredTrait: MorphTrait;
  survivorName: string;
  survivorNameBn: string;
  selectionDesc: string;
  selectionDescBn: string;
  pillText: string;
  isDarkSurface: boolean;
}

interface MorphSpec {
  id: MorphTrait;
  label: string;
  labelBn: string;
  shortBn: string;
  fill: string;
  highlight: string;
  stroke: string;
  speckle: string;
  chartColor: string;
}

interface ResearchPreset {
  id: string;
  citation: string;
  organism: string;
  organismBn: string;
  envId: EnvironmentId;
  oppositeEnv: EnvironmentId;
  selStrength: number;
  popSize: number;
  mutRate: number;
  finding: string;
  findingBn: string;
}

const RESEARCH_PRESETS: ResearchPreset[] = [
  {
    id: 'cook2012',
    citation: 'Cook et al. (2012) · Biology Letters',
    organism: 'Peppered Moth (Biston betularia)',
    organismBn: 'পেপার্ড মথ (Biston betularia)',
    envId: 'leaf',
    oppositeEnv: 'rock',
    selStrength: 0.25,
    popSize: 32,
    mutRate: 0.04,
    finding:
      '4,864 moths released over 6 years near Cambridge; ~26% of missing moths were directly observed eaten by birds, driving a selection coefficient of s ≈ 0.1–0.2 per generation against dark morphs on clean lichen/foliage.',
    findingBn:
      'কেমব্রিজের কাছে ৬ বছরে ৪,৮৬৪টি মথ ছাড়া হয়েছিল; হারিয়ে যাওয়া মথগুলোর প্রায় ২৬% পাখিরা সরাসরি খেয়ে ফেলেছিল বলে চোখে দেখা গেছে। পরিষ্কার গাছে কালচে মথের বিরুদ্ধে প্রজন্মপ্রতি নির্বাচনের চাপ ছিল s ≈ 0.1–0.2।',
  },
  {
    id: 'nachman2003',
    citation: 'Nachman et al. (2003) · PNAS',
    organism: 'Rock Pocket Mouse (Chaetodipus intermedius)',
    organismBn: 'রক পকেট মাউস (Chaetodipus intermedius)',
    envId: 'rock',
    oppositeEnv: 'sand',
    selStrength: 0.85,
    popSize: 28,
    mutRate: 0.05,
    finding:
      'On dark Pinacate volcanic basalt lava flows, adaptive melanism via Mc1r mutations lets dark mice blend into stone while light sand-colored mice prevail on adjacent desert granite despite ongoing gene flow.',
    findingBn:
      'অ্যারিজোনার কালো আগ্নেয়গিরির লাভা পাথরে Mc1r জিনের মিউটেশনের কারণে কালচে ইঁদুরগুলো পাথরের সাথে মিশে যায়, আর পাশের হালকা বালুময় গ্রানাইটে হালকা রঙের ইঁদুররাই টিকে থাকে।',
  },
  {
    id: 'grant2002',
    citation: 'Grant & Grant (2002) · Science',
    organism: 'Medium Ground Finch (Geospiza fortis)',
    organismBn: 'ডারউইনের ফিঞ্চ পাখি (Geospiza fortis)',
    envId: 'sand',
    oppositeEnv: 'autumn',
    selStrength: 0.75,
    popSize: 20,
    mutRate: 0.04,
    finding:
      'During the severe 1977 Daphne Major drought, small soft seeds vanished, leaving hard Tribulus seeds, producing strong directional survival selection that shifted heritable traits in the very next generation.',
    findingBn:
      '১৯৭৭ সালের ভয়াবহ খরায় ড্যাফনি মেজর দ্বীপে ছোট নরম বীজ ফুরিয়ে যায়, টিকে থাকে শুধু শক্ত বড় বীজ, ফলে ঠিক পরের প্রজন্মেই বংশগত বৈশিষ্ট্য দারুণভাবে বদলে যায়।',
  },
];

const MORPHS: Record<MorphTrait, MorphSpec> = {
  green: {
    id: 'green',
    label: 'Leaf Green',
    labelBn: 'পাতার সবুজ',
    shortBn: 'সবুজ',
    fill: '#2b7d42',
    highlight: '#55b26d',
    stroke: '#133d1e',
    speckle: 'rgba(182, 232, 168, 0.32)',
    chartColor: '#369952',
  },
  tan: {
    id: 'tan',
    label: 'Desert Tan',
    labelBn: 'মরুর সোনালি',
    shortBn: 'সোনালি',
    fill: '#d9a441',
    highlight: '#f2ca78',
    stroke: '#6e490d',
    speckle: 'rgba(120, 78, 16, 0.28)',
    chartColor: '#d99b26',
  },
  slate: {
    id: 'slate',
    label: 'Volcanic Slate',
    labelBn: 'পাথুরে ছাই',
    shortBn: 'ছাই',
    fill: '#3c434c',
    highlight: '#646f7d',
    stroke: '#171b20',
    speckle: 'rgba(203, 213, 225, 0.22)',
    chartColor: '#64748b',
  },
  crimson: {
    id: 'crimson',
    label: 'Autumn Crimson',
    labelBn: 'শরতের লাল',
    shortBn: 'লাল',
    fill: '#b83d32',
    highlight: '#de6b60',
    stroke: '#5e1812',
    speckle: 'rgba(254, 215, 170, 0.26)',
    chartColor: '#dc4f41',
  },
};

const MORPH_ORDER: MorphTrait[] = ['green', 'tan', 'slate', 'crimson'];

const ENVIRONMENTS: Record<EnvironmentId, EnvironmentSpec> = {
  leaf: {
    id: 'leaf',
    label: 'Green Leaf',
    labelBn: 'সবুজ পাতা',
    favoredTrait: 'green',
    survivorName: 'Leaf Green',
    survivorNameBn: 'পাতার সবুজ',
    selectionDesc:
      'Leaf Green beetles melt into mottled veins while Tan, Slate, and Crimson contrast starkly.',
    selectionDescBn:
      'সবুজ পাতার শিরার সাথে সবুজ পোকা সহজেই মিশে যায়, আর সোনালি, ছাই ও লাল পোকা পরিষ্কার চোখে পড়ে।',
    pillText: '#ecfccb',
    isDarkSurface: true,
  },
  sand: {
    id: 'sand',
    label: 'Dry Sand',
    labelBn: 'শুকনো বালু',
    favoredTrait: 'tan',
    survivorName: 'Desert Tan',
    survivorNameBn: 'মরুর সোনালি',
    selectionDesc:
      'Desert Tan beetles match sunlit silica dunes while darker or greener morphs stand out.',
    selectionDescBn:
      'রোদে ঝলমলে বালুতে সোনালি পোকা লুকিয়ে পড়ে, কিন্তু সবুজ, ছাই বা লাল পোকা দূর থেকেই ধরা পড়ে।',
    pillText: '#1f1b16',
    isDarkSurface: false,
  },
  rock: {
    id: 'rock',
    label: 'Volcanic Rock',
    labelBn: 'আগ্নেয়গিরির পাথর',
    favoredTrait: 'slate',
    survivorName: 'Volcanic Slate',
    survivorNameBn: 'পাথুরে ছাই',
    selectionDesc:
      'Volcanic Slate beetles blend into fractured basalt rock while brighter morphs get picked off.',
    selectionDescBn:
      'কালো পাথরের ফাটলে ছাই রঙের পোকা মিশে যায়, আর উজ্জ্বল রঙের পোকাগুলো পাখির শিকারে পরিণত হয়।',
    pillText: '#e2e8f0',
    isDarkSurface: true,
  },
  autumn: {
    id: 'autumn',
    label: 'Autumn Canopy',
    labelBn: 'শরতের ঝরা পাতা',
    favoredTrait: 'crimson',
    survivorName: 'Autumn Crimson',
    survivorNameBn: 'শরতের লাল',
    selectionDesc:
      'Autumn Crimson beetles vanish among fallen russet leaves while Green, Tan, and Slate stand out.',
    selectionDescBn:
      'শরতের লাল-খয়েরি পাতার ভিড়ে লাল পোকা একদম লুকিয়ে থাকে, বাকি সব রঙ সহজেই চোখে পড়ে।',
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
  hazardMarked?: boolean;
  isMutant?: boolean;
  mutatedFrom?: MorphTrait;
  angle: number;
  gaitPhase: number;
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

function spawnDiverseBeetles(
  count: number,
  favoredTrait: MorphTrait,
  seedNum: number
): BeetleAgent[] {
  const rng = mulberry32(seedNum);
  const exposedTraits = MORPH_ORDER.filter((m) => m !== favoredTrait);
  // Start with a very rare favored founder count (~7%, minimum 2 individuals)
  const favoredCount = Math.max(2, Math.min(3, Math.round(count * 0.07)));

  return Array.from({ length: count }, (_, i) => {
    const vx = (rng() - 0.5) * 0.13;
    const vy = (rng() - 0.5) * 0.09;
    const trait =
      i < favoredCount
        ? favoredTrait
        : exposedTraits[(i - favoredCount) % exposedTraits.length];

    return {
      trait,
      x: 0.07 + rng() * 0.86,
      y: 0.17 + rng() * 0.69,
      vx,
      vy,
      alive: true,
      marked: false,
      angle: Math.atan2(vy, vx),
      gaitPhase: rng() * Math.PI * 2,
    };
  });
}

function choosePrey(
  agents: BeetleAgent[],
  envId: EnvironmentId,
  selStrength: number,
  seedNum: number,
  predatorMode: PredatorMode = 'both',
  hazardMode: HazardMode = 'none'
): BeetleAgent[] {
  const rng = mulberry32(seedNum);
  const favored = ENVIRONMENTS[envId].favoredTrait;
  const exposedAgents = agents.filter((b) => b.trait !== favored);
  // Dual predators hunt slightly more contrasting prey
  const predatorMultiplier = predatorMode === 'both' ? 1.15 : 1.0;
  const baseKill = Math.max(
    2,
    Math.floor(agents.length * Math.min(0.58, (0.26 + selStrength * 0.22) * predatorMultiplier))
  );
  const killTarget =
    selStrength >= 0.2 && exposedAgents.length > 0
      ? Math.min(baseKill, Math.max(2, exposedAgents.length))
      : Math.min(baseKill, Math.max(1, agents.length - 2));

  const scored = agents.map((b, idx) => {
    const isCamouflaged = b.trait === favored;
    const risk = isCamouflaged
      ? Math.max(0.0, 0.22 - selStrength * 0.24)
      : 0.35 + selStrength * 0.85;
    return { idx, caughtScore: risk + rng() * (isCamouflaged && selStrength >= 0.25 ? 0.06 : 0.35) };
  });

  scored.sort((a, b) => b.caughtScore - a.caughtScore);
  const markedSet = new Set(scored.slice(0, killTarget).map((x) => x.idx));

  // Environmental hazard kills blindly (regardless of camouflage color!)
  const hazardSet = new Set<number>();
  if (hazardMode !== 'none') {
    const remainingIndices = agents
      .map((_, idx) => idx)
      .filter((idx) => !markedSet.has(idx));
    const maxSafeHazard = Math.max(0, remainingIndices.length - 2);
    const hazardCount = Math.min(
      maxSafeHazard,
      Math.max(1, Math.round(agents.length * (hazardMode === 'wildfire' ? 0.28 : 0.22)))
    );
    const shuffled = [...remainingIndices].sort(() => rng() - 0.5);
    shuffled.slice(0, hazardCount).forEach((idx) => hazardSet.add(idx));
  }

  return agents.map((b, idx) => ({
    ...b,
    marked: markedSet.has(idx),
    hazardMarked: hazardSet.has(idx),
  }));
}

function renderOrganicTerrain(
  off: HTMLCanvasElement,
  envId: EnvironmentId,
  w: number,
  h: number,
  dpr: number
) {
  off.width = Math.max(1, Math.floor(w * dpr));
  off.height = Math.max(1, Math.floor(h * dpr));
  const tctx = off.getContext('2d');
  if (!tctx) return;
  tctx.scale(dpr, dpr);

  const rng = mulberry32(envId.charCodeAt(0) * 1337 + Math.round(w));

  if (envId === 'leaf') {
    const grad = tctx.createRadialGradient(w * 0.34, h * 0.32, 24, w * 0.5, h * 0.5, w * 0.82);
    grad.addColorStop(0, '#3d8e4e');
    grad.addColorStop(0.45, '#2b7039');
    grad.addColorStop(0.85, '#1d5228');
    grad.addColorStop(1, '#14381c');
    tctx.fillStyle = grad;
    tctx.fillRect(0, 0, w, h);

    // Soft botanical mottling & chlorophyll patches
    for (let i = 0; i < 65; i++) {
      const cx = rng() * w;
      const cy = rng() * h;
      const r = 10 + rng() * 34;
      tctx.fillStyle =
        rng() > 0.5 ? 'rgba(130, 212, 120, 0.05)' : 'rgba(10, 32, 14, 0.08)';
      tctx.beginPath();
      tctx.arc(cx, cy, r, 0, Math.PI * 2);
      tctx.fill();
    }

    // Tapered 3D central midrib shadow & sunlit crest
    tctx.save();
    tctx.strokeStyle = 'rgba(12, 34, 16, 0.35)';
    tctx.lineWidth = 6;
    tctx.beginPath();
    tctx.moveTo(0, h * 0.57 + 2);
    tctx.bezierCurveTo(w * 0.35, h * 0.49 + 2, w * 0.7, h * 0.53 + 2, w, h * 0.46 + 2);
    tctx.stroke();

    tctx.strokeStyle = 'rgba(186, 242, 168, 0.36)';
    tctx.lineWidth = 3;
    tctx.beginPath();
    tctx.moveTo(0, h * 0.57);
    tctx.bezierCurveTo(w * 0.35, h * 0.49, w * 0.7, h * 0.53, w, h * 0.46);
    tctx.stroke();

    // Primary & fine tertiary lateral veins
    for (let i = 0; i < 9; i++) {
      const sx = w * (0.04 + i * 0.115);
      const sy = h * (0.56 - i * 0.011);
      tctx.strokeStyle = 'rgba(182, 238, 164, 0.22)';
      tctx.lineWidth = 1.6;
      tctx.beginPath();
      tctx.moveTo(sx, sy);
      tctx.quadraticCurveTo(sx + w * 0.07, sy - h * 0.24, sx + w * 0.14, 4);
      tctx.stroke();

      tctx.beginPath();
      tctx.moveTo(sx, sy);
      tctx.quadraticCurveTo(sx + w * 0.07, sy + h * 0.24, sx + w * 0.13, h - 4);
      tctx.stroke();
    }

    // Subtle specular dew droplets
    for (let i = 0; i < 12; i++) {
      const dx = rng() * w;
      const dy = rng() * h;
      const dr = 1.5 + rng() * 2.8;
      tctx.fillStyle = 'rgba(240, 255, 240, 0.25)';
      tctx.beginPath();
      tctx.arc(dx, dy, dr, 0, Math.PI * 2);
      tctx.fill();
    }
    tctx.restore();
  } else if (envId === 'sand') {
    const sandGrad = tctx.createLinearGradient(0, 0, w, h);
    sandGrad.addColorStop(0, '#f2e4c2');
    sandGrad.addColorStop(0.55, '#e3cea0');
    sandGrad.addColorStop(1, '#cfb37c');
    tctx.fillStyle = sandGrad;
    tctx.fillRect(0, 0, w, h);

    // Sculpted wind-blown sand dunes (shadow face + sunlit crest)
    for (let r = 18; r < h; r += 34) {
      tctx.strokeStyle = 'rgba(128, 88, 28, 0.15)';
      tctx.lineWidth = 4;
      tctx.beginPath();
      tctx.moveTo(0, r + 2);
      tctx.bezierCurveTo(w * 0.3, r - 10, w * 0.7, r + 12, w, r - 2);
      tctx.stroke();

      tctx.strokeStyle = 'rgba(255, 250, 236, 0.35)';
      tctx.lineWidth = 1.6;
      tctx.beginPath();
      tctx.moveTo(0, r);
      tctx.bezierCurveTo(w * 0.3, r - 12, w * 0.7, r + 10, w, r - 4);
      tctx.stroke();
    }

    // Fine silica & desert quartz grain speckles
    for (let i = 0; i < 420; i++) {
      const gx = rng() * w;
      const gy = rng() * h;
      const gr = 0.7 + rng() * 1.9;
      tctx.fillStyle =
        rng() > 0.45 ? 'rgba(110, 74, 24, 0.22)' : 'rgba(255, 252, 244, 0.35)';
      tctx.beginPath();
      tctx.arc(gx, gy, gr, 0, Math.PI * 2);
      tctx.fill();
    }
  } else if (envId === 'rock') {
    const rockGrad = tctx.createRadialGradient(w * 0.55, h * 0.4, 30, w * 0.5, h * 0.5, w * 0.85);
    rockGrad.addColorStop(0, '#4c535e');
    rockGrad.addColorStop(0.55, '#353b44');
    rockGrad.addColorStop(1, '#20242b');
    tctx.fillStyle = rockGrad;
    tctx.fillRect(0, 0, w, h);

    // Basalt mineral plates & vesicular craters
    for (let i = 0; i < 85; i++) {
      const rx = rng() * w;
      const ry = rng() * h;
      const rr = 3 + rng() * 14;
      tctx.fillStyle =
        rng() > 0.5 ? 'rgba(18, 22, 26, 0.28)' : 'rgba(148, 163, 184, 0.08)';
      tctx.beginPath();
      tctx.ellipse(rx, ry, rr, rr * 0.7, rng() * Math.PI, 0, Math.PI * 2);
      tctx.fill();
    }

    // Sharp fractured basalt fissures
    for (let i = 0; i < 11; i++) {
      const x0 = (w / 10) * i + (rng() - 0.5) * 30;
      tctx.strokeStyle = 'rgba(12, 15, 18, 0.55)';
      tctx.lineWidth = 1.6;
      tctx.beginPath();
      tctx.moveTo(x0, 0);
      tctx.lineTo(x0 - 24 + rng() * 20, h * 0.48);
      tctx.lineTo(x0 + 18 - rng() * 20, h);
      tctx.stroke();

      tctx.strokeStyle = 'rgba(203, 213, 225, 0.12)';
      tctx.lineWidth = 1;
      tctx.beginPath();
      tctx.moveTo(x0 + 1.5, 0);
      tctx.lineTo(x0 - 22.5, h * 0.48);
      tctx.lineTo(x0 + 19.5, h);
      tctx.stroke();
    }
  } else {
    // Fallen autumn forest canopy floor
    const autGrad = tctx.createRadialGradient(w * 0.4, h * 0.35, 25, w * 0.5, h * 0.5, w * 0.85);
    autGrad.addColorStop(0, '#c2463a');
    autGrad.addColorStop(0.55, '#962f26');
    autGrad.addColorStop(1, '#5e1a15');
    tctx.fillStyle = autGrad;
    tctx.fillRect(0, 0, w, h);

    // Overlapping fallen autumn leaves with shadows & center ribs
    const leafColors = ['#9c2c23', '#bf4536', '#a83c20', '#d16b34', '#7a2019'];
    for (let i = 0; i < 42; i++) {
      const lx = rng() * w;
      const ly = rng() * h;
      const rot = rng() * Math.PI * 2;
      const rx = 20 + rng() * 26;
      const ry = 10 + rng() * 12;

      tctx.save();
      tctx.translate(lx, ly);
      tctx.rotate(rot);

      tctx.fillStyle = 'rgba(20, 6, 4, 0.25)';
      tctx.beginPath();
      tctx.ellipse(2, 3, rx, ry, 0, 0, Math.PI * 2);
      tctx.fill();

      tctx.fillStyle = leafColors[i % leafColors.length];
      tctx.beginPath();
      tctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      tctx.fill();

      tctx.strokeStyle = 'rgba(254, 215, 170, 0.22)';
      tctx.lineWidth = 1;
      tctx.beginPath();
      tctx.moveTo(-rx * 0.85, 0);
      tctx.lineTo(rx * 0.85, 0);
      tctx.stroke();
      tctx.restore();
    }
  }
}

function drawRealisticBeetle(
  ctx: CanvasRenderingContext2D,
  b: BeetleAgent,
  px: number,
  py: number,
  inRepro: boolean,
  isDarkSurface: boolean,
  timeSec: number
) {
  const spec = MORPHS[b.trait];
  const walk = Math.sin(timeSec * 11 + b.gaitPhase) * 2.2;

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(b.angle);

  if (inRepro) {
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.strokeStyle = isDarkSurface
      ? 'rgba(248, 245, 239, 0.42)'
      : 'rgba(46, 91, 68, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Soft cast ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(2, 3.5, 11.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6 articulated walking legs (alternating tripod gait)
  ctx.strokeStyle = spec.stroke;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  const legAnchors = [-4.5, 0.5, 5];
  legAnchors.forEach((ax, idx) => {
    const stride = idx % 2 === 0 ? walk : -walk;
    // Left leg
    ctx.beginPath();
    ctx.moveTo(ax, -5.5);
    ctx.lineTo(ax + stride * 0.5, -10.5);
    ctx.lineTo(ax + stride, -12.5);
    ctx.stroke();
    // Right leg
    ctx.beginPath();
    ctx.moveTo(ax, 5.5);
    ctx.lineTo(ax - stride * 0.5, 10.5);
    ctx.lineTo(ax - stride, 12.5);
    ctx.stroke();
  });

  // Curved antennae
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(10.5, -2.2);
  ctx.quadraticCurveTo(15, -5.5, 16.5, -4);
  ctx.moveTo(10.5, 2.2);
  ctx.quadraticCurveTo(15, 5.5, 16.5, 4);
  ctx.stroke();

  // Head + Thorax (Pronotum)
  ctx.fillStyle = spec.stroke;
  ctx.beginPath();
  ctx.ellipse(8.2, 0, 3.8, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3D Glossy Shaded Elytra (Wing cases)
  const bodyGrad = ctx.createRadialGradient(-2, -2.5, 1, 0, 0, 11);
  bodyGrad.addColorStop(0, spec.highlight);
  bodyGrad.addColorStop(0.55, spec.fill);
  bodyGrad.addColorStop(1, spec.stroke);

  ctx.beginPath();
  ctx.ellipse(-1, 0, 9.8, 6.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = spec.stroke;
  ctx.stroke();

  // Organic dorsal camouflage speckles
  ctx.fillStyle = spec.speckle;
  ctx.beginPath();
  ctx.arc(-4, -2.2, 1.3, 0, Math.PI * 2);
  ctx.arc(-2, 2.8, 1.1, 0, Math.PI * 2);
  ctx.arc(2.5, -1.6, 1.0, 0, Math.PI * 2);
  ctx.fill();

  // Central elytra wing suture line
  ctx.strokeStyle = spec.stroke;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-10.2, 0);
  ctx.lineTo(5.8, 0);
  ctx.stroke();

  ctx.restore();
}

export function WrightFisherLab() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [mode, setMode] = useState<LabMode>('arena');

  // === Mode 1: Multi-Environment Natural Selection Simulator ===
  // Every page load/refresh initializes strictly from the default research paper preset (Cook et al., 2012)
  const defaultPreset = RESEARCH_PRESETS[0];
  const [envId, setEnvId] = useState<EnvironmentId>(defaultPreset.envId);
  const [predatorMode, setPredatorMode] = useState<PredatorMode>('both');
  const [hazardMode, setHazardMode] = useState<HazardMode>('none');
  const [activePresetId, setActivePresetId] = useState<string>(defaultPreset.id);
  const [popSize, setPopSize] = useState(defaultPreset.popSize);
  const [predationS, setPredationS] = useState(defaultPreset.selStrength);
  const [mutRate, setMutRate] = useState(defaultPreset.mutRate);
  const [arenaPlaying, setArenaPlaying] = useState(true);
  const [arenaGen, setArenaGen] = useState(1);
  const [lastGenMutants, setLastGenMutants] = useState(0);
  const [lastGenDriftLoss, setLastGenDriftLoss] = useState(0);
  const [envMenuOpen, setEnvMenuOpen] = useState(false);

  const initialSeed = useMemo(
    () =>
      spawnDiverseBeetles(
        defaultPreset.popSize,
        ENVIRONMENTS[defaultPreset.envId].favoredTrait,
        101
      ),
    [defaultPreset.envId, defaultPreset.popSize]
  );
  const [history, setHistory] = useState<GenerationSnapshot[]>([
    measureShares(initialSeed),
  ]);

  const arenaCanvasRef = useRef<HTMLCanvasElement>(null);
  const terrainCacheRef = useRef<{
    canvas: HTMLCanvasElement | null;
    envId: EnvironmentId | null;
    w: number;
    h: number;
  }>({ canvas: null, envId: null, w: 0, h: 0 });

  const agentsRef = useRef<BeetleAgent[]>(
    choosePrey(
      initialSeed,
      defaultPreset.envId,
      defaultPreset.selStrength,
      202,
      'both',
      'none'
    )
  );
  const phaseRef = useRef(0.15);
  const genRef = useRef(1);

  const activeEnv = ENVIRONMENTS[envId];
  const activePreset =
    RESEARCH_PRESETS.find((p) => p.id === activePresetId) ?? RESEARCH_PRESETS[0];

  const resetArena = (
    nextEnv = envId,
    nextN = popSize,
    nextSel = predationS,
    nextPred = predatorMode,
    nextHaz = hazardMode
  ) => {
    const favored = ENVIRONMENTS[nextEnv].favoredTrait;
    const seeded = spawnDiverseBeetles(nextN, favored, nextN * 17 + nextEnv.length * 31);
    agentsRef.current = choosePrey(seeded, nextEnv, nextSel, Date.now() % 100000, nextPred, nextHaz);
    phaseRef.current = 0.08;
    genRef.current = 1;
    setArenaGen(1);
    setLastGenMutants(0);
    setLastGenDriftLoss(0);
    setHistory([measureShares(seeded)]);
  };

  const triggerInstantMutation = () => {
    const living = agentsRef.current.filter((b) => b.alive);
    if (living.length === 0) return;
    const rng = mulberry32(Date.now() % 100000);
    const numToMutate = Math.min(3, Math.max(1, Math.round(living.length * 0.12)));
    const indices = agentsRef.current
      .map((b, i) => (b.alive ? i : -1))
      .filter((i) => i >= 0)
      .sort(() => rng() - 0.5)
      .slice(0, numToMutate);

    let mutated = 0;
    const updated = agentsRef.current.map((b, idx) => {
      if (!indices.includes(idx)) return b;
      const alts = MORPH_ORDER.filter((m) => m !== b.trait);
      const nextTrait = alts[Math.floor(rng() * alts.length)];
      mutated += 1;
      return {
        ...b,
        trait: nextTrait,
        isMutant: true,
        mutatedFrom: b.trait,
      };
    });

    agentsRef.current = choosePrey(
      updated,
      envId,
      predationS,
      Date.now() % 100000,
      predatorMode,
      hazardMode
    );
    if (mutRate < 0.06) {
      setMutRate(0.08);
    }
    setLastGenMutants(mutated);
    setHistory((prev) => [...prev.slice(0, -1), measureShares(agentsRef.current)]);
    phaseRef.current = 0.06;
  };

  const isolateGeneticDrift = () => {
    const driftS = 0.05;
    const smallN = 16;
    setPredationS(driftS);
    setPopSize(smallN);
    setMutRate(0.04);
    resetArena(envId, smallN, driftS, predatorMode, hazardMode);
  };

  const handleSwitchEnvironment = (nextEnv: EnvironmentId) => {
    setEnvId(nextEnv);
    const nextFavored = ENVIRONMENTS[nextEnv].favoredTrait;
    // Keep surviving population; if the new environment's favored trait is extinct, seed 2 rare founder mutants
    let nextAgents = agentsRef.current.map((b) => ({ ...b, alive: true }));
    const existingFavoredCount = nextAgents.filter((b) => b.trait === nextFavored).length;
    if (existingFavoredCount < 2 && nextAgents.length >= 2) {
      nextAgents[0] = { ...nextAgents[0], trait: nextFavored };
      nextAgents[1] = { ...nextAgents[1], trait: nextFavored };
    }
    agentsRef.current = choosePrey(
      nextAgents,
      nextEnv,
      predationS,
      Date.now() % 100000,
      predatorMode,
      hazardMode
    );
    phaseRef.current = 0.08;
  };

  const applyResearchPreset = (preset: ResearchPreset) => {
    setActivePresetId(preset.id);
    setEnvId(preset.envId);
    setPredationS(preset.selStrength);
    setPopSize(preset.popSize);
    setMutRate(preset.mutRate);
    resetArena(preset.envId, preset.popSize, preset.selStrength, predatorMode, hazardMode);
  };

  const advanceArenaGeneration = () => {
    const prevAgents = agentsRef.current;
    const driftLossCount = prevAgents.filter(
      (b) => b.hazardMarked || (b.marked && predationS < 0.25)
    ).length;
    const survivors = prevAgents.filter(
      (b) => !b.marked && !b.hazardMarked && b.alive
    );
    const pool = survivors.length > 0 ? survivors : prevAgents;
    const rng = mulberry32(genRef.current * 997 + popSize * 31 + envId.charCodeAt(0));
    const nextAgents: BeetleAgent[] = [];
    let mutantCount = 0;

    for (let i = 0; i < popSize; i++) {
      // Under weak selection (s < 0.25), fecundity is nearly blind (Genetic Drift);
      // under strong selection, camouflaged survivors reproduce at 2x weight.
      const weightedPool =
        predationS < 0.25
          ? pool
          : pool.flatMap((b) =>
            b.trait === ENVIRONMENTS[envId].favoredTrait ? [b, b] : [b]
          );
      const parent = weightedPool[Math.floor(rng() * weightedPool.length)];
      let childTrait = parent.trait;
      let isMutant = false;
      let mutatedFrom: MorphTrait | undefined;
      if (mutRate > 0 && rng() < mutRate) {
        const alternatives = MORPH_ORDER.filter((m) => m !== parent.trait);
        childTrait = alternatives[Math.floor(rng() * alternatives.length)];
        isMutant = true;
        mutatedFrom = parent.trait;
        mutantCount += 1;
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
        hazardMarked: false,
        isMutant,
        mutatedFrom,
        angle: Math.atan2(vy, vx),
        gaitPhase: rng() * Math.PI * 2,
      });
    }

    const snap = measureShares(nextAgents);
    agentsRef.current = choosePrey(
      nextAgents,
      envId,
      predationS,
      genRef.current * 733 + popSize,
      predatorMode,
      hazardMode
    );
    genRef.current += 1;
    setArenaGen(genRef.current);
    setLastGenMutants(mutantCount);
    setLastGenDriftLoss(driftLossCount);
    setHistory((prev) => [...prev.slice(-29), snap]);
  };

  // Smooth 60fps Realistic Organism & Predator Loop
  useEffect(() => {
    if (mode !== 'arena') return;
    let raf = 0;
    let last = performance.now();
    const CYCLE = 4.6;

    const drawFrame = (nowMs: number) => {
      const canvas = arenaCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.max(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight || 340;
      if (w < 10 || h < 10) return;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      if (
        !terrainCacheRef.current.canvas ||
        terrainCacheRef.current.envId !== envId ||
        Math.abs(terrainCacheRef.current.w - w) > 2 ||
        Math.abs(terrainCacheRef.current.h - h) > 2
      ) {
        const off = terrainCacheRef.current.canvas ?? document.createElement('canvas');
        renderOrganicTerrain(off, envId, w, h, dpr);
        terrainCacheRef.current = { canvas: off, envId, w, h };
      }
      if (terrainCacheRef.current.canvas) {
        ctx.drawImage(terrainCacheRef.current.canvas, 0, 0, w, h);
      }

      const env = ENVIRONMENTS[envId];
      const norm = phaseRef.current / CYCLE;
      const inVariation = norm < 0.34;
      const inPredation = norm >= 0.34 && norm < 0.75;
      const inRepro = norm >= 0.75;
      const predT = inPredation ? (norm - 0.34) / 0.41 : 0;
      const markedList = agentsRef.current.filter((b) => b.marked);

      const hazardList = agentsRef.current.filter((b) => b.hazardMarked);

      const camouSample = agentsRef.current.find(
        (b) => b.alive && !b.marked && !b.hazardMarked && b.trait === env.favoredTrait
      );
      const exposedSample = agentsRef.current.find(
        (b) => b.alive && b.trait !== env.favoredTrait
      );

      const timeSec = nowMs / 1000;

      // Live Environmental Hazard Atmospheric Effects (Drought / Flash Flood / Wildfire)
      if (hazardMode === 'drought' && (inPredation || inRepro)) {
        const alpha = inPredation ? 0.18 + Math.sin(predT * Math.PI) * 0.14 : 0.08;
        ctx.fillStyle = `rgba(217, 119, 6, ${alpha})`;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = `rgba(120, 53, 15, ${alpha * 1.4})`;
        ctx.lineWidth = 1.4;
        for (let c = 0; c < 6; c++) {
          const cx = w * (0.14 + c * 0.15);
          ctx.beginPath();
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx - 14, h * 0.45);
          ctx.lineTo(cx + 12, h);
          ctx.stroke();
        }
      } else if (hazardMode === 'flood' && inPredation) {
        const waveReach = h * (0.25 + Math.sin(predT * Math.PI) * 0.55);
        const topY = h - waveReach;
        ctx.fillStyle = 'rgba(14, 116, 144, 0.34)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, topY);
        for (let wx = 0; wx <= w; wx += 28) {
          ctx.lineTo(wx, topY + Math.sin(wx * 0.04 + timeSec * 5) * 6);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      } else if (hazardMode === 'wildfire' && (inPredation || inRepro)) {
        const smokeAlpha = inPredation ? 0.24 : 0.10;
        ctx.fillStyle = `rgba(124, 45, 18, ${smokeAlpha})`;
        ctx.fillRect(0, 0, w, h);
        for (let e = 0; e < 24; e++) {
          const ex = ((e * 79 + timeSec * 48) % w);
          const ey = h - ((e * 53 + timeSec * 65) % h);
          ctx.fillStyle = 'rgba(251, 146, 60, 0.72)';
          ctx.beginPath();
          ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const driftDominates = predationS < 0.25 || popSize * predationS < 4;

      agentsRef.current.forEach((b) => {
        if (!b.alive) return;
        const px = b.x * w;
        const py = b.y * h;

        drawRealisticBeetle(ctx, b, px, py, inRepro, env.isDarkSurface, timeSec);

        // DNA Random Mutation Halo on newborn/triggered mutants
        if (b.isMutant) {
          const pulse = 15 + Math.sin(timeSec * 6 + b.gaitPhase) * 2.5;
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, pulse, 0, Math.PI * 2);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          ctx.arc(px + 11, py - 11, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }

        if (inPredation && b.marked) {
          const mIdx = markedList.indexOf(b);
          const triggerT = (mIdx + 0.3) / Math.max(1, markedList.length);
          if (predT >= triggerT - 0.18 && predT <= triggerT + 0.1) {
            ctx.beginPath();
            ctx.arc(px, py, 18, 0, Math.PI * 2);
            ctx.strokeStyle = driftDominates
              ? '#38bdf8'
              : envId === 'autumn'
                ? '#fef08a'
                : '#ef4444';
            ctx.lineWidth = 2.2;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        } else if (inPredation && b.hazardMarked) {
          const hIdx = hazardList.indexOf(b);
          const hT = (hIdx + 0.4) / Math.max(1, hazardList.length);
          if (predT >= hT - 0.18 && predT <= hT + 0.12) {
            ctx.beginPath();
            ctx.arc(px, py, 19, 0, Math.PI * 2);
            ctx.strokeStyle = hazardMode === 'flood' ? '#38bdf8' : '#f59e0b';
            ctx.lineWidth = 2.2;
            ctx.setLineDash([3, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      });

      // Collision-free label placer (reserves top 46px header zone for stage & regime pills)
      const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [
        { x1: 0, y1: 0, x2: w, y2: 46 },
      ];
      const placeLabel = (
        anchorX: number,
        anchorY: number,
        text: string,
        textColor: string,
        bgColor: string,
        preferBelow = false
      ) => {
        ctx.font = '600 11px Arial, "Kalpurush", sans-serif';
        ctx.textAlign = 'center';
        const bw = ctx.measureText(text).width + 14;
        const bh = 19;
        const cx = Math.min(w - bw / 2 - 8, Math.max(bw / 2 + 8, anchorX));
        const offsets = preferBelow ? [26, -22, 48, -44] : [-22, 26, -44, 48];
        for (const dy of offsets) {
          const textY = Math.min(h - 10, Math.max(58, anchorY + dy));
          const box = {
            x1: cx - bw / 2 - 4,
            y1: textY - 14 - 4,
            x2: cx + bw / 2 + 4,
            y2: textY + 5 + 4,
          };
          const overlaps = placedBoxes.some(
            (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
          );
          if (!overlaps) {
            placedBoxes.push(box);
            ctx.fillStyle = bgColor;
            ctx.beginPath();
            ctx.roundRect(cx - bw / 2, textY - 14, bw, bh, 5);
            ctx.fill();
            ctx.fillStyle = textColor;
            ctx.fillText(text, cx, textY);
            return;
          }
        }
      };

      const defaultLabelBg = env.isDarkSurface
        ? 'rgba(18, 22, 19, 0.80)'
        : 'rgba(248, 245, 239, 0.90)';

      // Callout labels for DNA Mutants & Blind Genetic Drift (collision-checked)
      const mutantSamples = agentsRef.current.filter((b) => b.alive && b.isMutant).slice(0, 2);
      mutantSamples.forEach((m) => {
        const mTxt = isBn
          ? m.mutatedFrom
            ? `মিউটেশন! ${MORPHS[m.mutatedFrom].shortBn} → ${MORPHS[m.trait].shortBn}`
            : `নতুন মিউট্যান্ট (${MORPHS[m.trait].shortBn})`
          : m.mutatedFrom
            ? `Mutation! ${MORPHS[m.mutatedFrom].label} → ${MORPHS[m.trait].label}`
            : `New Mutant (${MORPHS[m.trait].label})`;
        placeLabel(m.x * w, m.y * h, mTxt, '#fde047', 'rgba(24, 24, 27, 0.86)');
      });

      if (inPredation && (driftDominates || hazardMode !== 'none')) {
        const driftSample =
          hazardList.find((b) => b.alive) ??
          (driftDominates ? markedList.find((b) => b.alive) : undefined);
        if (driftSample) {
          const dTxt = isBn ? 'অন্ধ ভাগ্যের খেলা (জেনেটিক ড্রিফট)' : 'Blind Chance (Genetic Drift)';
          placeLabel(
            driftSample.x * w,
            driftSample.y * h,
            dTxt,
            '#7dd3fc',
            'rgba(12, 34, 46, 0.86)',
            true
          );
        }
      }

      if (inVariation) {
        if (camouSample) {
          placeLabel(
            camouSample.x * w,
            camouSample.y * h,
            isBn
              ? `${MORPHS[camouSample.trait].shortBn} মিশে গেছে`
              : `${MORPHS[camouSample.trait].label} blends in`,
            env.isDarkSurface ? '#ecfccb' : '#165947',
            defaultLabelBg
          );
        }
        if (exposedSample) {
          placeLabel(
            exposedSample.x * w,
            exposedSample.y * h,
            isBn
              ? `${MORPHS[exposedSample.trait].shortBn} চোখে পড়ছে`
              : `${MORPHS[exposedSample.trait].label} stands out`,
            env.isDarkSurface ? '#fde047' : '#991b1b',
            defaultLabelBg,
            true
          );
        }
      } else if (inRepro && camouSample) {
        placeLabel(
          camouSample.x * w,
          camouSample.y * h,
          isBn
            ? `${env.survivorNameBn} বেঁচে বংশবৃদ্ধি করছে`
            : `${env.survivorName} survivor reproduces`,
          env.isDarkSurface ? '#ecfccb' : '#165947',
          defaultLabelBg
        );
      }

      // Predator 1: Swooping Avian Predator (Sky)
      if (inPredation && markedList.length > 0 && (predatorMode === 'bird' || predatorMode === 'both')) {
        const idx = Math.min(markedList.length - 1, Math.floor(predT * markedList.length));
        const prey = markedList[idx];
        const localT = (predT * markedList.length) % 1;
        const bx = prey.x * w + (0.5 - localT) * 92;
        const by = Math.max(26, prey.y * h - 40 - Math.sin(localT * Math.PI) * 18);
        const flap = Math.sin(localT * Math.PI * 4) * 10;

        ctx.save();
        ctx.translate(bx + 10, Math.min(h - 12, by + 32));
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 6, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = env.isDarkSurface ? '#f1ede4' : '#262922';
        ctx.beginPath();
        ctx.moveTo(-26, -4 + flap);
        ctx.quadraticCurveTo(-9, -18 - flap * 0.5, 0, -3);
        ctx.quadraticCurveTo(9, -18 - flap * 0.5, 26, -4 + flap);
        ctx.quadraticCurveTo(10, -6, 3, 6);
        ctx.lineTo(0, 11);
        ctx.lineTo(-3, 6);
        ctx.quadraticCurveTo(-10, -6, -26, -4 + flap);
        ctx.fill();
        ctx.restore();

        placeLabel(
          prey.x * w,
          prey.y * h,
          isBn
            ? `পাখি ${MORPHS[prey.trait].shortBn} ধরছে`
            : `Bird spots ${MORPHS[prey.trait].label}`,
          env.isDarkSurface ? '#fef08a' : '#b91c1c',
          defaultLabelBg
        );
      }

      // Predator 2: Camouflaged Chameleon Ambush + Tongue Strike (Ground Edge)
      if (inPredation && markedList.length > 0 && (predatorMode === 'chameleon' || predatorMode === 'both')) {
        const cIdx = Math.min(markedList.length - 1, Math.floor(((predT + 0.5) % 1) * markedList.length));
        const target = markedList[cIdx];
        const localCT = (((predT + 0.5) % 1) * markedList.length) % 1;
        const lizX = w - 58;
        const lizY = h - 38;
        const tx = target.x * w;
        const ty = target.y * h;
        const aimAngle = Math.atan2(ty - lizY, tx - lizX);

        // Animated elastic tongue extension
        const strike = localCT > 0.25 && localCT < 0.72 ? Math.sin(((localCT - 0.25) / 0.47) * Math.PI) : 0;
        if (strike > 0.05) {
          const tipX = lizX + (tx - lizX) * strike;
          const tipY = lizY + (ty - lizY) * strike;
          ctx.strokeStyle = '#f472b6';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(lizX, lizY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();

          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Chameleon body + coiled tail + turret eye
        ctx.save();
        ctx.translate(lizX, lizY);
        ctx.rotate(aimAngle + Math.PI);
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(-2, 4, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Coiled tail
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(20, 0, 7, 0, Math.PI * 1.65);
        ctx.stroke();

        // Torso
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(2, 0, 17, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Crest & Turret Eye
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.ellipse(-15, 0, 7, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-16, -2.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-16.5, -2.5, 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (predatorMode === 'chameleon') {
          placeLabel(
            tx,
            ty,
            isBn
              ? `গিরগিটি ${MORPHS[target.trait].shortBn} ধরছে`
              : `Chameleon strikes ${MORPHS[target.trait].label}`,
            env.isDarkSurface ? '#f9a8d4' : '#be185d',
            defaultLabelBg
          );
        }
      }

      // Stage pill top-left (scales cleanly on smartphones)
      const isNarrow = w < 480;
      ctx.font = `600 ${isNarrow ? 10.5 : 11.5}px Arial, "Kalpurush", sans-serif`;
      ctx.textAlign = 'left';
      const stageTxt = inVariation
        ? isBn
          ? `ধাপ ১ · মিশ্র দল: ${env.labelBn}-এ ৪ রঙের পোকা`
          : `Step 1 · Diverse Variation: 4 morphs on ${env.label}`
        : inPredation
          ? driftDominates
            ? isBn
              ? `ধাপ ২ · জেনেটিক ড্রিফট (s = ${predationS.toFixed(2)}): ভাগ্যেই বাঁচা-মরা`
              : `Step 2 · Genetic Drift (s = ${predationS.toFixed(2)}): Blind luck`
            : isBn
              ? `ধাপ ২ · প্রাকৃতিক নির্বাচন (s = ${predationS.toFixed(2)}): চোখে পড়া শিকার`
              : `Step 2 · Selection (s = ${predationS.toFixed(2)}): Contrasting prey eaten`
          : isBn
            ? `ধাপ ৩ · বংশগতি ও মিউটেশন: পরের প্রজন্ম`
            : `Step 3 · Inheritance & Mutation`;
      const tw = Math.min(w - 24, ctx.measureText(stageTxt).width + 20);
      ctx.fillStyle = env.isDarkSurface ? 'rgba(18, 22, 19, 0.80)' : 'rgba(248, 245, 239, 0.90)';
      ctx.beginPath();
      ctx.roundRect(12, 10, tw, 26, 7);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(12, 10, tw, 26, 7);
      ctx.clip();
      ctx.fillStyle = env.pillText;
      ctx.fillText(stageTxt, 22, 27);
      ctx.restore();

      // Regime badge top-right (Selection vs Genetic Drift N·s + Active DNA Mutants)
      const activeMutants = agentsRef.current.filter((b) => b.alive && b.isMutant).length;
      const nsVal = (popSize * predationS).toFixed(1);
      const regimeTxt = driftDominates
        ? isBn
          ? `N·s = ${nsVal} · ড্রিফট প্রধান`
          : `N·s = ${nsVal} · Drift Dominates`
        : isBn
          ? `N·s = ${nsVal} · নির্বাচন প্রধান`
          : `N·s = ${nsVal} · Selection Dominates`;
      const fullRightTxt =
        activeMutants > 0 ? `${regimeTxt}  |  DNA +${activeMutants}` : regimeTxt;
      ctx.font = '600 11px Arial, "Kalpurush", sans-serif';
      const rw = ctx.measureText(fullRightTxt).width + 18;
      if (w - tw - 34 > rw) {
        ctx.fillStyle = driftDominates
          ? 'rgba(12, 42, 58, 0.86)'
          : 'rgba(18, 24, 20, 0.82)';
        ctx.beginPath();
        ctx.roundRect(w - rw - 12, 10, rw, 26, 7);
        ctx.fill();
        ctx.fillStyle = activeMutants > 0 ? '#fde047' : driftDominates ? '#7dd3fc' : '#d9f99d';
        ctx.textAlign = 'right';
        ctx.fillText(fullRightTxt, w - 21, 27);
      }

      ctx.restore();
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
          const hazardList = agentsRef.current.filter((b) => b.hazardMarked);
          hazardList.forEach((b, idx) => {
            if (b.alive && predT >= (idx + 0.82) / Math.max(1, hazardList.length)) {
              b.alive = false;
            }
          });
        }
      }

      drawFrame(now);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, arenaPlaying, envId, predationS, popSize, mutRate, predatorMode, hazardMode, isBn]);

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

    const draw = () => {
      const dpr = Math.max(2, window.devicePixelRatio || 1);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight || 240;
      if (width < 10 || height < 10) return;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.save();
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
      ctx.restore();
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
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
        <div className="grid w-full grid-cols-2 rounded-[8px] border border-[var(--hairline)] p-0.5 surface-tonal sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setMode('arena')}
            className={`btn-transition rounded-[6px] px-2 py-1.5 text-center text-[11px] font-medium leading-tight sm:px-3 sm:text-xs ${mode === 'arena'
              ? 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
          >
            {isBn ? '৪-পরিবেশে প্রাকৃতিক নির্বাচন' : '4-Environment Selection Arena'}
          </button>
          <button
            type="button"
            onClick={() => setMode('drift')}
            className={`btn-transition rounded-[6px] px-2 py-1.5 text-center text-[11px] font-medium leading-tight sm:px-3 sm:text-xs ${mode === 'drift'
              ? 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
          >
            {isBn ? '১২-বংশে জেনেটিক ড্রিফট' : '12-Lineage Drift Algebra'}
          </button>
        </div>

        {mode === 'arena' && (
          <div className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2">
            <button
              type="button"
              onClick={() => setArenaPlaying((p) => !p)}
              className="btn-transition inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-2 text-xs font-medium text-[var(--on-accent)] sm:px-3.5"
            >
              {arenaPlaying ? (
                <Pause className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <Play className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span className="truncate">{arenaPlaying ? (isBn ? 'থামাও' : 'Pause') : (isBn ? 'চালাও' : 'Play')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                advanceArenaGeneration();
                phaseRef.current = 0.08;
              }}
              className="btn-transition surface-tonal inline-flex h-9 items-center justify-center gap-1 rounded-[8px] px-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:px-3"
            >
              <StepForward className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span className="truncate">{isBn ? 'পরের প্রজন্ম' : 'Next gen'}</span>
            </button>

            <button
              type="button"
              onClick={() => resetArena()}
              title={isBn ? 'শুরুর বিরল মিশ্র দল ফিরিয়ে আনো' : 'Reset diverse 4-morph population'}
              aria-label={isBn ? 'আবার শুরু করো' : 'Reset population'}
              className="btn-transition surface-tonal inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] px-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:px-3"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span className="truncate">{isBn ? 'নতুন মিশ্র দল' : 'Reseed 4 morphs'}</span>
            </button>
          </div>
        )}
      </div>

      {mode === 'arena' ? (
        <div className="space-y-4">
          {/* Predators & Environmental Hazards Selector */}
          <div className="surface-tonal grid grid-cols-1 gap-3 rounded-[12px] p-3 sm:gap-4 sm:p-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'শিকারি প্রাণী (Predators)' : 'Active Predators'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'bird', en: 'Bird', bn: 'শুধু পাখি' },
                    { id: 'chameleon', en: 'Chameleon', bn: 'শুধু গিরগিটি' },
                    { id: 'both', en: 'Bird + Chameleon', bn: 'পাখি + গিরগিটি' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPredatorMode(p.id);
                      agentsRef.current = choosePrey(
                        agentsRef.current,
                        envId,
                        predationS,
                        Date.now() % 100000,
                        p.id,
                        hazardMode
                      );
                    }}
                    className="btn-transition rounded-[8px] border px-3 py-1.5 text-xs font-medium"
                    style={
                      predatorMode === p.id
                        ? {
                          backgroundColor: 'var(--accent)',
                          borderColor: 'var(--accent)',
                          color: 'var(--on-accent)',
                        }
                        : {
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--hairline)',
                          color: 'var(--ink-secondary)',
                        }
                    }
                  >
                    {isBn ? p.bn : p.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--semantic-warn)]" strokeWidth={1.7} />
                <span>
                  {isBn
                    ? 'প্রাকৃতিক দুর্যোগ (অন্ধভাবে ক্ষতি করে)'
                    : 'Environmental Hazard (Non-selective Bottleneck)'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'none', en: 'None', bn: 'স্বাভাবিক', icon: null },
                    { id: 'drought', en: 'Drought', bn: 'খরা', icon: Sun },
                    { id: 'flood', en: 'Flash Flood', bn: 'বন্যা', icon: Droplets },
                    { id: 'wildfire', en: 'Wildfire', bn: 'দাবানল', icon: Flame },
                  ] as const
                ).map((h) => {
                  const HIcon = h.icon;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setHazardMode(h.id);
                        agentsRef.current = choosePrey(
                          agentsRef.current,
                          envId,
                          predationS,
                          Date.now() % 100000,
                          predatorMode,
                          h.id
                        );
                      }}
                      className="btn-transition inline-flex items-center gap-1 rounded-[8px] border px-3 py-1.5 text-xs font-medium"
                      style={
                        hazardMode === h.id
                          ? {
                            backgroundColor: 'var(--semantic-warn)',
                            borderColor: 'var(--semantic-warn)',
                            color: '#ffffff',
                          }
                          : {
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--hairline)',
                            color: 'var(--ink-secondary)',
                          }
                      }
                    >
                      {HIcon && <HIcon className="h-3.5 w-3.5" strokeWidth={1.7} />}
                      <span>{isBn ? h.bn : h.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Control Sliders */}
          <div className="surface-tonal grid grid-cols-1 gap-3 rounded-[12px] p-3 sm:gap-4 sm:p-4 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>{isBn ? 'শিকারের চাপ (s)' : 'Predation Selection (s)'}</span>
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
                    genRef.current * 41,
                    predatorMode,
                    hazardMode
                  );
                }}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>{isBn ? 'দলের আকার (N · ড্রিফট)' : 'Population Size (N · Drift)'}</span>
                <span className="font-code tabular-nums">
                  {popSize} {isBn ? 'টি প্রাণী' : 'organisms'}
                </span>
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
                <span>{isBn ? 'হঠাৎ মিউটেশন হার' : 'Random Mutation Rate'}</span>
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

          {/* 1-Click Genetic Drift & Random Mutation Experiment Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={triggerInstantMutation}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--semantic-warn)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--semantic-warn)] hover:bg-[var(--bg-raised)]"
              >
                <Dna className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>
                  {isBn ? 'হঠাৎ মিউটেশন ঘটাও (+DNA)' : 'Trigger Random Mutation (+DNA)'}
                </span>
              </button>

              <button
                type="button"
                onClick={isolateGeneticDrift}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--accent)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
              >
                <Shuffle className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>
                  {isBn ? 'জেনেটিক ড্রিফট দেখো (s ≈ 0)' : 'Test Pure Genetic Drift (s ≈ 0)'}
                </span>
              </button>
            </div>

            <div className="font-code text-xs text-[var(--ink-muted)] tabular-nums">
              {isBn
                ? `N·s = ${(popSize * predationS).toFixed(1)} (${predationS < 0.25 || popSize * predationS < 4
                  ? 'ড্রিফট প্রধান, রঙের চেয়ে ভাগ্য বড়'
                  : 'প্রাকৃতিক নির্বাচন প্রধান'
                })`
                : `N·s = ${(popSize * predationS).toFixed(1)} (${predationS < 0.25 || popSize * predationS < 4
                  ? 'Drift dominates, chance rules'
                  : 'Selection dominates'
                })`}
            </div>
          </div>

          {/* Live Habitat Simulation Canvas + Side Frequency Chart */}
          <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
            <div className="min-w-0 lg:col-span-8">
              <canvas
                ref={arenaCanvasRef}
                aria-label={`Live Realistic Natural Selection ${activeEnv.label} Simulation`}
                style={{
                  minHeight: 'calc(240px * var(--graphics-scale, 0.85))',
                  height: 'calc(340px * var(--graphics-scale, 0.85))',
                }}
                className="block w-full rounded-[12px] lg:h-full"
              />
            </div>

            {/* Side Panel: Expandable Environment Menu + Live Trait Shares & Curves */}
            <div className="surface-tonal min-w-0 flex flex-col justify-between gap-3 rounded-[12px] p-3 sm:p-4 text-xs lg:col-span-4 lg:min-h-[340px]">
              {/* Expandable Habitat / Environment Menu */}
              <div className="rounded-[10px] bg-[var(--bg-card)] hairline-all overflow-hidden">
                <button
                  type="button"
                  onClick={() => setEnvMenuOpen((o) => !o)}
                  aria-expanded={envMenuOpen}
                  className="btn-transition flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-[var(--bg-raised)]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {(() => {
                      const ActiveEnvIcon =
                        envId === 'leaf'
                          ? Leaf
                          : envId === 'sand'
                            ? Sun
                            : envId === 'rock'
                              ? Mountain
                              : Flower2;
                      return (
                        <ActiveEnvIcon
                          className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                          strokeWidth={1.75}
                        />
                      );
                    })()}
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                        {isBn ? 'পরিবেশ নির্বাচন (মেনু)' : 'Habitat Environment'}
                      </div>
                      <div className="truncate text-xs font-medium text-[var(--ink-primary)]">
                        {isBn ? activeEnv.labelBn : activeEnv.label}{' '}
                        <span className="font-normal text-[var(--ink-muted)]">
                          · {isBn ? `টিকে: ${activeEnv.survivorNameBn}` : activeEnv.survivorName}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full border"
                      style={{
                        backgroundColor: MORPHS[activeEnv.favoredTrait].fill,
                        borderColor: MORPHS[activeEnv.favoredTrait].stroke,
                      }}
                    />
                    <ChevronDown
                      className={`h-4 w-4 text-[var(--ink-muted)] transition-transform duration-150 ${envMenuOpen ? 'rotate-180' : ''
                        }`}
                      strokeWidth={1.6}
                    />
                  </div>
                </button>

                {envMenuOpen && (
                  <div className="grid grid-cols-1 gap-1.5 border-t border-[var(--hairline)] p-2 sm:grid-cols-2 lg:grid-cols-1">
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
                          onClick={() => {
                            handleSwitchEnvironment(id);
                            setEnvMenuOpen(false);
                          }}
                          className="btn-transition flex items-center justify-between gap-2 rounded-[8px] border px-2.5 py-2 text-left"
                          style={
                            active
                              ? {
                                backgroundColor: 'var(--bg-raised)',
                                borderColor: 'var(--hairline-strong)',
                                boxShadow: '0 4px 12px -4px rgba(0, 0, 0, 0.14)',
                              }
                              : {
                                backgroundColor: 'transparent',
                                borderColor: 'var(--hairline)',
                              }
                          }
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <EnvIcon
                              className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                              strokeWidth={1.7}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-[var(--ink-primary)]">
                                {isBn ? env.labelBn : env.label}
                              </div>
                              <div className="truncate text-[11px] text-[var(--ink-muted)]">
                                {isBn
                                  ? `টিকে থাকে: ${env.survivorNameBn}`
                                  : `Survivor: ${env.survivorName}`}
                              </div>
                            </div>
                          </div>
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border"
                            style={{
                              backgroundColor: favMorph.fill,
                              borderColor: favMorph.stroke,
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="font-medium leading-snug text-[var(--ink-primary)]">
                  {isBn
                    ? `প্রজন্ম ${arenaGen} · দলে কোন রঙ কত % (${activeEnv.labelBn}-এ ${activeEnv.survivorNameBn} সুবিধাজনক)`
                    : `Generation ${arenaGen} · Live population share (${activeEnv.label} favors ${activeEnv.survivorName})`}
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-code tabular-nums sm:grid-cols-4 lg:grid-cols-2">
                  {MORPH_ORDER.map((m) => {
                    const pct = Math.round(latestSnap[m] * 100);
                    const isExtinct = pct === 0 && arenaGen > 1;
                    return (
                      <span
                        key={m}
                        className={`inline-flex items-center gap-1.5 ${isExtinct
                          ? 'text-[var(--semantic-neg)] opacity-85'
                          : 'text-[var(--ink-secondary)]'
                          }`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: MORPHS[m].chartColor,
                            opacity: isExtinct ? 0.35 : 1,
                          }}
                        />
                        <span className="truncate">
                          {isBn ? MORPHS[m].shortBn : MORPHS[m].label.split(' ')[1]} {pct}%
                          {isExtinct ? (isBn ? ' (বিলুপ্ত)' : ' (Extinct)') : ''}
                        </span>
                      </span>
                    );
                  })}
                </div>

                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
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
              </div>

              <svg
                viewBox="0 0 360 150"
                preserveAspectRatio="none"
                className="min-h-[130px] w-full flex-1 rounded-[8px] bg-[var(--bg-card)] hairline-all"
              >
                <line
                  x1={10}
                  y1={75}
                  x2={350}
                  y2={75}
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
                      strokeWidth={isFavored ? 2.6 : 1.6}
                      opacity={isFavored ? 1 : 0.72}
                      points={history
                        .map((snap, idx) => {
                          const x = 12 + (idx / Math.max(1, history.length - 1)) * 336;
                          const y = 136 - snap[m] * 122;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Live Telemetry: Drift vs Selection & Mutation Readout */}
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="surface-tonal rounded-[10px] p-3">
              <div className="flex items-center justify-between font-medium text-[var(--ink-primary)]">
                <span>{isBn ? 'জেনেটিক ড্রিফট (ভাগ্যের খেলা)' : 'Genetic Drift (Chance)'}</span>
                <span className="font-code text-[var(--accent-ink)] tabular-nums">
                  {predationS < 0.25 || popSize * predationS < 4
                    ? isBn
                      ? 'সক্রিয়'
                      : 'Dominant'
                    : isBn
                      ? 'গৌণ'
                      : 'Minor'}
                </span>
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {isBn
                  ? `ছোট দল (N=${popSize}) বা কম শিকার চাপে (s=${predationS.toFixed(2)}) কিংবা দুর্যোগে ${lastGenDriftLoss}টি পোকা অন্ধ ভাগ্যে বাদ পড়েছে।`
                  : `When N=${popSize} is small, selection is weak (s=${predationS.toFixed(2)}), or hazards strike (${lastGenDriftLoss} lost), survival ignores color.`}
              </p>
            </div>

            <div className="surface-tonal rounded-[10px] p-3">
              <div className="flex items-center justify-between font-medium text-[var(--ink-primary)]">
                <span>{isBn ? 'হঠাৎ মিউটেশন (DNA বদল)' : 'Random Mutation (DNA Flip)'}</span>
                <span className="font-code text-[var(--semantic-warn)] tabular-nums">
                  +{lastGenMutants} {isBn ? 'নতুন' : 'mutants'}
                </span>
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {isBn
                  ? `সোনালি-বেগুনি বৃত্তে ঘেরা পোকাগুলোর ডিএনএ কপি করতে গিয়ে হঠাৎ রঙ বদলে গেছে (হার ${Math.round(mutRate * 100)}%)।`
                  : `Beetles inside glowing gold-violet DNA rings arose from random DNA copy flips (rate ${Math.round(mutRate * 100)}%).`}
              </p>
            </div>

            <div className="surface-tonal rounded-[10px] p-3">
              <div className="font-medium text-[var(--ink-primary)]">
                {isBn ? `প্রজন্ম ${arenaGen}: রঙের সংখ্যা` : `Generation ${arenaGen}: Morph Shares`}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {MORPH_ORDER.map((m) => {
                  const latest = history[history.length - 1];
                  const pct = latest ? Math.round(latest[m] * 100) : 0;
                  return (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--bg-card)] px-2 py-0.5 font-code text-[11px] text-[var(--ink-primary)] hairline-all tabular-nums"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border"
                        style={{
                          backgroundColor: MORPHS[m].fill,
                          borderColor: MORPHS[m].stroke,
                        }}
                      />
                      <span>{isBn ? MORPHS[m].shortBn : MORPHS[m].label}</span>
                      <span className="text-[var(--ink-muted)]">{pct}%</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Real Published Field Studies Data Bar */}
          <div className="rounded-[12px] surface-tonal p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                <span>
                  {isBn
                    ? 'আসল গবেষণাপত্রের তথ্য বসিয়ে পরীক্ষা করো'
                    : 'Load Real Research Paper Parameters'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSwitchEnvironment(activePreset.oppositeEnv)}
                className="btn-transition rounded-[6px] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium text-[var(--accent-ink)] hairline-all hover:bg-[var(--bg-page)]"
              >
                {isBn
                  ? `উল্টো পরিবেশ (${ENVIRONMENTS[activePreset.oppositeEnv].labelBn}) দেখো`
                  : `Flip to ${ENVIRONMENTS[activePreset.oppositeEnv].label} contrast`}
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {RESEARCH_PRESETS.map((preset) => {
                const selected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyResearchPreset(preset)}
                    className="btn-transition rounded-[8px] border px-3 py-2 text-left"
                    style={
                      selected
                        ? {
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--accent)',
                        }
                        : {
                          backgroundColor: 'transparent',
                          borderColor: 'var(--hairline)',
                        }
                    }
                  >
                    <div className="font-code text-xs text-[var(--accent-ink)]">
                      {preset.citation}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[var(--ink-primary)]">
                      {isBn ? preset.organismBn : preset.organism}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="prose-reading text-xs leading-relaxed text-[var(--ink-secondary)]">
              <strong className="font-medium text-[var(--ink-primary)]">
                {isBn ? 'গবেষণার বাস্তব তথ্য:' : 'Empirical evidence:'}
              </strong>{' '}
              {isBn ? activePreset.findingBn : activePreset.finding}
            </p>
          </div>

          {/* Live 3-Step Natural Selection Explainer Strip */}
          <div className="grid gap-3 md:grid-cols-3 text-xs">
            <div className="surface-tonal rounded-[10px] p-3.5">
              <div className="font-medium text-[var(--ink-primary)]">
                {isBn ? '১. শুরুর দলে বিরল টিকে থাকা রঙ' : '1. Rare Survivor in Initial Mix'}
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {isBn
                  ? `প্রথম প্রজন্মে চার রঙের মিশ্র দল থাকে, যেখানে টিকে থাকা রঙটি (${activeEnv.survivorNameBn}) থাকে খুবই কম, মাত্র ২–৩টি (~৭%)!`
                  : `Generation 1 starts as a mixed crowd where the future survivor (${activeEnv.survivorName}) is very rare (~7%, just 2–3 individuals) among exposed colors.`}
              </p>
            </div>
            <div className="surface-tonal rounded-[10px] p-3.5">
              <div className="font-medium text-[var(--ink-primary)]">
                {isBn ? '২. বেমানান রঙগুলো শিকার হচ্ছে' : '2. Contrasting Variants Eaten'}
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {predationS < 0.1
                  ? isBn
                    ? 'শিকারের চাপ প্রায় শূন্য, পাখি একদম আন্দাজে ধরছে (একেই বলে জেনেটিক ড্রিফট)।'
                    : 'Selection is near zero, predators catch prey purely by luck (Genetic Drift).'
                  : isBn
                    ? activeEnv.selectionDescBn
                    : activeEnv.selectionDesc}
              </p>
            </div>
            <div className="surface-tonal rounded-[10px] p-3.5">
              <div className="font-medium text-[var(--ink-primary)]">
                {isBn ? '৩. বংশবৃদ্ধি ও অন্য রঙ বিলুপ্তি' : '3. Takeover & Extinction'}
              </div>
              <p className="mt-1 leading-relaxed text-[var(--ink-secondary)]">
                {isBn ? (
                  <>
                    কয়েক প্রজন্মের মধ্যেই বিরল{' '}
                    <strong className="font-medium text-[var(--ink-primary)]">
                      {activeEnv.survivorNameBn}
                    </strong>{' '}
                    পোকাগুলো ১০০% জায়গা দখল করে নেয়, আর বেমানান রঙগুলো পুরোপুরি বিলুপ্ত (০%) হয়ে যায়।
                  </>
                ) : (
                  <>
                    Over a few generations, the rare{' '}
                    <strong className="font-medium text-[var(--ink-primary)]">
                      {activeEnv.survivorName}
                    </strong>{' '}
                    line multiplies to 100% while unprotected variants go extinct (0%).
                  </>
                )}
              </p>
            </div>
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

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 text-xs">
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
