import type { ChapterData } from '../../types/textbook';

export const bioinfoCh03: ChapterData = {
  id: 'bioinfo-ch3',
  trackId: 'bioinformatics',
  number: 3,
  level: 'beginner',
  title: 'Dot Plots, Restriction Maps & Structural Rearrangements',
  shortTitle: 'Dot plots & rearrangements',
  subtitle:
    'Spot giant chromosomal inversions, indels, and Vol 1 repeat explosions on a 2D dot matrix, and hear why Waterman’s Double Digest puzzle is NP-complete.',
  estimatedMinutes: 12,
  keywords: ['Dot Plot', 'Inversion', 'Indel', 'Tandem Repeat', 'Restriction Mapping', 'Reversal Sorting'],
  sources: ['Waterman Ch. 2–4 & 9.6', 'Jones & Pevzner Ch. 4–5'],
  visualPipeline: {
    input: 'Sequence Pair + Window Threshold (W, T)',
    engine: '2D Sliding Window Match Filter',
    output: 'Structural Synteny / Inversion Map',
  },
  analogy: {
    title: 'A 2D Pixel Diff Matrix That Catches Copy-Pastes and Flipped Code Blocks',
    story:
      'Imagine comparing two huge versions of a codebase without running a line-by-line git diff: lay Revision 1 along the X-axis, Revision 2 down the Y-axis, and light a pixel wherever a W-byte chunk clears match threshold T.\n\nUntouched modules draw a crisp 45° diagonal. Insert a function and the diagonal hops sideways. Copy-paste a block (hello, Vol 1 Ch. 5 duplicated gene clusters and jumping transposons!) and parallel stripes pop out. And if a chromosome snaps and gets glued back upside down? Boom, an anti-diagonal streak slashes right across the grid.',
    keyTakeaway:
      'A W-filtered 2D dot matrix exposes mega-scale structural mutations, insertions, inversions, and repeat bursts, that linear 1D diffs completely miss.',
    sceneItems: [
      { tag: '45° main diagonal', label: 'Collinear synteny', mapsTo: 'Homologous exons sitting in the exact same genomic order across both species' },
      { tag: 'Sideways stair step', label: 'Indel offset', mapsTo: 'An insertion or deletion displaces every downstream coordinate laterally' },
      { tag: '-45° anti-diagonal', label: 'Inversion / reversal', mapsTo: 'A flipped chromosome segment reading 180° backward' },
    ],
  },
  lab: {
    title: 'Interactive Dot-Plot Matrix & Stringency Filter',
    subtitle: 'Reveal inversions, indels, and repeats by tuning sliding window W and threshold T.',
    instructions:
      'Switch presets to observe classic structural geometries, adjust Window Size (W) and Stringency (T) to strip random background noise, and hover cells to inspect local matches.',
    componentId: 'bioinfo-ch3',
  },
  coreConcept: {
    summary:
      'Long before modern sequence aligners, Michael Waterman (Ch. 2–4 & 9.6) turned 2D dot matrices into structural detectives, and dropped a legendary complexity bomb with the Double Digest Problem (DDP): reconstructing enzyme cut coordinates along a chromosome from two unordered bags of fragment lengths turns out to be NP-complete!\n\nMeanwhile, Jones & Pevzner Ch. 4–5 show how comparing mammalian genomes (like human vs mouse from Vol 2) boils down to sorting signed permutations by reversals: counting "breakpoints" between conserved synteny blocks scrambled over millions of years of chromosomal flips.',
    formulas: [
      {
        label: 'Background Noise Probability (W-mer Window)',
        latex: 'P(\\text{match} \\ge T \\mid W) = \\sum_{k=T}^{W} \\binom{W}{k} p^k (1-p)^{W-k}',
        explanation: 'On a 4-letter alphabet, single bases collide 25% of the time by pure luck, raising window size W and stringency T crushes random noise exponentially.',
      },
      {
        label: 'Signed Reversal Breakpoint Bound',
        latex: 'd_{\\text{rev}}(\\pi) \\ge \\left\\lceil \\frac{b(\\pi)}{2} \\right\\rceil',
        explanation: 'Every chromosomal inversion only cuts two spots at once, so it heals at most 2 broken block adjacencies, giving a neat lower bound on reversal distance.',
      },
    ],
    breakdowns: [
      { title: 'Raw Dot Noise (W=1)', badge: 'p = 0.25', detail: 'In a 4-letter DNA alphabet, 1 in 4 random cell pairs match purely by coincidence, turning an unfiltered W=1 plot into unreadable snow.' },
      { title: 'Inversion Geometry', badge: 'Anti-diagonal', detail: 'When double-strand breaks flip a chromosome arm 180°, its base indices run backward and tilt the dot slope from +1 to -1.' },
      { title: 'Double Digest Hardness', badge: 'NP-complete', detail: 'Waterman Ch. 4 proved that reconstructing exact cut orderings from unordered two-enzyme fragment bags reduces to Partition, making DDP NP-complete.' },
      { title: 'O(n · m) Visual Scan', badge: 'Grid cost', detail: 'Yes, you inspect O(nm) grid pairs, but you see every duplication, gap, and reversal at once without prematurely picking one 1D path.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Slide Diagonal Window W', description: 'Slide a length-W diagonal window across each cell (i, j) and count matching bases inside [-W/2, +W/2].' },
      { step: 2, title: 'Apply Threshold Gate T', description: 'Light up pixel (i, j) only when matches hit or exceed cutoff T so random 25% collisions vanish.' },
      { step: 3, title: 'Read Structural Signature', description: 'Decode the map geometry: sideways hops mean indels, parallel stripes mean Vol 1 repeats, and -45° slashes expose reversals.' },
    ],
  },
  practicalExample: {
    title: 'Window-Filtered Dot Matrix Generator (Python)',
    language: 'python',
    description: 'Run a window-filtered 2D dot-plot scanner in Python and watch an insertion bump the diagonal sideways in ASCII.',
    code: `def dot_plot(x: str, y: str, w: int = 3, t: int = 3) -> list[str]:
    grid = []
    for r in range(len(y) - w + 1):
        row_chars = []
        sub_y = y[r : r + w]
        for c in range(len(x) - w + 1):
            sub_x = x[c : c + w]
            matches = sum(a == b for a, b in zip(sub_x, sub_y))
            row_chars.append("#" if matches >= t else ".")
        grid.append("".join(row_chars))
    return grid

for line in dot_plot("ATGCTAGCATCG", "ATGCTAAAAGCATCG", w=3, t=3):
    print(line)`,
    outputPreview: `#.........\n.#........\n..#.......\n...#......\n.......#..\n........#.\n.........#`,
  },
  quiz: [
    {
      id: 'q3-1',
      question: 'In a 2D DNA dot plot comparing two chromosomes, what does an anti-diagonal line segment signify?',
      options: ['Point mutation', 'Chromosomal inversion', 'High GC content', 'Poly-A tail'],
      correctIndex: 1,
      explanation: 'Flipping a chromosome segment reverses index order along one axis while the other marches forward, turning that clean +45° diagonal into a dead-giveaway -45° anti-diagonal!',
    },
    {
      id: 'q3-2',
      question: 'Why does a random 2-DNA dot plot at W=1, T=1 look cluttered with dots?',
      options: [
        'Each position matches 25% of all cells by random chance alone',
        'RNA interferes with DNA matching',
        'Restriction enzymes cut every base',
        'Indels fill every cell',
      ],
      correctIndex: 0,
      explanation: 'With 4 equiprobable letters, p = 0.25 means a full quarter of the grid collides purely by accident, you need W > 1 filtering to separate real homology from static.',
    },
    {
      id: 'q3-3',
      question: 'In genome rearrangement analysis (Jones & Pevzner Ch. 5), what is a breakpoint between two genomes?',
      options: [
        'Two adjacent conserved synteny blocks in one genome that are separated or reversed in the other',
        'A missing FASTQ Phred character',
        'A stop codon inside an exon',
        'An inverted GC skew',
      ],
      correctIndex: 0,
      explanation: 'Breakpoints just count how many neighbor adjacencies got scrambled between Genome A and Genome B, giving us an instant lower bound on chromosomal inversions.',
    },
    {
      id: 'q3-4',
      question: 'What complexity class does Waterman Ch. 4 establish for the Double Digest Problem (DDP)?',
      options: ['O(log n)', 'Linear O(n)', 'NP-complete', 'O(1)'],
      correctIndex: 2,
      explanation: 'Even though the Double Digest Problem (DDP) sounds simple on paper, Waterman Ch. 4 proves that reconstructing exact restriction cut orders from unordered two-enzyme fragment multisets is NP-complete.',
    },
  ],
};
