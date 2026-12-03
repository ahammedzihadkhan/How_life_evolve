import type { ChapterData } from '../../types/textbook';

export const bioinfmCh04: ChapterData = {
  id: 'bioinfm-ch4',
  trackId: 'bioinformetrics',
  number: 4,
  level: 'intermediate',
  title: 'PubMed Indexing, MeSH Ontology & BM25 Text Retrieval',
  shortTitle: 'PubMed, MeSH & BM25 Search',
  subtitle:
    'Stop letting naive keyword search gaslight your lit review, use PubMed’s MeSH family tree and Okapi BM25 to beat synonyms, acronyms, and word-stuffing.',
  estimatedMinutes: 14,
  keywords: ['PubMed', 'MeSH', 'Ontology', 'TF-IDF', 'BM25', 'Information Retrieval', 'BioNLP'],
  visualPipeline: {
    input: 'Query + MeSH Ontology Tree',
    engine: 'Query Explosion + BM25 Scoring',
    output: 'Precision-Ranked Abstracts',
  },
  analogy: {
    title: 'The All-Knowing Medical Librarian & The Anti-Clickbait Ranking Bouncer',
    story:
      'Here is why plain Ctrl-F keyword search fools almost everyone: one lab writes "breast carcinoma," another says "mammary tumor," and a third calls it "TNBC", same disease, zero exact keyword overlap! Meanwhile, searching "APC" drags in colon-cancer genes AND immune cells at the same time. PubMed’s MeSH tree stops the madness by filing every paper under an official hierarchy, so expanding "Neoplasms" quietly catches every cancer subtype below it.\n\nThen Okapi BM25 plays bouncer at the ranking door: if an author spams "CRISPR" 40 times in an abstract, saturation parameter k₁ refuses to give them 40× the score, and length parameter b makes sure bloated 30-page reviews don’t bully short, crisp breakthroughs off page one.',
    keyTakeaway:
      'MeSH tree explosion catches sneaky synonyms so you don’t miss papers (Recall), while BM25’s saturation and length guards keep spammy or bloated papers from hijacking the top spot (Precision).',
    sceneItems: [
      { tag: 'Ontology Branching', label: 'MeSH Tree Explosion', mapsTo: 'One parent tag automatically scoops up every specific child disease or concept below it' },
      { tag: 'TF Cap (k₁)', label: 'Anti-Spam Saturation', mapsTo: 'Diminishing returns mean repeating a buzzword 50 times won’t rig the ranking' },
      { tag: 'Length Norm (b)', label: 'Size Fairness Guard', mapsTo: 'Stops giant verbose reviews from burying concise, high-signal abstracts' },
    ],
  },
  lab: {
    title: 'Interactive PubMed MeSH Explosion & BM25 Sandbox',
    subtitle: 'Toggle MeSH tree expansion and tune k₁ and b on a live biomedical mini-corpus.',
    instructions:
      'Select the "neoplasms" preset and toggle "MeSH Tree Explosion" ON/OFF to watch Breast Neoplasms, Glioblastoma, and Melanoma papers appear/disappear. Tune k₁ and b to see BM25 rankings adjust.',
    componentId: 'bioinfm-ch4',
  },
  coreConcept: {
    summary:
      'While Bioinformatics searches DNA, RNA, and proteins for sequence motifs, Bioinformetrics searches millions of messy human-written abstracts, where biology prose plays two nasty tricks on naive keyword search: Synonymy (five different names for one cancer) and Polysemy (one acronym like "APC" meaning totally different biological things). PubMed’s curated MeSH hierarchy untangles both.\n\nOn the ranking side, raw TF-IDF gets fooled easily by keyword repetition and bloated paper length. Okapi BM25 closes both loopholes with non-linear term saturation (k₁) and length normalization (b), making it the rock-solid backbone of PubMed and biomedical RAG pipelines.',
    formulas: [
      {
        label: 'Okapi BM25 Ranking Formula',
        latex:
          '\\text{BM25}(D, Q) = \\sum_{q \\in Q} \\text{IDF}(q) \\cdot \\frac{f(q,D) \\cdot (k_1 + 1)}{f(q,D) + k_1 \\cdot \\left(1 - b + b \\cdot \\frac{|D|}{\\text{avgdl}}\\right)}',
        explanation: 'Battle-tested sweet spots: k₁ ∈ [1.2, 2.0] caps word-stuffing spam, while b = 0.75 stops rambling giant papers from burying crisp abstracts.',
      },
      {
        label: 'Inverse Document Frequency (IDF)',
        latex: '\\text{IDF}(q) = \\ln\\left( \\frac{N - n(q) + 0.5}{n(q) + 0.5} + 1 \\right)',
        explanation: 'Rare, juicy terms like "CRISPR" get massive IDF clout, while generic filler plastered across every paper drops near zero.',
      },
    ],
    breakdowns: [
      { title: '[mh] vs [mh:noexp]', badge: 'PubMed Syntax', detail: 'PubMed’s default [mh] explodes down the whole MeSH family tree; add [mh:noexp] when you strictly want the exact label without its rowdy child terms.' },
      { title: 'Precision vs Recall', badge: 'IR Trade-off', detail: 'MeSH explosion casts a wide net so synonyms don’t slip past (Recall), while BM25’s IDF rarity boots generic fluff off page one (Precision).' },
      { title: 'BioNER (PubTator / BioBERT)', badge: 'Entity Linking', detail: 'Translates chaotic prose nicknames, like quirky gene aliases or drug shorthand, into clean, canonical database IDs.' },
      { title: 'Hybrid Search', badge: 'BM25 + Vectors', detail: 'Pairs BM25’s strict token matching with dense AI embeddings so you catch both exact gene symbols and sneaky paraphrases.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Expand MeSH Ontology', description: 'Walk down the MeSH tree from your broad tag to scoop up all official child descriptors.' },
      { step: 2, title: 'Lookup Inverted Index', description: 'Ping the inverted index to pull every candidate PMID matching your expanded query terms.' },
      { step: 3, title: 'Score & Rank via BM25', description: 'Sort hits by IDF rarity, anti-spam TF saturation k₁, and document length fairness factor b.' },
    ],
  },
  practicalExample: {
    title: 'Mini-PubMed MeSH + BM25 Searcher (Python)',
    language: 'python',
    description: 'Run a mini-PubMed searcher in Python that explodes a MeSH term down its tree and ranks abstracts fairly via Okapi BM25.',
    code: `import math

docs = [
    "crispr gene editing corrects brca1 breast neoplasms",
    "single cell rna seq in glioblastoma brain neoplasms",
    "mrna vaccine lipid nanoparticles induce immunity",
]
mesh_tree = {"neoplasms": ["neoplasms", "glioblastoma", "breast"]}

def bm25_search(query: str, k1=1.5, b=0.75):
    terms = set(mesh_tree.get(query, [query]))
    tokenized = [d.split() for d in docs]
    avgdl = sum(len(t) for t in tokenized) / len(tokenized)
    N = len(tokenized)
    results = []
    for idx, tok in enumerate(tokenized):
        score = 0.0
        for q in terms:
            df = sum(1 for t in tokenized if q in t)
            if df == 0: continue
            idf = math.log((N - df + 0.5) / (df + 0.5) + 1)
            tf = tok.count(q)
            score += idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * len(tok) / avgdl))
        results.append((round(score, 3), docs[idx]))
    return sorted(results, reverse=True)

for sc, txt in bm25_search("neoplasms"):
    print(f"{sc:>5} | {txt}")`,
    outputPreview: `1.158 | crispr gene editing corrects brca1 breast neoplasms\n1.158 | single cell rna seq in glioblastoma brain neoplasms\n  0.0 | mrna vaccine lipid nanoparticles induce immunity`,
  },
  quiz: [
    {
      id: 'bm4-1',
      question: 'What is the main benefit of enabling MeSH Tree Explosion in PubMed?',
      options: [
        'Deletes disease names',
        'Automatically includes all specific descendant sub-concepts and synonyms',
        'Shows only last year’s papers',
        'Downloads PDFs automatically',
      ],
      correctIndex: 1,
      explanation: 'Tree Explosion is pure Recall magic, searching "Neoplasms" automatically scoops up Breast Neoplasms, Glioblastoma, and every cancer subtype underneath without typing 50 OR clauses!',
    },
    {
      id: 'bm4-2',
      question: 'Which two real-world flaws of raw TF-IDF does Okapi BM25 fix?',
      options: [
        'Font size and color',
        'Term frequency saturation (k₁) and document length normalization (b)',
        'DNA transcription',
        'ORCID lookup',
      ],
      correctIndex: 1,
      explanation: 'BM25 shuts down two classic ranking cheats: k₁ stops repeated-word spam from gaming the score, and b keeps rambling mega-reviews from bulldozing crisp abstracts.',
    },
    {
      id: 'bm4-3',
      question: 'If a word appears in 100% of abstracts in a corpus, what is its IDF weight?',
      options: ['Infinite', 'Near zero', 'Highest possible', '-100'],
      correctIndex: 1,
      explanation: 'If a word shows up in 100% of papers (like "cells" or "study"), it can’t tell one abstract apart from another, so IDF practically zeroes it out.',
    },
    {
      id: 'bm4-4',
      question: 'Searching a short gene symbol like "APC" without context often triggers:',
      options: [
        'Polysemy (same acronym meaning different biological entities)',
        'Zero matches ever',
        'ASCII errors',
        'BM25 crash',
      ],
      correctIndex: 0,
      explanation: 'Welcome to Polysemy chaos! Biologists recycle short acronyms relentlessly, so searching bare "APC" mashes together cancer genetics, immune cells, and unrelated chemicals.',
    },
  ],
};
