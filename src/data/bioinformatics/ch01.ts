import type { ChapterData } from '../../types/textbook';

export const bioinfoCh01: ChapterData = {
  id: 'bioinfo-ch1',
  trackId: 'bioinformatics',
  number: 1,
  level: 'beginner',
  title: 'Biological Algorithms & The Digital Flow of Life',
  shortTitle: 'Biological code & dogma',
  subtitle:
    'Okay, pull up a chair, DNA is basically read-only ROM, mRNA is an ephemeral bytecode buffer, and codon degeneracy is nature’s sneaky 64-to-20 error-tolerant opcode table.',
  estimatedMinutes: 10,
  keywords: ['DNA', 'RNA', 'Central Dogma', 'Codon', 'Mutation', 'Reading Frame', 'Degeneracy'],
  sources: ['Jones & Pevzner Ch. 2–3', 'Weaver Ch. 3 & 18', 'Waterman Ch. 1'],
  visualPipeline: {
    input: '5′→3′ DNA Read-Only Archive',
    engine: 'RNA Polymerase + Triplet Ribosome',
    output: 'Folded Polypeptide (20-AA Alphabet)',
  },
  analogy: {
    title: 'Read-Only ROM Vault -> Ephemeral Bytecode -> 3-Base Hardware Assembler',
    story:
      'Okay, picture chromosomal DNA like a master ROM image locked inside the nucleus vault. Remember in Vol 1 how wet DNA constantly takes hits from C→U deamination and oxidative drama? That’s why the cell flat-out refuses to feed its master kernel straight into the messy cytoplasm factory.\n\nInstead, RNA polymerase compiles a disposable single-stranded bytecode copy (mRNA, swapping T back to U, remember Vol 1’s checksum trick where DNA uses T so any stray U screams "corrupted C"?). Then the ribosome hops onto that mRNA like a 3-nucleotide instruction pointer, marching strictly 5′→3′ and snapping amino acids onto a growing peptide chain.',
    keyTakeaway:
      'Life packs 2 bits per nucleotide into length-3 words (4³ = 64 opcodes) for just 20 amino acids and 3 halt signals, building in wobble redundancy that cushions Vol 1 glitches and drives Vol 2’s silent dS clock.',
    sceneItems: [
      { tag: 'Immutable ROM vault', label: 'Double-stranded DNA', mapsTo: 'Hardware RAID-1 parity strands (A=T, G≡C) kept safe inside the nucleus' },
      { tag: 'Disposable bytecode', label: 'mRNA transcript', mapsTo: 'Ephemeral working copy where Uracil (U) stands in for Thymine (T)' },
      { tag: 'Mod-3 instruction pointer', label: 'Ribosome & tRNA', mapsTo: 'Reads non-overlapping triplets and halts cleanly on UAA, UAG, or UGA' },
    ],
  },
  lab: {
    title: 'Central Dogma & Point Mutation Simulator',
    subtitle: 'Flip bases live to trigger silent, missense, or premature-halt nonsense mutations.',
    instructions:
      'Select a preset or click any nucleotide base in the coding strand to mutate it. Step or play the ribosome to inspect codon-by-codon translation.',
    componentId: 'bioinfo-ch1',
  },
  coreConcept: {
    summary:
      'Here’s the wild plot twist if you’re used to single-threaded silicon CPUs: inside every living cell, millions of biological algorithms execute massively in parallel, and your double-stranded DNA acts like hardware RAID-1 parity where knowing one strand deterministically gives you its complement.\n\nEven better, look at the compression math from Jones & Pevzner Ch. 2–3, Weaver Ch. 3 & 18, and Waterman Ch. 1: 64 codons map onto only 20 amino acids plus 3 stop opcodes. Third-position "wobble" flips regularly leave the protein untouched, absorbing Vol 1 replication hiccups, softening Vol 3 Drift-Barrier transcription noise, and generating the silent synonymous baseline (dS) behind Vol 2’s selection tests!',
    formulas: [
      {
        label: 'Triplet Instruction Capacity',
        latex: 'N_{\\text{codons}} = 4^3 = 64 \\quad (61 \\text{ sense} + 3 \\text{ stop})',
        explanation: 'Pairs only give you 4² = 16 opcodes, not even enough to address all 20 amino acids! Bumping the word length to 3 jumps capacity to 64 states with room to spare.',
      },
      {
        label: 'Shannon Information Density',
        latex: 'H_{\\max} = \\log_2(4) = 2 \\text{ bits/nt}',
        explanation: 'At 2 bits per letter, a 3.1 Gb haploid human genome clocks in around 775 MB of raw uncompressed entropy, basically one old-school CD-ROM.',
      },
    ],
    breakdowns: [
      { title: 'Directionality (5′ → 3′)', badge: 'Pointer order', detail: 'Polymerases can only append new bases onto the 3′ hydroxyl tail, locking synthesis into a strict one-way 5′→3′ linked-list direction.' },
      { title: 'Start & Halt Opcodes', badge: 'AUG / UAA, UAG, UGA', detail: 'AUG boots up translation with Methionine and locks the mod-3 parser phase, while UAA, UAG, and UGA act like hard return statements.' },
      { title: 'Single-Nucleotide Mutations', badge: 'Silent / Missense / Nonsense', detail: 'Synonymous flips stay completely invisible at the protein level; missense swaps an amino acid (like sickle-cell Glu→Val); nonsense drops an early stop opcode and truncates the protein.' },
      { title: 'Frameshift Corruption', badge: 'Indel mod 3 ≠ 0', detail: 'Drop or jam in 1–2 bases not divisible by 3, and every downstream triplet shifts out of phase into total nonsense, just like losing byte framing on a delimiter-free stream.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Read 5′→3′ Coding Strand', description: 'Copy the 5′→3′ coding logic straight into mRNA by swapping every Thymine (T) for Uracil (U).' },
      { step: 2, title: 'Lock onto Start Codon AUG', description: 'Find AUG to lock your i mod 3 = 0 reading frame so every slice lands on clean 3-base boundaries.' },
      { step: 3, title: 'Lookup O(1) Degenerate Map', description: 'Run an O(1) dictionary lookup on each triplet until you hit a halt codon (UAA, UAG, or UGA).' },
    ],
  },
  practicalExample: {
    title: '6-Frame Open Reading Frame Translator (Python)',
    language: 'python',
    description: 'Spin up a quick Python translator that swaps DNA to mRNA, walks a reading frame, and catches a sneaky point mutation cutting a protein short.',
    code: `CODON_TABLE = {
    "AUG": "M", "GUG": "V", "CUG": "L", "ACU": "T",
    "CCU": "P", "GAG": "E", "GAA": "E", "UAG": "*", "UGA": "*"
}

def translate_frame(dna: str, offset: int = 0) -> str:
    mrna = dna.upper().replace("T", "U")
    aa = []
    for i in range(offset, len(mrna) - 2, 3):
        res = CODON_TABLE.get(mrna[i:i+3], "?")
        if res == "*":
            break
        aa.append(res)
    return "".join(aa)

wt = "ATGGTGCTGACTCCTGAAGAGTGA"
mut = "ATGGTGCTGACTCCTGTAGAGTGA"
print("Wild-type  :", translate_frame(wt))
print("Point Mut  :", translate_frame(mut))`,
    outputPreview: `Wild-type  : MVLTPEE\nPoint Mut  : MVLTPV`,
  },
  quiz: [
    {
      id: 'q1-1',
      question: 'From an algorithmic coding perspective, why does the genetic code use triplets instead of pairs?',
      options: [
        'Pairs give 4² = 16 states, fewer than the 20 amino acids',
        'Triplets prevent all point mutations',
        'RNA cannot bind in pairs',
        'Ribosomes only recognize purines',
      ],
      correctIndex: 0,
      explanation: 'Think word size in bits: with 4 nucleotides (2 bits each), length-2 codons only yield 4² = 16 states, four short of the 20 amino acids! Triplets expand the opcode table to 4³ = 64 states with comfy redundancy.',
    },
    {
      id: 'q1-2',
      question: 'Which mutation happens when GAA changes to GAG and both map to Glutamic acid (E)?',
      options: ['Frameshift', 'Nonsense', 'Synonymous (silent)', 'Inversion'],
      correctIndex: 2,
      explanation: 'Look at that wobble magic in action: both GAA and GAG point to Glutamic acid (E), so codon degeneracy silently absorbs the mutation without changing a single amino acid (which is why Vol 2’s dS clock ticks so reliably!).',
    },
    {
      id: 'q1-3',
      question: 'What happens if a polymerase accidentally inserts 1 base early inside a coding exon?',
      options: [
        'Only one amino acid switches',
        'A frameshift corrupts every downstream triplet modulus',
        'DNA turns back into RNA',
        'The ribosome skips the insertion cleanly',
      ],
      correctIndex: 1,
      explanation: 'Because codons are non-overlapping mod-3 slices with zero delimiters between them, inserting 1 base early wrecks the phase boundary and scrambles every single downstream triplet.',
    },
    {
      id: 'q1-4',
      question: 'How does the mRNA sequence differ letter-for-letter from the 5′→3′ DNA coding strand?',
      options: [
        'Adenine becomes Cytosine',
        'All purines invert',
        'Thymine (T) is replaced by Uracil (U)',
        'Every third base is deleted',
      ],
      correctIndex: 2,
      explanation: 'No strand-flipping needed when you’re already reading the 5′→3′ coding strand, the mRNA transcript matches it letter-for-letter, except every T becomes a U!',
    },
  ],
};
