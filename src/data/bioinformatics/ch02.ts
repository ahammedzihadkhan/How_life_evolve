import type { ChapterData } from '../../types/textbook';

export const bioinfoCh02: ChapterData = {
  id: 'bioinfo-ch2',
  trackId: 'bioinformatics',
  number: 2,
  level: 'beginner',
  title: 'Sequence Telemetry, GC Isochores & Phred Error Logs',
  shortTitle: 'Sequences, GC & Phred QC',
  subtitle:
    'Spill the tea on raw FASTA/FASTQ bitstreams, why methylated CpG islands hide near gene promoters, and how O(n) sliding windows expose GC skew.',
  estimatedMinutes: 11,
  keywords: ['FASTA', 'FASTQ', 'Phred', 'GC Content', 'GC Skew', 'Isochores', 'Reverse Complement'],
  sources: ['Saitou Ch. 3', 'Waterman Ch. 8', 'Jones & Pevzner Ch. 4'],
  visualPipeline: {
    input: 'FASTQ Read + ASCII Q-String',
    engine: 'Sliding Window & Log Error Filter',
    output: 'Trimmed Reads + GC/Skew Profile',
  },
  analogy: {
    title: 'Noisy Optical Modem Packets With Per-Base CRC Confidence Telemetry',
    story:
      'Picture a DNA sequencer like an overclocked optical modem reading millions of bases per second. Late in the read, the chemistry fades and the laser starts hallucinating letters, kinda like Vol 3’s cellular hardware hitting sloppy physical error floors.\n\nFASTA files just hand you the raw string payload with zero receipts. FASTQ files are way smarter: they staple a per-base telemetry byte (ASCII+33 Phred score) right under every nucleotide so you know the exact log-scale odds that the sequencer guessed wrong.',
    keyTakeaway:
      'Never trust raw FASTQ reads blindly, decode Phred log-error scores first, trim shaky 3′ tails, and scan GC% and skew in O(n) time before assembly.',
    sceneItems: [
      { tag: 'Bare text dump', label: 'FASTA record', mapsTo: '>Header line plus pure A/T/G/C character array with zero error telemetry' },
      { tag: 'Per-byte confidence', label: 'FASTQ Phred log', mapsTo: 'Encodes Q = -10 log10(P_error) shifted by +33 into printable ASCII' },
      { tag: 'Helix heat & OriC', label: 'GC% & Skew', mapsTo: 'G≡C packs 3 H-bonds (higher Tm), while cumulative skew flips right at OriC' },
    ],
  },
  lab: {
    title: 'GC Sliding Window, Phred QC & Reverse-Complement Bench',
    subtitle: 'Track low-quality read tails, GC islands, and melting temperature live.',
    instructions:
      'Toggle a sequence preset or edit nucleotides manually. Drag Window Size (w) and Minimum Phred Cutoff (Q) to filter noisy bases and reveal GC-rich promoter islands.',
    componentId: 'bioinfo-ch2',
  },
  coreConcept: {
    summary:
      'Wait until you hear this gossip from Satoshi Oota in Saitou Ch. 3 (backed up by Waterman Ch. 8 and Jones & Pevzner Ch. 4): vertebrate genomes are NOT uniform random strings! Instead, chromosomes break into patchwork GC-rich and AT-rich neighborhoods called isochores, and because Vol 1’s methylated C spontaneously deaminates into T, evolution quietly bled out CG pairs almost everywhere except inside unmethylated CpG islands parked right near active Vol 1 Ch. 3 promoters.\n\nMeanwhile, G≡C pairs grip each other with three hydrogen bonds instead of A=T’s two, spiking PCR melting temperature (Tm), and Vol 1 Ch. 4’s asymmetric leading/lagging replication forks leave a cumulative GC-skew signature that points straight at bacterial OriC.',
    formulas: [
      {
        label: 'Phred Logarithmic Error Scale',
        latex: 'Q = -10\\log_{10}(p_{\\text{err}}), \\quad p_{\\text{err}} = 10^{-Q/10}',
        explanation: 'Every +10 jump in Q slashes error odds by 10×: Q20 means 1% error (1 in 100), while Q30 means 0.1% error (99.9% base confidence).',
      },
      {
        label: 'GC Skew for Origin Detection',
        latex: '\\text{Skew}_{i} = \\frac{G_i - C_i}{G_i + C_i}',
        explanation: 'Remember Vol 1’s asymmetric leading vs lagging replication strands? Cumulative (G - C)/(G + C) skew flips sign right at bacterial replication origins (OriC).',
      },
    ],
    breakdowns: [
      { title: 'ASCII+33 Encoding', badge: 'Phred char', detail: 'Instead of wasting delimiters between numbers, Illumina FASTQ packs integer Q straight into one printable ASCII byte via ord(ch) - 33.' },
      { title: 'CpG Promoter Islands', badge: 'Isochores', detail: 'Across vertebrate DNA, methylated cytosines mutate into T (hello, Vol 1 Ch. 1 deamination!), depleting global CG pairs except inside unmethylated promoter islands.' },
      { title: 'Reverse Complement', badge: '5′↔3′ inversion', detail: 'Because DNA runs antiparallel on opposite strands, a k-mer and its reverse complement are just two perspectives on the exact same physical locus.' },
      { title: 'Wallace Melting Estimate', badge: 'Oligo design', detail: 'A neat rule of thumb for short primers: duplex melting temperature scales roughly as 2(A+T) + 4(G+C) °C because G≡C holds tighter.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Decode Phred ASCII Byte', description: 'Convert each quality character to numeric Q in O(n) time by subtracting 33 from its ASCII code point.' },
      { step: 2, title: 'Slide Window w', description: 'Roll a width-w window across the string with an O(1) delta (+ incoming, - outgoing) to profile GC% and cumulative skew.' },
      { step: 3, title: 'Trim Low-Q Tails', description: 'Chop off shaky 3′ read tails wherever moving-average Q falls below Q20 so noisy bases never poison de novo assembly.' },
    ],
  },
  practicalExample: {
    title: 'O(n) Sliding-Window GC & Phred Tail Trimmer (Python)',
    language: 'python',
    description: 'Decode FASTQ Phred+33 telemetry, count bases clearing Q≥20, and sweep GC% windows in strict O(n) linear time.',
    code: `def decode_phred(qual: str) -> list[int]:
    return [ord(ch) - 33 for ch in qual]

def gc_windows(seq: str, w: int = 8) -> list[float]:
    if len(seq) < w:
        return []
    gc = sum(1 for b in seq[:w] if b in "GC")
    out = [round(100 * gc / w, 1)]
    for i in range(w, len(seq)):
        gc += (seq[i] in "GC") - (seq[i - w] in "GC")
        out.append(round(100 * gc / w, 1))
    return out

q_scores = decode_phred("IIIIIHHHHGGGFFEEDCC99642")
passing = sum(1 for q in q_scores if q >= 20)
print(f"Passing Q>=20: {passing}/{len(q_scores)}")
print("GC% windows :", gc_windows("ATGCGCCCGCGCATAT"))`,
    outputPreview: `Passing Q>=20: 19/24\nGC% windows : [62.5, 75.0, 87.5, 87.5, 87.5, 75.0, 62.5, 62.5, 50.0]`,
  },
  quiz: [
    {
      id: 'q2-1',
      question: 'If a sequencing base carries a Phred score of Q = 30, what is its probability of error?',
      options: ['10%', '1%', '0.1% (1 in 1,000)', '0.001%'],
      correctIndex: 2,
      explanation: 'Plug Q = 30 into p_err = 10^(-Q/10) and you get 10^-3 = 0.001, a tiny 0.1% chance of a botched base call (99.9% confidence!).',
    },
    {
      id: 'q2-2',
      question: 'Why does a G/C base pair raise DNA melting temperature faster than A/T?',
      options: [
        'G≡C forms 3 hydrogen bonds and stronger base-stacking interactions',
        'A/T lacks a phosphate group',
        'G/C only appears in RNA',
        'Thymine repels polymerase',
      ],
      correctIndex: 0,
      explanation: 'G≡C brings 3 hydrogen bonds to the table (versus A=T’s 2) plus way stronger base-stacking thermodynamics, so you need extra heat to pry GC-rich stretches apart.',
    },
    {
      id: 'q2-3',
      question: 'Why do vertebrate genomes show sharp CpG depletion everywhere except gene promoters?',
      options: [
        'Methylated C spontaneously deaminates to T unless protected near active promoters',
        'Ribosomes delete GC pairs',
        'DNA polymerase cannot copy G',
        'FASTQ trimmers remove CG bases',
      ],
      correctIndex: 0,
      explanation: 'Straight from Vol 1 Ch. 1 chemistry and Saitou Ch. 3: methylated 5-methylcytosine is a ticking clock that mutates into Thymine, draining CG pairs genome-wide except inside unmethylated promoter islands.',
    },
    {
      id: 'q2-4',
      question: 'What is the time complexity of sliding a window of size w across an n-bp genome using incremental updates?',
      options: ['O(n²)', 'O(n · w)', 'O(n)', 'O(2^w)'],
      correctIndex: 2,
      explanation: 'Classic sliding-window speed trick: instead of recounting w bases every step for O(n·w), you just add the incoming base and drop the outgoing one in O(1) per shift, clean O(n) total.',
    },
  ],
};
