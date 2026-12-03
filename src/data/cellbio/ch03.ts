import type { ChapterData } from '../../types/textbook';

export const cellCh03: ChapterData = {
  id: 'cell-ch3',
  trackId: 'cellbio',
  number: 3,
  level: 'intermediate',
  title: 'Cellular Scaling & The Bioenergetic ATP Cost of a Gene',
  shortTitle: 'Bioenergetic ATP budgets',
  subtitle:
    'Ready to audit a cell’s AWS cloud bill? Let’s price every gene in ATP credits, and see why tiny E. coli deletes junk ruthlessly while humans run absurdly bloated gene servers.',
  estimatedMinutes: 15,
  keywords: ['Bioenergetics', 'ATP Cost', 'Gene Cost', 'Allometric Scaling', 'Translation Cost', 'Selection s_c'],
  sources: ['Lynch Ch. 7, 8, 9 & 17'],
  visualPipeline: {
    input: 'Gene Length L + mRNA/Protein Copy Number + Cell Budget C_T',
    engine: 'Lynch-Marinov ATP Hydrolysis Cost Equations',
    output: 'ATP Cost Fractions (C_r, C_t, C_p) & Fitness Burden s_c',
  },
  analogy: {
    title: 'Cloud Server Billing: Cold DNA Disk vs mRNA Cache vs Giant Protein CPU Loops',
    story:
      'Think of every gene in a cell like a microservice billed in ATP molecules (the cell’s universal battery token, literally breaking high-energy phosphate bonds ~P to pay for work).\n\nStoring 1 extra kilobase on chromosome SSD (copying DNA once per division, Cr ≈ 101 ATP/bp) is peanuts. Spinning up temporary mRNA cache copies (transcription, ~25 ATP/nt) is mid-tier RAM cost. Running translation loops to 3D-print thousands or millions of protein chains (~30 ATP per amino acid, easily 2,500+ ATP per chain × copy count) blows up >75% of your entire cloud invoice! That’s why tiny bacteria freak out over 1 kb of dead code, while giant human cells barely notice a 20-kb intron sitting on their billion-dollar AWS bill.',
    keyTakeaway:
      'Protein translation swamps DNA storage and mRNA copying by >10x, so tiny high-Ne bacteria aggressively trim bloated code and introns, while massive low-Ne eukaryotes drown in expensive gene sprawl.',
    sceneItems: [
      { tag: 'Cold SSD storage', label: 'DNA Replication (Cr)', mapsTo: '~101 ATP-equivalents per double-stranded bp copied once per cell cycle (tiny fraction)' },
      { tag: 'Ephemeral RAM cache', label: 'mRNA Transcription (Ct)', mapsTo: 'Scales with pre-mRNA length times how many transcript copies turn over per cycle' },
      { tag: 'Runaway CPU loops', label: 'Protein Translation (Cp)', mapsTo: 'Eats >75% of the energy bill (~30 ATP per amino acid including building the parts)' },
    ],
  },
  lab: {
    title: 'Lynch Bioenergetic Gene-Cost & Fitness Burden Calculator',
    subtitle: 'Profile ATP bills for Replication, Transcription, and Translation across microbes vs mammals.',
    instructions:
      'Choose a Bacterial or Mammalian cell baseline, drag Gene Exon Length, Intron Size, mRNA Copies, and Protein Abundance per Cell to watch the ATP breakdown and selective penalty s_c update live.',
    componentId: 'cell-ch3',
  },
  coreConcept: {
    summary:
      'In Chapters 7–9 and 17 of Evolutionary Cell Biology, Michael Lynch and Georgi Marinov actually sat down and built an itemized thermodynamic receipt for running a cell. Weirdly enough, total lifetime ATP spending scales almost linearly (~V^0.9) with cell volume from bacteria to eukaryotes, though eukaryotes pack way more ribosomes while dividing slower.\n\nAnd here’s the killer punchline: sneak a useless 1,000-bp intron (commented-out filler inside a gene that has to be copied and spliced out) into E. coli, and its fractional energy tax s_c = Delta C / C_total clears E. coli’s tiny 1/Ne drift threshold, so selection deletes it immediately. Drop that exact same intron, or even a monstrous 20,000-bp intron! into a huge human cell (massive C_total ~ 10^15 ATP, tiny Ne ~ 10^4), and s_c falls miles below 1/(2Ne). Natural selection literally can’t see the waste on our server bill.',
    formulas: [
      {
        label: 'Direct + Opportunistic ATP Cost of a Gene',
        latex: 'C_{\\text{gene}} \\approx C_{\\text{DNA}}(L_{\\text{tot}}) + N_{\\text{mRNA}} C_{\\text{tx}}(L_{\\text{pre}}) + N_{\\text{prot}} C_{\\text{tl}}(L_{\\text{aa}})',
        explanation: 'Your gene’s total ATP invoice adds 1x DNA duplication + mRNA turnover over the cell’s lifetime + massive polypeptide assembly (~4 high-energy phosphates per peptide bond plus the ATP needed to brew each amino acid).',
      },
      {
        label: 'Bioenergetic Selective Disadvantage',
        latex: 's_c \\approx \\frac{\\Delta C}{C_{\\text{cell}}} \\quad \\text{vs drift barrier } \\frac{1}{2 N_e}',
        explanation: 'An energy leak only gets fixed if its fraction of the whole cell’s ATP budget (Delta C / C_cell) beats the 1/(2Ne) drift noise floor, which fails miserably in huge, low-Ne human cells.',
      },
    ],
    breakdowns: [
      { title: 'Why Protein Copies Dominate', badge: 'N_p ~ 10^4 - 10^6', detail: 'Each bacterial mRNA gets translated ~40–100 times into 10^4–10^6 enzyme copies, making protein assembly the runaway GPU-cluster expense of cell biology.' },
      { title: 'Intron Purging Asymmetry', badge: 'Bacteria vs Human', detail: 'In tiny E. coli (budget ~2.5e10 ATP, Ne ~ 10^8), even 1 kb of junk intron costs enough fractional ATP (> 1/Ne) to get purged; in humans (~1e15 ATP, Ne ~ 10^4), it slips right under the radar.' },
      { title: 'Allometric Metabolic Laws', badge: 'V^0.9 scaling', detail: 'From single-celled microbes on up, energy budgets climb nearly proportionally with cell volume (~V^0.9) until physical nutrient diffusion caps how fast cells can divide.' },
      { title: 'Empirical Amino-Acid Currency', badge: '11–74 ATP/AA', detail: 'Not all amino-acid bricks cost the same! Fancy Tryptophan runs ~74 ATP from scratch vs ~11.7 ATP for cheap Glycine, so heavily expressed proteins quietly swap in bargain amino acids.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Tally DNA Nucleotide Synthesis', description: 'Charge the cold storage fee: multiply total gene length (coding exons + noncoding introns) by ~101 ATP per double-stranded base pair.' },
      { step: 2, title: 'Integrate mRNA Synthesis Turnover', description: 'Add the RAM cache bill: multiply pre-mRNA polymerization (~2–25 ATP/nt) by how many transcript copies the cell prints per cycle.' },
      { step: 3, title: 'Charge Amino-Acid Translation & Compare', description: 'Bill the heavy CPU loop (N_prot * L_aa * ~30 ATP/residue), then divide total gene cost by whole-cell budget C_cell to test against 1/(2Ne).' },
    ],
  },
  practicalExample: {
    title: 'Lynch-Marinov Cellular Gene ATP Cost Estimator (Python)',
    language: 'python',
    description: 'Compare the exact ATP invoice for building the exact same protein in lean E. coli versus intron-bloated human cells, and watch s_c plunge beneath our drift barrier.',
    code: `def gene_atp_budget(exon_bp: int, intron_bp: int, mrna_copies: int, prot_copies: int, cell_budget_atp: float):
    c_dna = (exon_bp + intron_bp) * 101
    c_tx = (exon_bp + intron_bp) * mrna_copies * 25
    c_tl = (exon_bp // 3) * prot_copies * 32
    tot = c_dna + c_tx + c_tl
    s_c = tot / cell_budget_atp
    return {"DNA_ATP": c_dna, "RNA_ATP": c_tx, "Prot_ATP": c_tl, "s_c": s_c}

# Compare expressing identical enzyme inside E. coli vs Human cell
print("E. coli :", gene_atp_budget(1200, 0, 30, 3000, cell_budget_atp=2.5e10))
print("Human   :", gene_atp_budget(1200, 20000, 30, 3000, cell_budget_atp=1.0e15))`,
    outputPreview: `E. coli : {'DNA_ATP': 121200, 'RNA_ATP': 900000, 'Prot_ATP': 38400000, 's_c': 0.001577}\nHuman   : {'DNA_ATP': 2141200, 'RNA_ATP': 15900000, 'Prot_ATP': 38400000, 's_c': 5.64e-08}`,
  },
  quiz: [
    {
      id: 'qc3-1',
      question: 'Across replication, transcription, and translation of a typical enzyme-coding gene, which process consumes the vast majority (>75%) of cellular ATP?',
      options: [
        'Polypeptide translation and amino-acid biosynthesis (hundreds to thousands of protein copies per cell cycle)',
        'DNA base-pair synthesis alone',
        'Splicing lariats',
        'Helicase unwinding at OriC',
      ],
      correctIndex: 0,
      explanation: 'Spot on! Lynch Ch. 17 showed that copying DNA once and making a few mRNAs are rounding errors compared to cranking out hundreds or thousands of heavy protein chains per cell cycle.',
    },
    {
      id: 'qc3-2',
      question: 'Why does adding a 1,000-bp non-coding intron trigger swift selective elimination in E. coli while thriving harmlessly inside human genes?',
      options: [
        'Bacteria have small total ATP budgets C_cell and huge Ne (so fractional s_c = Delta C / C_cell beats drift), whereas humans have giant C_cell and low Ne',
        'Bacterial RNA polymerase cannot read > 1,000 bp',
        'Human introns generate free ATP',
        'Introns cannot exist inside GC-rich DNA',
      ],
      correctIndex: 0,
      explanation: 'It’s pure cloud-bill math! A tiny fractional energy leak around 10^-6 to 10^-8 screams loud and clear above E. coli’s 1/Ne ~ 10^-8 drift floor, whereas in humans (huge C_cell and sloppy Ne ~ 10^4), natural selection can’t even detect it.',
    },
    {
      id: 'qc3-3',
      question: 'Why do ultra-abundant microbial enzymes avoid expensive bulky amino acids like Tryptophan whenever chemically interchangeable?',
      options: [
        'Tryptophan costs ~74 ATP to synthesize vs ~12 ATP for Glycine/Alanine, amplifying selection against costly residues at high copy counts',
        'Tryptophan stalls DNA ligase',
        'Ribosomes lack W codons',
        'Glycine has 4 hydrogen bonds',
      ],
      correctIndex: 0,
      explanation: 'When you’re printing 10^5–10^6 copies of an enzyme every cycle, paying ~74 ATP for Tryptophan instead of ~12 ATP for Glycine adds up fast, so high-Ne microbes optimize their amino-acid shopping list (Lynch Ch. 17)!',
    },
    {
      id: 'qc3-4',
      question: 'According to Lynch Ch. 8 scaling relationships, roughly what share of a rapidly growing bacterial cell’s total dry mass/energy invests directly into ribosomes?',
      options: ['<0.1%', '~20–40% (limiting maximum cell division speed)', '99%', '0%, RNA does all catalysis alone'],
      correctIndex: 1,
      explanation: 'Imagine spending 20–40% of your company’s entire datacenter budget just building more 3D printers! Ribosomes eat up so much bacterial mass and ATP that they physically cap how fast bacteria can double.',
    },
  ],
};
