import type { ChapterData } from '../../types/textbook';

export const bioinfmCh01: ChapterData = {
  id: 'bioinfm-ch1',
  trackId: 'bioinformetrics',
  number: 1,
  level: 'beginner',
  title: 'Foundations of Bioinformetrics & Scholarly Literature Metadata',
  shortTitle: 'Bioinformetrics & Metadata',
  subtitle:
    'Skip the DNA molecules for a minute, Bioinformetrics spies on biology’s 37M+ paper flood, doubling timelines, and messy scholarly receipts (PMID, DOI, ORCID, MeSH).',
  estimatedMinutes: 10,
  keywords: ['Bioinformetrics', 'Scientometrics', 'Price Law', 'PubMed', 'PMID', 'DOI', 'ORCID', 'MeSH'],
  visualPipeline: {
    input: '37M+ PubMed / CrossRef Records',
    engine: 'Exponential Modeling + ID Linking',
    output: 'Growth Curves & Clean Knowledge Graph',
  },
  analogy: {
    title: 'Checking the Lab Microscope (Bioinformatics) vs Spilling the Campus Tea (Bioinformetrics)',
    story:
      'First, let’s clear up the number-one mix-up before anyone calls you out over coffee: Bioinformatics zooms inside the cell to decode DNA, RNA, and proteins. Bioinformetrics zooms way out to watch the scientists themselves, tracking the tsunami of biology papers, who cites whose work, which cliques run the top journals, and what hype is exploding next.\n\nBack in 1963, Derek de Solla Price dropped a bombshell: scientific output doesn’t creep up steadily, it doubles every 10 to 15 years! That means most biology papers in history were published practically yesterday. To track that flood without confusing bioRxiv preprints with final journal twins, mixing up two biologists named "John Smith," or accidentally counting a retracted scandal paper, we rely on ironclad IDs: PMIDs, DOIs, and ORCIDs.',
    keyTakeaway:
      'Bioinformatics reads molecules (DNA, RNA, proteins); Bioinformetrics reads the academic arena, papers, authors, citations, journals, and hype, starting with clean, deduplicated IDs.',
    sceneItems: [
      { tag: 'Price’s Law', label: 'The Paper Tsunami', mapsTo: 'Biology literature doubles every ~10–15 years, almost everything ever written is recent' },
      { tag: 'PMID & DOI', label: 'Anti-Duplicate Receipts', mapsTo: 'Links sneaky preprints to final journal articles without messy title-typo guesses' },
      { tag: 'ORCID', label: 'Scientist Passport ID', mapsTo: 'Stops two biologists sharing the exact same name from stealing each other’s credit' },
    ],
  },
  lab: {
    title: 'Exponential Literature Growth & Metadata Anatomy Lab',
    subtitle: 'Vary annual growth rates and toggle Linear vs Log10 scale while inspecting scholarly identifiers.',
    instructions:
      'Drag Growth Rate (r) and switch between Linear and Log10 scale to see exponential doubling become a straight line. Click metadata tokens below to inspect their roles.',
    componentId: 'bioinfm-ch1',
  },
  coreConcept: {
    summary:
      'Let’s be blunt: if Bioinformatics is sequencing a virus, Bioinformetrics is tracking the 50,000 papers, preprint fights, and citation trails written about that virus. Derek de Solla Price (1963) proved that scientific output climbs exponentially rather than linearly, doubling every ~10–15 years, which is why PubMed has ballooned past 37 million records and counting.\n\nBefore any self-respecting bioinformetrics pipeline measures impact or maps research cliques, it has to clean up publishing’s messiest habits: unifying duplicate preprints and journal articles via canonical DOIs and PMIDs, untangling lookalike author names with 16-digit ORCIDs, tagging topics with MeSH labels, and kicking retracted scandal papers out of the dataset.',
    formulas: [
      {
        label: 'Price’s Exponential Growth & Doubling Time',
        latex: 'N(t) = N_0 e^{r t} \\implies T_d = \\frac{\\ln 2}{r} \\approx \\frac{69.3}{r_{\\%}}',
        explanation: 'At a brisk r = 5.2% annual growth rate, the biology literature doubles in size every ~13.3 years, good luck reading everything by hand!',
      },
      {
        label: 'Log-Linear Transform',
        latex: '\\ln N(t) = \\ln N_0 + r \\cdot t',
        explanation: 'Take the natural log of both sides and that scary exponential takeoff snaps into a clean straight line whose slope is simply r.',
      },
    ],
    breakdowns: [
      { title: 'Bioinformatics vs Bioinformetrics', badge: 'Scope', detail: 'Bioinformatics dissects DNA, RNA, and proteins inside cells; Bioinformetrics tracks the papers, authors, citations, journals, and academic hype around them.' },
      { title: 'DOI Deduplication', badge: 'Data Hygiene', detail: 'Matching canonical DOIs merges a preprint and its published journal twin cleanly, even if the authors tweaked the title mid-review.' },
      { title: 'ORCID Disambiguation', badge: 'Identity', detail: 'A 16-digit lifelong ID stops your pipeline from accidentally fusing two unrelated scientists who happen to share a common surname.' },
      { title: 'Retraction Filtering', badge: 'Quality Control', detail: 'Flags and drops retracted papers early so fraudulent or debunked findings never poison citation counts or downstream models.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Harvest API Records', description: 'Pull raw paper receipts from NCBI E-utilities or OpenAlex, PMIDs, DOIs, publication years, reference lists, and author affiliations.' },
      { step: 2, title: 'Deduplicate & Disambiguate', description: 'Clean up the mess by canonicalizing DOIs to kill preprint clones and linking authors via ORCID.' },
      { step: 3, title: 'Compute Growth & Doubling Time', description: 'Plot log-linear trends to see which corners of biology (say, AI-Bio vs classic clinical trials) are doubling fastest.' },
    ],
  },
  practicalExample: {
    title: 'Doubling Time & CAGR Calculator (Python)',
    language: 'python',
    description: 'Feed in two historical paper-count snapshots and compute the growth rate r, CAGR, and exact doubling time in years.',
    code: `import math

def growth_metrics(n_start: int, n_end: int, years: int) -> dict:
    r = math.log(n_end / n_start) / years
    cagr = (n_end / n_start) ** (1 / years) - 1
    return {
        "cagr_pct": round(cagr * 100, 2),
        "exp_rate_r": round(r, 4),
        "doubling_years": round(math.log(2) / r, 2),
    }

print(growth_metrics(25000, 95000, 20))`,
    outputPreview: `{'cagr_pct': 6.9, 'exp_rate_r': 0.0668, 'doubling_years': 10.38}`,
  },
  quiz: [
    {
      id: 'bm1-1',
      question: 'What core pattern did Derek de Solla Price discover in scientific publishing?',
      options: ['Linear decline', 'Exponential growth doubling every ~10–15 years', 'Only books grow', 'Constant output'],
      correctIndex: 1,
      explanation: 'Price dropped the ultimate publishing truth bomb: science grows exponentially, doubling every ~10–15 years, which is why almost every biology paper ever written feels brand new!',
    },
    {
      id: 'bm1-2',
      question: 'If a biomedical subfield grows at r ≈ 7% per year, roughly how fast does it double?',
      options: ['~5 years', '~10 years', '~25 years', '~50 years'],
      correctIndex: 1,
      explanation: 'Quick coffee-napkin math (the Rule of 70): ln(2) / 0.07 ≈ 69.3 / 7 ≈ 9.9 years. Blink for one decade and the paper pile is twice as tall!',
    },
    {
      id: 'bm1-3',
      question: 'Which persistent ID distinguishes two biologists who share the exact same name?',
      options: ['PMID', 'ISBN', 'ORCID', 'ASCII'],
      correctIndex: 2,
      explanation: 'ORCID gives every scientist a permanent 16-digit ID passport so two biologists named "Alex Chen" don’t accidentally share one Frankenstein career profile.',
    },
    {
      id: 'bm1-4',
      question: 'What shape does an exponential growth curve take on a Log10 Y-axis?',
      options: ['Circle', 'Straight line', 'Sine wave', 'Parabola'],
      correctIndex: 1,
      explanation: 'Taking the log flattens that wild exponential curve N(t) = N₀e^(rt) right into a clean straight line ln N(t) = ln N₀ + rt with slope r.',
    },
  ],
};
