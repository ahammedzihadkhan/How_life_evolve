import type { ChapterData } from '../../types/textbook';

export const bioinfoCh07: ChapterData = {
  id: 'bioinfo-ch7',
  trackId: 'bioinformatics',
  number: 7,
  level: 'intermediate',
  title: 'Building phylogenetic trees with distance, parsimony, and likelihood',
  shortTitle: 'Phylogenetic trees',
  subtitle:
    'Reconstruct evolutionary family trees when Git history got wiped, exposing UPGMA’s fast-branch trap, Neighbor-Joining’s Q rescue, and why Large Parsimony is NP-hard.',
  estimatedMinutes: 14,
  keywords: ['Phylogeny', 'UPGMA', 'Neighbor-Joining', 'Jukes-Cantor', 'Parsimony', 'Maximum Likelihood'],
  sources: ['Jones & Pevzner Ch. 10', 'Waterman Ch. 14', 'Haubold & Wiehe Ch. 8'],
  visualPipeline: {
    input: 'Aligned Orthologs -> Pairwise Matrix D',
    engine: 'Jukes-Cantor + UPGMA / Neighbor-Joining',
    output: 'Rooted/Unrooted Evolutionary Tree',
  },
  analogy: {
    title: 'Reconstructing Forked Git Branches When Someone Wiped the Commit Log',
    story:
      'Imagine 5 developers forked the same base file ages ago and wiped the entire Git history. Counting raw line diffs between their final snapshots drastically underestimates divergence because the same line gets rewritten twice ("multiple hits"), just like Vol 2 mutations overwriting older mutations.\n\nPhylogenetic algorithms first undo those hidden overwrites (Jukes-Cantor), then test whether every lineage mutated at an identical clock speed (UPGMA) or whether one hyper-active branch, looking at you, Mouse! racked up edits way faster (Neighbor-Joining).',
    keyTakeaway:
      'UPGMA blindly assumes an equal molecular clock and breaks under fast-evolving lineages; Neighbor-Joining cancels uneven branch speeds via its Q-matrix transform.',
    sceneItems: [
      { tag: 'Hidden overwrite undo', label: 'Jukes-Cantor log transform', mapsTo: 'Inflates saturated raw difference p back up toward true evolutionary distance d' },
      { tag: 'Constant clock trap', label: 'UPGMA clustering', mapsTo: 'Forces equal root-to-tip heights, so fast-mutating rodents shatter true sibling pairs' },
      { tag: 'Rate-free rescue', label: 'Neighbor-Joining (NJ)', mapsTo: 'Subtracts average row divergence via Q(i,j) to recover true topology across unequal rates' },
    ],
  },
  lab: {
    title: 'UPGMA vs Neighbor-Joining & Long-Branch Clock Simulator',
    subtitle: 'Accelerate Mouse branch mutation rates to expose UPGMA artifacts vs NJ recovery.',
    instructions:
      'Step through hierarchical clustering under UPGMA vs Neighbor-Joining. Increase Mouse Branch Acceleration and toggle Jukes-Cantor Correction to watch branch topology respond.',
    componentId: 'bioinfo-ch7',
  },
  coreConcept: {
    summary:
      'Here’s the algorithmic drama in Jones & Pevzner Ch. 10 and Waterman Ch. 14: phylogenetic reconstruction splits into distance-matrix methods (additive vs ultrametric metrics), character-based parsimony (Sankoff’s small-parsimony DP), and continuous-time Markov Maximum Likelihood (Felsenstein’s pruning algorithm).\n\nTying right back to Vol 2’s neutral molecular clock: if Mouse mutates way faster than primates, UPGMA gets fooled by raw distances while Saitou-Nei’s Neighbor-Joining fixes the bias! Meanwhile, Haubold & Wiehe Ch. 8 show how Likelihood Ratio Tests statistically pit substitution models (Jukes-Cantor vs Kimura 2-parameter vs GTR) against each other.',
    formulas: [
      {
        label: 'Jukes-Cantor Multiple-Hit Correction',
        latex: 'd = -\\frac{3}{4} \\ln\\!\\left(1 - \\frac{4}{3}p\\right)',
        explanation: 'Un-squashes hidden back-mutations and parallel hits under symmetric 4-base Markov flux, watch out as raw p approaches 3/4, where random 25% matches saturate the log!',
      },
      {
        label: 'Saitou-Nei Neighbor-Joining Q Criterion',
        latex: 'Q(i, j) = (N - 2) D(i, j) - \\sum_{k} D(i, k) - \\sum_{k} D(j, k)',
        explanation: 'By subtracting each taxon’s total divergence from everyone else, minimizing Q finds true evolutionary neighbors even when sister clades mutate at wildly different speeds.',
      },
    ],
    breakdowns: [
      { title: 'Additivity Condition', badge: '4-point rule', detail: 'Every clean tree metric passes Bunneman’s 4-point condition: among any 4 species, the two largest pairwise distance sums tie.' },
      { title: 'Ultrametric Clock Trap', badge: 'UPGMA flaw', detail: 'UPGMA forces every leaf to sit equidistant from the root, so speeding up one rodent branch’s Vol 2 mutation rate wrecks primate clustering.' },
      { title: 'Small vs Large Parsimony', badge: 'DP vs NP-hard', detail: 'Wild complexity gap: scoring ancestral states on one fixed tree via Sankoff DP runs cleanly in O(N·k) per site, whereas searching all (2N-5)!! topologies is NP-hard.' },
      { title: 'Felsenstein Likelihood', badge: 'CTMC pruning', detail: 'Propagates continuous-time Markov transition odds P(t) = exp(Qt) bottom-up across internal nodes so whole-tree likelihood stays tractable.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Compute Jukes-Cantor Matrix', description: 'Convert raw Hamming mismatch fraction p between aligned Vol 2 orthologs into corrected branch substitutions.' },
      { step: 2, title: 'Evaluate Clustering Metric', description: 'Pick the next pair to merge using UPGMA min distance (if the clock holds!) or Neighbor-Joining’s rate-free Q(i,j).' },
      { step: 3, title: 'Merge & Update Branch Lengths', description: 'Replace merged pair (i,j) with ancestral hub u, update branch lengths, and repeat N-1 rounds until resolved.' },
    ],
  },
  practicalExample: {
    title: 'Jukes-Cantor Distance & UPGMA Stepper (Python)',
    language: 'python',
    description: 'Run Jukes-Cantor in Python on Human, Chimp, and Mouse DNA and watch how sharply raw p-distance underestimates deep divergence once multiple hits pile up.',
    code: `import math

def p_distance(s1: str, s2: str) -> float:
    diffs = sum(a != b for a, b in zip(s1, s2))
    return diffs / len(s1)

def jukes_cantor(p: float) -> float:
    safe_p = min(p, 0.749)
    return -0.75 * math.log(1.0 - (4.0 / 3.0) * safe_p)

human = "ATGCCGTTAGCGATCA"
chimp = "ATGCCGTTAGCGATGA"
mouse = "ATGGTGGTAGTTACCA"

for name, seq in [("Human-Chimp", chimp), ("Human-Mouse", mouse)]:
    p = p_distance(human, seq)
    print(f"{name:12s} | raw p = {p:.3f} | JC d = {jukes_cantor(p):.3f}")`,
    outputPreview: `Human-Chimp  | raw p = 0.062 | JC d = 0.065\nHuman-Mouse  | raw p = 0.375 | JC d = 0.520`,
  },
  quiz: [
    {
      id: 'q7-1',
      question: 'What happens to observed sequence divergence p as two neutral sequences diverge toward infinite time?',
      options: [
        'It grows linearly without bound',
        'It saturates toward 0.75 because 25% of random sites still match',
        'It returns to 0',
        'It equals 1.00',
      ],
      correctIndex: 1,
      explanation: 'On a 4-letter DNA alphabet, even two completely unrelated sequences still collide at 1/4 of positions purely by luck, capping raw difference p at 0.75 even as true divergence time approaches infinity!',
    },
    {
      id: 'q7-2',
      question: 'When does Neighbor-Joining outperform UPGMA mathematically?',
      options: [
        'Whenever lineages evolve at different substitution rates (non-clock trees)',
        'Only on trees with fewer than 3 species',
        'Only when sequences are identical',
        'When computing amino acid molecular weight',
      ],
      correctIndex: 0,
      explanation: 'UPGMA blindly merges the smallest raw distance assuming an ultrametric clock; Neighbor-Joining subtracts row-sum averages via Q(i,j), keeping it accurate even when fast and slow branches coexist.',
    },
    {
      id: 'q7-3',
      question: 'In phylogenetics, how hard is searching all unrooted topologies vs scoring one fixed topology?',
      options: [
        'Scoring a fixed tree via Sankoff DP is linear in taxa/sites, whereas finding the globally optimal tree is NP-hard',
        'Both take O(N log N)',
        'Both are O(1)',
        'Fixed-tree scoring is exponential while global search is polynomial',
      ],
      correctIndex: 0,
      explanation: 'Here’s the classic Small vs Large Parsimony divide: Sankoff’s bottom-up DP evaluates one fixed tree cleanly in linear time per site/taxon, whereas searching all (2N-5)!! tree topologies is NP-hard.',
    },
    {
      id: 'q7-4',
      question: 'What does Maximum Likelihood (Waterman Ch. 14) evaluate along phylogenetic branches?',
      options: [
        'Continuous-time Markov transition probabilities P(t) = exp(Qt) integrated over ancestral states',
        'Raw BLAST seed length k',
        'Only third-codon GC skew',
        'Euclidean distance of Phred scores',
      ],
      correctIndex: 0,
      explanation: 'Waterman Ch. 14 and Felsenstein pruning compute continuous-time Markov transition probabilities P(t) = exp(Qt) along every branch, summing neatly over all possible ancestral bases.',
    },
  ],
};
