export interface ComputeResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

const ENV = (typeof import.meta !== 'undefined'
  ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
  : undefined) ?? {};

// Compute service base URL: VITE_COMPUTE_BASE_URL, then VITE_API_BASE_URL, then same origin.
const COMPUTE_BASE: string = ENV.VITE_COMPUTE_BASE_URL || ENV.VITE_API_BASE_URL || '';

const JOB_POLL_INTERVAL_MS = 800;
const JOB_POLL_MAX_ATTEMPTS = 75;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type FallbackKind = 'wright-fisher' | 'align';

let fallbackWorker: Worker | null = null;
let fallbackSeq = 0;
const fallbackPending = new Map<
  number,
  { resolve: (v: unknown) => void; reject: (e: Error) => void }
>();

function getFallbackWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (!fallbackWorker) {
    try {
      fallbackWorker = new Worker(
        new URL('../workers/computeFallback.worker.ts', import.meta.url),
        { type: 'module' }
      );
      fallbackWorker.onmessage = (ev: MessageEvent) => {
        const msg = ev.data as { id: number; ok: boolean; data?: unknown; error?: string };
        const pending = fallbackPending.get(msg.id);
        if (!pending) return;
        fallbackPending.delete(msg.id);
        if (msg.ok) pending.resolve(msg.data);
        else pending.reject(new Error(msg.error ?? 'Fallback failed'));
      };
    } catch {
      fallbackWorker = null;
    }
  }
  return fallbackWorker;
}

function runFallback<TRes>(kind: FallbackKind, payload: unknown): Promise<TRes> {
  const worker = getFallbackWorker();
  if (!worker) return Promise.reject(new Error('Offline fallback unavailable'));
  fallbackSeq += 1;
  const id = fallbackSeq;
  return new Promise<TRes>((resolve, reject) => {
    fallbackPending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    worker.postMessage({ id, kind, payload });
  });
}

