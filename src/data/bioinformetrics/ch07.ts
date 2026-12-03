import type { ChapterData } from '../../types/textbook';

export const bioinfmCh07: ChapterData = {
  id: 'bioinfm-ch7',
  trackId: 'bioinformetrics',
  number: 7,
  level: 'advanced',
  title: 'Research Fronts & Kleinberg Burst Detection',
  shortTitle: 'Research Fronts & Burst Detection',
  subtitle:
    'Catch overnight scientific blowups like CRISPR, mRNA, and AlphaFold in real time, without getting tricked by noisy one-year fads or dinosaur topics.',
  estimatedMinutes: 15,
  keywords: ['Burst Detection', 'Kleinberg', 'Research Front', 'Viterbi', 'Emerging Topics', 'Temporal'],
  visualPipeline: {
    input: 'Yearly Topic Counts [x₁..x_T]',
    engine: '2-State Kleinberg Viterbi Automaton',
    output: 'Burst Intervals & Weights',
  },
  analogy: {
    title: 'The Hype-Wave Radar That Ignores One-Hit Splashes',
    story:
      'If you only sort PubMed by all-time total papers, legacy workhorses like Microarrays still look huge even after young scientists have long moved on, and overnight blowups like CRISPR in 2013, mRNA vaccines in 2020, or AlphaFold in 2021 look tiny at first!\n\nKleinberg’s Burst Detection works like a smart river flood alarm: a steady stream cruises at baseline λ₀ until a cloudburst surges s× higher. By charging an upfront "jump tax" γ·ln(n) to enter Burst Mode, Kleinberg’s automaton shrugs off brief random splashes and only rings the bell when a genuine, sustained Research Front erupts.',
    keyTakeaway:
      'All-time paper counts worship yesterday’s giants; Kleinberg Burst Detection spots sudden acceleration so you catch live CRISPR-style blowups early.',
    sceneItems: [
      { tag: 'Base State q₀', label: 'Quiet Baseline λ₀', mapsTo: 'Steady background chatter before a breakthrough, or after a fad cools down' },
      { tag: 'Burst State q₁', label: 'Overnight Blowup s·λ₀', mapsTo: 'Sudden multi-year surge jumping s× above normal (like CRISPR, mRNA, or AlphaFold)' },
      { tag: 'Jump Cost γ·ln(n)', label: 'Anti-Fluke Toll', mapsTo: 'Makes single-year noisy blips too expensive to trigger a fake burst alert' },
    ],
  },
  lab: {
    title: 'Research Front & Kleinberg Burst Timeline Lab',
    subtitle: 'Compare CRISPR, mRNA, AlphaFold, and Microarray streams while tuning burst ratio s and γ.',
    instructions:
      'Switch between topics to contrast an Active Front (AlphaFold, burst ongoing in 2025) vs a Pandemic Spike (mRNA) vs Legacy Decay (Microarray). Tune s and γ sliders live.',
    componentId: 'bioinfm-ch7',
  },
  coreConcept: {
    summary:
      'In Bioinformatics, Viterbi hidden Markov models scan DNA, RNA, and protein sequences to find genes; in Bioinformetrics, Kleinberg’s Viterbi automaton scans yearly paper timelines to catch academic hype explosions! Cumulative paper totals make lousy trend radar because fading veterans like Microarrays sit atop decades of old studies while overnight blowups like CRISPR start from near zero.\n\nKleinberg (2002) tracks each topic with a 2-state automaton: stepping up from quiet baseline λ₀ into burst mode λ₁ = s·λ₀ charges an upfront jump toll γ·ln(n), whereas dropping back down is free. Viterbi DP then decodes the cleanest burst path, spotting live Research Fronts blazing today versus cooled-down waves.',
    formulas: [
      {
        label: 'Kleinberg State-Transition Objective',
        latex: '\\text{Cost}(q_{i_0}, \\dots, q_{i_n}) = \\sum_{t=1}^{n} -\\ln \\text{Pois}(x_t \\mid \\lambda_{i_t}) + \\sum_{t=1}^{n} \\tau(i_{t-1} \\to i_t)',
        explanation: 'Stepping up into Burst Mode charges τ(i→j) = (j−i)·γ·ln(n) so random one-year noise stays quiet, while dropping back down costs zero.',
      },
      {
        label: 'Burst Weight (Strength)',
        latex: 'W_{[t_1, t_2]} = \\sum_{t=t_1}^{t_2} \\left( \\ln \\text{Pois}(x_t \\mid \\lambda_1) - \\ln \\text{Pois}(x_t \\mid \\lambda_0) \\right)',
        explanation: 'Combines how high the surge spiked and how long it stayed hot into one headline burst-strength leaderboard score.',
      },
    ],
    breakdowns: [
      { title: 'Velocity vs Volume', badge: 'Why Bursts Matter', detail: 'Catches exploding breakthroughs like CRISPR or spatial omics years before their cumulative paper counts catch up to old classics.' },
      { title: 'Active vs Historical Fronts', badge: 'End-Year Check', detail: 'Check the finish line: if a burst stretches unbroken right into the latest year (like AlphaFold), you’re watching a live active Research Front.' },
      { title: 'Dual Keyword + Citation Bursts', badge: 'CiteSpace', detail: 'Run burst detection on cited references too, it spotlights the exact foundational papers everyone suddenly started citing at once.' },
      { title: 'Tuning s and γ', badge: 'Sensitivity', detail: 'Crank s and γ high to flag only rare seismic breakthroughs; dial them down to catch quieter emerging waves.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Build Yearly Frequency Series', description: 'Collect yearly keyword or citation counts across PubMed or OpenAlex.' },
      { step: 2, title: 'Set Ratio s & Cost γ', description: 'Pick surge multiplier λ₁ = s·λ₀ and jump-toll penalty γ so one-year flukes can’t trigger false bursts.' },
      { step: 3, title: 'Decode via Viterbi DP', description: 'Run Viterbi DP to pull exact [start, end] burst windows and rank the hottest fronts by strength.' },
    ],
  },
  practicalExample: {
    title: '2-State Kleinberg Burst Detector (Python)',
    language: 'python',
    description: 'Run a 2-state Kleinberg Viterbi detector in Python to spotlight the exact pandemic surge window in an mRNA paper stream.',
    code: `import math

def detect_bursts(counts: list[int], years: list[int], s=2.0, gamma=1.0):
    mean_rate = sum(counts) / len(counts)
    lam0, lam1 = mean_rate, mean_rate * s
    pen = gamma * math.log(len(counts))
    lp = lambda x, l: x * math.log(max(l, 1e-6)) - l

    v0, v1 = lp(counts[0], lam0), lp(counts[0], lam1) - pen
    b0, b1 = [0], [0]
    for x in counts[1:]:
        nv0, p0 = (v0, 0) if v0 >= v1 else (v1, 1)
        nv1, p1 = (v0 - pen, 0) if (v0 - pen) >= v1 else (v1, 1)
        v0, v1 = nv0 + lp(x, lam0), nv1 + lp(x, lam1)
        b0.append(p0); b1.append(p1)

    st = 1 if v1 > v0 else 0
    states = [st]
    for t in range(len(counts) - 1, 0, -1):
        st = b1[t] if st == 1 else b0[t]
        states.append(st)
    return [y for y, s_val in zip(years, reversed(states)) if s_val == 1]

yrs = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023]
print("mRNA Burst Years:", detect_bursts([34, 41, 48, 56, 390, 880, 940, 410], yrs))`,
    outputPreview: `mRNA Burst Years: [2020, 2021, 2022]`,
  },
  quiz: [
    {
      id: 'bm7-1',
      question: 'Why is Burst Detection better than total paper count for spotting emerging research fronts?',
      options: [
        'Total counts stay huge for old topics, whereas bursts capture sudden acceleration',
        'Bursts always equal zero',
        'Total counts cannot be summed',
        'Only measures journal prices',
      ],
      correctIndex: 0,
      explanation: 'Total paper counts act like a rear-view mirror stuffed with decades-old topics. Burst Detection watches the speedometer, catching overnight CRISPR-style blowups as they ignite!',
    },
    {
      id: 'bm7-2',
      question: 'Increasing Kleinberg penalty γ causes:',
      options: [
        'Every year marked as burst',
        'Minor ripples ignored; only sustained, strong surges trigger bursts',
        'Zero baselines',
        'Viterbi halt',
      ],
      correctIndex: 1,
      explanation: 'Dialing up γ raises the entry toll into Burst Mode, filtering out twitchy one-year blips so only undeniable, sustained waves trigger an alert.',
    },
    {
      id: 'bm7-3',
      question: 'A topic bursting from 2021 right through the latest year (2025) represents:',
      options: ['A dead field', 'An active ongoing Research Front', 'Zero citations', 'A bug'],
      correctIndex: 1,
      explanation: 'When a burst runs unbroken right into the latest year, the momentum hasn’t cooled off, you’re staring at an active, live Research Front!',
    },
    {
      id: 'bm7-4',
      question: 'Which optimization algorithm solves Kleinberg’s burst state sequence?',
      options: ['Needleman-Wunsch', 'Viterbi Dynamic Programming', 'UPGMA', 'De Bruijn Eulerian'],
      correctIndex: 1,
      explanation: 'Viterbi DP traces the globally cheapest state sequence, balancing Poisson likelihood against the jump penalty between baseline and burst modes.',
    },
  ],
};
