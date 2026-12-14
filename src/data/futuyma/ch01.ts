import type { ChapterData } from '../../types/textbook';

export const futuymaCh01: ChapterData = {
  id: 'futuyma-ch1',
  trackId: 'futuyma',
  number: 1,
  level: 'beginner',
  title: 'Evolutionary Biology',
  shortTitle: 'Evolutionary Biology',
  subtitle:
    'From SARS-CoV-2 variant waves and proximate vs. ultimate causes to Darwin, Mendel, the Modern Synthesis, and how evolution is tested.',
  estimatedMinutes: 45,
  keywords: [
    'Futuyma',
    'Kirkpatrick',
    'Evolution 5th Edition',
    'SARS-CoV-2',
    'Natural Selection',
    'Lamarck',
    'Darwin',
    'Modern Synthesis',
    'Proximate vs Ultimate',
  ],
  sources: [
    'Futuyma, D. J., & Kirkpatrick, M. (2022). Evolution (5th ed.), Ch. 1, pp. 19-45. Sinauer Associates / Oxford University Press.',
  ],
  fullTextSource: {
    bookSlug: 'evolution-5th-edition',
    markdownAssetUrl: './books/evolution-5th-edition/01-chapter-01.md',
    assetBaseUrl: './books/evolution-5th-edition/',
    pdfPages: [19, 45],
    words: 12288,
    authors: 'Douglas J. Futuyma & Mark Kirkpatrick',
    edition: '5th Edition (2022)',
  },
  visualPipeline: {
    input: 'Heritable variation across individuals & viral genomes',
    engine: 'Natural selection, drift & particulate inheritance',
    output: 'Adaptation, common descent & branching phylogeny',
  },
  analogy: {
    title: 'Variants, Birds, and Darwin’s Gap',
    story:
      'Think of evolution through two windows at once: a live pandemic tracker where Alpha, Delta, and Omicron replace one another over months, and a 4-billion-year branching tree where ancestral lineages split and diversify. Chapter 1 shows why "nothing in biology makes sense except in the light of evolution," how Darwin linked common descent to natural selection, and how Mendelian genetics answered Darwin’s biggest gap.',
    keyTakeaway:
      'Biological evolution is inherited change in population trait frequencies across generations; scientific theories explain facts by testable, naturalistic mechanisms rather than fixed types or purpose.',
    sceneItems: [
      {
        tag: 'Sec 1.1',
        label: 'SARS-CoV-2 waves & spillover',
        mapsTo: 'Phylogenetic trees pinpoint animal reservoirs and real-time selection sweeps',
      },
      {
        tag: 'Sec 1.2',
        label: 'Proximate vs. ultimate causes',
        mapsTo: 'Testosterone & syrinx physics vs. ancestral selection from female mate choice',
      },
      {
        tag: 'Sec 1.4-1.6',
        label: 'Darwin + Mendel synthesis',
        mapsTo: 'Discrete particles preserve genetic variance so natural selection has fuel',
      },
    ],
  },
  lab: {
    title: 'Chapter 1 Interactive Animation Studio',
    subtitle:
      'Step through animated models of SARS-CoV-2 selection waves, Lamarck vs. Darwin giraffes, proximate vs. ultimate warbler song, and blending vs. Mendelian variance.',
    instructions:
      'Switch between the 4 interactive tabs, hit Play/Pause, and adjust selection s or generation speed to animate the key principles from Sections 1.1 through 1.6.',
    componentId: 'futuyma-ch1',
  },
  coreConcept: {
    summary:
      'Chapter 1 lays out the conceptual foundation of modern evolutionary biology: why phylogenetic trees trace emerging diseases like SARS-CoV-2 and HIV, how evolutionary explanations complement proximate cellular mechanisms, what separates scientific theory from hypothesis and fact, and how Darwin’s five-part theory (evolution, common descent, gradualism, populational change, natural selection) merged with Mendelian genetics to form the Evolutionary Synthesis.',
    formulas: [
      {
        label: 'Replicator selection advantage',
        latex: 'p_{t+1} = \\frac{p_t (1 + s)}{1 + s p_t}',
        explanation:
          'Discrete-generation frequency takeover for a beneficial viral or organismal variant with relative advantage s > 0.',
      },
      {
        label: 'Blending variance collapse (half per generation)',
        latex: 'V_{g+1} = \\frac{1}{2} V_g \\;\\;\\text{vs.}\\;\\; V_{g+1}^{\\text{Mendel}} = V_g',
        explanation:
          'Under paint-like blending, half of genetic variance disappears every generation; Mendelian alleles conserve variance cleanly.',
      },
    ],
    breakdowns: [
      {
        title: '1.1 Real-Time Viral Evolution',
        detail:
          'SARS-CoV-2 genomes trace spillover from bats and intermediate hosts; Alpha, Delta, and Omicron variants rose via natural selection.',
        badge: 'Sec 1.1',
      },
      {
        title: '1.2 Proximate vs. Ultimate Causes',
        detail:
          'Hormones, syrinx anatomy, and brain nuclei explain how a marsh warbler sings; sexual selection explains why singing evolved.',
        badge: 'Sec 1.2',
      },
      {
        title: '1.5 Five Components of Darwin’s Theory',
        detail:
          'Evolution as such, common descent from ancestors, gradualism, populational frequency shift, and natural selection.',
        badge: 'Sec 1.5',
      },
      {
        title: '1.8 Science & the Naturalistic Fallacy',
        detail:
          'Adaptations serve biological functions rather than cosmic purpose; what happens in nature never dictates human ethics.',
        badge: 'Sec 1.8',
      },
    ],
    workflowSteps: [
      {
        step: 1,
        title: 'Trace lineage history',
        description:
          'Compare DNA or RNA sequences to reconstruct ancestor-descendant trees and detect convergent adaptation.',
      },
      {
        step: 2,
        title: 'Pair proximate & ultimate',
        description:
          'Combine immediate physiological mechanisms with historical evolutionary fitness advantages.',
      },
      {
        step: 3,
        title: 'Test competing hypotheses',
        description:
          'Evaluate variational population shifts against null models like drift and reject non-mechanistic orthogenesis.',
      },
    ],
  },
  practicalExample: {
    title: 'Blending Variance Collapse vs. Variant Takeover',
    language: 'python',
    description:
      'Python explorer simulating Darwin’s blending-inheritance paradox alongside Mendelian variance conservation and logistic SARS-CoV-2 variant takeover.',
    code: `def simulate_chapter1(generations=8, s=0.35):
    blending_var = 1.0
    mendel_var = 1.0
    p_variant = 0.02

    print("Gen | Blending Var | Mendel Var | Variant Freq p")
    for g in range(generations + 1):
        print(f"{g:3d} | {blending_var:12.4f} | {mendel_var:10.4f} | {p_variant:14.4f}")
        blending_var *= 0.5
        p_variant = (p_variant * (1 + s)) / (1 + s * p_variant)

simulate_chapter1()`,
    outputPreview: `Gen | Blending Var | Mendel Var | Variant Freq p
  0 |       1.0000 |     1.0000 |         0.0200
  1 |       0.5000 |     1.0000 |         0.0268
  2 |       0.2500 |     1.0000 |         0.0359
  3 |       0.1250 |     1.0000 |         0.0478
  ...
  8 |       0.0039 |     1.0000 |         0.1846`,
  },
  quiz: [
    {
      id: 'futuyma-ch1-q1',
      question:
        'Why do evolutionary biologists compare the pangolin and the South American giant anteater in Chapter 1?',
      options: [
        'They are sister species that split less than 10,000 years ago',
        'Natural selection shaped similar ant-eating claws and long tongues independently in distantly related mammals (convergent evolution)',
        'Both acquired long tongues within one lifetime by stretching into termite mounds',
        'Ant-eating diets always force mitochondrial drift to stop',
      ],
      correctIndex: 1,
      explanation:
        'Convergent evolution occurs when independent lineages evolve similar adaptations in response to similar ecological selective pressures.',
    },
    {
      id: 'futuyma-ch1-q2',
      question:
        'In Chapter 1’s warbler example, the size of the brain song nucleus and syrinx structure are examples of:',
      options: [
        'Ultimate causes',
        'Convergent homoplasy',
        'Proximate causes',
        'Naturalistic fallacies',
      ],
      correctIndex: 2,
      explanation:
        'Immediate anatomical, neural, and hormonal mechanisms are proximate causes; evolutionary fitness advantages across ancestors are ultimate causes.',
    },
    {
      id: 'futuyma-ch1-q3',
      question:
        'How does Darwin’s variational theory differ fundamentally from Lamarck’s transformational theory?',
      options: [
        'Darwin proposed individual organisms transform in response to need during one lifetime',
        'Darwin argued populations shift over generations as individuals with heritable variants leave more offspring',
        'Darwin argued evolution only moves upward along a ladder toward greater complexity',
        'Lamarck proposed random DNA mutations plus particulate inheritance',
      ],
      correctIndex: 1,
      explanation:
        'Lamarck envisioned individual transformation during life; Darwin described changes in the frequencies of pre-existing heritable variants across a population.',
    },
    {
      id: 'futuyma-ch1-q4',
      question:
        'Why was blending inheritance such a serious challenge to Darwin’s original theory before Mendel’s work was recognized?',
      options: [
        'It doubled mutation rates every generation',
        'It prevented DNA recombination in viruses',
        'Averaging parental traits each generation destroys half the heritable variation selection needs',
        'It proved only females transmit mitochondria',
      ],
      correctIndex: 2,
      explanation:
        'If traits blended like black and white paint, variation would rapidly vanish into uniform gray before selection could act.',
    },
    {
      id: 'futuyma-ch1-q5',
      question:
        'Which statement correctly describes the "naturalistic fallacy" discussed in Section 1.8?',
      options: [
        'Mistaking what occurs naturally in evolution for what is morally right for human society',
        'Claiming genetic drift acts only in small populations',
        'Assuming mitochondrial mutations affect females more strongly than males',
        'Treating gravity and evolution as well-supported scientific theories',
      ],
      correctIndex: 0,
      explanation:
        'Evolutionary biology describes how the natural world operates; deriving moral prescriptions ("ought") directly from natural phenomena ("is") commits the naturalistic fallacy.',
    },
  ],
};
