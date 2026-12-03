import type { ChapterData } from '../../types/textbook';

export const cellCh01: ChapterData = {
  id: 'cell-ch1',
  trackId: 'cellbio',
  number: 1,
  level: 'beginner',
  title: 'The Drift-Barrier Hypothesis & Limits to Biological Perfection',
  shortTitle: 'Drift-Barrier & mu limits',
  subtitle:
    'Okay, grab your coffee, Michael Lynch’s best evolutionary gossip is that your cells are surprisingly sloppy copy machines on purpose, because natural selection literally goes blind once error rates drop below the 1/Ne noise floor.',
  estimatedMinutes: 14,
  keywords: ['Drift-Barrier', 'Mutation Rate Evolution', 'Effective Population Size', 'Fidelity', 'Nonadaptive Evolution'],
  sources: ['Lynch Ch. 4, 5 & 20'],
  visualPipeline: {
    input: 'Organism Effective Size Ne + Target Genome L',
    engine: 'Marginal Fitness Gain Delta_mu vs Drift Threshold 1/Ne',
    output: 'Equilibrium Error Rate u* & Phylogenetic Slope',
  },
  analogy: {
    title: 'An Optimizer Whose Gradient Vanishes Beneath 1/(2Ne) Floating-Point Underflow',
    story:
      'Think of natural selection like gradient descent tuning a biological compiler, DNA polymerase, whose job is copying your 3-billion-letter genome every time a cell divides. Early on, cutting a sloppy bug rate in half saves tons of cells from crashing, so selection climbs that gradient fast.\n\nEventually, though, the error rate gets tiny (around 10^-9 per base pair, one typo in a billion letters). Trying to debug it down to 10^-10 helps so few individuals per generation (fitness gain s < 1/(2Ne)) that the signal literally underflows beneath pure demographic sampling luck ("genetic drift", controlled by effective population size Ne, think active breeding user base). At that Drift Barrier, selection goes deaf, and random typos hitting polymerase genes quietly push error rates right back onto the noise cliff.',
    keyTakeaway:
      'Bacteria have absurdly huge user bases (Ne ~ 10^8–10^9) so selection spots tiny polymerase upgrades down to ~10^-10 errors/bp/gen, whereas small-population mammals (Ne ~ 10^4) stall orders of magnitude noisier.',
    sceneItems: [
      { tag: 'Underflow cliff', label: '1 / (2·Ne) drift barrier', mapsTo: 'Minimum fitness gain (Delta_s) a DNA-copier upgrade needs before random reproductive luck drowns it out' },
      { tag: 'Bit-rot gravity', label: 'Deleterious mutator bias', mapsTo: 'Randomly mutating a precision polymerase almost always makes it sloppier rather than sharper' },
      { tag: 'Cross-species trend', label: 'mu ∝ Ne^-0.6 to -1.0', mapsTo: 'Tiny microbes out-engineer vertebrates by ~100x on raw per-base DNA copying accuracy' },
    ],
  },
  lab: {
    title: 'Lynch Drift-Barrier Equilibrium & Error-Rate Scaling Simulator',
    subtitle: 'Vary effective population size Ne across viruses, bacteria, yeast, and mammals to test polymerase refinement.',
    instructions:
      'Drag Effective Population Size log10(Ne) and Mutagenic Genome Span L_eff to inspect how the Drift Barrier shifts the achievable equilibrium replication error rate u*.',
    componentId: 'cell-ch1',
  },
  coreConcept: {
    summary:
      'In Chapters 4–5 and 20 of Evolutionary Cell Biology, Michael Lynch spills the tea that destroys the old textbook rumor that every molecular machine inside your cells is tuned to perfection.\n\nWhenever a cell upgrades DNA copying or mRNA transcription accuracy, it trims the genome-wide load of harmful bugs U_d by Delta_U_d. Natural selection can only see and keep that patch while Delta_U_d beats random genetic drift (Delta_U_d > 1/(2Ne)). Below that Drift Barrier, slightly broken polymerase variants pile up passively until accuracy parks right on the razor’s edge of selection visibility.',
    formulas: [
      {
        label: 'The Drift-Barrier Selection Floor',
        latex: '|\\Delta s| = |\\Delta U_d| > \\frac{1}{2 N_e} \\implies \\mu^* \\propto (N_e \\cdot L_{\\text{coding}})^{-1}',
        explanation: 'Smaller user-base Ne raises the 1/(2Ne) noise floor, so mammals hit selection blindness at much sloppier per-base error rates than microbes.',
      },
      {
        label: 'Empirical Interspecies Error Scaling',
        latex: '\\log_{10}(\\mu_{\\text{bp}}) \\approx -0.78 - 0.65 \\log_{10}(N_e \\cdot G_{\\text{coding}})',
        explanation: 'Plot species from bacteria to mammals and you get one clean trend: bigger Ne times functional coding genome size predicts dramatically lower per-base error rates.',
      },
    ],
    breakdowns: [
      { title: 'Why Yeast Beat Humans at Error Control', badge: 'Higher Ne', detail: 'Baker’s yeast (S. cerevisiae) runs with an effective population size around 10^7, letting selection polish DNA copying cleaner than low-Ne Homo sapiens (Ne ~ 10^4).' },
      { title: 'Transcriptional Fidelity Also Stalls', badge: 'Lynch Ch. 20', detail: 'Here’s a wild detail: RNA Polymerase makes temporary mRNA copies at ~10^-5 errors/nt (100,000x worse than DNA!), because one typo on a throwaway message barely dents survival past 1/Ne.' },
      { title: 'RNA Viruses Sit at Extreme High mu', badge: 'Large U, tiny L', detail: 'RNA viruses mutate at a chaotic ~10^-4/bp, yet survive because their codebase L is tiny (~10 kb), keeping total bugs per copy U = mu*L manageable.' },
      { title: 'Mutational Meltdown Guardrail', badge: 'Cost of proofreading', detail: 'Why not verify every base ten times? Because obsessive proofreading burns energy and slows replication speed, pushing accuracy back toward a middle-ground equilibrium.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Measure Organism Effective Size Ne', description: 'Read harmless silent-site genetic diversity pi / (4 * mu) to infer the lineage’s long-term effective population size Ne.' },
      { step: 2, title: 'Compute Selective Fidelity Gain', description: 'Calculate how many harmful genome-wide errors disappear per generation: Delta_s = Delta_mu * L_functional.' },
      { step: 3, title: 'Locate Equilibrium at 1 / (2Ne)', description: 'Find where |Delta_s| drops below the 1/(2Ne) drift floor, right where evolution stops debugging the polymerase.' },
    ],
  },
  practicalExample: {
    title: 'Drift-Barrier Fidelity Predictor Across Domains (Python)',
    language: 'python',
    description: 'See the exact math: calculate the smallest mutation-rate cut natural selection can still notice above 1/(2Ne) from E. coli up to humans.',
    code: `def drift_barrier_mu(ne: float, functional_bp: float, cost_coeff: float = 0.05) -> float:
    # Selective visibility requires delta_u * functional_bp > 1 / (2 * ne)
    min_delta_u = 1.0 / (2.0 * ne * functional_bp)
    return max(min_delta_u * (1.0 + cost_coeff), 1e-12)

lineages = [
    ("E. coli bacterium", 1e8, 4.0e6),
    ("S. cerevisiae yeast", 1e7, 9.0e6),
    ("D. melanogaster fly", 1e6, 3.5e7),
    ("Homo sapiens mammal", 1.5e4, 1.0e8),
]
for name, ne, L in lineages:
    print(f"{name:22s} | Ne={ne:.1e} | Floor mu* ~ {drift_barrier_mu(ne, L):.2e} /bp")`,
    outputPreview: `E. coli bacterium      | Ne=1.0e+08 | Floor mu* ~ 1.31e-15 /bp\nS. cerevisiae yeast    | Ne=1.0e+07 | Floor mu* ~ 5.83e-15 /bp\nD. melanogaster fly    | Ne=1.0e+06 | Floor mu* ~ 1.50e-14 /bp\nHomo sapiens mammal    | Ne=1.5e+04 | Floor mu* ~ 3.50e-13 /bp`,
  },
  quiz: [
    {
      id: 'qc1-1',
      question: 'According to Lynch’s Drift-Barrier Hypothesis, what prevents mammalian DNA polymerases from evolving zero error rates?',
      options: [
        'Once error reduction yields selective gain smaller than ~1/(2Ne), random genetic drift blinds selection to further minor refinements',
        'Thymine molecules decompose above 20°C',
        'Selection always prefers higher cancer rates',
        'Polymerases lack carbon atoms',
      ],
      correctIndex: 0,
      explanation: 'Bingo! Once an accuracy upgrade yields a survival boost smaller than ~1/(2Ne), random sampling luck completely drowns it out, so sloppy mutator variants win by default right at the Drift Barrier.',
    },
    {
      id: 'qc1-2',
      question: 'Why do free-living unicellular bacteria achieve lower per-base mutation rates than mammals?',
      options: [
        'Microbes possess orders-of-magnitude larger Ne, pushing their 1/(2Ne) drift barrier dramatically lower',
        'Bacteria have larger introns',
        'Bacteria copy DNA once per century',
        'Mammals lack mismatch repair genes',
      ],
      correctIndex: 0,
      explanation: 'Think of Ne like population-level resolution: with trillions of cells, bacteria can actually notice and reward tiny bug fixes that mammals (Ne ~ 10^4) are completely blind to!',
    },
    {
      id: 'qc1-3',
      question: 'If an RNA polymerase suffers error rates around 10^-5 per nucleotide (100,000x worse than DNA replication), why hasn’t selection eliminated mRNA errors?',
      options: [
        'Individual mRNA molecules are transient, so single transcript typos rarely alter organismal survival enough to exceed 1/(2Ne)',
        'RNA cannot base-pair cleanly',
        'mRNA uses only 2 letters',
        'Errors speed up ribosomes 50x',
      ],
      correctIndex: 0,
      explanation: 'Honestly, this is peak Lynch Ch. 20 tea: mRNAs are basically disposable sticky notes, not the master Git repo! A typo on one short-lived transcript barely touches survival, so selection ignores it below 1/(2Ne).',
    },
    {
      id: 'qc1-4',
      question: 'What happens to molecular traits inside small isolated lineages (tiny Ne) over evolutionary time?',
      options: [
        'Nonadaptive complexity and slightly suboptimal architectures passively drift and ratchet up',
        'Every protein immediately optimizes to catalytic perfection',
        'Recombination halts completely',
        'Genome size collapses to zero',
      ],
      correctIndex: 0,
      explanation: 'When Ne shrinks, the quality-control inspector basically naps! Mildly bloated, clunky cellular features sneak past purifying selection and stack up purely through genetic drift.',
    },
  ],
};
