import type { ChapterData } from '../../types/textbook';

export const molbioCh05: ChapterData = {
  id: 'molbio-ch5',
  trackId: 'molbio',
  number: 5,
  level: 'advanced',
  title: 'Transposons, Duplicated Clusters & Human Genome Architecture',
  shortTitle: 'Transposons & genome layout',
  subtitle:
    'Run WinDirStat on the 3.1 Gb human genome and gasp: only ~1.5% actually builds proteins, while ~45% is self-copying transposon quines and ancient duplicated legacy code.',
  estimatedMinutes: 16,
  keywords: ['Retrotransposon', 'LINE', 'Alu', 'HOXA', 'Gene Duplication', 'CNV', 'Rubbish DNA'],
  sources: ['Weaver Ch. 23', 'Saitou Ch. 2, 4, 5 & 7'],
  visualPipeline: {
    input: '3.1 Gb Haploid Human Chromosome Map',
    engine: 'Copy-Paste Quines + Whole-Genome Duplication',
    output: 'Functional Exons, Paralogs & Neutral Bulk',
  },
  analogy: {
    title: 'Disk-Space Visualizer Packed with Self-Replicating Quines & Legacy Repo Forks',
    story:
      'Run a disk-usage analyzer on human DNA and you are in for a plot twist: only ~1.5% of our 3.1 Gb genome is compiled protein-coding business logic. Almost HALF (~45%) is stuffed with self-copying genomic "quines", transposons like LINE-1 and Alu that copy-and-paste themselves into vacant introns using reverse transcription (copying RNA back into DNA)!\n\nOn top of that, ancient whole-genome duplications (the famous vertebrate 2R event) accidentally forked entire developmental toolkits like the HOXA/B/C/D clusters four times over, handing evolution spare backup branches to hack new body plans without breaking production.',
    keyTakeaway:
      'Complex genomes look way less like sleek, hand-crafted engineering and way more like bloated legacy monorepos shaped by selfish copy-paste transposons, whole-genome duplications, and neutral drift.',
    sceneItems: [
      { tag: 'Production code (~1.5%)', label: 'Protein-coding exons', mapsTo: 'Tiny ~20,000-gene production core ruthlessly guarded by purifying selection against bugs' },
      { tag: 'Copy-paste quines (~45%)', label: 'LINE / SINE / LTR repeats', mapsTo: 'Selfish retrotransposons that transcribe to RNA and hijack Reverse Transcriptase to paste extra copies into DNA' },
      { tag: 'Forked cluster arrays', label: 'HOXA / CNV duplicates', mapsTo: 'Cloned gene blocks creating dead pseudogenes, dosage boosts (CNVs), or brand-new protein functions' },
    ],
  },
  lab: {
    title: 'Human Genome Partition & HOXA Gene Duplication Simulator',
    subtitle: 'Explore human DNA composition vs transposon bursts and test CNV / duplication outcomes.',
    instructions:
      'Inspect the interactive 3.1 Gb Human Genome breakdown (Saitou Ch. 2 & 5), then simulate Retrotransposon copy-paste expansion vs Tandem/Whole-Genome duplication fates (Pseudogene, Neofunctional, Dosage CNV).',
    componentId: 'molbio-ch5',
  },
  coreConcept: {
    summary:
      'Weaver Ch. 23 lays out the wild split between bacterial cut-and-paste DNA transposons and eukaryotic copy-and-paste retrotransposons: active LINE-1 elements code for their own Reverse Transcriptase (ORF2), and freeloading non-autonomous Alu elements (~300 bp SINEs) literally hijack LINE-1\'s enzyme to paste >1 million copies of themselves across human chromosomes!\n\nDan Graur (Saitou Ch. 2) reminds us not to confuse the genuinely functional, selection-guarded share (~8–15%) with mountains of neutral "rubbish/junk" DNA (decayed transposon relics and dead retrocopy pseudogenes). Meanwhile, Takashi Kitano (Saitou Ch. 5) maps 4 ways duplicated paralogs happen: tandem (unequal crossover), whole-genome (the vertebrate 2R quadrupling behind HOXA/B/C/D), DNA-transposition, and intronless mRNA retrocopies (see also Saitou Ch. 4 & 7).',
    formulas: [
      {
        label: 'Copy-Paste Retrotransposon Accumulation',
        latex: '\\frac{dN_{\\text{TE}}}{dt} = (u_{\\text{copy}} - v_{\\text{del}} - s_{\\text{host}} N_e) \\, N_{\\text{TE}}',
        explanation:
          'Transposon clutter swells whenever copy-paste insertion speed (u_copy) beats accidental deletion (v_del) and weak purifying selection (s_host * N_e), especially in small-population species like humans where natural selection misses tiny overhead costs.',
      },
      {
        label: 'Paralog Divergence Clock (K_s Age Estimate)',
        latex: 't_{\\text{dup}} = \\frac{K_s}{2 \\mu_{\\text{syn}}}',
        explanation:
          'Counting neutral synonymous differences (K_s, silent codon edits that keep amino acids identical) between two duplicated paralogs lets us timestamp roughly when that ancient fork happened.',
      },
    ],
    breakdowns: [
      {
        title: 'Retrocopy Signatures',
        badge: 'No introns + Poly-A',
        detail:
          'When spliced mature mRNA gets accidentally reverse-transcribed back into DNA, its introns are gone and its 3′ poly(A) tail gets baked right into the chromosome, usually creating a dead processed pseudogene.',
      },
      {
        title: '2R Vertebrate Duplication',
        badge: 'HOX clusters',
        detail:
          'Humble invertebrate amphioxus gets by with 1 Hox body-plan cluster; mammals pack 4 full sets (HOXA/B/C/D on chromosomes 7, 17, 12, and 2) cloned during two ancient whole-genome doublings (2R).',
      },
      {
        title: 'V(D)J Immune Ancestry',
        badge: 'Domesticated TE',
        detail:
          'Plot twist of the century: your RAG1/RAG2 immune enzymes that shuffle antibody genes actually evolved by taming a selfish cut-and-paste DNA transposase (Weaver Ch. 23)!',
      },
      {
        title: 'CNVs & Human Phenotypes',
        badge: 'Saitou Ch. 7',
        detail:
          'Copy-Number Variations (CNVs) duplicate or delete massive DNA spans to crank gene dosage way up or down, powering starch-digesting amylase adaptation as well as neurodevelopmental susceptibility.',
      },
    ],
    workflowSteps: [
      {
        step: 1,
        title: 'Classify Sequence Ontology',
        description:
          'Mask noisy high-copy LINE/SINE transposon repeats with RepeatMasker first so comparative genome aligners do not drown in repetitive clutter.',
      },
      {
        step: 2,
        title: 'Trace Duplication Mechanism',
        description:
          'Inspect gene neighborhood order (synteny) to spot 2R/tandem paralogs vs intronless, poly(A)-tailed copies born from reverse-transcribed mRNA.',
      },
      {
        step: 3,
        title: 'Test Purifying Selection (dN/dS)',
        description:
          'Measure dN/dS selection ratios to contrast ultra-conserved coding exons against fast-rotting neutral transposon fossils sitting right next door.',
      },
    ],
  },
  practicalExample: {
    title: 'Genome Partition & Paralog Retrocopy Classifier (Python)',
    language: 'python',
    description:
      'Audit the 3.1 Gb human genome\'s disk-space breakdown in Python and write a quick forensic classifier separating tandem/2R paralogs from intronless mRNA retrocopies.',
    code: `GENOME_GB = {"Exons (Coding)": 0.046, "Introns": 0.80, "LINEs/SINEs/LTR": 1.39, "Heterochromatin/Other": 0.864}

total = sum(GENOME_GB.values())
for part, gb in GENOME_GB.items():
    print(f"{part:22s}: {gb:.3f} Gb ({gb / total * 100:5.1f}%)")

def classify_paralog(num_exons: int, has_poly_a_tail: bool, same_chr: bool) -> str:
    if num_exons == 1 and has_poly_a_tail:
        return "mRNA-derived Retrocopy (likely processed pseudogene)"
    return "Tandem Repeat Paralog" if same_chr else "Whole-Genome / Inter-Chr Duplication"

print("Paralog A:", classify_paralog(1, True, False))
print("Paralog B:", classify_paralog(11, False, False))`,
    outputPreview: `Exons (Coding)        : 0.046 Gb (  1.5%)\nIntrons               : 0.800 Gb ( 25.8%)\nLINEs/SINEs/LTR       : 1.390 Gb ( 44.8%)\nHeterochromatin/Other : 0.864 Gb ( 27.9%)\nParalog A: mRNA-derived Retrocopy (likely processed pseudogene)\nParalog B: Whole-Genome / Inter-Chr Duplication`,
  },
  quiz: [
    {
      id: 'qm5-1',
      question: 'Roughly what percentage of the 3.1 Gb human genome consists directly of protein-coding exons?',
      options: ['~75%', '~45%', '~1.5%', '~26%'],
      correctIndex: 2,
      explanation:
        'Wild, right? Only ~1.5% (~46 Mb) of our 3.1 Gb genome directly encodes amino acids, while selfish transposon remnants swallow roughly ~45% (Saitou Ch. 2 & 4)!',
    },
    {
      id: 'qm5-2',
      question: 'How do non-autonomous SINE elements like human Alu proliferate to over 1,000,000 copies without encoding their own proteins?',
      options: [
        'Alu RNAs hijack the Reverse Transcriptase & Endonuclease enzymes translated by active LINE-1 elements in trans',
        'Alu elements convert directly into histones',
        'RNA splicing clones them during transcription',
        'UV dimers force Alu copying',
      ],
      correctIndex: 0,
      explanation:
        'Alu SINEs are the ultimate deadbeat roommates (Weaver Ch. 23 & Saitou Ch. 2): they encode zero proteins of their own, yet hijack active LINE-1 ORF2 Reverse Transcriptase and Endonuclease in trans to copy-paste over 1,000,000 times!',
    },
    {
      id: 'qm5-3',
      question: 'How can bioinformaticians immediately spot a gene copy created by mRNA retrotransposition vs genomic duplication?',
      options: [
        'An mRNA retrocopy lacks all introns from the parent gene and often preserves an adjacent poly(A) tract & target-site duplication',
        'It doubles GC content everywhere',
        'It moves exclusively onto the Y chromosome',
        'It replaces all Thymine with Uracil',
      ],
      correctIndex: 0,
      explanation:
        'Smoking-gun forensics (Saitou Ch. 5)! Because the spliceosome already chopped the introns out of mature mRNA before reverse transcription pasted it back into DNA, an mRNA retrocopy shows up completely intronless, often still wearing its 3′ poly(A) tract and flanking target-site duplications.',
    },
    {
      id: 'qm5-4',
      question: 'What famous vertebrate immune adaptation evolved by domesticating an ancient DNA transposon (Weaver Ch. 23)?',
      options: [
        'RAG1/RAG2 somatic V(D)J recombination generating antibody diversity',
        'Beta-globin oxygen transport',
        'Glycolysis ATP fermentation',
        'Histone H4 lysine synthesis',
      ],
      correctIndex: 0,
      explanation:
        'Ultimate genome plot twist (Weaver Ch. 23): vertebrates literally domesticated an ancient DNA transposon\'s cut-and-paste transposase machinery to build the RAG1/RAG2 somatic V(D)J recombination engine that generates our antibody diversity!',
    },
  ],
};
