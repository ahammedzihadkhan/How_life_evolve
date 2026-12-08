import type { ChapterData } from '../../types/textbook';

export const bioinfmCh03: ChapterData = {
  id: 'bioinfm-ch3',
  trackId: 'bioinformetrics',
  number: 3,
  level: 'intermediate',
  title: 'Bradford, Lotka, and Zipf empirical laws in scientific publishing',
  shortTitle: 'Bradford, Lotka & Zipf Laws',
  subtitle:
    'Meet academia’s ruthless 80/20 power laws: core-journal monopolies (Bradford), 1/n² superstar author skew (Lotka), and Zipf’s word-hogging curve.',
  estimatedMinutes: 13,
  keywords: ['Bradford Law', 'Lotka Law', 'Zipf Law', 'Power Law', 'Scattering', 'Log-Log'],
  visualPipeline: {
    input: 'Journals, Authors & Text Tokens',
    engine: '3-Zone Partition & Log-Log Fit',
    output: 'Power-Law Exponent α & Core Zone',
  },
  analogy: {
    title: 'VIP Journal Cartels, One-Paper Wonders, and Word Hogs',
    story:
      'Imagine hunting down 900 Malaria papers. Plot twist: you’ll snag the first 300 in just 5 powerhouse "VIP" journals, need 15 mid-tier journals for the next 300, and have to dig through 45 obscure corners for the last 300!\n\nAcademia runs on rigged-looking power laws instead of polite bell curves. Bradford’s Law explains why a tiny core of journals monopolizes attention, Lotka’s 1/n² Law explains why most people publish one paper and dip while a handful of superstars drop 20+, and Zipf’s Law explains why a few boring words hog half of every abstract.',
    keyTakeaway:
      'Science isn’t evenly spread out, it obeys steep 1 : k : k² and 1/n² power laws. Subscribe to Bradford Zones 1 & 2 to catch ~67% of key papers cheaply, and use Log-Log plots to turn scary curves into straight lines.',
    sceneItems: [
      { tag: 'Ratio 1 : k : k²', label: 'Bradford’s Journal Monopoly', mapsTo: 'A tiny elite nucleus of journals hoards a third of top papers; the rest scatter exponentially' },
      { tag: 'Authors ∝ 1 / n^α', label: 'Lotka’s 1/n² Superstar Skew', mapsTo: 'Most authors write 1 paper and disappear; only a tiny elite club reaches 10+ papers' },
      { tag: 'Freq ∝ 1 / rank', label: 'Zipf’s Word-Rank Curve', mapsTo: 'Flags filler words hogging abstracts so text miners can isolate real topic terms' },
    ],
  },
  lab: {
    title: 'Bradford 3-Zone & Power-Law Log-Log Workbench',
    subtitle: 'Vary multiplier k and power exponent α across linear and log-log plots.',
    instructions:
      'Adjust Bradford multiplier k to watch Zone 3 journals explode by k². Switch to Tab 2 and toggle Log-Log to verify straight-line slope −α.',
    componentId: 'bioinfm-ch3',
  },
  coreConcept: {
    summary:
      'Forget neat bell curves, unlike analyzing DNA, RNA, or proteins in Bioinformatics, Bioinformetrics keeps exposing jaw-dropping academic inequality across journals, authors, and vocabulary. Bradford (1934) showed that splitting a subfield’s papers into three equal piles blows up the journal count by 1 : k : k², exposing how a tiny core-journal monopoly hogs the field.\n\nMeanwhile, Lotka (1926) proved author productivity crashes at f(n) = C / n^α (with α ≈ 2): a tiny "invisible college" of prolific superstars writes piles of papers while most folks publish once or twice. Zipf (1949) found that same 1/r^s cliff in word frequencies, giving biomedical text miners a clean rule for filtering out generic filler.',
    formulas: [
      {
        label: 'Bradford 3-Zone Journal Ratio',
        latex: 'J_1 : J_2 : J_3 = n_0 : n_0 k : n_0 k^2',
        explanation: 'Each zone holds ~1/3 of the relevant articles, yet the journal count multiplies geometrically by k, hello, Zone 3 paywall headache!',
      },
      {
        label: 'Lotka Power Law & Log-Log Line',
        latex: 'f(n) = \\frac{f(1)}{n^{\\alpha}} \\implies \\log f(n) = \\log f(1) - \\alpha \\log n',
        explanation: 'Plot both axes on a log scale and Lotka’s steep 1/n² superstar skew snaps into a crisp straight line with negative slope −α.',
      },
    ],
    breakdowns: [
      { title: 'Library Cost Optimization', badge: 'Zones 1 + 2', detail: 'Why university librarians don’t buy every journal on Earth: locking down Zones 1 and 2 catches roughly two-thirds of top papers without going broke.' },
      { title: 'Groos Droop', badge: 'Tail Roll-Off', detail: 'Real-world publishing tea: in giant corpora, the scrappy Zone 3 tail actually droops slightly below the textbook straight line, an empirical dip named after B.C. Groos.' },
      { title: 'Invisible College', badge: 'Lotka Elite', detail: 'Lotka’s steep tail leaves an elite "invisible college" of mega-productive PIs steering grants, editorial boards, and collaboration cliques.' },
      { title: 'Zipf → TF-IDF', badge: 'BioNLP Filter', detail: 'Ultra-frequent Zipf words ("study", "cells", "the") carry zero topic gossip; the juicy mid-frequency terms hold the real scientific signal.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Sort Journals Descending', description: 'Rank every journal from the biggest article-hoarding powerhouse down to one-off niche titles.' },
      { step: 2, title: 'Split Equal Article Thirds', description: 'Chop the cumulative article pile at 33% and 67% to unmask the tiny Zone 1 cartel versus the sprawling Zone 3 tail.' },
      { step: 3, title: 'Fit Log-Log Power Slope', description: 'Take logs of author or word ranks and counts to read the power-law exponent α straight off the slope.' },
    ],
  },
  practicalExample: {
    title: 'Automated Bradford Zone Splitter (Python)',
    language: 'python',
    description: 'Slice a ranked journal list into Bradford’s three equal-article zones and calculate the journal sprawl multiplier k.',
    code: `def bradford_zones(journal_counts: list[tuple[str, int]]):
    sorted_j = sorted(journal_counts, key=lambda x: x[1], reverse=True)
    target = sum(c for _, c in sorted_j) / 3
    zones, cum = [[], [], []], 0
    for journal, count in sorted_j:
        z_idx = 0 if cum < target else (1 if cum < 2 * target else 2)
        zones[z_idx].append(journal)
        cum += count
    counts = [len(z) for z in zones]
    return counts, round(counts[1] / counts[0], 2)

sample = [("Nature", 60), ("NAR", 50), ("Bioinfo", 40)] + [(f"J{i}", 15) for i in range(10)] + [(f"P{i}", 5) for i in range(30)]
print("Zones & est k:", bradford_zones(sample))`,
    outputPreview: `Zones & est k: ([3, 10, 30], 3.33)`,
  },
  quiz: [
    {
      id: 'bm3-1',
      question: 'Under Bradford’s Law, when 3 zones yield equal numbers of articles, what is the ratio of journals?',
      options: ['1 : 1 : 1', '1 : 2 : 3', '1 : k : k²', '1 : √k : k'],
      correctIndex: 2,
      explanation: 'Bradford’s famous monopoly ratio! Every time you chase another equal third of the literature, the number of journals multiplies by k, giving that explosive 1 : k : k² spread.',
    },
    {
      id: 'bm3-2',
      question: 'With Lotka exponent α = 2 and 1,000 single-paper authors, roughly how many authors write 2 papers?',
      options: ['500', '250', '100', '2,000'],
      correctIndex: 1,
      explanation: 'Plug it right into Lotka’s inverse-square drop: f(2) = 1,000 / 2² = 1,000 / 4 = 250 two-paper authors. See how steeply the crowd thins out right after paper #1?',
    },
    {
      id: 'bm3-3',
      question: 'How does Zipf’s Law help biomedical text mining?',
      options: [
        'Translates DNA',
        'Separates ubiquitous noise stop-words from informative domain keywords',
        'Computes Impact Factor',
        'Measures graph diameter',
      ],
      correctIndex: 1,
      explanation: 'Zipf’s curve flags the top-rank filler words sitting in practically every abstract so text-mining pipelines can toss that noise and zero in on juicy domain terms.',
    },
    {
      id: 'bm3-4',
      question: 'If Core Zone 1 has 4 journals and k = 3, how many journals appear in Zones 2 and 3?',
      options: ['12 and 36', '8 and 12', '4 and 4', '16 and 64'],
      correctIndex: 0,
      explanation: 'Easy geometric jump with k = 3: Zone 2 hits 4 × 3 = 12 journals, and Zone 3 balloons to 4 × 3² = 36 journals!',
    },
  ],
};
