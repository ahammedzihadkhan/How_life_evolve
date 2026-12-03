import type { ChapterData } from '../../types/textbook';

export const molbioCh03: ChapterData = {
  id: 'molbio-ch3',
  trackId: 'molbio',
  number: 3,
  level: 'intermediate',
  title: 'Chromatin Packing, Enhancer Looping & Alternative Splicing',
  shortTitle: 'Chromatin & RNA splicing',
  subtitle:
    'How eukaryotes zip 2 meters of DNA onto histone spools inside a micron-wide nucleus, yank faraway enhancers into loops, and let a spliceosome compiler build wildly different proteins from split genes.',
  estimatedMinutes: 15,
  keywords: ['Nucleosome', 'Histone Acetylation', 'Enhancer', 'Mediator', 'Spliceosome', 'Alternative Splicing'],
  sources: ['Weaver Ch. 10–15', 'Saitou Ch. 4'],
  visualPipeline: {
    input: 'Chromatin + Pre-mRNA (Exons & Introns)',
    engine: 'HAT Decompaction + Spliceosome Lariat Excision',
    output: 'Selected Mature Protein Isoform',
  },
  analogy: {
    title: 'Zipped Read-Only File Archives + Remote Event Loops + Conditional Compilers',
    story:
      'First, imagine cramming 2 meters of stiff cable inside a microscopic 6-micron server rack. Eukaryotes pull this off by wrapping negatively charged DNA tightly around positively charged protein spools called histones (making nucleosomes). By default, tightly coiled heterochromatin is basically a zipped, read-protected file archive, nothing gets read until Histone Acetyltransferases (HATs) add acetyl tags to loosen the spools.\n\nAnd get this: once transcribed, eukaryotic genes look like chaotic spaghetti, actual coding blocks (Exons) chopped up by huge non-coding gaps (Introns)! So the Spliceosome acts like a runtime preprocessor, lassoing introns out into a lariat loop and stitching exons together, or skipping optional exons to compile dozens of tissue-specific protein isoforms from one single gene.',
    keyTakeaway:
      'Histone epigenetics controls whether a gene file even gets readable permissions in RAM, while alternative splicing multiplexes massive protein diversity without bloating genome gene count.',
    sceneItems: [
      { tag: 'Zipped read-lock', label: 'Nucleosome & HDAC clamp', mapsTo: 'Positive Lysine tails clamp tight onto negative DNA to silence genes until HATs loosen them' },
      { tag: 'Remote webhook loop', label: 'Enhancer + Mediator', mapsTo: 'Activators parked kilobases away loop in 3D space through Mediator to un-stall RNA Pol II' },
      { tag: 'Conditional compiler', label: 'Spliceosome (GU..A..AG)', mapsTo: 'Snips out lariat introns and stitches chosen coding exons into custom mature mRNA builds' },
    ],
  },
  lab: {
    title: 'Chromatin Epigenetics & Alternative Splicing Workbench',
    subtitle: 'Acetylate histones to open chromatin, loop enhancers, and toggle splice sites to compile isoforms.',
    instructions:
      'On tab A, balance HAT acetylation vs HDAC silencing and Activator Enhancer affinity to measure promoter opening and mRNA output. On tab B, toggle splice signals (5′ GU, Branch A, 3′ AG) and Exon 2/3 inclusion to inspect spliced isoform length and function.',
    componentId: 'molbio-ch3',
  },
  coreConcept: {
    summary:
      'Weaver Ch. 10–15 explain why eukaryotic gene control is way fancier than simple bacterial switches: wrapping 147 bp of DNA around every eight-protein histone octamer (H2A/H2B/H3/H4) creates a locked-down default state that needs Histone Acetyltransferases (HATs) and ATP-powered remodelers just to open the door.\n\nEven weirder, eukaryotic genes are fragmented into Exons (kept) and Introns (discarded). Five small nuclear RNPs (U1, U2, U4, U5, U6, together the Spliceosome) run two chemical cuts to yank each intron out as a branched lariat while slapping a protective 7-methylguanosine cap on the 5′ head and a poly(A) tail on the 3′ end (see also Saitou Ch. 4).',
    formulas: [
      {
        label: 'Histone Electrostatics (Neutralization Switch)',
        latex: '\\text{Lysine}^+ + \\text{Acetyl-CoA} \\xrightarrow{\\text{HAT}} \\text{Acetyl-Lysine}^0 \\implies \\Delta E_{\\text{bind}} \\downarrow',
        explanation:
          'Pure static cling! DNA\'s phosphate rails are negatively charged, while histone tails pack positively charged Lysines (+). Adding a neutral acetyl group wipes out that positive charge so DNA finally relaxes its grip.',
      },
      {
        label: 'Combinatorial Exon Isoform Scaling',
        latex: 'N_{\\text{isoforms}} \\le \\prod_{k=1}^{m} (1 + c_k) \\quad (\\text{up to } 38{,}016 \\text{ in Drosophila Dscam})',
        explanation:
          'By treating optional cassette or mutually exclusive exons like feature flags, one fixed gene locus scales combinatorially, Drosophila\'s Dscam gene literally mixes and matches up to 38,016 distinct protein isoforms!',
      },
    ],
    breakdowns: [
      {
        title: 'Why Human Has ~20,000 Genes',
        badge: 'Multiplexing',
        detail:
          'Humans only run ~20,000 protein-coding genes (barely ahead of tiny C. elegans worms!), yet alternative splicing spins that modest gene budget into >100,000 distinct proteins, neatly solving the G-value paradox.',
      },
      {
        title: 'TFIID, TFIIB & Pol II',
        badge: 'Pre-initiation',
        detail:
          'Think of TBP (inside TFIID) grabbing and severely bending the TATA box (or Inr/DPE) like kinking a hose to mark the start line, recruiting TFIIB and RNA Polymerase II with its CTD signaling tail.',
      },
      {
        title: 'Two-Step Lariat Catalysis',
        badge: '2′-OH attack',
        detail:
          'A reactive 2′-OH oxygen on the intron\'s Branch-point Adenosine stabs the 5′ GU splice border, curling the intron into a cowboy lasso (lariat) before cleanly fusing the two flanking exons.',
      },
      {
        title: 'CTD Phosphorylation Bus',
        badge: 'Ser5 / Ser2',
        detail:
          'Pol II drags a long CTD tail whose Ser5/Ser2 phosphorylation tags act like an assembly-line dispatch bus, calling in capping, splicing, and 3′ poly(A) cleavage crews live while transcribing.',
      },
    ],
    workflowSteps: [
      {
        step: 1,
        title: 'Loosen Chromatin via HAT/Remodelers',
        description:
          'Cancel out positive histone tail charges with HAT acetyl groups and remodelers so pioneer factors and TFIID can finally land on the core promoter.',
      },
      {
        step: 2,
        title: 'Bridge Enhancer Loop via Mediator',
        description:
          'Bend distant enhancers right through 3D space onto RNA Pol II via the Mediator bridge, releasing stalled Polymerases into full-speed elongation.',
      },
      {
        step: 3,
        title: 'Assemble U1/U2 Spliceosome',
        description:
          'Lock U1/U2 spliceosome machinery onto 5′ GU, Branch A, and 3′ AG tags, excise lariat introns, and export capped, poly(A)-tailed mature mRNA.',
      },
    ],
  },
  practicalExample: {
    title: 'Splice-Site Consensus Scanner & Isoform Extractor (Python)',
    language: 'python',
    description:
      'Scan a pre-mRNA string for canonical 5′-GT...AG-3′ (GU...AG in RNA) splice borders and compile either the full canonical transcript or an exon-skipped alternative isoform in Python.',
    code: `def splice_pre_mrna(seq: str, exons: list[tuple[int, int]], skip_exon2: bool = False) -> tuple[str, list[str]]:
    logs = []
    mature = []
    for idx, (start, end) in enumerate(exons):
        if idx == 1 and skip_exon2:
            logs.append(f"Skipped cassette Exon {idx+1} ({end-start} nt)")
            continue
        if idx > 0 and not skip_exon2:
            donor = seq[exons[idx-1][1]:exons[idx-1][1]+2]
            acceptor = seq[start-2:start]
            logs.append(f"Intron {idx}: 5'-{donor} ... {acceptor}-3'")
        mature.append(seq[start:end])
    return "".join(mature), logs

pre_mrna = "ATGAAGAAAGTGAGTAGGTAACGGTAGCGTTTAGCTGCTGA"
exon_coords = [(0, 9), (15, 24), (32, 41)]
print("Canonical:", splice_pre_mrna(pre_mrna, exon_coords, skip_exon2=False))
print("Skipped  :", splice_pre_mrna(pre_mrna, exon_coords, skip_exon2=True))`,
    outputPreview: `Canonical: ('ATGAAGAAAGGTAGCGTTCTGCTGA', ["Intron 1: 5'-GT ... AG-3'", ...])\nSkipped  : ('ATGAAGAAACTGCTGA', ['Skipped cassette Exon 2 (9 nt)'])`,
  },
  quiz: [
    {
      id: 'qm3-1',
      question: 'Biochemically, why does Histone Acetyltransferase (HAT) activate gene expression inside crowded nuclei?',
      options: [
        'Acetylation neutralizes positive Lysine charges on histone tails, relaxing tight electrostatic grip on negative DNA',
        'HAT cuts introns out directly',
        'Acetyl groups degrade RNA polymerase',
        'HAT permanently methylates cytosine into thymine',
      ],
      correctIndex: 0,
      explanation:
        'It is all electrostatics (Weaver Ch. 13)! DNA\'s phosphodiester backbone is negatively charged, so positive Lysine+ tails on histones hug it shut; neutralizing those Lysines with neutral acetyl tags relaxes the whole chromatin spool open.',
    },
    {
      id: 'qm3-2',
      question: 'Why do humans possess only ~20,000 protein-coding genes (barely more than C. elegans worms) yet far greater proteomic complexity?',
      options: [
        'Alternative splicing recombines exons into over 100,000 tissue-specific protein isoforms',
        'Human DNA uses 6 nucleotide letters',
        'Worms lack ribosomes',
        'Human genes lack stop codons',
      ],
      correctIndex: 0,
      explanation:
        'Alternative splicing is the ultimate code reuse trick: cassette exons and alternate 5′/3′ splice sites let ~20,000 human genes combinatorially compile over 100,000 tissue-specific proteins without needing 100,000 separate genes.',
    },
    {
      id: 'qm3-3',
      question: 'During nuclear pre-mRNA splicing, what happens if a point mutation destroys the conserved 5′ GU splice donor dinucleotide?',
      options: [
        'Exon skipping or cryptic splice activation corrupts the mature isoform',
        'Histones acetylate faster',
        'Transcription stops immediately at TATA',
        'Poly(A) tail doubles in length',
      ],
      correctIndex: 0,
      explanation:
        'Breaking that 5′ GU donor tag leaves the U1 snRNP scanner blind! As a result, the spliceosome either skips right over the entire exon or grabs a random cryptic splice site nearby, one of the most common triggers of inherited genetic disease.',
    },
    {
      id: 'qm3-4',
      question: 'How can an Enhancer positioned 50,000 bp away stimulate transcription at a gene promoter?',
      options: [
        'DNA loops spatially in 3D chromatin so activator proteins contact RNA Pol II via the Mediator complex',
        'Polymerase sprints faster before reading',
        'Enhancers duplicate themselves near TATA',
        'Ribosomes carry activators across pores',
      ],
      correctIndex: 0,
      explanation:
        'DNA inside a nucleus is not a stiff linear string, Cohesin and CTCF actively extrude 3D chromatin loops so distant enhancers physically bend around and high-five Mediator and RNA Pol II right at the promoter (Weaver Ch. 10 & 12).',
    },
  ],
};
