import type { ChapterData } from '../../types/textbook';

export const bioinfmCh02: ChapterData = {
  id: 'bioinfm-ch2',
  trackId: 'bioinformetrics',
  number: 2,
  level: 'beginner',
  title: 'Measuring research impact with h-index, g-index, and Journal Impact Factor',
  shortTitle: 'h-index, g-index & Citations',
  subtitle:
    'Unpack the academic clout scoreboard, how h-index, g-index, and Journal Impact Factor get gamed, skewed by mega-hits, and kept honest by DORA.',
  estimatedMinutes: 12,
  keywords: ['h-index', 'g-index', 'i10-index', 'Impact Factor', 'JIF', 'Skewness', 'DORA'],
  visualPipeline: {
    input: 'Sorted Citation Vector',
    engine: 'h-Square & g-Area Thresholds',
    output: 'h, g, i10 & Skewness Diagnosis',
  },
  analogy: {
    title: 'The One-Hit Wonder vs The Steady Slugger (and Why Averages Lie)',
    story:
      'Imagine Batter A smashes one flashy 300-run innings and gets out for zero nine times in a row, while Batter B reliably hits 40 every single match. Their averages look kinda similar on paper, yet any smart selector knows Batter B is carrying the team.\n\nThat is the exact gossip behind Hirsch’s h-index: it ignores fluke one-hit wonders and demands steady output (h papers with at least h citations each). The twist? h-index completely shrugs whether your top paper has 50 citations or 50,000, AND folks still try nudging it with self-citations! So Egghe invented the g-index to let genuine mega-breakthroughs actually boost your cumulative square.',
    keyTakeaway:
      'Averages like Journal Impact Factor get hijacked by a few viral outliers; h-index rewards steady consistency (though easy to nudge with self-cites), while g-index credits real blockbusters.',
    sceneItems: [
      { tag: 'Citations ≥ Rank', label: 'h-index (Consistency)', mapsTo: 'Largest square fitting under sorted citation bars, immune to 10,000-cite outliers, temptingly nudged near the edge' },
      { tag: '∑ Citations ≥ g²', label: 'g-index (Breakthrough Credit)', mapsTo: 'Lets surplus citations from monster hits carry the whole team (always g ≥ h)' },
      { tag: '2-Yr Mean', label: 'Journal Impact Factor', mapsTo: 'Journal-wide average famously inflated by 1–2 viral tool or guideline papers' },
    ],
  },
  lab: {
    title: 'Interactive h-index, g-index & Skewness Simulator',
    subtitle: 'Adjust individual paper citations or inject a 600-citation outlier to watch metrics respond.',
    instructions:
      'Use + / − beneath bars to edit counts. Click "Inject 1 Superstar Paper (600 cites)" and notice how Mean shoots up while h-index stays anchored!',
    componentId: 'bioinfm-ch2',
  },
  coreConcept: {
    summary:
      'If Bioinformatics analyzes DNA, RNA, and proteins inside the lab, Bioinformetrics measures the academic clout scoreboard, and let’s just say that scoreboard is packed with optical illusions. Citation distributions are wildly right-skewed: most papers quietly earn a handful of nods while 1–2% turn into monster blockbusters. Because simple averages crumble under that skew, Journal Impact Factor (JIF) makes ordinary papers in flashy journals look way hotter than they are (the exact illusion the DORA declaration calls out).\n\nSorted rank metrics like h-index, g-index, and i10-index handle outliers far better, though sneaky academics still try gaming them with padded self-citations, buddy-citation rings, and salami-sliced papers hovering right near the h cutoff.',
    formulas: [
      {
        label: 'h-index & g-index Definitions',
        latex:
          'h = \\max\\{i : c_i \\ge i\\}, \\qquad g = \\max\\left\\{k : \\sum_{i=1}^{k} c_i \\ge k^2\\right\\}',
        explanation: 'Line papers up from most-cited to least-cited (c₁ ≥ c₂ ≥ … ≥ cₙ); because blockbuster surplus counts toward the sum, g-index always satisfies g ≥ h.',
      },
      {
        label: 'Journal Impact Factor (2-Year Window)',
        latex: '\\text{JIF}_{Y} = \\frac{\\text{Citations in } Y \\text{ to } (Y-1, Y-2) \\text{ items}}{\\text{Citable items in } (Y-1, Y-2)}',
        explanation: 'Just a 2-year arithmetic mean across an entire journal, so one wildly cited bioinformatics software paper or clinical guideline can drag a journal’s JIF skyward overnight.',
      },
    ],
    breakdowns: [
      { title: 'h-index Career Bias', badge: 'Monotonic', detail: 'Your h-index never shrinks over time, which quietly favors senior veterans and big consortiums, and completely breaks when comparing across subfields.' },
      { title: 'i10-index', badge: '≥ 10 Cites', detail: 'Google Scholar’s blunt tally of papers hitting at least 10 citations, easy to read, though tempting to pad by splitting one project into tiny "salami" papers.' },
      { title: 'Self-Citation Filtering', badge: 'Integrity', detail: 'Scrubbing out authors citing themselves (and cozy mutual-citation rings) exposes whether the wider biology community actually uses the work.' },
      { title: 'Article-Level Evaluation', badge: 'DORA Principle', detail: 'The golden rule of fair evaluation: judge a paper by its own science and citations, never by the shiny Impact Factor badge of the journal it landed in.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Sort Descending', description: 'Line up every paper from biggest citation magnet down to zero-cite stragglers.' },
      { step: 2, title: 'Scan Rank & Cumulative Sum', description: 'Walk down the list to lock in h (where c_i ≥ i) and track the running sum to catch g (where ∑c_i ≥ k²).' },
      { step: 3, title: 'Compare Mean vs Median', description: 'Spot a giant Mean-to-Median gap and you immediately catch heavy outlier skew hijacking the narrative.' },
    ],
  },
  practicalExample: {
    title: 'h-index, g-index & i10 Calculator (Python)',
    language: 'python',
    description: 'Watch how injecting one 600-citation mega-hit makes total citations explode while h-index refuses to budge!',
    code: `def citation_indices(citations: list[int]) -> dict:
    sorted_c = sorted(citations, reverse=True)
    h = g = cum_sum = 0
    for rank, c in enumerate(sorted_c, start=1):
        if c >= rank: h = rank
        cum_sum += c
        if cum_sum >= rank * rank: g = rank
    i10 = sum(1 for c in sorted_c if c >= 10)
    return {"h_index": h, "g_index": g, "i10": i10, "total": cum_sum}

print("Normal   :", citation_indices([52, 41, 29, 18, 14, 11, 8, 5, 2, 1]))
print("Superstar:", citation_indices([600, 41, 29, 18, 14, 11, 8, 5, 2, 1]))`,
    outputPreview: `Normal   : {'h_index': 6, 'g_index': 10, 'i10': 6, 'total': 181}\nSuperstar: {'h_index': 6, 'g_index': 10, 'i10': 6, 'total': 729}`,
  },
  quiz: [
    {
      id: 'bm2-1',
      question: 'A researcher has 6 papers with citations [50, 20, 12, 8, 4, 2]. What is their h-index?',
      options: ['6', '5', '4', '3'],
      correctIndex: 2,
      explanation: 'Let’s walk down the sorted list together: Rank 1 has 50 (≥1), Rank 2 has 20 (≥2), Rank 3 has 12 (≥3), Rank 4 has 8 (≥4), nice! Then Rank 5 hits just 4 citations (<5), stopping you right at h = 4.',
    },
    {
      id: 'bm2-2',
      question: 'If one existing top paper gains 1,000 extra citations, which metric remains unchanged?',
      options: ['Total citations', 'Mean citations', 'h-index', 'All increase equally'],
      correctIndex: 2,
      explanation: 'Plot twist: h-index completely ignores extra hype on papers already inside your h-core! Whether that #1 paper has 50 cites or 50,000, h refuses to budge until lower-ranked papers climb too.',
    },
    {
      id: 'bm2-3',
      question: 'What is always true relating g-index and h-index?',
      options: ['g < h', 'g ≥ h', 'g = h / 2', 'Unrelated'],
      correctIndex: 1,
      explanation: 'Think about it: if h papers each have at least h citations, their combined sum is automatically at least h². So g can always reach at least h, making g ≥ h an airtight mathematical guarantee!',
    },
    {
      id: 'bm2-4',
      question: 'Why should Journal Impact Factor (JIF) NOT judge an individual paper’s quality?',
      options: [
        'Journal citation distributions are heavily skewed, so the mean JIF misrepresents most papers',
        'JIF only counts books',
        'JIF excludes English papers',
        'JIF is always zero',
      ],
      correctIndex: 0,
      explanation: 'JIF is a classic skewed-average illusion! One viral pipeline or guideline paper can pull a whole journal’s JIF way up while most everyday articles in that exact same issue sit far below the mean.',
    },
  ],
};
