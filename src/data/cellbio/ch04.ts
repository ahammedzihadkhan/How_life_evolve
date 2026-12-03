import type { ChapterData } from '../../types/textbook';

export const cellCh04: ChapterData = {
  id: 'cell-ch4',
  trackId: 'cellbio',
  number: 4,
  level: 'advanced',
  title: 'Marginal Protein Stability & Kinetic Proofreading Fidelity',
  shortTitle: 'Stability & kinetic proofreading',
  subtitle:
    'Here is some wild biochemical tea: real proteins walk right along a melting cliff at around -6 to -7 kcal/mol, and ribosomes literally pay extra GTP for two-factor authentication to catch wrong amino acids.',
  estimatedMinutes: 15,
  keywords: ['Protein Folding Stability', 'Delta G', 'Chaperones', 'Kinetic Proofreading', 'Hopfield', 'Thermodynamics'],
  sources: ['Lynch Ch. 12, 13, 14 & 20'],
  visualPipeline: {
    input: 'Stability Distribution + Discrimination DeltaDeltaG',
    engine: 'Mutational Pressure vs Drift Barrier + 2-Step GTP Gate',
    output: 'Marginal Folding Equilibrium & Squared Fidelity',
  },
  analogy: {
    title: 'Bridges Built Right on the Melt Cliff + Ribosomal Two-Factor Authentication (2FA)',
    story:
      'Let’s unpack two juicy engineering mysteries inside your cells:\n\n1) Why are almost all your proteins barely stable enough not to unravel into scrambled goo (around -6 or -7 kcal/mol, literally a few weak bonds above melting)? Think of building a bridge just 5% above collapse load instead of 100x stronger. Random amino-acid typos almost always weaken folding (+1 kcal/mol), while once a protein is 99.99% folded, making it indestructible gives a fitness bump smaller than the 1/(2Ne) drift floor, so evolution shrugs and parks every protein right on the edge!\n2) How does a ribosome (your protein 3D-printer) pick the right amino-acid delivery truck (tRNA) when simple chemical stickiness only separates good from bad by ~100:1? John Hopfield realized the ribosome pays for 2FA: it burns an irreversible GTP energy token to force a time-delayed second check, squaring 100x accuracy into 10,000x!',
    keyTakeaway:
      'Mutation-drift balance pins proteins onto a razor-thin stability cliff (~ -6 to -7 kcal/mol), while irreversible ATP/GTP burning lets kinetic proofreading smash equilibrium accuracy limits.',
    sceneItems: [
      { tag: 'Thermodynamic cliff', label: 'Delta G_fold margin (~ -7)', mapsTo: 'Once P_fold hits ~99.99%, the sigmoid flattens out and selection goes blind to extra stability' },
      { tag: 'Auto-healing daemon', label: 'Chaperones (GroEL / Hsp70)', mapsTo: 'Refold helpers rescue wobbly proteins, letting mutations push stability even closer to zero' },
      { tag: 'Hardware 2FA gate', label: 'Hopfield kinetic proofread', mapsTo: 'Burns irreversible GTP to test tRNA twice -> error squares from f0 (~10^-2) to f0^2 (~10^-4)' },
    ],
  },
  lab: {
    title: 'Marginal Folding Equilibrium & Hopfield Proofreading Lab',
    subtitle: 'See why proteins stall marginally stable and toggle GTP proofreading amplification.',
    instructions:
      'Adjust Protein Folding Free Energy Delta G and Effective Size Ne to track fraction folded vs mutational destabilization pressure, then toggle Hopfield 2-Step Kinetic Proofreading to see error rejection square.',
    componentId: 'cell-ch4',
  },
  coreConcept: {
    summary:
      'In Lynch Ch. 12 and 14, structural genomics revealed a hilarious paradox: almost every random amino-acid mutation weakens a protein by roughly +1 kcal/mol, yet natural enzymes hang out narrowly between -5 and -15 kcal/mol (often right around -6 to -7 kcal/mol), barely 99%–99.999% folded.\n\nWhy don’t they evolve ultra-tough -30 kcal/mol armor? Check the Boltzmann folding curve P_fold = 1 / (1 + exp(Delta G / RT)): sliding from -7 to -25 kcal/mol improves foldedness by a microscopic ~10^-6, which disappears completely below the 1/(2Ne) drift barrier! Meanwhile, Lynch Ch. 20 explains how ribosomes and tRNA-charging enzymes use Hopfield kinetic proofreading, spending extra ATP or GTP to push recognition out of equilibrium and square single-step accuracy f_0.',
    formulas: [
      {
        label: 'Boltzmann Two-State Protein Folding Fraction',
        latex: 'P_{\\text{fold}}(\\Delta G) = \\frac{1}{1 + e^{\\Delta G / (RT)}} \\qquad (RT \\approx 0.6 \\text{ kcal/mol})',
        explanation: 'At Delta G ≈ -7 kcal/mol, barely ~1 in 100,000 copies is unfolded; pushing deeper hits a dead-flat sigmoid plateau where extra stability buys zero visible fitness.',
      },
      {
        label: 'Hopfield Kinetic Proofreading Amplification',
        latex: 'f_{\\text{1-step}} = e^{-\\Delta\\Delta G / RT} \\approx 10^{-2} \\implies f_{\\text{proofread}} \\approx f_0^2 \\approx 10^{-4}',
        explanation: 'By burning GTP to reset the ribosome clock out of thermodynamic equilibrium, the wrong tRNA gets tested twice before locking in, squaring error rates downward.',
      },
    ],
    breakdowns: [
      { title: 'Why Over-Stable Proteins Rarely Evolve', badge: 'Flat plateau', detail: 'Mutational gravity constantly nudges folding energy toward +0 (melted); selection only pushes back right along the steep cliff near -5 to -7 kcal/mol.' },
      { title: 'Expression Level vs Evolutionary Rate', badge: 'E-R anticorrelation', detail: 'Super-abundant proteins evolve the slowest of all (Lynch Ch. 12), because if you print 10^6 copies, even tiny misfolding makes toxic protein clumps everywhere.' },
      { title: 'Multimer Interface Evolution', badge: 'Hydrophobic glue', detail: 'Ever wonder why proteins team up into dimers or tetramers? Lynch Ch. 13 shows sticky water-hating surface patches often glue sister copies together nonadaptively first!' },
      { title: 'Energy Cost of Precision', badge: 'Discarded tRNA', detail: 'Kinetic proofreading willingly wastes GTP and kicks out near-match tRNAs mid-flight rather than shipping buggy proteins.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Evaluate Boltzmann Fold Probability', description: 'Plug Delta G into the two-state folding curve against thermal room-temperature wiggle energy RT ≈ 0.6 kcal/mol.' },
      { step: 2, title: 'Compare Marginal Slope vs Drift Floor', description: 'Spot the exact stability edge where the marginal fitness gain Delta s from extra folding drops below 1/(2Ne).' },
      { step: 3, title: 'Drive Non-Equilibrium GTP Gate', description: 'Split tRNA acceptance into initial binding, an irreversible GTP hydrolysis checkpoint, and a second rejection window.' },
    ],
  },
  practicalExample: {
    title: 'Boltzmann Folding Stability & Hopfield Error Squaring (Python)',
    language: 'python',
    description: 'See both curves in Python: watch unfolded protein fraction vanish into diminishing returns past -7.5 kcal/mol, then watch 2FA kinetic proofreading square a 1% error into 0.009%.',
    code: `import math

RT = 0.6  # kcal/mol at ~300K

def frac_folded(delta_g: float) -> float:
    return 1.0 / (1.0 + math.exp(delta_g / RT))

def proofread_error(ddg: float, two_step: bool = True) -> float:
    f0 = math.exp(-ddg / RT)
    return f0 * f0 if two_step else f0

for dg in [-2.0, -5.0, -7.5, -15.0]:
    print(f"DeltaG={dg:5.1f} kcal/mol | Unfolded fraction = {1 - frac_folded(dg):.2e}")

print("1-step Equilibrium Error (ddG=2.8):", f"{proofread_error(2.8, False):.2e}")
print("2-step Kinetic Proofread Error    :", f"{proofread_error(2.8, True):.2e}")`,
    outputPreview: `DeltaG= -2.0 kcal/mol | Unfolded fraction = 3.44e-02\nDeltaG= -5.0 kcal/mol | Unfolded fraction = 2.40e-04\nDeltaG= -7.5 kcal/mol | Unfolded fraction = 3.73e-06\nDeltaG=-15.0 kcal/mol | Unfolded fraction = 1.39e-11\n1-step Equilibrium Error (ddG=2.8): 9.40e-03\n2-step Kinetic Proofread Error    : 8.84e-05`,
  },
  quiz: [
    {
      id: 'qc4-1',
      question: 'Why do wild-type cellular proteins generally hover near marginal thermodynamic stability (-5 to -10 kcal/mol) rather than hyper-stable -40 kcal/mol?',
      options: [
        'At ~ -7 kcal/mol proteins are already ~99.999% folded; further stabilizing mutations confer tiny gains < 1/(2Ne) and cannot outcompete destabilizing mutation pressure',
        'Hyper-stable proteins poison chromosomes',
        'DNA cannot encode > -10 kcal/mol',
        'Chaperones destroy hyper-stable enzymes',
      ],
      correctIndex: 0,
      explanation: 'Nailed it! At around -7 kcal/mol, a protein is already ~99.999% folded. Trying to make it hyper-stable buys a tiny fitness upgrade below 1/(2Ne), so destabilizing random mutations push every protein right back onto the cliff edge.',
    },
    {
      id: 'qc4-2',
      question: 'What physical resource must Hopfield kinetic proofreading burn in order to beat equilibrium substrate discrimination f_0?',
      options: [
        'Free energy (ATP or GTP hydrolysis) driving an irreversible non-equilibrium reset step',
        'Extra genomic introns',
        'Sunlight photons in every mitochondrion',
        'Higher temperature heat shocks',
      ],
      correctIndex: 0,
      explanation: 'Thermodynamics is ruthless: without spending energy, a 1-step binding test hits a hard ceiling at exp(-DeltaDeltaG/RT). Burning ATP/GTP pays for the irreversible 2FA reset so the ribosome gets a second independent shot to boot out impostor tRNAs!',
    },
    {
      id: 'qc4-3',
      question: 'Why do highly abundant proteins (like ribosomal proteins or actin) exhibit far slower evolutionary sequence divergence than rare proteins (E–R anticorrelation)?',
      options: [
        'Because even a tiny fraction of misfolded copies inside 10^6 total molecules creates overwhelming toxic aggregation burden and energetic loss',
        'Abundant proteins never experience DNA replication',
        'Low-expression genes have zero mutations',
        'RNA polymerase proofreads abundant mRNAs first',
      ],
      correctIndex: 0,
      explanation: 'It’s pure scale! If a rare protein misfolds 0.1% of the time, who cares, but if a protein with 1,000,000 copies misfolds 0.1% of the time, your cell fills up with 1,000 toxic junk clumps and burns ATP cleaning up the mess (Lynch Ch. 12).',
    },
    {
      id: 'qc4-4',
      question: 'How can molecular chaperones like GroEL/Hsp70 influence protein sequence evolution (Lynch Ch. 14)?',
      options: [
        'They buffer moderately destabilizing substitutions, shifting stable evolutionary folds closer to marginal tolerance limits',
        'They turn RNAs into lipids',
        'They eliminate kinetic proofreading',
        'They double mutation rates directly',
      ],
      correctIndex: 0,
      explanation: 'Chaperones are basically protein babysitters! Because GroEL/Hsp70 keep mildly wobbly proteins refolded and functional, selection stops punishing slight destabilization, letting sequences drift right onto thinner stability margins (Lynch Ch. 14).',
    },
  ],
};
