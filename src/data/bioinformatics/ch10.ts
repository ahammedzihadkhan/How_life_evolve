import type { ChapterData } from '../../types/textbook';

export const bioinfoCh10: ChapterData = {
  id: 'bioinfo-ch10',
  trackId: 'bioinformatics',
  number: 10,
  level: 'advanced',
  title: 'RNA/Protein Folding & Differential Transcriptomics',
  shortTitle: 'Folding & RNA-Seq volcanos',
  subtitle:
    'Watch water force proteins into Vol 3’s marginal folding balance, fold planar RNA in O(n³) interval DP, and gate 20,000 RNA-Seq genes with FDR volcanos.',
  estimatedMinutes: 16,
  keywords: ['RNA Folding', 'Minimum Free Energy', 'HP Model', 'Hydrophobic Core', 'RNA-Seq', 'Volcano Plot', 'FDR'],
  sources: ['Waterman Ch. 13', 'Weaver Ch. 25', 'Lynch Ch. 12'],
  visualPipeline: {
    input: '1D Polymer / Treated vs Control Counts',
    engine: 'Contact Energy + FDR Volcano Thresholds',
    output: 'Folded Core & Significant DEGs',
  },
  analogy: {
    title: 'Oil-in-Water Origami Meets a 20,000-Gene False-Alarm Radar',
    story:
      'Toss a protein or non-coding RNA chain into cellular water and watch thermodynamics run the show: water-fearing (hydrophobic) beads pack inward to hide from polar water, freeing solvent entropy and dropping free energy, even though back in Vol 3 Ch. 4 Lynch revealed proteins still hover at a surprisingly fragile ΔG edge!\n\nMeanwhile, over in transcriptomics (Weaver Ch. 25), profiling all 20,000 genes between diseased and healthy cells spawns massive false alarms unless you gate jointly on magnitude (log2 fold change) and multiple-testing confidence (-log10 FDR).',
    keyTakeaway:
      '1D biopolymers fold autonomously to minimize conformational free energy (Delta G), while 20,000-gene RNA-Seq requires both effect-size and Benjamini-Hochberg FDR thresholds.',
    sceneItems: [
      { tag: 'Entropy-driven fold', label: 'HP / RNA base-pair DP', mapsTo: 'Tucks H–H cores away from water or stacks planar Watson-Crick + G·U RNA stems' },
      { tag: 'Symmetric fold axis', label: 'log2(Fold Change)', mapsTo: 'Doubling expression lands at +1.0 and halving lands at -1.0 neatly along X' },
      { tag: 'Multi-test firewall', label: 'FDR adjusted p-value', mapsTo: 'Prevents ~1,000 random false hits from sneaking past 20,000 simultaneous gene tests' },
    ],
  },
  lab: {
    title: '2D HP Folding Lattice & RNA-Seq Volcano Plot Workbench',
    subtitle: 'Compare thermodynamic energy minimization with differential expression thresholds.',
    instructions:
      'In Lab A, edit an H/P string and press "Optimize fold" to watch hydrophobic contacts pack into a low-energy core. Switch to Lab B to drag Fold Change and FDR cutoffs and click genes on the Volcano Plot.',
    componentId: 'bioinfo-ch10',
  },
  coreConcept: {
    summary:
      'Here’s the grand finale tying CS algorithms straight back to Vol 1–3! While 2D/3D HP protein lattice optimization is NP-complete (motivating heuristics and deep neural predictors like AlphaFold), Waterman Ch. 13 proves planar RNA secondary structure without crossing pseudoknots (hairpins, stems, multibranch loops) decomposes cleanly via O(n³) interval DP: Nussinov maximizes pairs and Zuker minimizes Delta G, while natural proteins still ride Vol 3 / Lynch Ch. 12’s marginal ΔG ≈ -5 to -15 kcal/mol drift cliff!\n\nAcross functional genomics (Weaver Ch. 25), RNA-Seq quantifies transcript spikes across ~20,000 genes, demanding both fold-change effect size and Benjamini-Hochberg False Discovery Rate control.',
    formulas: [
      {
        label: 'Interval RNA Folding DP (Nussinov Principle)',
        latex: 'M(i,j) = \\max\\begin{cases} M(i+1,j),\\; M(i,j-1) \\\\ M(i+1,j-1) + \\delta(i,j) \\\\ \\max_{i<k<j} [M(i,k) + M(k+1,j)] \\end{cases}',
        explanation: 'Instead of linear prefixes, Nussinov scans O(n²) intervals (i, j) and tries every split k to score nested stems and bifurcated multibranch loops in O(n³).',
      },
      {
        label: 'RNA-Seq Log-Ratio & Negative Log Significance',
        latex: '\\log_2\\text{FC} = \\log_2\\!\\left(\\frac{\\mu_{\\text{treat}}}{\\mu_{\\text{ctrl}}}\\right), \\quad Y = -\\log_{10}(p_{\\text{adj}})',
        explanation: 'Puts 2× induction (+1) and 2× suppression (-1) symmetrically on X, while shooting tiny FDR-adjusted p-values high up the Y-axis.',
      },
    ],
    breakdowns: [
      { title: 'Why Water Drives Protein Folding', badge: 'Hydrophobic core', detail: 'Plot twist: folding is mostly about water’s entropy, hiding nonpolar H sidechains inside frees ordered water cages and drops Delta G.' },
      { title: 'NP-Hard 3D Lattice Folding', badge: 'Search explosion', detail: 'Finding the minimum-energy self-avoiding 2D/3D HP lattice fold is NP-complete, explaining why physics heuristics and deep learning stepped in.' },
      { title: 'Marginal Stability Margin', badge: 'Lynch Ch. 12', detail: 'Remember Vol 3 Ch. 4? Natural proteins aren’t rock-solid, mutation-drift balance parks them at just Delta G ≈ -5 to -15 kcal/mol.' },
      { title: 'Volcano Corner Hits', badge: '|log2FC| & FDR', detail: 'Real biomarkers sit up in the wings: upper-left flags strongly suppressed genes and upper-right highlights strongly induced winners.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Pack Sequence in Conformation Space', description: 'Arrange beads on valid self-avoiding lattice spots (or nest RNA intervals) to maximize stabilizing H–H or base-pair bonds.' },
      { step: 2, title: 'Compute Normalized Gene Ratios', description: 'Log2-transform treated-vs-control RNA-Seq ratios so increases and decreases mirror symmetrically around zero.' },
      { step: 3, title: 'Filter Volcano Thresholds', description: 'Intersect both |log2FC| >= cutoff and -log10(FDR) >= significance cutoff to isolate genuine differentially expressed genes.' },
    ],
  },
  practicalExample: {
    title: 'Nussinov Nested RNA Base-Pair Folding DP (Python)',
    language: 'python',
    description: 'Implement Nussinov’s O(n³) interval DP in Python to count the maximum planar Watson-Crick + G·U RNA base pairs without pseudoknots.',
    code: `PAIRS = {("A","U"), ("U","A"), ("G","C"), ("C","G"), ("G","U"), ("U","G")}

def max_rna_pairs(rna: str, min_loop: int = 3) -> int:
    n = len(rna)
    dp = [[0] * n for _ in range(n)]
    for span in range(min_loop + 1, n):
        for i in range(n - span):
            j = i + span
            best = max(dp[i + 1][j], dp[i][j - 1])
            if (rna[i], rna[j]) in PAIRS:
                best = max(best, dp[i + 1][j - 1] + 1)
            for k in range(i + 1, j):
                best = max(best, dp[i][k] + dp[k + 1][j])
            dp[i][j] = best
    return dp[0][n - 1]

hairpin = "GGGAAAUUUCCC"
print(f"Max planar RNA pairs for {hairpin}: {max_rna_pairs(hairpin)}")`,
    outputPreview: `Max planar RNA pairs for GGGAAAUUUCCC: 4`,
  },
  quiz: [
    {
      id: 'q10-1',
      question: 'Why does RNA secondary structure folding (without pseudoknots) run in O(n³) via interval DP?',
      options: [
        'Checking branching bifurcations i < k < j across O(n²) subintervals (i, j) costs O(n³) total work',
        'Every nucleotide only binds its immediate neighbor',
        'Sequences are sorted alphabetically first',
        'RNA has only 2 bases',
      ],
      correctIndex: 0,
      explanation: 'Count the nested loops in Nussinov’s DP: there are O(n²) intervals (i, j), and trying every bifurcation split i < k < j for multibranch loops adds another factor of n, totaling O(n³)!',
    },
    {
      id: 'q10-2',
      question: 'In protein folding models, which force provides the dominant thermodynamic collapse in water?',
      options: [
        'Shielding hydrophobic (H) residues away from surrounding polar water molecules',
        'Disulfide repulsion',
        'Gravity inside the cell',
        'Static RNA hybridization',
      ],
      correctIndex: 0,
      explanation: 'Hydrophobic collapse is basically a water-entropy party: tucking nonpolar sidechains inside the core sets trapped water cages free, dropping overall free energy Delta G.',
    },
    {
      id: 'q10-3',
      question: 'On an RNA-Seq Volcano Plot, what is the log2FoldChange of a gene whose expression doubles vs drops by half?',
      options: ['+2.0 and -2.0', '+1.0 and -1.0', '+10 and -10', '0.5 and 2.0'],
      correctIndex: 1,
      explanation: 'Base-2 logs make fold-changes beautifully symmetric: doubling gives log2(2) = +1.0, while dropping by half gives log2(0.5) = -1.0!',
    },
    {
      id: 'q10-4',
      question: 'Why must RNA-Seq differential analysis adjust p-values using FDR (Benjamini-Hochberg)?',
      options: [
        'Testing 20,000 genes at raw p < 0.05 produces ~1,000 random false positives if left unadjusted',
        'FDR boosts sequencing depth automatically',
        'Unadjusted p-values ignore GC content',
        'FDR turns DNA into cDNA',
      ],
      correctIndex: 0,
      explanation: 'Do the quick math on 20,000 tests: at raw p < 0.05, pure luck still flags 5% of zero-effect genes, handing you ~1,000 bogus hits unless Benjamini-Hochberg FDR reins them in!',
    },
  ],
};
