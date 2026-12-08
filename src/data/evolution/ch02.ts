import type { ChapterData } from '../../types/textbook';

export const evoCh02: ChapterData = {
  id: 'evo-ch2',
  trackId: 'evolution',
  number: 2,
  level: 'intermediate',
  title: 'Tracing gene ancestry backward with Kingman coalescent trees',
  shortTitle: 'Kingman coalescent trees',
  subtitle:
    'Stop wasting compute simulating millions of ancestors forward, let’s trace the family tea BACKWARDS from your small sample until everyone crashes into one chaotic great-grandparent (MRCA).',
  estimatedMinutes: 15,
  keywords: ['Coalescent', 'Kingman', 'MRCA', 'Watterson Theta', 'Segregating Sites', 'Pairwise Pi'],
  sources: ['Haubold & Wiehe Ch. 11'],
  visualPipeline: {
    input: 'Sample Size n + Population Parameter theta = 4Ne·mu',
    engine: 'Exponential Backward Merging (T_k ~ Exp)',
    output: 'Random Genealogy, T_MRCA & Polymorphism S',
  },
  analogy: {
    title: 'Following genetic pointers backward from living species',
    story:
      'Imagine you only sequenced 8 patients, and someone tells you to simulate 1,000,000 background individuals forward for 10,000 generations just to generate their DNA family tree. Your CPU would cry, 99.999% of those lineages are unreferenced dead branches!\n\nIn 1982, John Kingman pulled the ultimate reverse-pointer hack: ignore everyone else and trace ONLY your n sampled gene copies BACKWARDS in time. Each generation back, any two lineages have a 1/(2Ne) chance of pointing to the exact same parent copy, merging (coalescing) k lineages down to k - 1 on an exponential clock until everyone meets at one shared Most Recent Common Ancestor (MRCA)!',
    keyTakeaway:
      'Kingman’s Coalescent decouples simulation runtime from gigantic population size Ne by lazily skipping un-sampled lineages altogether.',
    sceneItems: [
      { tag: 'Reverse merge clock', label: 'Wait time E[Tk] = 4Ne / (k(k-1))', mapsTo: 'Crowded lineages merge fast, while waiting for the final 2 holdouts eats >50% of total tree height' },
      { tag: 'Post-tree sprinkles', label: 'Mutation rate theta = 4Ne·mu', mapsTo: 'Neutral edits do not steer ancestry, so simulators drop Poisson mutations onto edges afterward' },
      { tag: 'Two diversity meters', label: 'Watterson thetaW vs pairwise pi', mapsTo: 'Compares total variable DNA sites S against average differences between random sample pairs' },
    ],
  },
  lab: {
    title: 'Kingman’s Coalescent Genealogy & Infinite-Sites Simulator',
    subtitle: 'Sample backward waiting times and watch mutations generate polymorphic sites live.',
    instructions:
      'Adjust sample size n and population mutation rate theta = 4Ne·mu. Click "Generate new genealogy" to draw exponential branch intervals backward to T_MRCA and drop random mutations along branches.',
    componentId: 'evo-ch2',
  },
  coreConcept: {
    summary:
      'Haubold & Wiehe Ch. 11 unpack Kingman’s Coalescent as the computational powerhouse behind modern genomics simulators like Hudson’s ms and msprime. Measuring time backward in coalescent units of 2Ne generations, k active gene lineages have k(k-1)/2 pairs racing to merge, so coalescences fire at exponential rate k(k-1)/2.\n\nAnd here is the cleanest architectural separation of concerns ever: because neutral mutations do not help or hurt survival, they never distort who is related to whom! Simulators build the random family tree first, then drop mutations onto edges like Poisson raindrops (rate theta/2 per unit branch length) under the "infinite-sites" model, assuming DNA is big enough that each mutation strikes a fresh site with zero double-hit collisions.',
    formulas: [
      {
        label: 'Expected Coalescent Waiting Time (k Lineages)',
        latex: '\\mathbb{E}[T_k] = \\frac{4 N_e}{k(k-1)} \\text{ gen}, \\qquad \\mathbb{E}[T_{\\text{MRCA}}] = 4 N_e \\left(1 - \\frac{1}{n}\\right)',
        explanation: 'Wait times drop quadratically with k: merging k=10 down to 9 has 45 pairs competing, so it runs 45x faster than waiting for the last two holdouts (k=2 to 1)!',
      },
      {
        label: 'Watterson Estimator vs Nucleotide Diversity',
        latex: '\\hat{\\theta}_W = \\frac{S}{\\sum_{i=1}^{n-1} \\frac{1}{i}}, \\qquad \\hat{\\theta}_\\pi = \\frac{1}{\\binom{n}{2}} \\sum_{i<j} d_{ij}',
        explanation: 'Two rival estimators chasing the same population mutation parameter theta = 4Ne·mu, under boring neutral equilibrium, E[theta_W] and E[pi] match identically.',
      },
    ],
    breakdowns: [
      { title: 'Huge Basal Branch Share', badge: '>50% tree depth', detail: 'Look at the math: waiting for the final 2 lineages alone takes E[T_2] = 2Ne generations out of total height E[T_MRCA] ≈ 4Ne, so two ancient branches hog over half your genealogy’s entire timeline.' },
      { title: 'O(n) Speedup Over Forward', badge: 'Decoupled Ne', detail: 'Simulation work scales with your tiny sample size n (~10–1,000), ignoring whether real population Ne is 10^4 humans or 10^9 microbes.' },
      { title: 'Harmonic Penalty factor a_n', badge: 'Σ 1/i', detail: 'Sequencing more people uncovers fresh rare variants logarithmically slowly (harmonic sum a_n ≈ ln n), so Watterson divides total variant sites S by a_n to stay unbiased.' },
      { title: 'Infinite-Sites Assumption', badge: 'No double hits', detail: 'Because per-letter mutation rate mu is tiny, each mutation hits an untouched DNA base, turning every hit into a clean variable site (SNP) with zero overwrite collisions.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Initialize k = n Leaves Today', description: 'Start at time t = 0 (today) with your k = n sampled gene copies ready to trace their ancestry backward.' },
      { step: 2, title: 'Draw Exp(k(k-1)/2) Wait Interval', description: 'Roll an exponential wait clock at rate k(k-1)/2, jump backward, merge two random lineages into one parent, and loop until k = 1.' },
      { step: 3, title: 'Drop Poisson Mutations Along Edges', description: 'Multiply each branch’s length by theta/2 and sprinkle Poisson mutations down the edges to produce variable SNPs across your samples.' },
    ],
  },
  practicalExample: {
    title: 'Exact Kingman Coalescent Tree & Mutator (Python)',
    language: 'python',
    description: 'Run Kingman’s backward exponential merge loop to the MRCA in Python and tally the resulting variable DNA sites (SNPs).',
    code: `import math, random

def simulate_coalescent(n: int = 6, theta: float = 4.0) -> tuple[float, float, int]:
    k = n
    total_branch_len = 0.0
    t_mrca = 0.0
    while k > 1:
        rate = k * (k - 1) / 2.0
        wait = random.expovariate(rate)  # in 2Ne units
        t_mrca += wait
        total_branch_len += k * wait
        k -= 1
    expected_s = (theta / 2.0) * total_branch_len
    return round(t_mrca, 3), round(total_branch_len, 3), round(expected_s)

a_n = sum(1.0 / i for i in range(1, 6))
t_mrca, L_tot, seg_sites = simulate_coalescent(n=6, theta=5.0)
print(f"T_MRCA={t_mrca} (2Ne), Total L={L_tot}, SegSites S~{seg_sites}, Watterson={seg_sites/a_n:.2f}")`,
    outputPreview: `T_MRCA=1.742 (2Ne), Total L=4.391, SegSites S~11, Watterson=4.82`,
  },
  quiz: [
    {
      id: 'qe2-1',
      question: 'In a sample of n = 20 DNA sequences under Kingman’s Coalescent, which merging stage dominates over half the time back to the MRCA?',
      options: [
        'Merging the very first pair (k=20 -> 19)',
        'Waiting for the final 2 ancient lineages (k=2 -> 1) to coalesce',
        'Every interval lasts identically long',
        'Merging k=10 -> 9',
      ],
      correctIndex: 1,
      explanation: 'Here is the wild tree-geometry tea: with 20 lineages you have 190 pairs racing to merge, so early collisions fly by. Once only 2 ancient lineages remain, waiting for that final pair takes E[T_2] = 2Ne, more than half of the total E[T_MRCA] = 4Ne(1 - 1/20) ≈ 3.8Ne!',
    },
    {
      id: 'qe2-2',
      question: 'What is the primary algorithmic advantage of coalescent simulation over forward-time Wright-Fisher simulation?',
      options: [
        'It simulates only the genealogical ancestors of the small sample n instead of the entire population Ne',
        'It ignores mutation completely',
        'It only simulates 1 generation',
        'It forces constant selection',
      ],
      correctIndex: 0,
      explanation: 'Pure lazy evaluation! Instead of burning O(Ne * T) updates on millions of background individuals whose lines vanish, coalescent math tracks only the O(n) merges connecting your actual sample.',
    },
    {
      id: 'qe2-3',
      question: 'In a strictly neutral constant-size population, what should Watterson’s thetaW equal relative to mean pairwise diversity pi?',
      options: ['thetaW >> pi', 'thetaW << pi', 'thetaW ≈ pi ≈ 4Ne·mu', 'pi = 0'],
      correctIndex: 2,
      explanation: 'When evolution is chill and neutral (constant Ne, zero selection), both Watterson’s thetaW and pairwise diversity pi point straight at theta = 4Ne·mu, and spoiler alert for Chapter 3, watching them *disagree* is how we catch selection drama!',
    },
    {
      id: 'qe2-4',
      question: 'Under the infinite-sites assumption, how does expected tree height T_MRCA change when sampling n = 100 individuals instead of n = 10?',
      options: [
        'Barely grows: shifts from 0.90(4Ne) to 0.99(4Ne)',
        'Increases 10-fold linearly',
        'Shrinks by half',
        'Explodes exponentially',
      ],
      correctIndex: 0,
      explanation: 'Adding 10x more samples hardly budges the root! Almost all extra tips collide into existing branches almost right away, keeping E[T_MRCA] firmly capped just below 4Ne.',
    },
  ],
};
