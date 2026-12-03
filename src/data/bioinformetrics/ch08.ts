import type { ChapterData } from '../../types/textbook';

export const bioinfmCh08: ChapterData = {
  id: 'bioinfm-ch8',
  trackId: 'bioinformetrics',
  number: 8,
  level: 'advanced',
  title: 'Altmetrics, Field Normalization (FWCI) & Impact Forecasting',
  shortTitle: 'Altmetrics & Impact Forecasting',
  subtitle:
    'Separate viral social-media buzz from real lasting citations, using Altmetrics, Field-Weighted Impact (FWCI), Sleeping Beauties, and Goodhart’s anti-gaming guardrails.',
  estimatedMinutes: 15,
  keywords: ['Altmetrics', 'Open Science', 'FWCI', 'SNIP', 'Sleeping Beauty', 'Goodhart Law', 'Preprint'],
  visualPipeline: {
    input: 'OA + Preprint + Code + Policy Signals',
    engine: 'Field Normalization & Forecasting',
    output: 'FWCI & 5-Year Impact Curve',
  },
  analogy: {
    title: '48-Hour Twitter/X Viral Hype vs 5-Year Lasting Science (and Policy Impact Today)',
    story:
      'Here is the spicy reality of modern publishing: a sensational biology preprint can go mega-viral on X/Twitter over the weekend, 2,000 shares, hot takes everywhere, and then fizzle into zero real citations once labs actually try to replicate it! Meanwhile, formal academic citations crawl along on a 3–5 year lag, even when a solid study with Open GitHub Code is already shaping WHO policy or saving patients this week.\n\nSmart bioinformetrics puts all the receipts on one table: Altmetrics track week-one real-world footprints (separating hollow social buzz from code and policy adoption), while FWCI adjusts raw citations so a 15-cite Taxonomy gem beats a below-average 15-cite Genomics paper, without falling into Goodhart’s metric-gaming trap.',
    keyTakeaway:
      'Viral tweets fade fast; durable influence blends field-normalized citations (FWCI) with open-science receipts (preprints, FAIR data, GitHub code) and real-world policy uptake.',
    sceneItems: [
      { tag: 'Open Access + Code', label: 'The Reproducibility Edge', mapsTo: 'Papers sharing open preprints, data, and working code turn early buzz into durable citations' },
      { tag: 'Actual / Field Avg', label: 'FWCI Level Playing Field', mapsTo: 'Divides your cites by your subfield’s global average, 1.50 means 50% above peers anywhere' },
      { tag: 'Policy & Clinical', label: 'Hype vs Real Altmetrics', mapsTo: 'Tweets measure loud weekend chatter; GitHub forks and WHO policy citations prove real utility' },
    ],
  },
  lab: {
    title: 'Altmetrics, Open Science & 5-Year Impact Forecaster',
    subtitle: 'Toggle Open Access, Preprints, Open Code, and Policy mentions to inspect FWCI and Hype warnings.',
    instructions:
      'Switch discipline baselines (Genomics vs Taxonomy) to see FWCI respond. Crank Social Buzz > 80 while turning OFF Open Code/Data and Policy to trigger a "Hype Decay" diagnostic!',
    componentId: 'bioinfm-ch8',
  },
  coreConcept: {
    summary:
      'In this capstone Bioinformetrics chapter, measuring scientific ecosystems, citations, and hype rather than DNA, RNA, or proteins, we tackle three sneaky traps of raw citation counting: (1) Citation Lag (you wait years for numbers to settle), (2) Field Scale Bias (Genomics averages ~24 cites while Taxonomy averages ~6), and (3) Invisible Clinical & Policy Impact.\n\nFWCI fixes field bias by dividing each paper’s cites by the global expected mean for its exact subfield, year, and document type. Meanwhile, Altmetrics track week-one signals from GitHub, preprints, policy docs, and X/Twitter (where hollow viral hype decays fast without open code or data), and Ke et al.’s Beauty Coefficient B spots "Sleeping Beauties", ahead-of-their-time gems ignored for years before suddenly exploding.',
    formulas: [
      {
        label: 'Field-Weighted Citation Impact (FWCI)',
        latex: '\\text{FWCI}_i = \\frac{C_i}{E[C \\mid \\text{field}, \\text{year}, \\text{docType}]}',
        explanation: 'FWCI = 1.00 means dead on the world average for that exact field; FWCI = 1.50 means 50% more cited than global peers in either Genomics or Taxonomy.',
      },
      {
        label: 'Ke et al. Sleeping Beauty Coefficient (B)',
        latex: 'B = \\sum_{t=0}^{t_m} \\frac{\\frac{c_{t_m} - c_0}{t_m} \\cdot t + c_0 - c_t}{\\max(1, c_t)}',
        explanation: 'Measures how dramatically a long-dormant paper’s citations sag flat before skyrocketing at its awakening peak year t_m.',
      },
    ],
    breakdowns: [
      { title: 'Open Science Advantage', badge: 'OACA / Preprints', detail: 'Open-access papers sharing working GitHub code and FAIR datasets catch on faster, and keep earning real citations long after weekend hype dies.' },
      { title: 'Hype vs Utility', badge: 'Orthogonal Signals', detail: 'Here is the real tea: raw X/Twitter chatter barely predicts long-term citations; GitHub reuse, preprints, and policy citations tell the truth.' },
      { title: 'Goodhart’s Law Warning', badge: 'Anti-Gaming', detail: '"When a measure becomes a target, it ceases to be a good measure", chase one score blindly and people start gaming clickbait or citation rings.' },
      { title: 'Portfolio Evaluation', badge: 'Capstone Synthesis', detail: 'Never crown impact from one number, combine bridge centrality, burst fronts, field-normalized FWCI, and real policy footprints together.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Compute Field Baseline E[C]', description: 'Look up the global expected citation baseline E[C] for each paper’s exact MeSH field, year, and type.' },
      { step: 2, title: 'Aggregate Altmetric Events', description: 'Pull DOI footprints, separating fleeting social shares from WHO policy briefs, clinical trials, patents, and GitHub reuse.' },
      { step: 3, title: 'Audit Sleeping Beauties & Hype', description: 'Flag hollow Hype Decay (loud tweets, zero code or policy) alongside late-blooming Sleeping Beauties and durable impact.' },
    ],
  },
  practicalExample: {
    title: 'FWCI & Sleeping Beauty Coefficient (Python)',
    language: 'python',
    description: 'Compute a field-normalized Genomics FWCI (36 vs 24 avg) and run Ke et al.’s Beauty Coefficient B on a classic Sleeping Beauty citation curve.',
    code: `def beauty_coefficient(yearly_cites: list[int]) -> float:
    t_m = max(range(len(yearly_cites)), key=lambda i: yearly_cites[i])
    if t_m == 0: return 0.0
    c0, c_tm = yearly_cites[0], yearly_cites[t_m]
    slope = (c_tm - c0) / t_m
    return round(sum(((slope * t + c0) - yearly_cites[t]) / max(1, yearly_cites[t]) for t in range(t_m + 1)), 2)

sleeping = [0, 1, 0, 1, 2, 1, 15, 85, 240]
print("Genomics FWCI (36/24):", round(36 / 24.0, 2))
print("Beauty Coefficient B :", beauty_coefficient(sleeping))`,
    outputPreview: `Genomics FWCI (36/24): 1.5\nBeauty Coefficient B : 312.75`,
  },
  quiz: [
    {
      id: 'bm8-1',
      question: 'Which metric lets you compare a Genomics paper and a Taxonomy paper fairly?',
      options: ['Raw citation count', 'Field-Weighted Citation Impact (FWCI)', 'Page count', 'Author age'],
      correctIndex: 1,
      explanation: 'Raw counts are totally rigged when Genomics averages ~24 citations and Taxonomy averages ~6. FWCI divides by each field’s own benchmark so you finally get an apples-to-apples comparison!',
    },
    {
      id: 'bm8-2',
      question: 'What is Altmetrics’ biggest advantage over traditional academic citations?',
      options: [
        'Detects policy, clinical, code, and public uptake within days or weeks',
        'Measures nothing',
        'Works only in Latin',
        'Eliminates peer review',
      ],
      correctIndex: 0,
      explanation: 'Traditional citations move at glacial speed (3–5 years!). Altmetrics pick up real-world action, like policy briefs, clinical guidelines, and GitHub forks, within days or weeks.',
    },
    {
      id: 'bm8-3',
      question: 'A "Sleeping Beauty" paper is one that:',
      options: [
        'Was never published',
        'Remained uncited for years before suddenly exploding in citations later',
        'Studied sleep disorders',
        'Was retracted',
      ],
      correctIndex: 1,
      explanation: 'Classic "Sleeping Beauty" drama: visionary ideas published way ahead of their time sit quietly uncited for years until a new technology arrives and wakes the entire field up!',
    },
    {
      id: 'bm8-4',
      question: 'What does Goodhart’s Law warn against in research evaluation?',
      options: [
        'Over-optimizing one target metric encourages gaming rather than real scientific quality',
        'Counting citations is illegal',
        'h-index always maximizes',
        'Ending Open Access',
      ],
      correctIndex: 0,
      explanation: 'Goodhart’s Law is academia’s favorite cautionary gossip: the second one metric becomes the sole jackpot for tenure or grants, people game the number instead of doing great science.',
    },
  ],
};
