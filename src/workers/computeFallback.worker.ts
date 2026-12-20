/// Deterministic offline compute fallback (runs off the main thread).
/// Used only when the compute service is unreachable. Results are seeded and reproducible.

import type {
  AlignReq,
  AlignRes,
  WrightFisherReq,
  WrightFisherRes,
} from '../db/computeClient';

export type FallbackRequest =
  | { id: number; kind: 'wright-fisher'; payload: WrightFisherReq }
  | { id: number; kind: 'align'; payload: AlignReq };

export type FallbackResponse =
  | { id: number; ok: true; data: WrightFisherRes | AlignRes }
  | { id: number; ok: false; error: string };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function binomialSample(n: number, p: number, rand: () => number): number {
  if (p <= 0) return 0;
  if (p >= 1) return n;
  if (n < 50) {
    let k = 0;
    for (let i = 0; i < n; i += 1) if (rand() < p) k += 1;
    return k;
  }
  const mean = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  return Math.min(n, Math.max(0, Math.round(mean + sd * gaussian(rand))));
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

export function runWrightFisher(req: WrightFisherReq): WrightFisherRes {
  const ne = clamp(Math.round(req.ne ?? 100), 2, 5000);
  const p0 = clamp(req.p0 ?? 0.5, 0, 1);
  const s = clamp(req.s ?? 0, -0.9, 1);
  const h = clamp(req.h ?? 0.5, 0, 1);
  const mu = clamp(req.mu ?? 0, 0, 0.1);
  const generations = clamp(Math.round(req.generations ?? 100), 1, 500);
  const replicates = clamp(Math.round(req.replicates ?? 20), 1, 50);
  const rand = mulberry32(req.seed ?? 42);

  const trajectories: number[][] = [];
  for (let r = 0; r < replicates; r += 1) {
    const path = [p0];
    let p = p0;
    for (let g = 0; g < generations; g += 1) {
      const q = 1 - p;
      const wAA = 1 + s;
      const wAa = 1 + h * s;
      const waa = 1;
      const meanW = p * p * wAA + 2 * p * q * wAa + q * q * waa;
      let ps = meanW > 0 ? (p * p * wAA + p * q * wAa) / meanW : p;
      ps = ps * (1 - mu) + (1 - ps) * mu;
      p = binomialSample(2 * ne, clamp(ps, 0, 1), rand) / (2 * ne);
      path.push(p);
    }
    trajectories.push(path);
  }

  const meanTrajectory: number[] = [];
  const heterozygosity: number[] = [];
  for (let g = 0; g <= generations; g += 1) {
    let sum = 0;
    let het = 0;
    for (const path of trajectories) {
      sum += path[g];
      het += 2 * path[g] * (1 - path[g]);
    }
    meanTrajectory.push(sum / replicates);
    heterozygosity.push(het / replicates);
  }

  let fixationCount = 0;
  let lossCount = 0;
  for (const path of trajectories) {
    const last = path[path.length - 1];
    if (last >= 1) fixationCount += 1;
    else if (last <= 0) lossCount += 1;
  }

  const kimura =
    s === 0
      ? p0
      : (1 - Math.exp(-4 * ne * s * p0)) / (1 - Math.exp(-4 * ne * s));

  return {
    ne,
    p0,
    s,
    h,
    generations,
    replicates,
    trajectories,
    meanTrajectory,
    heterozygosity,
    fixationCount,
    lossCount,
    polymorphicCount: replicates - fixationCount - lossCount,
    empiricalFixationProb: fixationCount / replicates,
    kimuraFixationProb: Number.isFinite(kimura) ? clamp(kimura, 0, 1) : p0,
    generationInspect: [0, Math.floor(generations / 2), generations].map((gen) => ({
      gen,
      p: meanTrajectory[gen] ?? p0,
      deltaSelection: 0,
      samplingSd: Math.sqrt(Math.max(0, (meanTrajectory[gen] ?? p0) * (1 - (meanTrajectory[gen] ?? p0))) / (2 * ne)),
      meanFitness: 1 + s * (meanTrajectory[gen] ?? p0),
    })),
  };
}

export function runAlignment(req: AlignReq): AlignRes {
  const seq1 = (req.seq1 ?? '').toUpperCase().slice(0, 400);
  const seq2 = (req.seq2 ?? '').toUpperCase().slice(0, 400);
  const mode = req.mode === 'local' ? 'local' : 'global';
  const match = req.match ?? 1;
  const mismatch = req.mismatch ?? -1;
  const gap = req.gap ?? -2;
  const n = seq1.length;
  const m = seq2.length;

  const matrix: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const trace: string[][] = Array.from({ length: n + 1 }, () => new Array<string>(m + 1).fill('stop'));

  if (mode === 'global') {
    for (let i = 1; i <= n; i += 1) {
      matrix[i][0] = i * gap;
      trace[i][0] = 'up';
    }
    for (let j = 1; j <= m; j += 1) {
      matrix[0][j] = j * gap;
      trace[0][j] = 'left';
    }
  }

  let best = 0;
  let bi = n;
  let bj = m;
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const sub = seq1[i - 1] === seq2[j - 1] ? match : mismatch;
      const diag = matrix[i - 1][j - 1] + sub;
      const up = matrix[i - 1][j] + gap;
      const left = matrix[i][j - 1] + gap;
      let value = Math.max(diag, up, left);
      let chosen = value === diag ? 'diag' : value === up ? 'up' : 'left';
      if (mode === 'local' && value <= 0) {
        value = 0;
        chosen = 'stop';
      }
      matrix[i][j] = value;
      trace[i][j] = chosen;
      if (mode === 'local' && value > best) {
        best = value;
        bi = i;
        bj = j;
      }
    }
  }

  let i = mode === 'local' ? bi : n;
  let j = mode === 'local' ? bj : m;
  const score = matrix[i][j];
  let a1 = '';
  let a2 = '';
  const path: Array<[number, number]> = [[i, j]];
  while (i > 0 || j > 0) {
    const step = trace[i][j];
    if (step === 'stop') break;
    if (step === 'diag') {
      a1 = seq1[i - 1] + a1;
      a2 = seq2[j - 1] + a2;
      i -= 1;
      j -= 1;
    } else if (step === 'up') {
      a1 = seq1[i - 1] + a1;
      a2 = '-' + a2;
      i -= 1;
    } else {
      a1 = '-' + a1;
      a2 = seq2[j - 1] + a2;
      j -= 1;
    }
    path.push([i, j]);
  }

  let midline = '';
  let matches = 0;
  for (let k = 0; k < a1.length; k += 1) {
    if (a1[k] === a2[k] && a1[k] !== '-') {
      midline += '|';
      matches += 1;
    } else {
      midline += a1[k] === '-' || a2[k] === '-' ? ' ' : '.';
    }
  }

  return {
    mode,
    scoring: 'dna',
    seq1,
    seq2,
    alignedSeq1: a1,
    alignedSeq2: a2,
    midline,
    score,
    matches,
    alignmentLength: a1.length,
    identityPct: a1.length > 0 ? (matches / a1.length) * 100 : 0,
    traceback: path.reverse(),
    matrix,
    provenance: null,
  };
}

interface WorkerScope {
  onmessage: ((ev: { data: FallbackRequest }) => void) | null;
  postMessage: (msg: FallbackResponse) => void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (ev) => {
  const msg = ev.data;
  try {
    if (msg.kind === 'wright-fisher') {
      scope.postMessage({ id: msg.id, ok: true, data: runWrightFisher(msg.payload) });
    } else if (msg.kind === 'align') {
      scope.postMessage({ id: msg.id, ok: true, data: runAlignment(msg.payload) });
    } else {
      scope.postMessage({ id: (msg as { id: number }).id, ok: false, error: 'Unsupported fallback kind' });
    }
  } catch (err) {
    scope.postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Fallback compute failed',
    });
  }
};
