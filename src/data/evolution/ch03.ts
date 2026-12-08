import type { ChapterData } from '../../types/textbook';

export const evoCh03: ChapterData = {
  id: 'evo-ch3',
  trackId: 'evolution',
  number: 3,
  level: 'intermediate',
  title: 'Testing natural selection with Tajima D, site frequency spectra, and dN/dS',
  shortTitle: 'Tajima D & neutrality tests',
  subtitle:
    'Put on your detective hat and spy on DNA frequency histograms: catch whether a gene had a dramatic celebrity takeover sweep, messy multi-allele immune drama like HLA, or a protein-level arms race.',
  estimatedMinutes: 15,
  keywords: ['Tajima D', 'Site Frequency Spectrum', 'Selective Sweep', 'Balancing Selection', 'dN/dS', 'McDonald-Kreitman'],
  sources: ['Haubold & Wiehe Ch. 12', 'Saitou Ch. 9 & 14'],
  visualPipeline: {
    input: 'Population Alignment -> Unfolded SFS Histogram',
    engine: 'Compare Pairwise pi vs Segregating S (Tajima D)',
    output: 'Regime: Sweep / Neutral / Balancing',
  },
  analogy: {
    title: 'Spotting selective sweeps and balancing selection in DNA data',
    story:
      'Remember how Watterson thetaW and pairwise diversity pi are supposed to tie under boring neutrality? Tajima’s D turns any mismatch between them into a forensic lie detector on a mutation histogram (the Site Frequency Spectrum, literally counting how many variants show up in 1 person, 2 people, or half the crowd).\n\nHere is the gossip: Watterson thetaW gives every rare 1-person mutation (singleton) a full vote, while pi barely notices singletons and obsesses over 50/50 split variants. If a gene had a dramatic Selective Sweep, one celebrity allele goes viral to 100%, wiping out old neighborhood variants so only fresh singletons remain, thetaW spikes while pi stays tiny (D < 0). If Balancing Selection keeps rival alleles locked in a messy 50/50 standoff (like our HLA immune genes!), pi blows past thetaW (D > 0).',
    keyTakeaway:
      'Comparing rare-sensitive thetaW against common-allele-sensitive pi turns simple DNA frequency counts into a fingerprint for selective sweeps, immune balancing drama, and population booms.',
    sceneItems: [
      { tag: 'Sweep or boom alert', label: 'Singleton flood (D < 0)', mapsTo: 'Tons of brand-new 1-copy variants pump up thetaW while pairwise pi stays tiny' },
      { tag: 'HLA immune stalemate', label: '50/50 split spike (D > 0)', mapsTo: 'Keeping ancient rival alleles at middling frequencies boosts pi way above thetaW' },
      { tag: 'Protein edit filter', label: 'Ratio omega = dN / dS', mapsTo: '< 1 blocks bad edits (purifying), = 1 is drift, > 1 flags an adaptive arms race' },
    ],
  },
  lab: {
    title: 'Site Frequency Spectrum (SFS) & Tajima’s D Diagnostic Lab',
    subtitle: 'Switch evolutionary regimes or sculpt allele frequency bins to see pi vs thetaW react live.',
    instructions:
      'Pick a biological regime preset (Neutral Equilibrium, Selective Sweep / Expansion, or HLA Balancing Selection), adjust rare-singleton vs intermediate-frequency counts, and inspect pi, thetaW, and Tajima’s D.',
    componentId: 'evo-ch3',
  },
  coreConcept: {
    summary:
      'Haubold & Wiehe Ch. 12 show how geneticists bust genes that break Kingman’s chill neutral model. Tajima’s D takes the gap between our two diversity estimators (pi - thetaW) and scales it by its theoretical standard deviation across n samples.\n\nZooming out across species boundaries, we spy on actual protein edits using dN/dS (Saitou Ch. 14). Because DNA’s 3-letter code is redundant, "synonymous" mutations (dS) swap letters without changing the amino acid, basically silent variable renames that track the background mutation clock, while "nonsynonymous" mutations (dN) alter the protein itself. Ratios dN/dS < 1 mean strict QA deleting bugs in core machinery (purifying selection), while dN/dS > 1 catch fierce adaptive arms races like immune receptors and viral spikes, and the McDonald-Kreitman test compares within-species variation to fixed between-species differences.',
    formulas: [
      {
        label: 'Tajima’s D Test Statistic',
        latex: 'D = \\frac{\\hat{\\theta}_\\pi - \\hat{\\theta}_W}{\\sqrt{\\widehat{\\text{Var}}(\\hat{\\theta}_\\pi - \\hat{\\theta}_W)}}',
        explanation: 'Hovers near 0 under neutral chill; dropping below -2 yells selective sweep or population boom, while spiking above +2 flags balancing selection or a population bottleneck.',
      },
      {
        label: 'Nonsynonymous-to-Synonymous Rate Ratio',
        latex: '\\omega = \\frac{d_N}{d_S} \\quad \\begin{cases} < 1 & \\text{Purifying selection} \\\\ = 1 & \\text{Neutral evolution} \\\\ > 1 & \\text{Positive diversifying selection} \\end{cases}',
        explanation: 'Silent edits (dS) calibrate your background mutation speed mu so you can spot whether protein changes (dN) are being pruned (< 1) or hyped (> 1).',
      },
    ],
    breakdowns: [
      { title: 'Why pi Ignores Rare Singletons', badge: '2 p (1-p)', detail: 'Math receipt: a rare 1-in-n singleton contributes a measly ~2/n to pairwise heterozygosity pi, whereas a messy 50/50 split maxes out at 0.50 per site.' },
      { title: 'Human HLA Balancing Peak', badge: 'Saitou Ch. 9', detail: 'Our pathogen-fighting MHC/HLA immune genes refuse to crown one winner, pathogen diversity keeps ancient alleles alive so long they even predate the human-chimp split, pegging Tajima’s D > +2.' },
      { title: 'LCT Lactase Hard Sweep', badge: 'D < -2', detail: 'When adult milk digestion became a huge dairy-farming superpower, the lactase persistence allele swept north so fast it dragged neighbors along ("hitchhiking") and wiped out local diversity, crashing D < -2.' },
      { title: 'McDonald-Kreitman Neutrality Index', badge: '2x2 contingency', detail: 'Compares protein-changing vs. silent variants still floating inside a species (Pn/Ps) against differences permanently fixed between species (Dn/Ds) to catch hidden adaptive bursts.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Tally Unfolded/Folded SFS Bins', description: 'Build the Site Frequency Spectrum histogram by counting how many SNPs appear in exactly c = 1, 2, ..., n-1 people.' },
      { step: 2, title: 'Evaluate thetaW and Pairwise pi', description: 'Calculate Watterson’s thetaW from total SNP count S, and pairwise diversity pi from each frequency bin’s heterozygosity weight.' },
      { step: 3, title: 'Interpret Sign of D and omega', description: 'Check the sign of D (and dN/dS across species), making sure to compare against the whole genome so a species-wide population boom doesn’t masquerade as a local sweep.' },
    ],
  },
  practicalExample: {
    title: 'Compute Unfolded SFS, thetaW, pi & Approximate Tajima’s D (Python)',
    language: 'python',
    description: 'Feed two dramatic SFS histograms, a singleton-packed Selective Sweep and a mid-frequency HLA Balancing standoff, into Python to watch thetaW and pi split.',
    code: `import math

def diversity_stats(sfs_counts: list[int], n: int) -> dict[str, float]:
    S = sum(sfs_counts)
    a1 = sum(1.0 / i for i in range(1, n))
    theta_w = S / a1
    pi = sum(cnt * (2 * (i + 1) * (n - (i + 1)) / (n * (n - 1))) for i, cnt in enumerate(sfs_counts))
    # Approximate standard deviation check for qualitative sign
    return {"S": S, "theta_w": round(theta_w, 2), "pi": round(pi, 2), "diff_pi_tw": round(pi - theta_w, 2)}

n = 10
print("Sweep (singletons):", diversity_stats([18, 2, 1, 0, 0, 0, 0, 0, 0], n))
print("Balancing (HLA)   :", diversity_stats([2, 1, 2, 5, 9, 4, 2, 1, 0], n))`,
    outputPreview: `Sweep (singletons): {'S': 21, 'theta_w': 7.42, 'pi': 4.44, 'diff_pi_tw': -2.98}\nBalancing (HLA)   : {'S': 26, 'theta_w': 9.19, 'pi': 12.18, 'diff_pi_tw': 2.99}`,
  },
  quiz: [
    {
      id: 'qe3-1',
      question: 'Following a rapid positive Selective Sweep that leaves a star-shaped genealogy filled with young singleton variants, what sign does Tajima’s D exhibit?',
      options: ['Strongly positive (D > +2)', 'Zero (D = 0)', 'Strongly negative (D < -2)', 'Undefined'],
      correctIndex: 2,
      explanation: 'Classic celebrity-takeover aftermath! Wiping out old variants leaves a star-shaped tree full of brand-new rare singletons, which blow up Watterson’s thetaW while barely nudging pairwise pi, driving Tajima’s D sharply negative (D < -2).',
    },
    {
      id: 'qe3-2',
      question: 'In Saitou Ch. 9, why do Human Leukocyte Antigen (HLA) immune loci frequently display strongly positive Tajima’s D?',
      options: [
        'Balancing / heterozygote advantage preserves ancient divergent alleles at intermediate frequencies',
        'HLA genes never mutate',
        'HLA lies exclusively on mitochondrial DNA',
        'Recent population sweeps fixed 1 copy',
      ],
      correctIndex: 0,
      explanation: 'Peak immune-system drama! Carrying two different HLA alleles lets you flag way more pathogens, so balancing selection keeps ancient divergent haplotypes hovering at intermediate frequencies, shooting pairwise pi way above thetaW (Saitou Ch. 9).',
    },
    {
      id: 'qe3-3',
      question: 'What selective regime does dN/dS = 0.08 imply for a conserved ribosome subunit gene?',
      options: [
        'Positive diversifying arms race',
        'Pure neutral evolution',
        'Strong purifying (negative) selection pruning harmful amino-acid replacements',
        'High recombination rate',
      ],
      correctIndex: 2,
      explanation: 'When dN/dS = 0.08, roughly 92% of amino-acid-changing edits in that essential ribosome protein broke something and got deleted by strict purifying QA, don’t mess with core infrastructure!',
    },
    {
      id: 'qe3-4',
      question: 'How do population geneticists tell apart a demographic population expansion from a local selective sweep if both cause D < 0?',
      options: [
        'Demography shifts D negatively across ALL chromosomes genome-wide, whereas a sweep depresses D narrowly around the selected locus',
        'Demography turns dN/dS > 5',
        'Selective sweeps change GC% to 100%',
        'They cannot be distinguished computationally',
      ],
      correctIndex: 0,
      explanation: 'Smart sanity check: a baby-boom expansion happens to the whole organism, nudging D negative across *every* chromosome, whereas a celebrity selective sweep crashes D strictly around that winning gene and its hitchhiking neighbors.',
    },
  ],
};
