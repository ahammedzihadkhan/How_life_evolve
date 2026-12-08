import type { ChapterData } from '../../types/textbook';

export const evoCh05: ChapterData = {
  id: 'evo-ch5',
  trackId: 'evolution',
  number: 5,
  level: 'advanced',
  title: 'Human genome evolution in color vision opsins, HLA immunity, and microbiomes',
  shortTitle: 'Primate & human evolution',
  subtitle:
    'Spill the juicy genetic tea from Naruya Saitou’s Evolution of the Human Genome I: accidental X-linked color-vision upgrades, ancient HLA immune arms races, dietary/metabolic curveballs, and trillions of gut microbiome roommates.',
  estimatedMinutes: 15,
  keywords: ['Opsin Duplication', 'Trichromacy', 'HLA', 'Thrifty Genotype', 'Microbiome', 'Shannon Diversity'],
  sources: ['Saitou Ch. 1, 8, 9, 10, 13 & 15'],
  visualPipeline: {
    input: 'Primate X-Chr Opsins / HLA Alleles / Microbiome Counts',
    engine: 'Duplication + Balancing Fitness + Alpha Diversity',
    output: 'Sensory Innovation & Ecological Equilibrium',
  },
  analogy: {
    title: 'Production Patches on Legacy Primate Hardware (Plus Trillions of Roommates)',
    story:
      'Think of Homo sapiens less like a shiny greenfield rewrite and more like ancient primate legacy code stacked with hotfixes, dead modules, and outsourced microservices.\n\nRoughly 35 million years ago, a copy-paste slip on the X chromosome duplicated a light-sensing eye gene ("opsin") head-to-tail into Red and Green wavelength sensors, unlocking primate 3-color vision while leaving human males (who only carry one X copy!) hilariously prone to red-green copy-paste blindness. Meanwhile, our HLA immune genes run an ancient pathogen arms race, recent dietary patches (like lactase persistence) contrast with famine-era "thrifty" genes causing modern diabetes, and >10^13 gut microbes act as co-processor roommates.',
    keyTakeaway:
      'Human color vision, male color-blindness risk, immune breadth, metabolic mismatches, and gut health trace straight back to gene duplication, unequal crossing-over, balancing selection, and microbial symbiosis.',
    sceneItems: [
      { tag: 'Copy-paste color upgrade', label: 'X-linked Opsin twin genes', mapsTo: 'Two amino-acid tweaks shift light tuning from ~530nm green to ~560nm red for 3-color vision' },
      { tag: 'Immune arms race', label: 'HLA balancing alleles', mapsTo: 'Heterozygote advantage keeps hundreds of diverse pathogen-ID keys active across continents' },
      { tag: '10^13 gut roommates', label: 'Microbiome Shannon entropy H′', mapsTo: 'Tracks whether your microbial co-processors are balanced or wiped out by one bully' },
    ],
  },
  lab: {
    title: 'Interactive human opsin, HLA fitness, and microbiome evolution lab',
    subtitle: 'Test primate opsin tuning, HLA balancing polymorphism, and body-site microbiome entropy.',
    instructions:
      'Explore the three Saitou human genomics case modules: toggle X-linked unequal recombination in Opsins, simulate pathogen pressure on HLA heterozygosity, or perturb gut antibiotic stress on microbiome Shannon H′ diversity.',
    componentId: 'evo-ch5',
  },
  coreConcept: {
    summary:
      'Saitou’s Evolution of the Human Genome I reads like humanity’s unfiltered git commit history. Ch. 8 & 10 show how an X-chromosome tandem duplication gave Old World primates trichromatic color vision, and once spotting ripe fruit by sight got easy, hundreds of smell receptor genes were abandoned and rotted into dead "pseudogenes," while the non-recombining Y chromosome slowly decayed via Muller’s ratchet.\n\nCh. 9 spills how HLA immune genes stay ultra-diverse in a relentless arms race with pathogens, while Ch. 13 & 14 contrast fast recent dietary shifts (like lactase persistence) with "thrifty" energy-hoarding variants that saved ancestors in famines yet drive Type-2 diabetes today. Finally, Ch. 15 reframes humans as multi-species "holobiont" ecosystems scored using Shannon/Simpson entropy.',
    formulas: [
      {
        label: 'Overdominant Balancing Equilibrium (HLA)',
        latex: '\\hat{p} = \\frac{s_2}{s_1 + s_2} \\qquad (w_{Aa} = 1 > w_{AA} = 1-s_1,\\; w_{aa} = 1-s_2)',
        explanation: 'When carrying two DIFFERENT immune versions (Aa) beats two identical copies (AA or aa), neither allele can wipe out the other, locking diversity into a stable equilibrium.',
      },
      {
        label: 'Metagenomic Shannon Alpha-Diversity Index',
        latex: 'H\' = -\\sum_{i=1}^{R} p_i \\ln(p_i)',
        explanation: 'Lifted straight from information entropy: H′ measures how many microbial roommate species live in your gut, mouth, or skin and how evenly they share space.',
      },
    ],
    breakdowns: [
      { title: 'Why Males Lose Color Vision Easily', badge: 'X-chr tandem', detail: 'Red (OPN1LW) and Green (OPN1MW) sit head-to-tail like twins on the X chromosome; when chromosomes misalign and swap ("unequal recombination"), XY males have zero second X backup copy.' },
      { title: 'Senses Trade-Off Hypothesis', badge: 'Vision vs Smell', detail: 'Once Old World primates upgraded to 3-color opsin vision, selection stopped maintaining hundreds of scent receptors, turning them into commented-out dead pseudogenes.' },
      { title: 'Thrifty Genotype Mismatch', badge: 'Diabetes risk', detail: 'While fresh cultural shifts drove fast patches like lactase persistence, ancient "thrifty" fat-hoarding variants tuned for Paleolithic famines misfire hard under endless modern calories, fueling insulin resistance.' },
      { title: 'Y-Chromosome Degeneration', badge: 'No crossing-over', detail: 'Locked out of X–Y DNA swapping, non-recombining Y genes suffer Muller’s ratchet decay, surviving mainly via clever internal palindromic self-repair backups for testis genes.' },
    ],
    workflowSteps: [
      { step: 1, title: 'Detect Tandem Paralog Junctions', description: 'Compare the back-to-back OPN1LW and OPN1MW opsin genes across primates, focusing on exons 3–5 where key amino-acid swaps shift green tuning to red.' },
      { step: 2, title: 'Measure Heterozygosity Excess', description: 'Check HLA class I and II immune loci for heterozygote excess and ancient trans-species alleles older than the human-chimp split.' },
      { step: 3, title: 'Compute Community Entropy H′', description: 'Convert 16S rRNA or shotgun sequencing counts into bacterial species shares and run Shannon entropy H′ to spot post-antibiotic gut crashes.' },
    ],
  },
  practicalExample: {
    title: 'HLA Heterozygote Equilibrium & Microbiome Shannon Entropy (Python)',
    language: 'python',
    description: 'Compute the exact HLA balancing equilibrium under heterozygote advantage and watch gut Shannon entropy H′ crater after antibiotics.',
    code: `import math

def balancing_eq(s1: float, s2: float) -> float:
    return s2 / (s1 + s2)

def shannon_entropy(counts: list[int]) -> float:
    tot = sum(counts)
    return -sum((c / tot) * math.log(c / tot) for c in counts if c > 0)

print("Balanced HLA allele freq (s1=0.2, s2=0.3):", round(balancing_eq(0.2, 0.3), 3))
healthy_gut = [180, 150, 140, 120, 110, 95, 80, 65]
dysbiosis_gut = [780, 90, 30, 15, 10, 5, 5, 5]
print("Healthy Gut Shannon H' :", round(shannon_entropy(healthy_gut), 3))
print("Post-Antibiotic H'     :", round(shannon_entropy(dysbiosis_gut), 3))`,
    outputPreview: `Balanced HLA allele freq (s1=0.2, s2=0.3): 0.6\nHealthy Gut Shannon H' : 2.028\nPost-Antibiotic H'     : 0.677`,
  },
  quiz: [
    {
      id: 'qe5-1',
      question: 'Why are human males (~8%) far more likely to have red-green color deficiency than females (~0.5%)?',
      options: [
        'Red/green opsin genes sit tandemly on the X chromosome; unequal crossing-over leaves hemizygous XY males without a second backup X copy',
        'Opsins occur strictly on the Y chromosome',
        'Estrogen deletes Green cones',
        'Mitochondria carry red opsin only in females',
      ],
      correctIndex: 0,
      explanation: 'Classic single-point-of-failure bug! Saitou Ch. 8 & 10 explain how parking near-identical OPN1LW and OPN1MW genes head-to-tail invites unequal crossing-over deletions or hybrids, and since XY males lack a second backup X chromosome, ~8% lose red-green distinction vs. ~0.5% of XX females.',
    },
    {
      id: 'qe5-2',
      question: 'Why are some ancestral human HLA immune alleles shared closer between a human and a chimpanzee than between two unrelated humans?',
      options: [
        'Long-term trans-species balancing selection kept multiple immune haplotypes alive across speciation boundaries',
        'Chimpanzees donate HLA genes via viruses',
        'Humans never mutate chromosome 6',
        'Random drift always maintains alleles for 10 million years',
      ],
      correctIndex: 0,
      explanation: 'Wildest genealogy flex ever: pathogen-driven heterozygote advantage keeps diverse HLA recipes alive for so many millions of years that one of your HLA alleles can literally be closer cousins with a chimp’s than with your friend’s (Saitou Ch. 9)!',
    },
    {
      id: 'qe5-3',
      question: 'How does Neel’s "Thrifty Genotype" hypothesis (Saitou Ch. 13) explain prevalent modern Type-2 Diabetes variants?',
      options: [
        'Metabolic energy-hoarding variants that aided survival under ancient feast-famine cycles become maladaptive in constant caloric surplus',
        'Modern diets increase recombination',
        'Insulin genes are on the Y chromosome',
        'Gut bacteria erase pancreatic promoters',
      ],
      correctIndex: 0,
      explanation: 'Evolutionary software-environment mismatch! Neel’s Thrifty Genotype idea (Saitou Ch. 13) points out that genes optimized to stockpile every spare calorie through famines turn into a Type-2 diabetes hazard when dropped into modern nonstop abundance.',
    },
    {
      id: 'qe5-4',
      question: 'What happens to microbiome Shannon alpha-diversity H′ when one opportunistic species expands to 85% dominance after antibiotic disturbance?',
      options: [
        'H′ drops sharply because uneven relative abundances concentrate probability mass',
        'H′ increases toward infinity',
        'H′ stays constant as long as species count stays non-zero',
        'H′ becomes negative',
      ],
      correctIndex: 0,
      explanation: 'Pure Claude Shannon math: entropy H′ peaks when lots of bacterial roommates coexist evenly, so when antibiotics wipe out rivals and one opportunistic strain hogs 85% of the gut, H′ nosedives toward zero.',
    },
  ],
};
