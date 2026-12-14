import type { ChapterData } from '../../types/textbook';
import { futuymaCh01 } from './ch01';
import { FUTUYMA_COMING_SOON_CHAPTERS } from './comingSoonChapters';

export const FUTUYMA_CHAPTERS: ChapterData[] = [
  futuymaCh01,
  ...FUTUYMA_COMING_SOON_CHAPTERS,
];
