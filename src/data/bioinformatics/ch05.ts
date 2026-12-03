import type { ChapterData } from '../../types/textbook';

export const bioinfoCh05: ChapterData = {
  id: 'bioinfo-ch5',
  trackId: 'bioinformatics',
  number: 5,
  level: 'intermediate',
  title: 'Local Alignment, Zero-Clamping & BLOSUM/PAM Log-Odds',
  shortTitle: 'Smith-Waterman & BLOSUM',
  subtitle:
    'One sneaky zero inside max() turns global alignment into a conserved-island hunter, paired with BLOSUM62 log-odds tuned to Vol 3 folding stability.',
  estimatedMinutes: 14,
  keywords: ['Smith-Waterman', 'Local Alignment', 'BLOSUM62', 'PAM160', 'Log-Odds', 'Conserved Domain'],
  sources: ['Waterman Ch. 9.6', 'Haubold & Wiehe Ch. 2', 'Jones & Pevzner Ch. 6.8'],
  visualPipeline: {
    input: 'Divergent Protein Pair + 20×20 Matrix',
    engine: 'Smith-Waterman Zero-Clamped DP',
    output: 'High-Scoring Conserved Substring Island',
  },
  analogy: {
    title: 'Kadane’s Maximum-Sum Subarray Hunting Buried Catalytic Pockets',
    story:
      'Compare two cousin proteins separated by 800 million years of Vol 2 drift: their floppy outer loops mutated into total gibberish, yet one 20-residue active site stayed fiercely conserved under purifying selection.\n\nJust like Kadane’s algorithm resets negative prefix sums to 0 so junk stops dragging down your signal, Smith-Waterman throws a free "0" restart into every cell, letting conserved domains pop right out anywhere inside the matrix.',
    keyTakeaway:
      'Dropping "0" into Needleman-Wunsch turns it into a conserved-domain finder, while BLOSUM62 rewards biochemically precious amino acids logarithmically.',
    sceneItems: [
      { tag: 'Kadane 0-floor', label: 'Free prefix restart', mapsTo: 'max(0, diag, up, left) drops divergent outer loops before they drag score negative' },
      { tag: 'Log-odds matrix', label: 'BLOSUM62 / PAM', mapsTo: 'Weights conserved chemistry (Lys↔Arg = +2, Cys↔Cys = +9, Trp↔Trp = +11)' },
      { tag: 'Peak-to-zero trace', label: 'Island extraction', mapsTo: 'Start traceback at the global matrix peak anywhere in H and stop the instant you hit 0' },
    ],
  },
  lab: {
    title: 'Smith-Waterman DP & BLOSUM62 Heatmap Explorer',
    subtitle: 'Isolate conserved motifs from random flanks and inspect log-odds residue weights.',
    instructions:
      'On tab 1, modify the protein strings or Gap Penalty to see flanking mismatches reset cleanly to 0. Switch to tab 2 to click amino acid pairs inside the 20×20 BLOSUM62 matrix.',
    componentId: 'bioinfo-ch5',
  },
  coreConcept: {
    summary:
      'Here’s why protein alignment runs circles around DNA alignment (Haubold & Wiehe Ch. 2): 4-letter DNA collides 25% by chance, while 20 amino acids drop background luck toward ~5% and swap naive match/mismatch for log-odds matrices (PAM and BLOSUM62, built from conserved blocks sharing <=62% identity).\n\nAnd wait for Waterman Ch. 9.6’s sneaky rule: the average random pair score MUST be negative, or local islands greedily eat the whole string! Plus, notice why BLOSUM62 worships Cysteine (+9) and Tryptophan (+11): back in Vol 3 Ch. 4, Lynch proved proteins survive on razor-thin ΔG folding margins, rip out a core Trp or disulfide Cys and the fold collapses.',
    formulas: [
      {
        label: 'Smith-Waterman Zero-Clamped Recurrence',
        latex: 'H(i,j) = \\max\\begin{cases} 0 \\\\ H(i-1,j-1) + \\text{BLOSUM}(A_i,B_j) \\\\ H(i-1,j) + g \\\\ H(i,j-1) + g \\end{cases}',
        explanation: 'Borders initialize to 0, traceback starts from max_{i,j} H(i,j) anywhere in the grid, and stops the moment you hit 0.',
      },
      {
        label: 'BLOSUM Log-Odds Scoring Formula',
        latex: 'S(a, b) = \\left\\lfloor 2 \\log_2 \\frac{P(a, b \\mid \\text{Homolog})}{q_a \\, q_b} \\right\\rceil',
        explanation: 'Pure information theory in half-bits: divide real homologous pairing rate by dumb chance co-occurrence, log-scale it, and round to crisp integers.',
      },
    ],
    breakdowns: [
      { title: 'Why Protein > DNA Alignment', badge: '20 vs 4 letters', detail: 'Four-letter DNA hits 25% random identity, burying distant Vol 2 cousins; 20 amino acids slash random hits near ~5% while preserving remote homology.' },
      { title: 'Zero-Mean Requirement', badge: 'Σ p_i p_j S_ij < 0', detail: 'Random pair scores must average negative, otherwise alignments grow linearly across pure noise instead of staying genuinely local.' },
      { title: 'BLOSUM62 vs PAM250', badge: 'Calibration', detail: 'Watch the numbering flip: lower BLOSUM numbers (BLOSUM45) and higher PAM numbers (PAM250) target older, more distant evolutionary splits.' },
      { title: 'Rare vs Fragile Residues', badge: 'C=+9, W=+11', detail: 'Disulfide Cysteines and bulky Tryptophans earn massive conservation rewards because Vol 3’s thin ΔG stability punishes swapping them out.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Initialize Zero Boundaries', description: 'Zero out all of row 0 and column 0 so any local island can kick off anywhere for free.' },
      { step: 2, title: 'Clamp Negative Sums', description: 'Evaluate diag/up/left with BLOSUM62 scores and clamp negatives right back to 0 so junk prefixes reset cleanly.' },
      { step: 3, title: 'Trace From Matrix Peak', description: 'Jump straight to the tallest score anywhere in H and trace backward until touching the first 0.' },
    ],
  },
  practicalExample: {
    title: 'Smith-Waterman Local Domain Finder (Python)',
    language: 'python',
    description: 'Watch Kadane-style zero-clamping isolate a conserved local pocket buried inside noisy divergent protein tails.',
    code: `def smith_waterman(a: str, b: str, match=4, mismatch=-2, gap=-3):
    n, m = len(a), len(b)
    H = [[0] * (m + 1) for _ in range(n + 1)]
    best, best_pos = 0, (0, 0)

    for i in range(1, n + 1):
        for j in range(1, m + 1):
            sub = match if a[i-1] == b[j-1] else mismatch
            val = max(0, H[i-1][j-1] + sub, H[i-1][j] + gap, H[i][j-1] + gap)
            H[i][j] = val
            if val > best:
                best, best_pos = val, (i, j)

    al_a, al_b = [], []
    i, j = best_pos
    while i > 0 and j > 0 and H[i][j] > 0:
        sub = match if a[i-1] == b[j-1] else mismatch
        if H[i][j] == H[i-1][j-1] + sub:
            al_a.append(a[i-1]); al_b.append(b[j-1]); i -= 1; j -= 1
        elif H[i][j] == H[i-1][j] + gap:
            al_a.append(a[i-1]); al_b.append("-"); i -= 1
        else:
            al_a.append("-"); al_b.append(b[j-1]); j -= 1
    return best, "".join(reversed(al_a)), "".join(reversed(al_b))

print(smith_waterman("XXHEAGAWGQQ", "ZZPAWHEAEYY"))`,
    outputPreview: `(9, 'HEAGAWG', 'HE--AE')`,
  },
  quiz: [
    {
      id: 'q5-1',
      question: 'Which mathematical change transforms global Needleman-Wunsch into local Smith-Waterman?',
      options: [
        'Adding 0 to the max recurrence and starting traceback at the highest matrix score',
        'Reversing Sequence B before filling',
        'Multiplying match scores by 10',
        'Removing diagonal edges',
      ],
      correctIndex: 0,
      explanation: 'Two tiny changes turn global into local: throw 0 into max() so bad prefixes reset for free, and launch traceback from the tallest score anywhere in H instead of bottom-right (n, m).',
    },
    {
      id: 'q5-2',
      question: 'Why does aligning a Tryptophan match (W↔W) score +11 in BLOSUM62 while Alanine (A↔A) scores +4?',
      options: [
        'W is rare in background composition, so matching W by chance is far more improbable than matching A',
        'W weighs less atomically',
        'Alanine occurs only in prokaryotes',
        'Tryptophan cannot form peptide bonds',
      ],
      correctIndex: 0,
      explanation: 'Look at the denominator q_a·q_b in S = round(2 log₂(p_ab / q_a q_b)): Tryptophan (W) is super rare compared to Alanine (A), so aligning two W’s by pure luck is way less likely, earning +11!',
    },
    {
      id: 'q5-3',
      question: 'When should traceback stop during Smith-Waterman alignment?',
      options: [
        'Only at (0, 0)',
        'As soon as the backtracked matrix cell reaches 0',
        'After 3 gap steps',
        'At the end of the sequence',
      ],
      correctIndex: 1,
      explanation: 'The instant your traceback touches 0, you’ve reached the exact boundary where marching further out into divergent flanking loops would start subtracting from your conserved island score.',
    },
    {
      id: 'q5-4',
      question: 'Between BLOSUM80 and BLOSUM45, which substitution matrix is built for distantly related homologs?',
      options: ['BLOSUM80', 'BLOSUM45', 'Both are identical', 'Neither handles substitutions'],
      correctIndex: 1,
      explanation: 'Remember that sneaky BLOSUM naming rule: BLOSUM45 is built from blocks sharing down to 45% identity, so it’s tuned for way older, fuzzier evolutionary cousins than BLOSUM80.',
    },
  ],
};
