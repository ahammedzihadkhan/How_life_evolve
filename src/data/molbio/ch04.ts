import type { ChapterData } from '../../types/textbook';

export const molbioCh04: ChapterData = {
  id: 'molbio-ch4',
  trackId: 'molbio',
  number: 4,
  level: 'intermediate',
  title: 'Replication Forks, Recombination & RNAi Silencing',
  shortTitle: 'Replication, crossover & RNAi',
  subtitle:
    'How a one-way copying enzyme forces chaotic backwards-stitched Okazaki fragments, how chromosomes run Git-style crossover merges, and how siRNA/miRNA intercept rogue transcripts inside RISC.',
  estimatedMinutes: 15,
  keywords: ['Leading Strand', 'Okazaki Fragment', 'Recombination', 'Holliday Junction', 'RNAi', 'miRNA', 'RISC'],
  sources: ['Weaver Ch. 16, 21 & 22', 'Saitou Ch. 6'],
  visualPipeline: {
    input: 'Antiparallel Duplex + Parental Haplotypes',
    engine: 'Okazaki Synthesis + Crossover / RISC Gate',
    output: 'Chimeric Recombinants & Tuned mRNA Half-Life',
  },
  analogy: {
    title: 'One-Way Tape Printer + Git Branch Crossover Merge + Cytoplasmic Packet Firewall',
    story:
      'Picture DNA polymerase like a strict one-way print head that refuses to move anything except 5′→3′. Trouble is, DNA\'s two strands run in opposite directions! That forces the replisome into comedy: one side prints smoothly nonstop (Leading strand), while the other side loops around and frantically back-stitches tiny discontinuous packets behind the moving fork (Okazaki fragments).\n\nMeanwhile, during meiosis (or RecBCD double-strand break rescue), maternal and paternal chromosomes physically cross over in a 4-way Holliday junction, recombining parent haplotypes like a genetic Git rebase, while tiny 22-nt RNAs staff a packet firewall inside RISC to shred or mute unwanted mRNAs before ribosomes ever see them.',
    keyTakeaway:
      'A strict 5′→3′ chemical rule forces clunky backwards lagging-strand copying, recombination breaks old allele linkages across generations, and RNAi acts as live post-transcriptional garbage collection.',
    sceneItems: [
      { tag: 'One-way tape head', label: 'Leading vs Okazaki chunks', mapsTo: 'Polymerase cannot synthesize 3′→5′, forcing the lagging track into a trombone loop of stitched packets' },
      { tag: 'Genetic git-merge', label: 'Holliday crossover swap', mapsTo: 'Physical crossovers swap parental chunks and shatter linkage disequilibrium between distant variants' },
      { tag: 'Runtime packet filter', label: 'RISC + miRNA/siRNA', mapsTo: 'Exact match slices target mRNA dead (siRNA); bulged seed match stalls ribosomes and speeds decay (miRNA)' },
    ],
  },
  lab: {
    title: 'Okazaki Fork, Crossover Recombination & RISC Silencing Lab',
    subtitle: 'Compare lagging-strand assembly, slide crossover recombination points, and tune miRNA seed match.',
    instructions:
      'Toggle between (A) Replication & Meiotic Crossover, sliding the Holliday breakpoint along parental chromosomes to generate recombinant haplotypes, and (B) RISC RNAi/miRNA firewall complementarity.',
    componentId: 'molbio-ch4',
  },
  coreConcept: {
    summary:
      'Weaver Ch. 21 unpacks the wild "trombone loop" replisome behind DnaB/MCM helicase that keeps both the smooth Leading strand and choppy Lagging strand (~1,000 nt Okazaki chunks in bacteria, ~150 nt in eukaryotes) marching at the exact same speed.\n\nMeanwhile, homologous recombination (Weaver Ch. 22; Saitou Ch. 6) repairs snapped chromosomes and remixes parental traits via SPO11/RecBCD strand invasion and Holliday junction resolution. Out in the cytoplasm (Weaver Ch. 16), 21–23 nt guide RNAs load Argonaute inside RISC: an unbroken match slices target mRNA clean open (siRNA), whereas a central bulge jams translation and speeds up decay (miRNA).',
    formulas: [
      {
        label: 'Linkage Disequilibrium Decay via Recombination',
        latex: 'D_t = (1 - r)^t D_0 \\qquad \\left(0 \\le r \\le \\tfrac{1}{2}\\right)',
        explanation:
          'Every generation, crossover rate r shuffles allele combos, causing Linkage Disequilibrium (D_t, non-random correlation between markers) to decay exponentially unless two genes sit super tight neighbors.',
      },
      {
        label: 'RISC Post-Transcriptional Decay Kinetics',
        latex: '\\frac{d[\\text{mRNA}]}{dt} = k_{\\text{tx}} - \\big(\\gamma_0 + \\gamma_{\\text{RISC}}(\\text{seed})\\big)[\\text{mRNA}]',
        explanation:
          'microRNAs crank up the mRNA decay parameter (gamma_RISC) by speeding up deadenylation and degradation, smoothly buffering noisy protein spikes in the cytoplasm.',
      },
    ],
    breakdowns: [
      {
        title: 'Why 3′→5′ Synthesis Cannot Exist',
        badge: 'Proofreading physics',
        detail:
          'Every incoming nucleotide brings its own 5′-triphosphate energy battery. If a polymerase grew 3′→5′, clipping off one typo during proofreading would leave a dead single-phosphate end with zero energy to add the next base, bricking the fork!',
      },
      {
        title: 'End-Replication Problem',
        badge: 'Telomerase',
        detail:
          'Popping off the final RNA starter primer at the tip of a linear eukaryotic lagging strand leaves an unfillable 3′ overhang, so chromosomes shrink every division unless Telomerase (TERT reverse transcriptase) pads the telomere ends.',
      },
      {
        title: 'Recombination Hotspots (PRDM9)',
        badge: 'Saitou Ch. 6',
        detail:
          'Human crossovers do not happen randomly everywhere; they pile tightly into ~1–2 kb hotspots steered by the rapidly evolving PRDM9 zinc-finger DNA-binding protein.',
      },
      {
        title: 'siRNA vs miRNA Distinction',
        badge: 'Weaver Ch. 16',
        detail:
          'Exact end-to-end duplex pairing lets Argonaute slice target mRNA cleanly in half; partial 5′ seed (nt 2–8) binding with a central bulge puts translation on pause and flags the transcript for slow decay.',
      },
    ],
    workflowSteps: [
      {
        step: 1,
        title: 'Unwind Fork & Prime Fragments',
        description:
          'Helicase unzips the parent duplex while Primase drops disposable RNA starter primers over and over along the looping lagging strand.',
      },
      {
        step: 2,
        title: 'Branch-Migrate Homologous Duplexes',
        description:
          'Invading single strands pair maternal and paternal chromosomes via a 4-way Holliday junction, resolving into fresh chimeric crossovers or local gene conversions.',
      },
      {
        step: 3,
        title: 'Gate mRNA via RISC Seed Match',
        description:
          'Loaded ~22-nt guide RNAs scan mRNA 3′ UTRs inside RISC, either slicing exact matches or stalling bulged targets before ribosomes finish building proteins.',
      },
    ],
  },
  practicalExample: {
    title: 'Recombination Haplotype Generator & Linkage Decay Simulator (Python)',
    language: 'python',
    description:
      'Simulate a meiotic chiasma crossover between two parental SNP haplotypes in Python and watch Linkage Disequilibrium (D_t) decay across generations.',
    code: `def cross_haplotypes(parent_a: str, parent_b: str, chiasma: int) -> tuple[str, str]:
    rec_1 = parent_a[:chiasma] + parent_b[chiasma:]
    rec_2 = parent_b[:chiasma] + parent_a[chiasma:]
    return rec_1, rec_2

def ld_after_t_gens(D0: float, r: float, gens: int) -> float:
    return D0 * ((1.0 - r) ** gens)

pA, pB = "A-G-C-T-G-A".replace("-", ""), "T-A-C-C-T-G".replace("-", "")
r1, r2 = cross_haplotypes(pA, pB, chiasma=3)
print("Parents     :", pA, pB)
print("Recombinants:", r1, r2)
print("LD decay (r=0.05, t=20 gen):", round(ld_after_t_gens(0.25, 0.05, 20), 4))`,
    outputPreview: `Parents     : AGCTGA TACCTG\nRecombinants: AGCCTG TACTGA\nLD decay (r=0.05, t=20 gen): 0.0896`,
  },
  quiz: [
    {
      id: 'qm4-1',
      question: 'Physically, why did evolution forbid 3′→5′ DNA polymerase extension, forcing cells to synthesize lagging Okazaki fragments?',
      options: [
        'Proofreading excision on a 3′→5′ growing chain would leave a dead monophosphate end lacking high-energy triphosphate for subsequent extension',
        'RNA primers only bind Purines',
        'Helicase runs backwards on lagging strands',
        'ATP weighs more than GTP',
      ],
      correctIndex: 0,
      explanation:
        'Genius chemical constraint (Weaver Ch. 20–21): putting the high-energy triphosphate battery on the incoming nucleotide rather than the growing chain tip guarantees that backing up to erase a mistake still leaves a live reactive tip ready for the next stitch!',
    },
    {
      id: 'qm4-2',
      question: 'What differentiates Argonaute/RISC behavior under perfect siRNA match vs bulged miRNA binding?',
      options: [
        'Perfect complementarity drives rapid endonucleolytic mRNA cleavage; central bulges mediate translational repression & deadenylation',
        'miRNAs cut chromosomal DNA directly',
        'siRNAs activate histones exclusively',
        'Both act only on bacterial rRNA',
      ],
      correctIndex: 0,
      explanation:
        'Argonaute\'s molecular scissors are super picky (Weaver Ch. 16): they need a flat, unbroken A-form helix right across central bases 10–11 to slice mRNA. Give it a central bulge (miRNA) and the blade misses, switching to translational timeout and deadenylation instead.',
    },
    {
      id: 'qm4-3',
      question: 'In evolutionary genetics, why does meiotic recombination accelerate adaptation compared to strictly clonal inheritance?',
      options: [
        'It decouples beneficial alleles from harmful hitchhiking mutations onto fresh chimeric haplotypes',
        'It prevents all point mutations',
        'It shrinks genome length by 50%',
        'It eliminates introns permanently',
      ],
      correctIndex: 0,
      explanation:
        'Without recombination, a great new mutation stuck on the same chromosome as a garbage mutation is trapped forever (Hill-Robertson interference and Muller\'s ratchet)! Crossovers cleanly rescue the winning allele onto a fresh chimeric haplotype.',
    },
    {
      id: 'qm4-4',
      question: 'Which enzyme solves the eukaryotic linear lagging-strand "end-replication shortening" problem in germ/stem cells?',
      options: ['DNA Ligase I', 'Telomerase (RNA-templated reverse transcriptase)', 'RecBCD helicase', 'Sigma-70'],
      correctIndex: 1,
      explanation:
        'Telomerase to the rescue! Carrying its own internal RNA cheat sheet (TERC), it acts as a reverse transcriptase to extend 3′ G-rich telomere repeats, giving DNA Pol alpha enough runway to backfill that final lagging-strand Okazaki chunk.',
    },
  ],
};
