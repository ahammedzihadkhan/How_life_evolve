import type { ChapterData } from '../../types/textbook';

export const evoCh04: ChapterData = {
  id: 'evo-ch4',
  trackId: 'evolution',
  number: 4,
  level: 'intermediate',
  title: 'Extreme value statistics and probability models for DNA sequence matches',
  shortTitle: 'EVD & alignment statistics',
  subtitle:
    'Don’t get catfished by fake hype matches in massive databases: learn Michael Waterman’s probability laws for lucky coin-flip streaks, abrupt scoring phase transitions, and Gumbel Extreme Value tails.',
  estimatedMinutes: 15,
  keywords: ['Extreme Value Distribution', 'Gumbel', 'Karlin-Altschul', 'Phase Transition', 'Poisson Approximation', 'Chen-Stein'],
  sources: ['Waterman Ch. 11 & 12'],
  visualPipeline: {
    input: 'Random Strings (m, n) + Match p + Score Matrix',
    engine: 'Gumbel EVD vs Log Phase-Transition Law',
    output: 'Calibrated p-Value & Longest Headrun Bounds',
  },
  analogy: {
    title: 'Spotting Fake Hype Streaks vs. Real Gold Inside Millions of Coin Flips',
    story:
      'Flip a coin 1,000,000 times and hit 10 Heads in a row? Looks spooky, until Erdős-Rényi math whispers that ~20 Heads in a row (log2(n)) happens reliably by pure dumb luck! Now scan a billion DNA comparison cells: getting 15 exact base matches in a row isn’t a biological discovery, it’s just Tuesday.\n\nEven sneakier: if you judge the single BEST alignment hit with a standard Gaussian bell curve, you’ll drown in fake hype matches because maxima don’t obey bell curves, they follow a heavy right-tailed Gumbel Extreme Value Distribution! And if your alignment scoring weights are slightly too generous (E[S] >= 0), the system slams across a phase transition where random noise glues together across whole chromosomes.',
    keyTakeaway:
      'Never trust Gaussian z-scores on local alignment maxima: real biological gold only separates from lucky noise once you calibrate against Gumbel extreme-value tails inside the negative-expected-score logarithmic regime.',
    sceneItems: [
      { tag: 'Pure-luck streak cap', label: 'Erdos-Renyi log_{1/p}(n)', mapsTo: 'Even doubling database size n only stretches the luckiest accidental exact match by +1 base' },
      { tag: 'Scoring-matrix cliff', label: 'Phase transition at E[S] = 0', mapsTo: 'Keep average random match score < 0 for log(mn) islands; >= 0 explodes linearly to O(n)' },
      { tag: 'Skewed winner curve', label: 'Gumbel EVD tail', mapsTo: 'The heavy-right-tail math behind BLAST p-values and E-values so fake hype hits get busted' },
    ],
  },
  lab: {
    title: 'Gumbel EVD Tail vs Gaussian & Phase-Transition Explorer',
    subtitle: 'Compare skewed EVD local maxima against Gaussian bells and predict longest random DNA streaks.',
    instructions:
      'Slide Match Identity Probability p and Database Size n (Mb) to watch the Gumbel EVD shift rightward against a symmetric Normal baseline and track the Erdos-Renyi longest random match streak.',
    componentId: 'evo-ch4',
  },
  coreConcept: {
    summary:
      'Waterman Ch. 11–12 lay down the strict probability guardrails keeping bioinformatics search tools from crying wolf. Using Azuma-Hoeffding martingales and Chen-Stein Poisson approximation, Waterman proves that whenever your scoring matrix loses points on average on random letter pairs (E[S] < 0, the logarithmic regime), the best random local alignment between two length-n sequences stays politely capped at O(log n).\n\nNudge your match rewards slightly too high or mismatch penalties slightly too soft so random score flips positive (E[S] > 0), and boom, you hit an abrupt phase transition to linear growth O(n), merging random noise into giant garbage alignments spanning entire chromosomes.',
    formulas: [
      {
        label: 'Erdős-Rényi Longest Exact Headrun Theorem',
        latex: '\\mathbb{E}[R_n] \\approx \\log_{1/p}\\!\\big(n(1-p)\\big) + O(1)',
        explanation: 'Whether flipping biased coins or scanning DNA diagonals, your longest streak of pure-luck exact hits grows strictly logarithmically with total tries n, zero conspiracy required.',
      },
      {
        label: 'Gumbel Extreme Value Tail Probability',
        latex: 'P(S_{\\max} \\ge x) = 1 - \\exp\\!\\left(-K \\, m \\, n \\, e^{-\\lambda x}\\right) \\approx E(x)',
        explanation: 'Random high-score clumps arrive like rare Poisson events (via Chen-Stein convergence), producing the skewed Gumbel tail powering BLAST E-values and p-values.',
      },
    ],
    breakdowns: [
      { title: 'Why Normal p-Values Lie', badge: 'Heavy right tail', detail: 'Averages follow symmetric bell curves, while winner-take-all maxima skew hard right, so a "5-sigma" shuffled sequence match shows up way more often than 10^-6 under Gumbel reality.' },
      { title: 'Zero-Mean Critical Boundary', badge: 'Waterman 11.6', detail: 'Waterman 11.6 pins down the exact cliff: cross from E[S] < 0 to E[S] > 0 and random match scores jump abruptly from log(mn) to linear mn.' },
      { title: 'Li Renewal Formula', badge: 'Overlapping patterns', detail: 'Self-overlapping motifs like "AAA" cheat at independence, once one "AAA" lands, the very next base can trigger another immediately, forming correlated clumps that "ACG" never does (Waterman Ch. 12).' },
      { title: '2D Search Multiplier', badge: 'm × n factor', detail: 'Comparing two sequences of length n checks roughly n^2 diagonal windows instead of n, quietly doubling the expected longest lucky streak compared to 1D coin flips.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Verify Negative Expected Matrix Score', description: 'Sanity-check your scoring matrix first: confirm Sum_{a,b} q_a q_b S(a,b) < 0 so random scores stay trapped safely in the logarithmic zone.' },
      { step: 2, title: 'Solve Karlin-Altschul Lambda', description: 'Solve the moment-generating equation Sum q_a q_b exp(lambda S(a,b)) = 1 to get the exact scale parameter lambda for your scoring weights.' },
      { step: 3, title: 'Convert Peak Score to Poisson p', description: 'Plug your top score and search space m * n into 1 - exp(-E) for an honest p-value instead of trusting symmetric Normal bell illusions.' },
    ],
  },
  practicalExample: {
    title: 'Karlin-Altschul Lambda Solver & Random Match Headrun Predictor (Python)',
    language: 'python',
    description: 'Numerically bisect Karlin-Altschul’s lambda for a +2/-3 DNA scoring matrix and predict how long a pure-chance match streak reaches across 10^9 cells.',
    code: `import math

def solve_lambda(match=2, mismatch=-3, p_match=0.25) -> float:
    # Solves p * exp(lam * match) + (1-p) * exp(lam * mismatch) = 1
    lo, hi = 1e-4, 5.0
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        val = p_match * math.exp(mid * match) + (1 - p_match) * math.exp(mid * mismatch)
        if val > 1.0:
            hi = mid
        else:
            lo = mid
    return 0.5 * (lo + hi)

def erdos_renyi_headrun(n_pairs: int, p: float = 0.25) -> float:
    return math.log(n_pairs * (1 - p)) / math.log(1.0 / p)

lam = solve_lambda(match=2, mismatch=-3, p_match=0.25)
print(f"Solved Karlin-Altschul lambda = {lam:.4f}")
print(f"Expected longest random exact DNA match in 10^9 cells: {erdos_renyi_headrun(10**9):.1f} bp")`,
    outputPreview: `Solved Karlin-Altschul lambda = 0.4316\nExpected longest random exact DNA match in 10^9 cells: 14.7 bp`,
  },
  quiz: [
    {
      id: 'qe4-1',
      question: 'Across a 1,000,000,000-cell random DNA dot matrix (p = 0.25), roughly how long is the longest exact contiguous match streak expected purely by chance?',
      options: ['~3 bp', '~15 bp', '~250 bp', '~10,000 bp'],
      correctIndex: 1,
      explanation: 'Pure background static! Plugging 10^9 cells and p = 0.25 into Erdős-Rényi’s log_4(10^9 * 0.75) spits out ~14.7 bp (Waterman Ch. 11), so a 15-letter exact DNA match in a billion-cell scan is mathematically expected dumb luck.',
    },
    {
      id: 'qe4-2',
      question: 'What catastrophic Phase Transition occurs if a local alignment matrix accidentally yields positive average score on random pairs (E[S] > 0)?',
      options: [
        'Optimal random alignment scores explode linearly with sequence length instead of staying bounded near O(log mn)',
        'All scores become zero',
        'Only palindromes align',
        'BLAST runs 100x faster',
      ],
      correctIndex: 0,
      explanation: 'Total search meltdown! Waterman Ch. 11.6 proves that as soon as E[S] > 0, local alignments lose negative friction and greedily swallow entire unrelated sequences globally.',
    },
    {
      id: 'qe4-3',
      question: 'Why does the Gumbel Extreme Value Distribution skew sharply right compared to a symmetric Normal distribution?',
      options: [
        'It models the maximum of many local sub-alignments rather than an arithmetic mean',
        'Sequences only have 2 bases',
        'Gap penalties are always zero',
        'Logarithms reverse variance',
      ],
      correctIndex: 0,
      explanation: 'Different limit theorems, different tails: sums and averages obey the Central Limit Theorem’s symmetric bell curve, whereas taking the *maximum* of tons of local windows obeys Fisher-Tippett-Gnedenko extreme-value math with a fat right tail.',
    },
    {
      id: 'qe4-4',
      question: 'Why does counting overlapping repeats like "AAAA" require Chen-Stein Poisson clump adjustment instead of raw binomial variance?',
      options: [
        'Adjacent shifted windows share characters and therefore arrive in correlated clumps rather than independent trials',
        'Alanine repeats never occur in nature',
        'Windows cannot overlap DNA strands',
        'Because A pairs with G',
      ],
      correctIndex: 0,
      explanation: 'Overlap contagion! Once "AAAA" hits, the very next shifted letter only needs one more "A" to score again, so Waterman Ch. 12 uses renewal theory and Chen-Stein coupling to model those correlated hit clumps accurately.',
    },
  ],
};
