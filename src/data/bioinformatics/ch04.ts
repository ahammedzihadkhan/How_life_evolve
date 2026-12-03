import type { ChapterData } from '../../types/textbook';

export const bioinfoCh04: ChapterData = {
  id: 'bioinfo-ch4',
  trackId: 'bioinformatics',
  number: 4,
  level: 'intermediate',
  title: 'Dynamic Programming: Manhattan Tourist & Global Alignment',
  shortTitle: 'Needleman-Wunsch (DP)',
  subtitle:
    'Here’s the DP glow-up of the century: DNA alignment is literally just finding the highest-scoring path across a Manhattan street grid, turning >10^75 paths into crisp O(n·m).',
  estimatedMinutes: 14,
  keywords: ['Needleman-Wunsch', 'Dynamic Programming', 'Manhattan Tourist', 'Edit Distance', 'Hirschberg', 'Global Alignment'],
  sources: ['Jones & Pevzner Ch. 6 & 7.2', 'Waterman Ch. 9.1–9.4'],
  visualPipeline: {
    input: 'Sequences A(n), B(m) + Scoring Rules',
    engine: 'DAG Longest-Path Recurrence Grid',
    output: 'Optimal Alignment + Traceback Path',
  },
  analogy: {
    title: 'Sightseeing Across Manhattan Streets (With Indels as Sidewalk Detours)',
    story:
      'Picture strolling across a Manhattan grid from north-west corner (0,0) down to south-east (n,m), grabbing tourist points along south, east, and diagonal streets.\n\nIf you brute-force every alignment between just two tiny 100-bp DNA strands, Waterman Ch. 9 shows the paths explode past 10^75, more than the atoms in the observable universe! Dynamic Programming simply caches the best cumulative score reaching every corner once, collapsing astronomical routes into one crisp O(n·m) pass.',
    keyTakeaway:
      'Needleman-Wunsch global alignment is literally the Longest Path Problem on a weighted Directed Acyclic Graph, where every Vol 1 substitution or slippage indel becomes a grid edge.',
    sceneItems: [
      { tag: 'Diagonal move ↖', label: 'Match or Vol 1 SNP', mapsTo: 'Aligns A[i] directly against B[j], rewarding matches or docking a mismatch penalty' },
      { tag: 'Vertical / horizontal ↑ ←', label: 'Replication slippage indel', mapsTo: 'Slides a "-" gap into one strand to represent an evolutionary insertion or deletion' },
      { tag: 'Backpointer breadcrumbs', label: 'Optimal traceback', mapsTo: 'Walk backward from sink (n, m) to (0, 0) to spell out the winning global alignment' },
    ],
  },
  lab: {
    title: 'Step-by-Step Needleman-Wunsch DAG Matrix',
    subtitle: 'Watch recurrence choices resolve cell by cell and trace back optimal global edits.',
    instructions:
      'Edit Sequence 1 & 2, tune Match/Mismatch/Gap rewards, click "Animate fill" or "Step +1 cell", then click any matrix square to inspect all 3 DAG candidate scores.',
    componentId: 'bioinfo-ch4',
  },
  coreConcept: {
    summary:
      'Wait until you hear how ridiculous brute force is here: aligning two puny 100-bp sequences already blows past 10^75 gapped combinations (Waterman Ch. 9). Thankfully, prefixes A[1..i] and B[1..j] have clean optimal substructure, so Needleman-Wunsch treats the edit grid as a weighted DAG and solves it bottom-up in O(n·m).\n\nAnd here’s the memory flex from Jones & Pevzner Ch. 6 & 7.2: if storing the whole O(n·m) table makes your RAM cry on long chromosomes, Hirschberg’s divide-and-conquer trick runs forward and backward rolling rows to pinpoint midpoint vertices, dropping memory to O(min(n, m)) while keeping O(n·m) time!',
    formulas: [
      {
        label: 'Needleman-Wunsch DAG Recurrence',
        latex: 'F(i,j) = \\max\\begin{cases} F(i-1, j-1) + s(A_i, B_j) & \\text{(match/mismatch)} \\\\ F(i-1, j) + g & \\text{(gap in } B\\text{)} \\\\ F(i, j-1) + g & \\text{(gap in } A\\text{)} \\end{cases}',
        explanation: 'Every DAG intersection just takes the best of three incoming one-way streets: diagonal substitution, top gap, or left gap.',
      },
      {
        label: 'Time & Linear-Space Complexity',
        latex: '\\text{Time} = \\mathcal{O}(n \\cdot m), \\qquad \\text{Hirschberg RAM} = \\mathcal{O}(\\min(n,m))',
        explanation: 'Full traceback tables burn O(nm) RAM, whereas Hirschberg’s forward-backward midpoint trick slashes memory down to linear O(min(n,m)).',
      },
    ],
    breakdowns: [
      { title: 'Boundary Conditions', badge: 'F(i,0), F(0,j)', detail: 'Row 0 and column 0 fill straight to i·g and j·g, the toll you pay for opening with leading deletions against an empty prefix.' },
      { title: 'Affine Gap Penalties', badge: 'Gotoh O(nm)', detail: 'Remember Vol 1 Ch. 4 replication slippage? One contiguous 10-bp deletion is vastly likelier than 10 separate 1-bp gaps, so Gotoh splits gap-open from cheaper gap-extend.' },
      { title: 'Edit Distance Duality', badge: 'Levenshtein', detail: 'Minimizing unweighted Levenshtein edits is mathematically identical to maximizing alignment score when match/mismatch/gap sit at +1/0/-1.' },
      { title: 'Parametric Alignment', badge: 'Waterman 9.11', detail: 'Waterman 9.11’s neat geometric secret: sweeping gap vs mismatch penalties partitions parameter space into convex polygons of identical optimal alignments.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Initialize Edge Boundaries', description: 'Seed row 0 and column 0 with running gap penalties so every prefix edge is ready.' },
      { step: 2, title: 'Relax Interior DAG Vertices', description: 'Sweep interior cells row by row, comparing ↖, ↑, and ← candidates and saving which arrow won.' },
      { step: 3, title: 'Follow Traceback Pointers', description: 'Start at bottom-right corner (n, m) and follow those saved arrows back to (0, 0) to spell out both aligned strings.' },
    ],
  },
  practicalExample: {
    title: 'Needleman-Wunsch Global Aligner (Python)',
    language: 'python',
    description: 'Write a crisp O(nm) Needleman-Wunsch aligner in Python that fills the DAG score grid and walks backward to align two sequences end-to-end.',
    code: `def global_align(a: str, b: str, match=2, mismatch=-1, gap=-2):
    n, m = len(a), len(b)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1): dp[i][0] = i * gap
    for j in range(m + 1): dp[0][j] = j * gap

    for i in range(1, n + 1):
        for j in range(1, m + 1):
            sub = match if a[i - 1] == b[j - 1] else mismatch
            dp[i][j] = max(dp[i-1][j-1] + sub, dp[i-1][j] + gap, dp[i][j-1] + gap)

    al_a, al_b = [], []
    i, j = n, m
    while i > 0 or j > 0:
        sub = match if i > 0 and j > 0 and a[i-1] == b[j-1] else mismatch
        if i > 0 and j > 0 and dp[i][j] == dp[i-1][j-1] + sub:
            al_a.append(a[i-1]); al_b.append(b[j-1]); i -= 1; j -= 1
        elif i > 0 and dp[i][j] == dp[i-1][j] + gap:
            al_a.append(a[i-1]); al_b.append("-"); i -= 1
        else:
            al_a.append("-"); al_b.append(b[j-1]); j -= 1
    return dp[n][m], "".join(reversed(al_a)), "".join(reversed(al_b))

print(global_align("GATTACA", "GCATGCU"))`,
    outputPreview: `(3, 'G-ATTACA', 'GCA-TGCU')`,
  },
  quiz: [
    {
      id: 'q4-1',
      question: 'Which CS graph problem is mathematically identical to Needleman-Wunsch global sequence alignment?',
      options: [
        'Finding a Longest Path in a weighted DAG',
        'Kruskal Minimum Spanning Tree',
        'Breadth-First Topological Cycle Check',
        'Traveling Salesman on dense cliques',
      ],
      correctIndex: 0,
      explanation: 'Notice edges only ever point forward, from (i-1,j-1), (i-1,j), and (i,j-1) into (i,j), so there are zero cycles! That turns global alignment cleanly into Longest Path on a weighted DAG.',
    },
    {
      id: 'q4-2',
      question: 'Where does Needleman-Wunsch begin its traceback step?',
      options: ['Cell (0, 0)', 'Maximum value anywhere in the table', 'Bottom-right sink cell (n, m)', 'Middle column'],
      correctIndex: 2,
      explanation: 'Global alignment locks both sequences together from start to finish, so traceback has no choice, it always launches from bottom-right sink (n, m).',
    },
    {
      id: 'q4-3',
      question: 'How does Hirschberg divide-and-conquer improve standard O(n·m) Needleman-Wunsch?',
      options: [
        'Reduces RAM from O(nm) to O(min(n,m)) while keeping O(nm) runtime',
        'Cuts runtime down to O(log n)',
        'Avoids all gap penalties',
        'Eliminates recursion completely',
      ],
      correctIndex: 0,
      explanation: 'Jones & Pevzner Ch. 7’s slickest memory save: Hirschberg sweeps forward and backward using two rolling rows to pinpoint the optimal midpoint, cutting RAM to O(min(n,m)) at the same O(nm) speed.',
    },
    {
      id: 'q4-4',
      question: 'Why do practical aligners prefer affine gap penalties over pure linear gap penalties?',
      options: [
        'A single multi-base insertion/deletion event is evolutionarily likelier than many scattered 1-bp gaps',
        'Linear penalties run in O(2^n)',
        'Affine gaps only work on RNA',
        'DNA polymerase prefers gaps of length 1',
      ],
      correctIndex: 0,
      explanation: 'Biologically (think Vol 1 replication slippage!), one contiguous indel happens way more often than 10 separate 1-bp gaps, so charging a higher gap-open fee plus smaller extensions mirrors real evolution.',
    },
  ],
};
