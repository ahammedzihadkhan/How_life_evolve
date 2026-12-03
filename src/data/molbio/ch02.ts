import type { ChapterData } from '../../types/textbook';

export const molbioCh02: ChapterData = {
  id: 'molbio-ch2',
  trackId: 'molbio',
  number: 2,
  level: 'beginner',
  title: 'Bacterial Operons & Boolean Regulatory Circuits',
  shortTitle: 'Operons & gene logic gates',
  subtitle:
    'Wait until I spill the tea on how cheap E. coli bacteria wire metabolic genes into physical AND/NOT boolean circuits (the lac and trp operons) using shape-shifting switches and abort hairpins.',
  estimatedMinutes: 13,
  keywords: ['Operon', 'lac Operon', 'trp Operon', 'CAP-cAMP', 'LacI', 'Attenuation', 'Allostery'],
  sources: ['Weaver Ch. 7 & 9'],
  visualPipeline: {
    input: 'Metabolite Levels (Lactose, Glucose, Trp)',
    engine: 'Allosteric TFs + RNA Attenuator Hairpins',
    output: 'Boolean Operon Transcription Rate',
  },
  analogy: {
    title: 'Hardware Middleware Logic Gates Running Microservice Gene Clusters',
    story:
      'Wait until I tell you how ruthlessly stingy E. coli bacteria are with their energy budget. First, an operon is basically a cluster of related metabolic genes wired behind one shared promoter switch, like bundling related microservices behind a single API flag so the cell toggles the whole crew at once.\n\nE. coli refuses to burn precious ATP compiling heavy lactose-digesting enzymes when easy, ready-to-eat glucose is already sitting in RAM. So it hardwires the lac operon like a physical AND-gate: "Lactose is present (kick off the LacI roadblock)" AND "Glucose is empty (summon the CAP-cAMP booster)" must BOTH evaluate True before RNA Polymerase spins up full blast.',
    keyTakeaway:
      'Tiny metabolite molecules act like conformational config flags, snapping onto transcription-factor proteins to bend them ON or OFF in microseconds without changing a single byte of DNA.',
    sceneItems: [
      { tag: 'Active-low mutex', label: 'LacI / TrpR roadblocks', mapsTo: 'Physically parks on the Operator DNA span like a locked gate, blocking RNA Polymerase from passing' },
      { tag: 'Low-glucose SOS flare', label: 'cAMP-CAP DNA bender', mapsTo: 'When glucose runs dry, cAMP spikes and teams up with CAP to bend DNA upstream and haul Polymerase onto the promoter' },
      { tag: 'Hardware branch abort', label: 'trp attenuator hairpin', mapsTo: 'A trailing ribosome stalls to keep the 2:3 green-light loop open, or zooms past to snap the 3:4 stop hairpin shut' },
    ],
  },
  lab: {
    title: 'Interactive lac & trp Operon Boolean Circuit Lab',
    subtitle: 'Toggle Glucose, Lactose, and Tryptophan signals to watch RNAP docking and hairpin switching live.',
    instructions:
      'Toggle Lactose and Glucose sliders in the lac Operon panel to evaluate the molecular AND gate, then inspect how Tryptophan stalls or releases the 2:3 vs 3:4 leader RNA attenuator loop.',
    componentId: 'molbio-ch2',
  },
  coreConcept: {
    summary:
      'Weaver Ch. 7 & 9 tell the classic story of Jacob and Monod uncovering operons, bacterial gene clusters transcribed together onto one shared mRNA alongside sleek kinetic fine-tuning.\n\nIn the inducible lac operon (switched ON to digest lactose), allolactose acts as the key that pries the LacI repressor off DNA, while missing glucose raises cAMP to fire up CAP, multiplying transcription ~50×. Flip the script for the repressible trp operon (switched OFF when enough tryptophan is already stocked): it pairs a coarse TrpR operator lock (~70×) with a real-time ribosome-racing trick called attenuation (~10×) for a wild ~700× total dynamic range.',
    formulas: [
      {
        label: 'lac Operon Combinatorial Output Logic',
        latex: '\\text{Rate}_{\\text{lac}} \\propto \\underbrace{[\\neg\\text{LacI}_{\\text{bound}}]}_{\\text{Lactose present}} \\times \\underbrace{[\\text{CAP\\cdot cAMP}_{\\text{bound}}]}_{\\text{Glucose absent}}',
        explanation:
          'Pure boolean AND logic in wet chemistry: you only hit peak transcription when BOTH the brake is released (lactose kicks LacI off) AND the turbo activator is docked (no glucose brings CAP·cAMP to recruit RNA Polymerase).',
      },
      {
        label: 'Combined trp Dynamic Range',
        latex: '\\text{Fold Range}_{\\text{total}} = R_{\\text{TrpR}} \\times R_{\\text{Attenuator}} \\approx 70 \\times 10 = 700\\times',
        explanation:
          'Two totally independent checkpoints, blocking promoter startup at the operator (~70×) plus aborting early transcription with an RNA hairpin (~10×), multiply together for ~700× precision.',
      },
    ],
    breakdowns: [
      {
        title: 'Inducible vs Repressible',
        badge: 'Catabolic vs Anabolic',
        detail:
          'Cleanup/digestion operons like lac stay OFF by default and boot up only when the food (lactose) arrives; factory operons like trp stay ON by default and shut down once product (tryptophan) piles up.',
      },
      {
        title: 'Allosteric Shape Shift',
        badge: 'Helix-Turn-Helix',
        detail:
          'Allostery is just molecular origami: when a small metabolite docks into a side pocket, the protein twists its DNA-grabbing alpha-helices out of alignment so it pops straight off DNA\'s major grooves.',
      },
      {
        title: 'Ribosomal Coupling in Bacteria',
        badge: 'No nucleus wall',
        detail:
          'Bacteria have zero nuclear wall separating DNA from protein factories, so ribosomes jump onto fresh mRNA and start translating while RNA Polymerase is STILL writing it, the exact race condition behind attenuation.',
      },
      {
        title: 'Cis Operator vs Trans Factor',
        badge: 'Local vs Broadcast',
        detail:
          'Mutating an operator sequence is strictly cis (local, it only affects genes welded onto that exact same DNA wire), while the LacI repressor protein is trans (diffusing everywhere, even across separate plasmids).',
      },
    ],
    workflowSteps: [
      {
        step: 1,
        title: 'Sense Intracellular Sugar/AA Pools',
        description:
          'Check the cell\'s live dashboard: cAMP levels (which spike whenever glucose crashes), allolactose, and tryptophan-loaded tRNAs.',
      },
      {
        step: 2,
        title: 'Set Promoter Operator Occupancy',
        description:
          'Decide whether the repressor blocks the operator road and whether CAP·cAMP bends the -35/-10 promoter box to pull RNA Polymerase in.',
      },
      {
        step: 3,
        title: 'Resolve Leader Hairpin Choice',
        description:
          'Mid-transcription in the trp leader, race the trailing ribosome against RNA Polymerase to fold either the 2:3 read-through loop or the 3:4 poly-U stop hairpin.',
      },
    ],
  },
  practicalExample: {
    title: 'Discrete Operon Regulatory Boolean State Simulator (Python)',
    language: 'python',
    description:
      'Model the lac and trp operons as crisp Python boolean if/else functions to see exact steady-state expression levels across sugar and amino-acid conditions.',
    code: `def eval_lac(lactose: bool, glucose: bool) -> tuple[str, int]:
    laci_bound = not lactose
    cap_bound = not glucose
    if laci_bound:
        return "OFF (LacI blocks operator)", 1
    if cap_bound:
        return "HIGH (Induced + CAP active)", 100
    return "LOW Basal (No CAP assist)", 5

def eval_trp(trp_high: bool) -> tuple[str, int]:
    trpr_bound = trp_high
    attenuated = trp_high
    if trpr_bound and attenuated:
        return "SHUTOFF (~1x)", 1
    return "MAX SYNTHESIS (~700x)", 700

for lac, glu in [(False, True), (True, True), (True, False)]:
    print(f"lac={str(lac):5s} glu={str(glu):5s} ->", eval_lac(lac, glu))
print("trp=Low  ->", eval_trp(False))
print("trp=High ->", eval_trp(True))`,
    outputPreview: `lac=False glu=True  -> ('OFF (LacI blocks operator)', 1)\nlac=True  glu=True  -> ('LOW Basal (No CAP assist)', 5)\nlac=True  glu=False -> ('HIGH (Induced + CAP active)', 100)\ntrp=Low  -> ('MAX SYNTHESIS (~700x)', 700)\ntrp=High -> ('SHUTOFF (~1x)', 1)`,
  },
  quiz: [
    {
      id: 'qm2-1',
      question: 'Under high Glucose AND high Lactose simultaneously, what happens to the E. coli lac operon?',
      options: [
        'Very low basal transcription: LacI leaves, yet low cAMP prevents CAP recruitment',
        'Peak 100% transcription immediately',
        'Permanent complete repression by LacI',
        'Allolactose degrades the chromosome',
      ],
      correctIndex: 0,
      explanation:
        'Surprise, it barely trickles! Sure, lactose kicks the LacI repressor out of the way, but because glucose is still plentiful, E. coli suppresses adenylate cyclase (keeping cAMP flat), so the CAP booster never docks to help RNA Polymerase bind strongly (Weaver Ch. 7).',
    },
    {
      id: 'qm2-2',
      question: 'Why does transcriptional attenuation (trp operon 2:3 vs 3:4 hairpin) work in bacteria but NOT in human nuclei?',
      options: [
        'Prokaryotic ribosomes translate nascent mRNA simultaneously inside the same compartment while RNA Pol still elongates',
        'Human RNA has no Uracil bases',
        'Bacteria lack hairpin loops',
        'Human enzymes lack Tryptophan',
      ],
      correctIndex: 0,
      explanation:
        'In bacteria, transcription and translation happen in the exact same open-plan room, ribosomes ride right behind RNA Polymerase on the freshly emerging mRNA! Eukaryotes lock transcription inside a nuclear vault and translate out in the cytosol, breaking that physical coupling.',
    },
    {
      id: 'qm2-3',
      question: 'In classical genetics (Weaver Ch. 7), why is the lacO operator site called "cis-dominant"?',
      options: [
        'An operator sequence only regulates downstream genes located physically on that exact DNA molecule',
        'It diffuses across the cytoplasm to lock plasmid promoters',
        'It binds ribosomes instead of proteins',
        'It reverses orientation daily',
      ],
      correctIndex: 0,
      explanation:
        'Think local pointer vs global broadcast (Weaver Ch. 7): the lacO operator is a physical DNA landing strip welded upstream of its own genes, so breaking it only messes up traffic on that exact contiguous chromosome, not on some separate DNA molecule across the cell.',
    },
    {
      id: 'qm2-4',
      question: 'When intracellular Tryptophan is abundant, which trp leader RNA secondary structure folds to halt transcription early?',
      options: [
        'The 3:4 stem-loop terminator followed by a poly-U stretch',
        'The 2:3 antiterminator loop',
        'A double-stranded DNA triplex',
        'A tRNA cloverleaf',
      ],
      correctIndex: 0,
      explanation:
        'When tryptophan is overflowing, the ribosome blasts right past the tandem Trp codons without slowing down, physically hogging region 2 so regions 3 and 4 snap into the terminator stem-loop right before a slippery poly-U tract, kicking Polymerase off early!',
    },
  ],
};
