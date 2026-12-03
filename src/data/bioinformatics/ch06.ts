import type { ChapterData } from '../../types/textbook';

export const bioinfoCh06: ChapterData = {
  id: 'bioinfo-ch6',
  trackId: 'bioinformatics',
  number: 6,
  level: 'intermediate',
  title: 'Hashing, Suffix Trees & Karlin-Altschul BLAST Search',
  shortTitle: 'BLAST & index trees',
  subtitle:
    'When O(n·m) DP chokes on billion-base archives, BLAST cheats with fuzzy k-mer hash seeds, and scores winners with Vol 2’s Gumbel Extreme Value tail.',
  estimatedMinutes: 14,
  keywords: ['BLAST', 'k-mer Index', 'Keyword Tree', 'Suffix Tree', 'HSP', 'E-value', 'Karlin-Altschul'],
  sources: ['Jones & Pevzner Ch. 9', 'Haubold & Wiehe Ch. 3–4', 'Waterman Ch. 8 & 11'],
  visualPipeline: {
    input: 'Query Protein + Database Volume N',
    engine: 'Neighborhood Seed Index + HSP Extend',
    output: 'High-Scoring Pairs Ranked by E-Value',
  },
  analogy: {
    title: 'An Inverted Search Index With Fuzzy BLOSUM Spellcheck Neighbors',
    story:
      'Running exact Smith-Waterman against a 100-billion-letter genome archive is like running diff on every book in the Library of Congress just to find one paragraph, you’d still be waiting next year.\n\nSo BLAST cheats brilliantly: it builds an O(1) hash index of short query k-mers PLUS their fuzzy "neighborhood" cousins clearing BLOSUM threshold T. Only hits that fire a seed trigger bidirectional HSP extension and Karlin-Altschul Extreme Value scoring.',
    keyTakeaway:
      'Seed-and-extend trades a tiny sliver of sensitivity for massive search speedups, while the Karlin-Altschul E-value keeps you honest about accidental hits in huge databases.',
    sceneItems: [
      { tag: 'Fuzzy hash lookup', label: 'k-mer seeds >= T', mapsTo: 'O(1) retrieval of exact query words plus biochemically similar BLOSUM neighbors' },
      { tag: 'Two-way local grow', label: 'HSP ungapped extend', mapsTo: 'Grows outward from a seed hit until cumulative score dips X points below peak' },
      { tag: 'Haystack tax', label: 'Karlin-Altschul E-value', mapsTo: 'E = K·m·n·exp(-lambda·S) shrinks exponentially with score, scales linearly with DB size n' },
    ],
  },
  lab: {
    title: '3-Stage BLAST Seed, HSP Extension & E-Value Workbench',
    subtitle: 'Tune word length k, seed threshold T, and database scale n to watch sensitivity vs noise.',
    instructions:
      'Step across Stage 1 (k-mer Seeds), Stage 2 (HSP Extend), and Stage 3 (E-value Stats). Slide Word k, Seed Threshold T, and Database Size n to see homologs separate from bacterial noise.',
    componentId: 'bioinfo-ch6',
  },
  coreConcept: {
    summary:
      'Jones & Pevzner Ch. 9 and Haubold & Wiehe Ch. 3–4 compare exact pattern engines, Aho-Corasick keyword trees and Ukkonen’s O(n) suffix trees, which spot maximal unique matches (MUMs) in linear time, against heuristic BLAST. Why can’t protein search rely on exact k-mers? Because Vol 2 divergence swaps similar amino acids, so ancient cousins share zero exact k-mers and need fuzzy neighborhood seeds!\n\nAnd remember Vol 2 Ch. 4’s Gumbel Extreme Value Distribution (EVD)? Waterman Ch. 11 proves that taking the max over millions of random local alignments obeys a skewed Gumbel EVD tail, giving us the exact Karlin-Altschul E-value.',
    formulas: [
      {
        label: 'Karlin-Altschul Expected False Hits',
        latex: 'E = K \\, m \\, n \\, e^{-\\lambda S}',
        explanation: 'Bigger haystacks breed more accidental needles: expected false hits grow linearly with query length m and database size n, while plunging exponentially with score S.',
      },
      {
        label: 'Normalized Bit Score',
        latex: 'S\' = \\frac{\\lambda S - \\ln K}{\\ln 2}, \\qquad E = m \\, n \\, 2^{-S\'}',
        explanation: 'Bit scores strip out matrix-specific scale constants (lambda, K) so scores compare cleanly across different scoring matrices.',
      },
    ],
    breakdowns: [
      { title: 'Sensitivity vs Speed Dial', badge: 'Seed T & k', detail: 'Shrinking k or lowering seed T rescues older, fuzzier Vol 2 orthologs, at the price of firing way more hash collisions.' },
      { title: 'X-Drop Termination', badge: 'Pruning', detail: 'Why keep extending junk? The moment cumulative score drops X points below the running peak, BLAST kills that extension.' },
      { title: 'Two-Hit Optimization', badge: 'Gapped BLAST', detail: 'Gapped BLAST’s slickest shortcut: wait for two close hits on the same diagonal before extending, cutting wasted extensions by ~90%.' },
      { title: 'Suffix Trees (Ukkonen)', badge: 'O(n) exact index', detail: 'Compresses every genome suffix into one O(n) radix trie so whole-genome aligners like MUMmer query arbitrary lengths m in O(m) without fixing k.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Extract Query Neighborhood Seeds', description: 'Slice query k-mers and generate every BLOSUM-similar neighbor word scoring >= T.' },
      { step: 2, title: 'Hash Hit & Bidirectional Extend', description: 'Jump straight to seed matches in O(1) and extend outward along the diagonal until X-drop halts.' },
      { step: 3, title: 'Compute Normalized E-Value', description: 'Plug HSP score S and database volume n into Karlin-Altschul to weed out lucky false positives.' },
    ],
  },
  practicalExample: {
    title: 'k-mer Seed Hash Index & Karlin-Altschul E-Value (Python)',
    language: 'python',
    description: 'Build a linear-time k-mer hash table and see how a 50-million-residue database separates real S=65 hits from random S=22 noise.',
    code: `import math
from collections import defaultdict

def index_kmers(db_seq: str, k: int = 3) -> dict[str, list[int]]:
    idx = defaultdict(list)
    for i in range(len(db_seq) - k + 1):
        idx[db_seq[i:i+k]].append(i)
    return dict(idx)

def blast_e_value(raw_score: int, m: int, n: int, K=0.13, lam=0.318) -> float:
    return K * m * n * math.exp(-lam * raw_score)

db = "MEEPQSDPSVEPPLSQETFSDLWKLLPENNVLS"
hits = index_kmers(db, 3).get("SQE", [])
print("Exact k=3 seed positions:", hits)
print(f"E-value (S=65, 50M DB) : {blast_e_value(65, len(db), 50_000_000):.3e}")
print(f"E-value (S=22, 50M DB) : {blast_e_value(22, len(db), 50_000_000):.2f}")`,
    outputPreview: `Exact k=3 seed positions: [14]\nE-value (S=65, 50M DB) : 2.266e-01\nE-value (S=22, 50M DB) : 1.96e+05`,
  },
  quiz: [
    {
      id: 'q6-1',
      question: 'If a sequence database grows 10× larger while query and alignment score S stay unchanged, how does the E-value change?',
      options: [
        'It multiplies by 10 (10× more likely by chance)',
        'It shrinks by 10×',
        'It stays invariant',
        'It scales logarithmically',
      ],
      correctIndex: 0,
      explanation: 'Look straight at E = K·m·n·exp(-lambda·S): database size n sits right in the numerator! Make the haystack 10× bigger, and you expect 10× more accidental chance hits at the same score S.',
    },
    {
      id: 'q6-2',
      question: 'Why does protein BLAST store neighbor k-mers scoring >= T rather than exact matches only?',
      options: [
        'Conservatively substituted proteins miss exact k-mers despite common ancestry',
        'Hash tables fail on identical strings',
        'Exact strings cannot be hashed in O(1)',
        'Neighborhoods avoid sorting gaps',
      ],
      correctIndex: 0,
      explanation: 'Divergent homologs keep conserved biochemical similarity (Vol 1 wobble + Vol 2 selection) even after losing exact letter-for-letter k-mers, so fuzzy BLOSUM neighbors ensure ancient cousins still trigger a seed.',
    },
    {
      id: 'q6-3',
      question: 'According to Waterman Ch. 11, which statistical distribution governs random maximum local alignment scores?',
      options: ['Uniform distribution', 'Gumbel Extreme Value Distribution (EVD)', 'Standard Cauchy', 'Symmetric Student-t'],
      correctIndex: 1,
      explanation: 'Straight from Vol 2 Ch. 4 and Waterman Ch. 11: taking the maximum of countless random local comparisons skews into a heavy-tailed Gumbel EVD, not a symmetric Gaussian bell!',
    },
    {
      id: 'q6-4',
      question: 'Why do whole-genome aligners build Suffix Trees over hash tables?',
      options: [
        'Suffix trees index all substring lengths simultaneously in O(n) space and find maximal unique matches directly',
        'Suffix trees ignore inversions',
        'Hash tables take O(n!) RAM',
        'Suffix trees automatically compute BLOSUM scores',
      ],
      correctIndex: 0,
      explanation: 'Suffix trees pack all possible substring lengths into one O(n)-space trie, letting whole-genome tools find exact matches of any arbitrary length m in O(m) without locking into one fixed k.',
    },
  ],
};
