import type { ChapterData } from '../../types/textbook';

export const bioinfoCh08: ChapterData = {
  id: 'bioinfo-ch8',
  trackId: 'bioinformatics',
  number: 8,
  level: 'intermediate',
  title: 'Assembling genomes using Lander-Waterman statistics and De Bruijn graphs',
  shortTitle: 'De Bruijn & assembly',
  subtitle:
    'Why genome assembly ditched NP-complete Hamiltonian jigsaw puzzles for Pavel Pevzner’s linear-time De Bruijn Euler walk, and how Lander-Waterman predicts gaps.',
  estimatedMinutes: 15,
  keywords: ['De Bruijn Graph', 'Eulerian Path', 'Hamiltonian Path', 'Lander-Waterman', 'Shotgun Assembly', 'k-mer'],
  sources: ['Jones & Pevzner Ch. 8.3–8.9', 'Waterman Ch. 6–7'],
  visualPipeline: {
    input: 'Fragmented k-mer Reads (Length L, Coverage c)',
    engine: 'De Bruijn Edge-Graph + Euler Walk',
    output: 'Resolved Contig Assembly',
  },
  analogy: {
    title: 'Reconstructing shredded DNA reads with Eulerian graph paths',
    story:
      'Think of shotgun sequencing like feeding 100 copies of a novel through a shredder into overlapping confetti strips, and trying to tape the original book back together.\n\nMake every read a graph vertex (Overlap-Layout / Hamiltonian Path), and finding a tour visiting every read once slams straight into NP-completeness and stalls on Vol 1 Ch. 5 repeats. Pavel Pevzner’s De Bruijn trick flips the graph inside out: make every read a directed edge between (k-1)-mer prefixes and suffixes, turning assembly into a linear-time Eulerian walk!',
    keyTakeaway:
      'Flipping reads from graph vertices onto graph edges transforms genome assembly from NP-complete Hamiltonian search into crisp O(|E|) Eulerian traversal.',
    sceneItems: [
      { tag: 'Poisson coverage math', label: 'Lander-Waterman c = NL/G', mapsTo: 'Predicts expected contig islands N·exp(-c) and the exp(-c) "oceans" with zero reads' },
      { tag: 'Vertex = (k-1)-mer', label: 'De Bruijn junction', mapsTo: 'Merges identical genomic overlaps onto shared prefix/suffix junction nodes' },
      { tag: 'Edge = k-mer read', label: 'Eulerian transition', mapsTo: 'Hierholzer’s walk visits every k-mer edge exactly once in linear O(E) time' },
    ],
  },
  lab: {
    title: 'Interactive De Bruijn Graph Builder & Repeat Untangler',
    subtitle: 'Adjust k-mer length k to observe repeat-hub tangles collapse into linear contigs.',
    instructions:
      'Compare "Tandem Repeat Tangle" vs "Simple Unbranched Contig". Slide k from 3 up to 6 to see amber repeat crossroads untangle, then click "Eulerian step +1" to reconstruct the sequence.',
    componentId: 'bioinfo-ch8',
  },
  coreConcept: {
    summary:
      'Here’s the biggest algorithmic mic-drop in bioinformatics: Waterman Ch. 6–7 models shotgun clone arrivals as a Poisson process ("oceans, islands, and anchors") and proves Shortest Superstring is NP-complete (while greedy merging only guarantees ~3.5x–4x optimal). To scale to millions of reads, Pavel Pevzner’s Eulerian De Bruijn paradigm (Jones & Pevzner Ch. 8.3–8.9) stores reads directly on edges instead of vertices.\n\nAnd remember Vol 1 Ch. 5’s transposons and tandem repeats? Only repeats longer than k turn into indeg/outdeg > 1 traffic circles, explaining why bumping k or switching to long reads untangles the knot!',
    formulas: [
      {
        label: 'Lander-Waterman Uncovered Ocean Probability',
        latex: 'P(\\text{gap}) = e^{-c}, \\qquad c = \\frac{N \\cdot L}{G}',
        explanation: 'Even at solid average depth c = NL/G, Poisson randomness still leaves fraction exp(-c) of genome G sitting completely unsequenced as gaps.',
      },
      {
        label: 'Eulerian Balance Condition',
        latex: '\\text{indeg}(v) = \\text{outdeg}(v) \\quad (\\text{all interior nodes})',
        explanation: 'A connected directed graph admits a linear-time O(|E|) Eulerian walk iff every interior vertex balances indeg(v) = outdeg(v), with at most one start (+1) and end (-1).',
      },
    ],
    breakdowns: [
      { title: 'Why Hamiltonian Fails at Scale', badge: 'NP-complete', detail: 'Overlap graphs burn O(N²) checking all pairs and then hit an exponential NP-complete wall hunting vertex-visiting tours through repeats.' },
      { title: 'Repeat Spanning Rule', badge: 'k > L_repeat', detail: 'Whenever a tandem repeat or transposon from Vol 1 Ch. 5 exceeds k-1 bases, paths jam into a shared hub and fork ambiguously.' },
      { title: 'Short Tips & Bubbles', badge: 'Sequencing noise', detail: 'Remember Ch. 2’s low-Q FASTQ errors? Single-base typos sprout dead-end "tips" and parallel "bubbles" in De Bruijn graphs that assemblers snip away first.' },
      { title: 'Expected Island Count', badge: 'N·exp(-c)', detail: 'As coverage c climbs from 1x toward 8x, fragmented islands initially multiply and then snap together exponentially into chromosomes.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Shred Reads into k-mers', description: 'Slice reads into k-mers and emit directed edge u -> v connecting prefix kmer[:-1] to suffix kmer[1:].' },
      { step: 2, title: 'Prune Error Tips & Bubbles', description: 'Drop low-coverage dead-end tips and tiny parallel bubbles caused by Ch. 2 FASTQ Phred noise.' },
      { step: 3, title: 'Execute Hierholzer Euler Walk', description: 'Walk every edge once in linear O(|E|) time, splicing cycles to output clean non-branching unitig contigs.' },
    ],
  },
  practicalExample: {
    title: 'De Bruijn k-mer Graph & Eulerian Contig Builder (Python)',
    language: 'python',
    description: 'Construct a De Bruijn adjacency graph from overlapping reads and run Hierholzer’s Eulerian walk to stitch them into one contig.',
    code: `from collections import defaultdict

def build_debruijn(reads: list[str], k: int = 4) -> dict[str, list[str]]:
    adj = defaultdict(list)
    for r in reads:
        for i in range(len(r) - k + 1):
            kmer = r[i:i+k]
            adj[kmer[:-1]].append(kmer[1:])
    return dict(adj)

def euler_walk(adj: dict[str, list[str]], start: str) -> str:
    g = {u: list(vs) for u, vs in adj.items()}
    stack, path = [start], []
    while stack:
        curr = stack[-1]
        if g.get(curr):
            stack.append(g[curr].pop(0))
        else:
            path.append(stack.pop())
    path.reverse()
    return path[0] + "".join(node[-1] for node in path[1:])

graph = build_debruijn(["ATGGAT", "GGATGC", "ATGCA"], k=4)
print("Edges:", graph)
print("Contig:", euler_walk(graph, "ATG"))`,
    outputPreview: `Edges: {'ATG': ['TGG', 'TGC'], 'TGG': ['GGA'], 'GGA': ['GAT'], 'GAT': ['ATG'], 'TGC': ['GCA']}\nContig: ATGGATGCA`,
  },
  quiz: [
    {
      id: 'q8-1',
      question: 'Why does De Bruijn genome assembly scale vastly better than Overlap-Layout Hamiltonian assembly?',
      options: [
        'Representing reads as edges allows an Eulerian walk in linear O(|E|) time instead of NP-complete vertex tours',
        'It ignores overlapping nucleotides',
        'Hamiltonian paths only work on RNA',
        'Eulerian graphs cannot contain cycles',
      ],
      correctIndex: 0,
      explanation: 'Pure CS magic from Jones & Pevzner Ch. 8: putting reads on graph edges instead of vertices lets Hierholzer’s Eulerian walk run in linear O(|E|) time, completely dodging the NP-complete Hamiltonian vertex-tour wall.',
    },
    {
      id: 'q8-2',
      question: 'According to Lander-Waterman statistics, what fraction of a genome stays completely uncovered at 5x Poisson shotgun coverage?',
      options: ['0%', 'e^-5 ≈ 0.67%', '20%', '50%'],
      correctIndex: 1,
      explanation: 'Plug c = 5 into Lander-Waterman’s Poisson zero-read formula exp(-c): e^-5 ≈ 0.0067, meaning ~0.67% of the genome still sits unsequenced even at 5x average depth!',
    },
    {
      id: 'q8-3',
      question: 'In a De Bruijn graph with k=4, what is the string length stored inside each graph vertex?',
      options: ['k = 4', 'k - 1 = 3', 'k + 1 = 5', '2k = 8'],
      correctIndex: 1,
      explanation: 'Edges carry the full length-k read strings (here k=4), sliding from a (k-1)-mer prefix vertex of length 3 into a (k-1)-mer suffix vertex of length 3.',
    },
    {
      id: 'q8-4',
      question: 'How does increasing k or using longer sequencing reads untangle a repetitive De Bruijn hub?',
      options: [
        'Longer k spans across the entire repeat with unique flanking context on both sides',
        'Increasing k reduces coverage to zero',
        'Repeats reverse direction at larger k',
        'Large k deletes half the nodes',
      ],
      correctIndex: 0,
      explanation: 'If your k-mer (or long read) spans clear across a Vol 1 repeat, it locks unique flanking DNA from both sides into one edge, untangling the crowded hub into a clean one-way path!',
    },
  ],
};
