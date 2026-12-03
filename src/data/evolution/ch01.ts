import type { ChapterData } from '../../types/textbook';

export const evoCh01: ChapterData = {
  id: 'evo-ch1',
  trackId: 'evolution',
  number: 1,
  level: 'beginner',
  title: 'Wright-Fisher Sampling: Drift, Selection & Fixation Probability',
  shortTitle: 'Wright-Fisher & fixation',
  subtitle:
    'Pull up a chair for the wild truth about evolution: small populations act like a pure RNG casino where dumb luck bullies natural selection, and kills off ~96% of shiny new beneficial mutations before they even get going.',
  estimatedMinutes: 14,
  keywords: ['Natural Selection', 'Wright-Fisher', 'Genetic Drift', 'Effective Population Size', 'Selection', 'Fixation Probability', 'Kimura'],
  sources: ['Haubold & Wiehe Ch. 10', 'Lynch Ch. 4–5'],
  video: {
    title: 'What is Natural Selection?',
    channel: 'Stated Clearly',
    youtubeId: '0SCjhI86grU',
    startSeconds: 3,
    watchUrl: 'https://www.youtube.com/watch?v=0SCjhI86grU&t=3s',
    summary:
      'Visual primer before the Wright-Fisher equations: watch how random inherited differences (variation) get filtered non-randomly by environmental threats like predators across generations.',
  },
  visualPipeline: {
    input: 'Population Size Ne + Initial Freq p0 + Selection s',
    engine: 'Wright-Fisher Markov Chain Binomial Draws',
    output: 'Random Frequency Trajectories & P_fix',
  },
  analogy: {
    title: 'The Rigged RNG Marble Jar: Why Good Updates Still Crash in Production',
    story:
      'Okay, forget everything high-school biology told you about evolution being some neat optimizer where the best upgrade always wins. Picture a gene as a config slot, and "alleles" are just rival versions of that code (say, blue marbles vs. one shiny red mutant marble). Because organisms like us are diploid, carrying two copies of every gene, one from each parent, a population of Ne individuals is really a jar of 2Ne marbles.\n\nUnder the Wright-Fisher model, every single generation wipes the old jar and builds a fresh 2Ne jar by sampling with replacement, literally a Markov chain of coin flips. If that red marble is neutral (zero survival perk, s = 0), its frequency stumbles around like a drunk 1D random walk until RNG hits 0% (deleted forever) or 100% (everyone runs it). Plot twist: even if red gives a sweet +2% boost (s = +0.02), starting at 1 lone copy in 2Ne means binomial RNG chaos straight-up murders ~96% of those heroic lineages early on!',
    keyTakeaway:
      'In finite populations, evolution is an RNG casino first and an optimizer second: genetic drift stomps out almost every brand-new beneficial mutation unless its fitness boost s clearly beats the 1/(2Ne) noise floor.',
    sceneItems: [
      { tag: 'Casino RNG noise', label: 'Effective size Ne', mapsTo: 'Sets how wildly the jar wobbles each tick via binomial variance p(1-p)/(2Ne)' },
      { tag: 'Slightly loaded dice', label: 'Selection boost s', mapsTo: 'Tilts next-gen marble odds slightly toward the better gene version' },
      { tag: 'Game-over walls', label: '0% Loss vs 100% Fix', mapsTo: 'Neutral copies fix at 1/(2Ne); strongly helpful ones climb toward ~2s' },
    ],
  },
  lab: {
    title: 'Multi-Replicate Wright-Fisher Stochastic Simulator',
    subtitle: 'Run 12 simultaneous diploid populations forward in time across N_e, p0, and selection s.',
    instructions:
      'Drag Effective Population Size Ne, Initial Allele Frequency p0, and Selection s. Click "Resimulate 12 lineages" to observe binomial jitter vs Kimura analytical fixation probability.',
    componentId: 'evo-ch1',
  },
  coreConcept: {
    summary:
      'Here is the mathematical tea from Haubold & Wiehe Ch. 10: forward-time molecular evolution runs on the discrete Wright-Fisher Markov model. With zero mutation or selection, an allele’s share across generations is a pure martingale, no directional trend, just sampling noise that gets louder as effective population size Ne gets smaller.\n\nThen Motoo Kimura dropped one of the slickest cancellations in science using diffusion math. A single brand-new neutral mutation (starting frequency p_0 = 1/(2N_e)) fixes across the whole population with probability 1/(2N_e). Meanwhile, each generation mints 2N_e · mu fresh neutral mutants, so multiplying supply by survival chance cancels 2N_e completely: the neutral substitution rate equals the raw mutation rate mu (k = mu) regardless of population size! Under a helpful fitness boost s > 0 with N_e s >> 1, fixation odds scale up toward ~2s, while Lynch Ch. 4–5 show that whenever |N_e s| < 1, drift completely blinds selection.',
    formulas: [
      {
        label: 'Kimura Fixation Probability (Diploid Additive)',
        latex: 'P_{\\text{fix}}(p_0) = \\frac{1 - e^{-4 N_e s \\, p_0}}{1 - e^{-4 N_e s}}, \\qquad P_{\\text{neutral}} = p_0',
        explanation: 'The unified cheat code bridging luck and selection: when |Ne s| << 1, the exponential curve flattens straight back to raw starting frequency p0.',
      },
      {
        label: 'Kimura Neutral Molecular Clock Rate',
        latex: 'k_{\\text{sub}} = (2 N_e \\mu) \\times \\frac{1}{2 N_e} = \\mu',
        explanation: 'Huge populations spawn way more new mutants per generation, yet each mutant’s odds drop by 1/(2Ne), the 2Ne terms cancel out cleanly, turning neutral edits into a steady molecular clock.',
      },
    ],
    breakdowns: [
      { title: 'Effective Size Ne < Census N', badge: 'Variance rate', detail: 'Do not get fooled by headcount! Past population crashes (bottlenecks), skewed sex ratios, and uneven family sizes shrink Ne way below census N, so humans carry long-term Ne ≈ 10^4 despite N ≈ 8×10^9 today.' },
      { title: 'Why Most Beneficial Alleles Die', badge: 'P_fix ≈ 2s', detail: 'Even a superstar mutation with a huge +5% advantage (s = +0.05) still gets wiped out ~90% of the time right out of the gate (1 - exp(-2s) ≈ 0.095) while stuck at low copy counts.' },
      { title: 'Heterozygosity Decay Rate', badge: '1 - 1/(2Ne)', detail: 'Without fresh mutations topping up the pool, genetic diversity (the chance two random gene copies differ) drains exponentially at 1/(2Ne) per generation.' },
      { title: 'Nearly Neutral Zone', badge: '|Ne s| < 1', detail: 'In small-population species, mildly buggy variants slip right past selection whenever drift noise drowns out s, quietly piling up like unreviewed tech debt (Lynch Ch. 4–5).' },
    ],
    workflowSteps: [
      { step: 1, title: 'Compute Expected Next-Gen Freq', description: 'Nudge current allele share p to expected frequency p_prime using additive diploid fitness (1, 1 + s, and 1 + 2s across 0, 1, or 2 mutant copies).' },
      { step: 2, title: 'Sample Binomial(2Ne, p_prime)', description: 'Roll the Binomial(2Ne, p_prime) RNG dice to draw exact integer mutant counts out of 2Ne gene slots each generation.' },
      { step: 3, title: 'Track Absorbing Thresholds', description: 'Follow each Monte Carlo run until it hits a game-over wall, either 100% takeover (k = 2Ne) or total extinction (k = 0).' },
    ],
  },
  practicalExample: {
    title: 'Kimura P_fix & Binomial Wright-Fisher Stepper (Python)',
    language: 'python',
    description: 'Compare Kimura’s exact fixation probability formula against a pure-Python Wright-Fisher RNG trajectory simulation.',
    code: `import math, random

def kimura_pfix(Ne: int, s: float, p0: float) -> float:
    if abs(4 * Ne * s) < 1e-6:
        return p0
    return (1 - math.exp(-4 * Ne * s * p0)) / (1 - math.exp(-4 * Ne * s))

def wf_run(Ne: int, s: float, p0: float, gens: int = 120) -> float:
    p = p0
    for _ in range(gens):
        if p <= 0.0 or p >= 1.0:
            break
        w_bar = 1 + 2 * s * p
        p_exp = (p * (1 + s * (1 + p))) / w_bar
        p_exp = min(1.0, max(0.0, p_exp))
        hits = sum(1 for _ in range(2 * Ne) if random.random() < p_exp)
        p = hits / (2 * Ne)
    return p

print("Neutral P_fix(p0=0.2):", round(kimura_pfix(200, 0.0, 0.2), 3))
print("Selected P_fix(s=0.03):", round(kimura_pfix(200, 0.03, 0.2), 3))
print("Single Monte Carlo run final freq:", wf_run(100, 0.02, 0.2))`,
    outputPreview: `Neutral P_fix(p0=0.2): 0.2\nSelected P_fix(s=0.03): 0.992\nSingle Monte Carlo run final freq: 0.985`,
  },
  quiz: [
    {
      id: 'qe1-1',
      question: 'According to Kimura’s neutral theory (Haubold & Wiehe Ch. 10), why does the rate of neutral substitution k equal the mutation rate mu independently of population size N_e?',
      options: [
        'Each generation spawns 2Ne·mu new mutants, and each has a 1/(2Ne) probability of fixing, so 2Ne cancels out cleanly',
        'Selection accelerates mutation in small populations',
        'Drift eliminates all neutral alleles',
        'Large populations suppress DNA polymerase errors',
      ],
      correctIndex: 0,
      explanation: 'Honestly the slickest math trick in Haubold & Wiehe Ch. 10: larger populations spawn 2Ne · mu new mutants per generation, while each copy only gets a 1/(2Ne) shot at fixing, multiply them together, 2Ne cancels cleanly, and substitution speed equals mu across all population sizes.',
    },
    {
      id: 'qe1-2',
      question: 'Why did humans retain an evolutionary effective population size Ne ~ 10,000 despite census headcount > 8 billion?',
      options: [
        'Historical bottlenecks and recent explosive growth leave long-term genetic diversity anchored near the harmonic-mean bottleneck Ne',
        'Census size excludes children',
        'Mutation rates stop changing after Ice Ages',
        'Humans have haploid genomes',
      ],
      correctIndex: 0,
      explanation: 'Long-term genetic diversity averages Ne harmonically across generations, meaning ancient population crashes dominate the math, our recent surge past 8 billion hasn’t erased that ~10,000-person bottleneck footprint.',
    },
    {
      id: 'qe1-3',
      question: 'For a single advantageous mutant allele arising in a very large population (2Ne = 100,000) with selection s = +0.01, roughly what fraction of independent runs lose it immediately to drift?',
      options: ['0%, natural selection saves every beneficial allele', '~50%', '~98% (since P_fix ≈ 2s = 0.02)', '99.999%'],
      correctIndex: 2,
      explanation: 'Brutal RNG reality check: even with a solid +1% fitness boost (s = +0.01), one lone mutant copy only gets P_fix ≈ 2s = 2% survival odds, meaning ~98% of identical runs die immediately from pure binomial sampling noise!',
    },
    {
      id: 'qe1-4',
      question: 'Which condition marks the boundary where random genetic drift begins overpowering natural selection?',
      options: ['|Ne · s| << 1', 's > 0.5', 'p0 = 0.99', 'mu = 0'],
      correctIndex: 0,
      explanation: 'Whenever selection intensity |s| shrinks well below ~1/(2Ne) (so |Ne · s| << 1), natural selection basically loses signal in the static and alleles drift like pure RNG.',
    },
  ],
};
