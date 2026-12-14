import type { ChapterData } from '../types/textbook';
import { BIOINFORMATICS_CHAPTERS } from './bioinformatics';
import { CELLBIO_CHAPTERS } from './cellbio';
import { EVOLUTION_CHAPTERS } from './evolution';
import { FUTUYMA_CHAPTERS } from './futuyma';
import { MOLBIO_CHAPTERS } from './molbio';

export const ALL_CHAPTERS: ChapterData[] = [
  ...MOLBIO_CHAPTERS,
  ...EVOLUTION_CHAPTERS,
  ...CELLBIO_CHAPTERS,
  ...BIOINFORMATICS_CHAPTERS,
  ...FUTUYMA_CHAPTERS,
];
