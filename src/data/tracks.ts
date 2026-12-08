import type { TrackMeta } from '../types/textbook';

export const TRACKS: TrackMeta[] = [
  {
    id: 'molbio',
    volumeLabel: 'Vol 1 · Biology Foundations',
    title: 'Molecular Biology, Mutations & Gene Logic',
    englishTitle: 'Molecular & DNA Basics',
    description:
      'Start here if you come from CS: how DNA stores bits, why copying glitches happen, cell repair crews, bacterial boolean circuits (operons), splicing, and jumping genes (Weaver & Saitou).',
    badge: 'Vol 1 (5 Ch)',
  },
  {
    id: 'evolution',
    volumeLabel: 'Vol 2 · Evolution & Genetics',
    title: 'Evolutionary Genomics, Drift & Coalescent',
    englishTitle: 'Evolution & Genetics',
    description:
      'Once DNA mutates, how populations keep or lose changes: Wright-Fisher random drift, backward coalescent family trees, selection tests (Tajima D), and human evolution (Haubold & Wiehe).',
    badge: 'Vol 2 (5 Ch)',
  },
  {
    id: 'cellbio',
    volumeLabel: 'Vol 3 · Cell Bioenergetics',
    title: 'Evolutionary Cell Biology & Drift-Barrier',
    englishTitle: 'Cell & Bioenergetics',
    description:
      'Hardware economics inside the cell: ATP power budgets, why evolution tolerates sloppy accuracy (Drift-Barrier), protein folding stability, and endosymbiosis (Michael Lynch).',
    badge: 'Vol 3 (5 Ch)',
  },
  {
    id: 'bioinformatics',
    volumeLabel: 'Vol 4 · Bioinformatics Algorithms',
    title: 'Bioinformatics algorithms for DNA and proteins',
    englishTitle: 'Bioinfo Algorithms',
    description:
      'Now apply CS algorithms to the biology from V1–V3: DP sequence alignment, BLAST hashing, UPGMA/NJ trees, De Bruijn assembly graphs, HMMs, and RNA folding (Pevzner & Waterman).',
    badge: 'Vol 4 (10 Ch)',
  },
  {
    id: 'bioinformetrics',
    volumeLabel: 'Vol 5 · Literature & Citation Metrics',
    title: 'Bioinformetrics and scientific citation analytics',
    englishTitle: 'Citation Metrics',
    description:
      'Different from Bioinformatics: measuring biology research papers instead of DNA. Publication growth, h/g-index, Bradford/Lotka laws, PubMed BM25, co-author graphs, and burst detection.',
    badge: 'Vol 5 (8 Ch)',
  },
];
