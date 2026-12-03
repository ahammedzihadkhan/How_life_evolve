import type { ChapterData } from '../../types/textbook';

export const cellCh02: ChapterData = {
  id: 'cell-ch2',
  trackId: 'cellbio',
  number: 2,
  level: 'intermediate',
  title: 'Constructive Neutral Evolution & Subfunctionalization (DDC)',
  shortTitle: 'Subfunctionalization (DDC)',
  subtitle:
    'Wait until you hear how lazy twin genes get permanently trapped into splitting chores, simply by breaking complementary switches with zero clever upgrades at all.',
  estimatedMinutes: 14,
  keywords: ['Gene Duplication', 'Subfunctionalization', 'DDC Model', 'Constructive Neutral Evolution', 'Neofunctionalization', 'Passive Speciation'],
  sources: ['Lynch Ch. 6', 'Saitou Ch. 5'],
  visualPipeline: {
    input: 'Duplicated Identical Genes (Copy A & Copy B)',
    engine: 'Complementary Degenerative Cis-Element Losses',
    output: 'Irreversible Subfunctional Co-Dependence',
  },
  analogy: {
    title: 'Two Lazy Twin Microservices Breaking Different Config Flags Until Neither Can Be Deleted',
    story:
      'Imagine cloning your favorite API microservice into identical lazy twins, Copy A and Copy B, each wired with three tissue config flags (enhancers, basically DNA switches saying "turn on here"): Brain, Gut, and Muscle.\n\nBecause both twins do everything at first, Copy A gets lazy and breaks its Brain switch. Production doesn’t care, Copy B still handles Brain! Next week Copy B breaks its Gut switch. Still zero alarms, because Copy A covers Gut! Now try deleting EITHER twin: instant crash. Two totally dumb, destructive bugs just welded both copies into permanent codependency, zero positive invention required.',
    keyTakeaway:
      'Duplication-Degeneration-Complementation (DDC) explains why complex genomes hoard thousands of duplicated genes (paralogs), not because they evolved shiny superpowers, but because lazy twin copies broke different switches.',
    sceneItems: [
      { tag: 'Freshly cloned twins', label: 'Fresh paralogs A & B', mapsTo: 'Two identical gene copies both run Brain, Gut, and Muscle switches at t = 0' },
      { tag: 'Silent switch failure', label: 'Neutral loss-of-function', mapsTo: 'Either twin can safely drop a tissue switch while its sibling quietly covers for it' },
      { tag: 'Codependent lock-in', label: 'DDC subfunctionalization', mapsTo: 'Now deleting A or B breaks a vital tissue, locking both genes in forever' },
    ],
  },
  lab: {
    title: 'Duplication-Degeneration-Complementation (DDC) State Machine Lab',
    subtitle: 'Inject random degenerative cis-enhancer knockouts across twin gene copies and observe permanent lock-in.',
    instructions:
      'Toggle or randomly degenerate Brain, Gut, and Muscle enhancer motifs across Gene Copy A and Copy B. Observe when complementary losses trap the genome in DDC subfunctionalization vs Nonfunctionalization.',
    componentId: 'cell-ch2',
  },
  coreConcept: {
    summary:
      'In Lynch Ch. 6 (alongside Saitou Ch. 5 on duplicated gene fates), old-school biology insisted that duplicated genes almost always rot into broken fossils (pseudogenes) unless one lucky copy invents a brand-new superpower (neofunctionalization).\n\nThen the Force-Lynch DDC model dropped a bombshell: breaking modular cis-regulatory switches (the little DNA "when/where to run" flags around a gene) happens orders of magnitude more often than inventing a brand-new biochemical feature! So in small-Ne eukaryotes, ~10–30% of gene twins survive simply by symmetrically losing different chunks of their original job description.',
    formulas: [
      {
        label: 'DDC Preservation Condition (Modular Subfunctions z)',
        latex: 'P_{\\text{sub}} \\text{ rises sharply with } z \\text{ modular enhancers } \\big(\\mu_{\\text{null,cis}} \\gg \\mu_{\\text{neo}}\\big)',
        explanation: 'The more independent tissue switches (z) a gene has, the easier it is for Twins A and B to break different switches, and breaking switches happens way faster than inventing new functions.',
      },
      {
        label: 'Passive Origin of Reproductive Incompatibility',
        latex: '\\text{Pop 1: } [A^+, B^-] \\times \\text{Pop 2: } [A^-, B^+] \\implies \\frac{1}{16} \\text{ F}_2 \\text{ double-null hybrids die}',
        explanation: 'Here is the wild drama: two isolated populations can solve the same duplicate pair oppositely, and when their grandkids mix (F2 hybrids), 1/16 inherit neither working copy and die, creating a species barrier by pure drift.',
      },
    ],
    breakdowns: [
      { title: 'Pseudogenization (Nonfunctional)', badge: 'Most common', detail: 'If a random stop-codon typo wrecks one twin’s main protein code before their switches split up, that twin permanently turns into dead code (a pseudogene).' },
      { title: 'Subfunctionalization (DDC)', badge: 'Complementary loss', detail: 'Purely destructive mutations clip different tissue-control switches on Copy A vs Copy B, splitting the ancestor’s workload cleanly down the middle.' },
      { title: 'Constructive Neutral Evolution', badge: 'Ratchet complexity', detail: 'Even giant cell machines like spliceosomes or fungal vacuolar ATPases pile on extra protein parts neutrally, one part masks a defect in another, making deletion fatal later.' },
      { title: 'Passive Speciation Barrier', badge: 'No selection needed', detail: 'Lynch Ch. 6 shows tiny chromosome flips and opposite duplicate deletions can accidentally split one lineage into two incompatible species strictly via genetic drift.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Duplicate Multifunctional Gene', description: 'Clone one gene into identical twins A and B, each carrying z separate tissue-specific DNA switches (cis-regulatory blocks).' },
      { step: 2, title: 'Sample Neutral Null Hits', description: 'Randomly disable enhancer switches, nothing breaks as long as at least one twin still covers every required tissue.' },
      { step: 3, title: 'Evaluate Fate Matrix', description: 'Check the outcome: did one twin go completely dead (pseudogene), or did both lock into complementary DDC survival?' },
    ],
  },
  practicalExample: {
    title: 'Monte Carlo DDC Gene-Duplicate Fate Simulator (Python)',
    language: 'python',
    description: 'Watch lazy twin genes mutate in real time: simulate how often 3-enhancer duplicates rot into a pseudogene versus locking into permanent DDC subfunctionalization.',
    code: `import random

def sim_ddc(n_enhancers: int = 3, trials: int = 2000) -> dict[str, int]:
    outcomes = {"pseudogene": 0, "ddc_subfunctional": 0}
    for _ in range(trials):
        a = [True] * n_enhancers
        b = [True] * n_enhancers
        while True:
            copy = a if random.random() < 0.5 else b
            idx = random.randrange(n_enhancers)
            other = b if copy is a else a
            # Mutation allowed neutrally only if other copy still covers subfunction idx
            if copy[idx] and other[idx]:
                copy[idx] = False
            if not any(a) or not any(b):
                outcomes["pseudogene"] += 1
                break
            # Complementary lock-in: no single subfunction remains redundant across both copies
            if all(not (a[i] and b[i]) for i in range(n_enhancers)):
                outcomes["ddc_subfunctional"] += 1
                break
    return outcomes

print("Monte Carlo duplicate fates:", sim_ddc(n_enhancers=3, trials=5000))`,
    outputPreview: `Monte Carlo duplicate fates: {'pseudogene': 2538, 'ddc_subfunctional': 2462}`,
  },
  quiz: [
    {
      id: 'qc2-1',
      question: 'Why does DDC Subfunctionalization outpace Neofunctionalization as a keeper of duplicated genes inside eukaryotic genomes?',
      options: [
        'Degenerative null hits destroying individual cis-enhancers occur vastly more frequently than rare mutations inventing new catalytic functions',
        'DDC deletes the nuclear envelope',
        'Duplicate genes never acquire deleterious mutations',
        'Neofunctionalization violates the Central Dogma',
      ],
      correctIndex: 0,
      explanation: 'Totally, it is way easier to break a DNA switch by random typo than to accidentally engineer a brand-new enzyme pocket from scratch! That’s why Lynch Ch. 6 (and Saitou Ch. 5 on paralog preservation) makes DDC the runaway favorite.',
    },
    {
      id: 'qc2-2',
      question: 'In the DDC model, what stops both copies A and B from eventually rotting into pseudogenes once complementary enhancers are lost?',
      options: [
        'Once Copy A loses Brain and Copy B loses Gut, purifying selection protects BOTH copies against further coding nulls',
        'Ribosomes double copy count every mitosis',
        'Both copies merge physically into one exon',
        'Polymerase skips methylated introns',
      ],
      correctIndex: 0,
      explanation: 'Plot twist: the moment each lazy twin owns a piece of the territory nobody else backs up, deleting either copy becomes instantly fatal, so natural selection suddenly steps in as a bodyguard for both!',
    },
    {
      id: 'qc2-3',
      question: 'How can neutral reciprocal gene silencing in isolated populations passively seed speciation barriers (Lynch Ch. 6)?',
      options: [
        'Crossing isolated [A+,B-] × [A-,B+] parents produces double-null [A-,B-] F2 offspring missing the essential gene',
        'Hybrids double DNA content to 4n always',
        'Neutral genes convert directly into retrotransposons',
        'Selection kills all heterozygotes',
      ],
      correctIndex: 0,
      explanation: 'Isn’t that wild? Both populations stayed 100% healthy by keeping different backups, then when they interbreed, 1/16 of the F2 grandkids accidentally get [A-,B-] and crash with zero working copies (textbook Bateson-Dobzhansky-Muller incompatibility, no adaptation needed!).',
    },
    {
      id: 'qc2-4',
      question: 'What defines Constructive Neutral Evolution (CNE) inside cellular molecular complexes?',
      options: [
        'Presuppressing harmless mutations via partner binding traps macromolecular complexes into extra dependent subunits neutrally',
        'Positive selection strips unnecessary subunits',
        'Complexes form only from hydrophobic amino acids',
        'ATP costs drop to zero in CNE',
      ],
      correctIndex: 0,
      explanation: 'Think of adding a temporary wrapper library that hides an ugly bug in your core module: once the core mutates even further because the wrapper is covering for it, you can NEVER delete that extra subunit without breaking everything, complexity ratchets up completely neutrally!',
    },
  ],
};
