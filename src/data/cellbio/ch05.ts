import type { ChapterData } from '../../types/textbook';

export const cellCh05: ChapterData = {
  id: 'cell-ch5',
  trackId: 'cellbio',
  number: 5,
  level: 'advanced',
  title: 'Endosymbiosis, Muller’s Ratchet & Origins of Complexity',
  shortTitle: 'Endosymbiosis & complexity',
  subtitle:
    'Grab another espresso for the ultimate cellular origin heist: your mitochondria are ancient captured bacteria stuck inside an asexual clone ratchet, slowly evacuating their genes to survive.',
  estimatedMinutes: 16,
  keywords: ['Endosymbiosis', 'Mitochondria', 'Muller Ratchet', 'Meiosis', 'Multicellularity', 'Effective Population Size'],
  sources: ['Lynch Ch. 10, 11, 23 & 24'],
  visualPipeline: {
    input: 'Asexual Organelle Size N_e + Mutation Influx U',
    engine: 'Poisson Least-Loaded Class Ratchet Extinction',
    output: 'Irreversible Load Clicks & Endosymbiont Shrinkage',
  },
  analogy: {
    title: 'A Git Repo Without Pull-Request Merges Suffering Irreversible Bit-Rot Clicks',
    story:
      'Picture a fleet of cloned software servers running strictly asexual, no Pull Requests, no branch merges, zero recombination ever. Every release slips in a few annoying bugs.\n\nIf the one remaining bug-free golden server accidentally misses getting deployed one generation (pure bad demographic luck!), nobody left has clean code, and without merging branches you can NEVER reconstruct a zero-bug version again, the ratchet just went CLICK toward meltdown. Your mitochondria, originally free-living alpha-proteobacteria swallowed by an ancestral host cell, are trapped inside that exact asexual ratchet right now! Their genius escape? Evacuating ~99% of their original ~3,000 bacterial genes into the host’s sexually recombining nucleus.',
    keyTakeaway:
      'Clonal mitochondrial genomes trapped on Muller’s Ratchet shed almost all genes into the recombining nucleus, while larger eukaryotic cells dropped Ne, loosening the Drift Barrier enough for bloated genomes and multicellularity to emerge.',
    sceneItems: [
      { tag: 'One-way bug ratchet', label: 'Muller ratchet clicks', mapsTo: 'Once the zero-bug class n_0 = N·exp(-U/s) vanishes by luck, asexual clones can never rebuild it' },
      { tag: 'Hostage server migration', label: 'Mitochondrial reduction', mapsTo: 'Swallowed alpha-proteobacterium (~3,000 genes) gutted down to just 37 human mtDNA genes' },
      { tag: 'Lowered Ne side effect', label: 'Eukaryotic scaling shift', mapsTo: 'Bigger bodies shrank Ne, relaxing purifying selection so introns, spliceosomes & multicellularity evolved' },
    ],
  },
  lab: {
    title: 'Muller’s Ratchet Organelle Meltdown & Endosymbiont Simulator',
    subtitle: 'Trigger asexual genetic drift clicks when population size N or selection s drops relative to mutation rate U.',
    instructions:
      'Vary Asexual Population Size N, Genomic Deleterious Rate U, and Penalty s. Run the Monte Carlo ratchet across 80 generations to see when the zero-mutation class goes extinct and load clicks ratchet upward.',
    componentId: 'cell-ch5',
  },
  coreConcept: {
    summary:
      'Lynch Ch. 10, 11, 23, and 24 unpack how cells pulled off life’s biggest architectural leap. Roughly two billion years ago, swallowing an alpha-proteobacterial tenant gave early eukaryotes internal folded membranes (cristae) packed with ~1,500x more aerobic ATP capacity than outer-surface glycolysis alone, turning mitochondria into internal power plants. The catch? Being passed down clonally inside egg cytoplasm slammed mitochondrial DNA with tiny population bottlenecks and Muller’s Ratchet.\n\nSo mitochondria shipped almost everything over to the host’s sexually recombining nuclear chromosomes, keeping just a skeleton crew in human mtDNA (13 critical redox proteins plus minimal rRNAs/tRNAs). Meanwhile, growing bigger eukaryotic cells and multi-tissue bodies crashed long-term Ne, opening the floodgates for introns, messy wiring, and cooperative multicellular specialization.',
    formulas: [
      {
        label: 'Size of the Unmutated Least-Loaded Class (Haigh)',
        latex: 'n_0 = N_e \\cdot \\exp\\!\\left(-\\frac{U}{s}\\right)',
        explanation: 'If mutation rate U is high, penalty s is mild, or population size Ne is small, your zero-bug clone pool n_0 dips below ~10 individuals and gets wiped out by random luck.',
      },
      {
        label: 'Mutational Meltdown Feedback',
        latex: 'n_0 = 0 \\implies \\bar{k} \\to \\bar{k} + 1 \\implies N_e \\downarrow \\text{ (acceleration toward extinction)}',
        explanation: 'Every ratchet click permanently bumps up the best clone’s minimum bug count, making cells sicker, shrinking Ne even more, and speeding up the next click.',
      },
    ],
    breakdowns: [
      { title: 'Why Sexual Recombination Exists', badge: 'Lynch Ch. 10', detail: 'Sex is basically git merge for genomes: crossing over between two chromosomes carrying different bugs rebuilds a spotless zero-mutation copy and breaks Muller’s Ratchet.' },
      { title: 'Animal mtDNA Degeneration', badge: 'Lynch Ch. 23', detail: 'Because animal mitochondria come strictly from Mom, their effective size Ne drops ~4x lower than nuclear chromosomes, leaving mtDNA shrunk to quirky, minimal tRNAs and fast-mutating remnants.' },
      { title: 'Mitochondrial ATP Boost Debate', badge: 'Ch. 8 & 23', detail: 'Giant cells hit a physical surface-area wall if they only make ATP on their outer skin; mitochondrial cristae tuck massive power-generation membranes safely inside the cytoplasm.' },
      { title: 'Costs of Multicellularity', badge: 'Ch. 24', detail: 'Running sterile body tissues, extracellular glue, and anti-cancer policing costs serious bioenergetic overhead, mostly viable only once organisms grow big and drop Ne.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Initialize Mutation-Selection Poisson Pool', description: 'Calculate how many spotless zero-mutation clones exist at equilibrium: n0 = Ne * exp(-U/s).' },
      { step: 2, title: 'Sample Asexual Reproduction Without Recombination', description: 'Simulate clonal copying weighted by survival (1 - s)^k, then sprinkle Poisson(U) fresh typos on top with zero branch merging.' },
      { step: 3, title: 'Monitor Minimum Mutation Class k_min', description: 'Watch the population’s best surviving clone k_min click irreversibly upward whenever the cleanest tier goes extinct.' },
    ],
  },
  practicalExample: {
    title: 'Stochastic Asexual Muller’s Ratchet Simulator (Python)',
    language: 'python',
    description: 'Watch Muller’s Ratchet click live in Python: compute how tiny the spotless clone pool n_0 starts, then watch 60 asexual generations irreversibly stack bugs onto the cleanest clone.',
    code: `import math, random

def haigh_n0(Ne: int, U: float, s: float) -> float:
    return Ne * math.exp(-U / s)

def run_ratchet(Ne: int = 80, U: float = 0.25, s: float = 0.08, gens: int = 60) -> int:
    pop = [0] * Ne  # deleterious mutation count per clone
    for _ in range(gens):
        weights = [(1.0 - s) ** k for k in pop]
        chosen = random.choices(pop, weights=weights, k=Ne)
        # Add Poisson deleterious mutations (mean U)
        pop = []
        for k in chosen:
            # Simple Knuth Poisson draw
            L, p, muts = math.exp(-U), 1.0, 0
            while p > L:
                p *= random.random()
                muts += 1
            pop.append(k + muts - 1)
    return min(pop)

print("Critical n0 (Ne=80, U=0.25, s=0.08):", round(haigh_n0(80, 0.25, 0.08), 2))
print("Minimum clone mutation load after 60 gens (ratchet clicks):", run_ratchet())`,
    outputPreview: `Critical n0 (Ne=80, U=0.25, s=0.08): 3.51\nMinimum clone mutation load after 60 gens (ratchet clicks): 4`,
  },
  quiz: [
    {
      id: 'qc5-1',
      question: 'Under what condition does an asexual clonal population click rapidly forward on Muller’s Ratchet?',
      options: [
        'Small effective size Ne, high genomic deleterious rate U, and weak selection s drive least-loaded class n_0 = Ne·exp(-U/s) small enough to vanish by drift',
        'Whenever sexual recombination happens every generation',
        'When mutation rate U = 0',
        'When genomes shrink to 100 bp',
      ],
      correctIndex: 0,
      explanation: 'Exactly! When n_0 = Ne·exp(-U/s) gets tiny, thanks to small Ne, high mutation influx U, or mild penalties s, random bad luck wipes out the last clean clone, and with zero recombination that click is permanent (Lynch Ch. 11).',
    },
    {
      id: 'qc5-2',
      question: 'Why did mitochondria surrender nearly all ~3,000 ancestral bacterial genes cleanly into the host eukaryote’s nuclear genome?',
      options: [
        'Moving genes into the sexually recombining nucleus rescues them from clonal mitochondrial Muller ratchet decay and maternal bottlenecks',
        'Nuclear histones only translate mitochondrial sugars',
        'Ribosomes are absent inside mitochondria',
        'Oxygen destroys nuclear DNA first',
      ],
      correctIndex: 0,
      explanation: 'Pure survival migration! Staying stuck in mom-only clonal mtDNA meant relentless Muller’s Ratchet bit-rot, so mitochondria shipped ~99% of their codebase to the sexually recombining nuclear server (Lynch Ch. 23).',
    },
    {
      id: 'qc5-3',
      question: 'How does meiotic sex/recombination defeat Muller’s Ratchet?',
      options: [
        'Crossing over between two lineages carrying mutations at DIFFERENT loci reconstructs a clean zero-mutation chromosome',
        'Recombination lowers temperature inside nuclei',
        'Sex blocks all transposable elements permanently',
        'Meiosis turns RNA back into DNA',
      ],
      correctIndex: 0,
      explanation: 'Think of two devs who broke completely different files: cherry-pick the clean half from Parent 1 and the clean half from Parent 2, and boom, you just rebuilt a pristine zero-mutation chromosome!',
    },
    {
      id: 'qc5-4',
      question: 'In Lynch Ch. 24’s synthesis, how does dropping Ne during eukaryotic & multicellular evolution paradoxially enable complexity?',
      options: [
        'Weakened purifying selection permits introns, complex signaling wiring, and neutral subunits to persist as raw evolutionary building blocks',
        'Multicellular organisms always mutate at 10^-15 / bp',
        'Smaller Ne doubles ribosome speed instantaneously',
        'Complex body plans eliminate genetic drift',
      ],
      correctIndex: 0,
      explanation: 'Isn’t that the coolest twist? Once larger bodies lowered Ne and relaxed the Drift Barrier, genomes stopped aggressively deleting messy junk, accidentally stockpiling introns, extra protein parts, and wiring that evolution later wired up into fancy organs!',
    },
  ],
};