async function pollComputeJob<TRes>(jobId: string): Promise<ComputeResult<TRes>> {
  for (let attempt = 0; attempt < JOB_POLL_MAX_ATTEMPTS; attempt += 1) {
    await sleep(JOB_POLL_INTERVAL_MS);
    const res = await fetch(`${COMPUTE_BASE}/api/compute/jobs/${encodeURIComponent(jobId)}`, {
      credentials: 'include',
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return { ok: false, error: typeof json.error === 'string' ? json.error : `HTTP ${res.status}` };
    }
    const status = String(json.status ?? '');
    if (status === 'completed' || status === 'done' || status === 'finished') {
      const result = (json.result ?? json.data ?? json) as TRes;
      return { ok: true, data: result };
    }
    if (status === 'failed' || status === 'error') {
      return { ok: false, error: typeof json.error === 'string' ? json.error : 'Compute job failed' };
    }
  }
  return { ok: false, error: 'Compute job timed out' };
}

async function postCompute<TReq, TRes>(
  path: string,
  payload: TReq,
  fallbackKind?: FallbackKind
): Promise<ComputeResult<TRes>> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { ok: false, error: 'SSR context' };
  }
  try {
    const res = await fetch(`${COMPUTE_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};

    // Async queued job: 202 or { status: 'queued', jobId }
    const jobId = (json.jobId ?? json.job_id) as string | undefined;
    if ((res.status === 202 || json.status === 'queued') && jobId) {
      return await pollComputeJob<TRes>(jobId);
    }

    if (!res.ok || json.ok === false) {
      throw new Error(typeof json.error === 'string' ? json.error : `HTTP ${res.status}`);
    }
    return { ok: true, data: json as TRes };
  } catch (err) {
    // 4xx validation errors should surface; network/5xx errors use the offline fallback.
    const message = err instanceof Error ? err.message : 'Network error';
    if (fallbackKind && !/^HTTP 4\d\d$/.test(message)) {
      try {
        const data = await runFallback<TRes>(fallbackKind, payload);
        return { ok: true, data };
      } catch {
        return { ok: false, error: message };
      }
    }
    return { ok: false, error: message };
  }
}

// ------------------------------------------------------------------
// Evolution Compute Contracts & Helpers
// ------------------------------------------------------------------
export interface WrightFisherReq {
  ne?: number;
  p0?: number;
  s?: number;
  h?: number;
  mu?: number;
  migration?: number;
  migrant_p?: number;
  generations?: number;
  replicates?: number;
  seed?: number;
}

export interface WrightFisherRes {
  ne: number;
  p0: number;
  s: number;
  h: number;
  generations: number;
  replicates: number;
  trajectories: number[][];
  meanTrajectory: number[];
  heterozygosity: number[];
  fixationCount: number;
  lossCount: number;
  polymorphicCount: number;
  empiricalFixationProb: number;
  kimuraFixationProb: number;
  generationInspect: Array<{
    gen: number;
    p: number;
    deltaSelection: number;
    samplingSd: number;
    meanFitness: number;
  }>;
}

export function computeWrightFisher(req: WrightFisherReq) {
  return postCompute<WrightFisherReq, WrightFisherRes>(
    '/api/compute/evolution/wright-fisher',
    req,
    'wright-fisher'
  );
}

export interface CoalescentReq {
  sample_size?: number;
  ne?: number;
  theta?: number;
  seed?: number;
}

export interface CoalescentRes {
  sampleSize: number;
  ne: number;
  theta: number;
  nodes: Array<{
    id: number;
    time: number;
    children: number[];
    parent: number | null;
    branchLength: number;
    mutations: number;
    leaves: number[];
    expectedWait: number;
    expectedWaitGens?: number;
  }>;
  mrcaTime: number;
  mrcaGenerations: number;
  totalBranchLength: number;
  segregatingSites: number;
  pi: number;
  wattersonTheta: number;
  tajimaD: number;
  tajimaTerms: {
    a1: number;
    a2: number;
    e1: number;
    e2: number;
    variance: number;
  };
}

export function computeCoalescent(req: CoalescentReq) {
  return postCompute<CoalescentReq, CoalescentRes>('/api/compute/evolution/coalescent', req);
}

export interface LteeReq {
  generations?: number;
  step?: number;
  mutation_rate?: number;
  enable_citrate_event?: boolean;
  seed?: number;
}

export interface LteeRes {
  generations: number;
  points: Array<{
    gen: number;
    relativeFitness: number;
    cumulativeSweeps: number;
    citPlusActive: boolean;
  }>;
  events: Array<{
    gen: number;
    type: string;
    label: string;
  }>;
  finalFitness: number;
}

export function computeLtee(req: LteeReq) {
  return postCompute<LteeReq, LteeRes>('/api/compute/evolution/ltee', req);
}

export interface NamedSequence {
  name: string;
  seq: string;
}

export interface PhyloClockReq {
  sequences: NamedSequence[];
  mutation_rate_per_myr?: number;
}

export interface PhyloClockRes {
  labels: string[];
  sequenceLength: number;
  mutationRatePerMyr: number;
  distanceMatrix: number[][];
  pairwise: Array<{
    a: string;
    b: string;
    comparedSites: number;
    differences: number;
    transitions: number;
    transversions: number;
    pDistance: number;
    jcDistance: number | null;
    k2pDistance: number | null;
    jcSaturated: boolean;
    divergenceMa: number | null;
  }>;
}

export function computePhyloClock(req: PhyloClockReq) {
  return postCompute<PhyloClockReq, PhyloClockRes>('/api/compute/evolution/phylo-clock', req);
}

// ------------------------------------------------------------------
// Bioinformatics Compute Contracts & Helpers
// ------------------------------------------------------------------
export interface AlignReq {
  seq1: string;
  seq2: string;
  mode?: 'global' | 'local';
  scoring?: 'dna' | 'blosum62';
  match?: number;
  mismatch?: number;
  gap?: number;
}

export interface CellProvenance {
  diag: number;
  up: number;
  left: number;
  subScore: number;
  chosen: 'diag' | 'up' | 'left' | 'stop';
}

export interface AlignRes {
  mode: 'global' | 'local';
  scoring: 'dna' | 'blosum62';
  seq1: string;
  seq2: string;
  alignedSeq1: string;
  alignedSeq2: string;
  midline: string;
  score: number;
  matches: number;
  alignmentLength: number;
  identityPct: number;
  traceback: Array<[number, number]>;
  matrix: number[][] | null;
  provenance: Array<Array<CellProvenance | null>> | null;
}

export function computeAlignment(req: AlignReq) {
  return postCompute<AlignReq, AlignRes>('/api/compute/bioinfo/align', req, 'align');
}

export interface BlastSeedReq {
  query: string;
  database: string;
  k?: number;
  match?: number;
  mismatch?: number;
  drop_threshold?: number;
}

export interface BlastSeedRes {
  k: number;
  queryLength: number;
  dbLength: number;
  seedCount: number;
  seeds: Array<{ kmer: string; queryPos: number; dbPos: number }>;
  hsps: Array<{
    queryStart: number;
    queryEnd: number;
    dbStart: number;
    dbEnd: number;
    querySub: string;
    dbSub: string;
    rawScore: number;
    bitScore: number;
    eValue: number;
    identityPct: number;
  }>;
  bestHsp: BlastSeedRes['hsps'][number] | null;
}

export function computeBlastSeed(req: BlastSeedReq) {
  return postCompute<BlastSeedReq, BlastSeedRes>('/api/compute/bioinfo/blast-seed', req);
}

export interface HmmViterbiReq {
  sequence: string;
  states: string[];
  start_probs: Record<string, number>;
  transitions: Record<string, Record<string, number>>;
  emissions: Record<string, Record<string, number>>;
}

export interface HmmViterbiRes {
  sequence: string;
  states: string[];
  viterbiPath: string[];
  viterbiPathString: string;
  bestLogProb: number;
  posteriors: Array<Record<string, number>>;
  trace: Array<{
    pos: number;
    base: string;
    viterbiState: string;
    posteriors: Record<string, number>;
    viterbiLogScores: Record<string, number>;
  }>;
}

export function computeHmmViterbi(req: HmmViterbiReq) {
  return postCompute<HmmViterbiReq, HmmViterbiRes>('/api/compute/bioinfo/hmm-viterbi', req);
}

export interface DeBruijnReq {
  reads: string[];
  k?: number;
}

export interface DeBruijnRes {
  k: number;
  readCount: number;
  nodes: Array<{ id: string; inDegree: number; outDegree: number }>;
  edges: Array<{ source: string; target: string; kmer: string; weight: number }>;
  eulerianPath: string[];
  contig: string;
}

export function computeDeBruijn(req: DeBruijnReq) {
  return postCompute<DeBruijnReq, DeBruijnRes>('/api/compute/bioinfo/debruijn', req);
}

export interface BwtReq {
  text: string;
  pattern?: string;
}

export interface BwtRes {
  text: string;
  bwt: string;
  suffixArray: number[];
  cTable: Record<string, number>;
  occTable: Record<string, number[]>;
  pattern: string;
  matchPositions: number[];
  searchSteps: Array<{
    step: number;
    char: string;
    topBefore: number;
    bottomBefore: number;
    topAfter: number;
    bottomAfter: number;
    count: number;
  }>;
}

export function computeBwt(req: BwtReq) {
  return postCompute<BwtReq, BwtRes>('/api/compute/bioinfo/bwt', req);
}

export interface PhyloTreeReq {
  method?: 'nj' | 'upgma';
  labels?: string[];
  distance_matrix?: number[][];
  sequences?: NamedSequence[];
}

export interface PhyloTreeRes {
  method: 'nj' | 'upgma';
  labels: string[];
  distanceMatrix: number[][];
  mergeSteps: Array<{
    step: number;
    left: string;
    right: string;
    joined: string;
    distance: number;
    qMin: number | null;
    limbA: number;
    limbB: number;
  }>;
  newick: string;
}

export function computePhyloTree(req: PhyloTreeReq) {
  return postCompute<PhyloTreeReq, PhyloTreeRes>('/api/compute/bioinfo/tree', req);
}
