import type { TrackMeta } from '../types/textbook';

export const TRACKS: TrackMeta[] = [
  {
    id: 'molbio',
    volumeLabel: 'Biology Foundations',
    title: 'Molecular Biology, Mutations & Gene Logic',
    englishTitle: 'Molecular & DNA Basics',
    description:
      'Start here if you come from CS: how DNA stores bits, why copying glitches happen, cell repair crews, bacterial boolean circuits (operons), splicing, and jumping genes (Weaver & Saitou).',
    badge: '5 Ch',
  },
  {
    id: 'evolution',
    volumeLabel: 'Evolution & Genetics',
    title: 'Evolutionary Genomics, Drift & Coalescent',
    englishTitle: 'Evolution & Genetics',
    description:
      'Once DNA mutates, how populations keep or lose changes: Wright-Fisher random drift, backward coalescent family trees, selection tests (Tajima D), and human evolution (Haubold & Wiehe).',
    badge: '5 Ch',
  },
  {
    id: 'cellbio',
    volumeLabel: 'Cell Bioenergetics',
    title: 'Evolutionary Cell Biology & Drift-Barrier',
    englishTitle: 'Cell & Bioenergetics',
    description:
      'Hardware economics inside the cell: ATP power budgets, why evolution tolerates sloppy accuracy (Drift-Barrier), protein folding stability, and endosymbiosis (Michael Lynch).',
    badge: '5 Ch',
  },
  {
    id: 'bioinformatics',
    volumeLabel: 'Bioinformatics Algorithms',
    title: 'Bioinformatics algorithms for DNA and proteins',
    englishTitle: 'Bioinfo Algorithms',
    description:
      'Apply CS algorithms directly to biology: DP sequence alignment, BLAST hashing, UPGMA/NJ trees, De Bruijn assembly graphs, HMMs, and RNA folding (Pevzner & Waterman).',
    badge: '10 Ch',
  },
  {
    id: 'futuyma',
    volumeLabel: 'Futuyma & Kirkpatrick (5th Ed.)',
    title: 'Evolution (5th Edition)',
    englishTitle: 'Evolution 5th Ed.',
    description:
      'Complete 22-chapter reference textbook by Douglas J. Futuyma & Mark Kirkpatrick (2022): full original chapters paired with interactive animations, animated concept diagrams, and visual explainers. Chapter 1 is live now; Chapters 2-22 are coming soon.',
    badge: '1/22 Live',
  },
];
