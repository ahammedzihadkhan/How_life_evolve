import type { ChapterData } from '../../types/textbook';

export const bioinfmCh06: ChapterData = {
  id: 'bioinfm-ch6',
  trackId: 'bioinformetrics',
  number: 6,
  level: 'advanced',
  title: 'Co-Citation, Bibliographic Coupling & Science Mapping',
  shortTitle: 'Co-Citation & Science Mapping',
  subtitle:
    'Draw the hidden map of biology, see how VOSviewer keyword and citation clusters separate rival tribes using Coupling, Co-Citation, and similarity normalization.',
  estimatedMinutes: 15,
  keywords: ['Co-citation', 'Bibliographic Coupling', 'Science Mapping', 'VOSviewer', 'Jaccard', 'Cosine'],
  visualPipeline: {
    input: 'Paper-to-Reference Matrix A',
    engine: 'A·Aᵀ / Aᵀ·A + VOS Similarity',
    output: '2D Thematic Cluster Map',
  },
  analogy: {
    title: 'Classmates Reading the Same Textbooks vs Future Crowds Pairing Classic Legends',
    story:
      'Think of two 2021 structural-biology rivals, AlphaFold2 and RoseTTAFold, citing the exact same stack of foundational references. That is Bibliographic Coupling, looking backward at shared past reading lists, frozen forever the second a paper prints.\n\nNow fast-forward to 2025: thousands of new single-cell and RNA-seq studies keep citing DESeq2 and Seurat side by side. Neither paper had to predict the future, later scientists paired them together! That is Co-Citation, a living map that shifts as paradigms rise and fall, turning into those colorful VOSviewer keyword and citation clusters once we normalize away giant-review bias.',
    keyTakeaway:
      'Bibliographic Coupling clusters brand-new zero-citation papers immediately using their reference lists; Co-Citation watches future authors vote on which classic pillars belong together.',
    sceneItems: [
      { tag: 'Shared Past Refs', label: 'Bibliographic Coupling', mapsTo: 'Static similarity baked in at publication, perfect for clustering hot preprints with 0 cites' },
      { tag: 'Shared Future Citers', label: 'Co-Citation', mapsTo: 'Dynamic pairing driven by newer papers, reveals how VOSviewer topic clusters shift over decades' },
      { tag: 'Association Strength', label: 'VOS Normalization', mapsTo: 'Keeps massive 300-reference review articles from warping the entire cluster map' },
    ],
  },
  lab: {
    title: 'Co-Citation, Coupling & VOS Cluster Map Lab',
    subtitle: 'Switch between Coupling and Co-Citation modes, normalize similarity, and filter clusters.',
    instructions:
      'Toggle between Bibliographic Coupling and Co-Citation and watch how cross-cluster bridge C5 links AI-Structure and Genomics! Click any edge to inspect shared papers.',
    componentId: 'bioinfm-ch6',
  },
  coreConcept: {
    summary:
      'Instead of clustering DNA, RNA, or protein expression in Bioinformatics, Bioinformetrics draws 2D atlas maps of biology’s intellectual tribes, those iconic VOSviewer rainbow clusters of keywords and citations! Start with one binary paper-by-reference matrix A: multiplying A·Aᵀ gives Bibliographic Coupling (Kessler, 1963), while multiplying Aᵀ·A gives Co-Citation (Small, 1973).\n\nRaw overlap counts come with a sneaky trap, though: massive review articles with giant bibliographies or thousands of citations would warp every cluster toward themselves. That is why VOSviewer and CiteSpace normalize via Cosine, Jaccard, or Association Strength before carving out communities with Leiden modularity.',
    formulas: [
      {
        label: 'VOS Association Strength & Cosine Similarity',
        latex: 's_{ij} = \\frac{c_{ij}}{w_i w_j / (2m)}, \\qquad \\text{Cosine}(A, B) = \\frac{|S_A \\cap S_B|}{\\sqrt{|S_A| \\cdot |S_B|}}',
        explanation: 'Divides shared edge counts c_ij by node sizes w_i and w_j so giant review papers don’t hog every cluster link.',
      },
      {
        label: 'Modularity Resolution Objective',
        latex: 'Q = \\frac{1}{2m} \\sum_{i,j} \\left[ A_{ij} - \\gamma \\frac{k_i k_j}{2m} \\right] \\delta(c_i, c_j)',
        explanation: 'Resolution knob γ controls zoom: crank γ up to slice big broad continents into tighter, fine-grained sub-clusters.',
      },
    ],
    breakdowns: [
      { title: 'Cold-Start New Papers', badge: 'Coupling Wins', detail: 'Brand-new preprints sit at zero citations, leaving Co-Citation blind, but their outgoing reference list already unlocks instant Coupling clusters.' },
      { title: 'Matrix Symmetry', badge: 'A·Aᵀ vs Aᵀ·A', detail: 'Same exact bipartite citation graph viewed from opposite sides: who you cite in the past vs who cites you together later.' },
      { title: 'VOS Layout Mapping', badge: '2D Projection', detail: 'VOSviewer’s spatial engine pulls cozy, tightly linked papers and keywords into colored islands while shoving unrelated tribes apart.' },
      { title: 'Auto-Labeling Clusters', badge: 'LLR / TF-IDF', detail: 'Names each VOSviewer blob automatically by pulling the sharpest, most distinctive noun phrases out of that cluster’s titles and abstracts.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Build Citation Matrix A', description: 'Encode every paper-to-reference citation link into matrix A.' },
      { step: 2, title: 'Normalize Pairwise Similarity', description: 'Normalize A·Aᵀ or Aᵀ·A with Cosine or VOS Association Strength to tame huge bibliographies.' },
      { step: 3, title: 'Cluster & Project 2D Map', description: 'Run modularity clustering and project the communities onto a colorful 2D VOS map.' },
    ],
  },
  practicalExample: {
    title: 'Jaccard & Cosine Citation Similarity (Python)',
    language: 'python',
    description: 'Measure Jaccard and Cosine coupling scores in Python to watch AlphaFold2 and RoseTTAFold cluster together while DESeq2 sits apart.',
    code: `import math

def sim_scores(a: set[str], b: set[str]) -> dict:
    shared = len(a & b)
    return {
        "shared": shared,
        "jaccard": round(shared / len(a | b), 3),
        "cosine": round(shared / math.sqrt(len(a) * len(b)), 3),
    }

af2 = {"R1", "R2", "R3", "R4"}
rosetta = {"R1", "R2", "R3", "R5"}
deseq2 = {"R7", "R8", "R9"}
print("AF2 vs RoseTTA:", sim_scores(af2, rosetta))
print("AF2 vs DESeq2 :", sim_scores(af2, deseq2))`,
    outputPreview: `AF2 vs RoseTTA: {'shared': 3, 'jaccard': 0.6, 'cosine': 0.75}\nAF2 vs DESeq2 : {'shared': 0, 'jaccard': 0.0, 'cosine': 0.0}`,
  },
  quiz: [
    {
      id: 'bm6-1',
      question: 'What distinguishes Bibliographic Coupling from Co-Citation?',
      options: [
        'Coupling shares past references (static); Co-Citation shares future citing papers (dynamic)',
        'Coupling is for books only',
        'They are identical',
        'Co-Citation never changes over time',
      ],
      correctIndex: 0,
      explanation: 'Think of time direction! Bibliographic Coupling looks backward at shared reference lists (frozen forever once published), whereas Co-Citation looks forward as future crowds pair classics together.',
    },
    {
      id: 'bm6-2',
      question: 'Which approach maps papers published last month with zero citations yet?',
      options: ['Co-Citation', 'Bibliographic Coupling', '10-yr Mean', 'h-index'],
      correctIndex: 1,
      explanation: 'Zero citations? No problem for Bibliographic Coupling, even last month’s brand-new preprint already carries its own outgoing reference list ready to cluster!',
    },
    {
      id: 'bm6-3',
      question: 'Why normalize raw shared counts with Cosine or Association Strength?',
      options: [
        'To remove size bias from papers with huge bibliographies or citation counts',
        'To zero out scores',
        'To force 1 cluster',
        'To strip figures',
      ],
      correctIndex: 0,
      explanation: 'Normalization is our anti-bully shield: without it, one massive 400-reference review article would warp every distance on the VOSviewer cluster map.',
    },
    {
      id: 'bm6-4',
      question: 'Increasing modularity resolution γ causes:',
      options: ['Smaller, more granular sub-clusters', 'Merging into 1 cluster', 'Edge deletion', 'Zero degree'],
      correctIndex: 0,
      explanation: 'Cranking γ higher makes the community detector pickier, slicing big broad fields into tighter, specialized sub-clusters.',
    },
  ],
};
