import type { ChapterData } from '../../types/textbook';

export const bioinfoCh09: ChapterData = {
  id: 'bioinfo-ch9',
  trackId: 'bioinformatics',
  number: 9,
  level: 'advanced',
  title: 'Decoding hidden genes with Hidden Markov Models and Viterbi search',
  shortTitle: 'HMMs & Viterbi decoding',
  subtitle:
    'Catch a shady casino dealer swapping loaded coins, and use the exact same log-space Viterbi trellis DP to hunt hidden Exons, Introns, and CpG Islands.',
  estimatedMinutes: 15,
  keywords: ['Hidden Markov Model', 'Viterbi Algorithm', 'CpG Island', 'Exon', 'Gene Prediction', 'Profile HMM'],
  sources: ['Jones & Pevzner Ch. 11', 'Haubold & Wiehe Ch. 6–7', 'Waterman Ch. 10.5'],
  visualPipeline: {
    input: 'Observed DNA + Transition/Emission Probs',
    engine: 'Log-Space Viterbi Trellis DP',
    output: 'Most Probable Hidden State Path pi*',
  },
  analogy: {
    title: 'The "Fair-Bet Casino" Loaded Coin Switcher',
    story:
      'Adapted straight from Jones & Pevzner Ch. 11: imagine sitting at a shady casino watching Heads and Tails fly across the table while the dealer covertly swaps between a Fair Coin (50% H) and a Loaded Coin (75% H). You never see the coin in their hand, you have to infer which hidden coin produced each flip!\n\nGenomes run the exact same hidden regime switch with Vol 1 Ch. 3 exons/introns and Ch. 2 CpG islands: Exons and CpG promoters skew GC-rich, while Intergenic stretches drift AT-rich, and Viterbi decodes which hidden state emitted each base.',
    keyTakeaway:
      'Viterbi runs dynamic programming across a state × position trellis in log-probability space, recovering the single best hidden Exon/Intron map without shattering on single-base wobble.',
    sceneItems: [
      { tag: 'Visible emissions', label: 'A, T, G, C nucleotides', mapsTo: 'Like Heads/Tails flashes emitted by whichever hidden genomic state is active' },
      { tag: 'Hidden regime states', label: 'Intergenic / Exon / Intron', mapsTo: 'Like Fair vs Loaded coins, each carries a distinct GC vs AT emission bias' },
      { tag: 'Sticky self-loop a_kk', label: 'Hysteresis inertia', mapsTo: 'Penalizes twitchy state jumps so one stray AT wobble base won’t shatter an exon' },
    ],
  },
  lab: {
    title: 'Interactive Viterbi Trellis & Exon Boundary Decoder',
    subtitle: 'Flip DNA bases live and tune sticky transitions to see segmentation shift across states.',
    instructions:
      'Click any base letter to toggle A/T vs G/C and watch the amber Viterbi path jump across Intergenic (I), Exon (E), and Intron (N) rows. Tune Self-Transition P and Exon GC Bias.',
    componentId: 'bioinfo-ch9',
  },
  coreConcept: {
    summary:
      'Here’s why simple sliding-window GC cutoffs fail so badly on real genes (Jones & Pevzner Ch. 11, Haubold & Wiehe Ch. 6–7, Waterman Ch. 10.5): Vol 1 Ch. 3 exon/intron boundaries are blurry, and one AT-rich wobble codon will shatter a naive threshold into chopped-up false exons.\n\nAdding Markov transition inertia turns gene segmentation into exact longest-path DP on a trellis (Viterbi), smoothing cleanly over biological noise! Even cooler, Haussler’s Profile HMMs add Match, Insert, and Delete hidden states to model whole protein families (Pfam) right across evolutionary indels.',
    formulas: [
      {
        label: 'Log-Space Viterbi Trellis Recurrence',
        latex: 'V_k(i) = \\ln e_k(x_i) + \\max_{l}\\Big( V_l(i-1) + \\ln a_{l \\to k} \\Big)',
        explanation: 'Crucial IEEE-754 survival trick: adding log-probabilities stops thousand-base likelihood products from underflowing straight to 0.0!',
      },
      {
        label: 'HMM Generative Joint Probability',
        latex: 'P(x, \\pi) = a_{0,\\pi_1} \\prod_{i=1}^{T} e_{\\pi_i}(x_i) \\, a_{\\pi_i,\\pi_{i+1}}',
        explanation: 'The joint probability of seeing bases x alongside hidden state chain pi is just the product of every transition arrow and base emission along the path.',
      },
    ],
    breakdowns: [
      { title: 'Avoiding Floating Underflow', badge: 'Log trick', detail: 'Multiply 1,000 probabilities near 0.25 and 64-bit IEEE-754 doubles collapse straight to 0.0 (0.25^1000 ≈ 10^-602), taking ln() keeps sums clean and bounded.' },
      { title: 'Viterbi vs Forward-Backward', badge: 'Max vs Sum', detail: 'Viterbi takes max() to decode one single winning state path; Forward-Backward sums() over every path to tell you posterior state confidence.' },
      { title: 'Profile HMMs (Haussler)', badge: 'Domain search', detail: 'Baking Insert and Delete states straight into the trellis lets Profile HMMs handle variable-length indels way better than flat Position Weight Matrices.' },
      { title: 'Runtime Complexity', badge: 'O(K² · T)', detail: 'For K hidden states across T bases, each trellis column only checks K incoming predecessors per state, clean O(K²·T) runtime.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Initialize Column t = 0', description: 'Seed column t = 0 with log P(start state k) + log e_k(x_0) for every hidden genomic state.' },
      { step: 2, title: 'Propagate Viterbi Columns', description: 'At each base t, pick the highest incoming (V_prev + log transition a(prev->k)), add emission log e_k(x_t), and save a backpointer.' },
      { step: 3, title: 'Backtrack Winning State Chain', description: 'Take argmax at final column T-1 and unwind backpointers backward to label Exons vs Intergenic DNA.' },
    ],
  },
  practicalExample: {
    title: '2-State CpG / Exon Log-Space Viterbi Decoder (Python)',
    language: 'python',
    description: 'Code a 2-state log-space Viterbi decoder in Python that pulls a GC-rich exon island straight out of AT-rich background DNA without float underflow.',
    code: `import math

def viterbi_2state(seq: str, stay=0.90):
    trans = [[stay, 1 - stay], [1 - stay, stay]]  # 0:AT-bg, 1:GC-exon
    emit = [
        {"A": 0.36, "T": 0.36, "G": 0.14, "C": 0.14},
        {"A": 0.12, "T": 0.12, "G": 0.38, "C": 0.38},
    ]
    T = len(seq)
    V = [[0.0] * T for _ in range(2)]
    ptr = [[0] * T for _ in range(2)]
    for s in (0, 1):
        V[s][0] = math.log(0.5) + math.log(emit[s][seq[0]])
    for t in range(1, T):
        for s in (0, 1):
            cands = [(V[p][t-1] + math.log(trans[p][s]), p) for p in (0, 1)]
            best_v, best_p = max(cands)
            V[s][t] = best_v + math.log(emit[s][seq[t]])
            ptr[s][t] = best_p
    path = [0] * T
    path[-1] = 1 if V[1][-1] > V[0][-1] else 0
    for t in range(T - 1, 0, -1):
        path[t - 1] = ptr[path[t]][t]
    return "".join("E" if s else "." for s in path)

dna = "AAATTTGCGCGCGGCGCAAA"
print("DNA   :", dna)
print("States:", viterbi_2state(dna))`,
    outputPreview: `DNA   : AAATTTGCGCGCGGCGCAAA\nStates: ......EEEEEEEEEEE...`,
  },
  quiz: [
    {
      id: 'q9-1',
      question: 'Why must realistic biological HMM Viterbi implementations accumulate log-probabilities instead of multiplying raw probabilities?',
      options: [
        'Long products of fractional emission odds underflow floating-point precision to exact 0.0',
        'Logs reverse the sequence strand',
        'Addition runs slower than exponentiation',
        'Logs eliminate hidden states',
      ],
      correctIndex: 0,
      explanation: 'Classic floating-point trap: 0.25^1000 is ~10^-602, way below a 64-bit IEEE-754 float’s minimum! Turning products into log-space sums keeps every number finite and clean.',
    },
    {
      id: 'q9-2',
      question: 'What happens to decoded exons if sticky self-transition probability a_kk is very low (~0.5)?',
      options: [
        'Decoded states flicker rapidly back and forth whenever 1–2 AT bases appear inside a GC island',
        'The whole chromosome collapses to 1 state',
        'Only stop codons emit G/C',
        'Viterbi becomes NP-complete',
      ],
      correctIndex: 0,
      explanation: 'Think of sticky self-transition a_kk as biological hysteresis: when a_kk drops near 0.5, switching states costs almost nothing, so 1–2 random AT wobble bases make predictions flicker wildly.',
    },
    {
      id: 'q9-3',
      question: 'What distinguishes a Profile HMM from a simple Position Weight Matrix (PWM)?',
      options: [
        'Profile HMMs model variable-length Insert and Delete states natively in the architecture',
        'PWMs only align RNA',
        'Profile HMMs omit match states',
        'PWMs use cubic dynamic programming',
      ],
      correctIndex: 0,
      explanation: 'Flat Position Weight Matrices lock every motif to a rigid fixed width, whereas Profile HMMs wire Insert and Delete hidden states straight into the graph so gapped homologs align smoothly.',
    },
    {
      id: 'q9-4',
      question: 'What is the time complexity of Viterbi decoding over T nucleotides with K hidden states?',
      options: ['O(K² · T)', 'O(2^T)', 'O(T²)', 'O(log K)'],
      correctIndex: 0,
      explanation: 'Just trace the nested loops in our code: T base positions along the DNA, K current states per column, and K predecessor candidates per state, clean O(K² · T) work.',
    },
  ],
};
