import type { TrackId, UserProgress } from '../types/textbook';

const STORAGE_KEY = 'bangla_bio_textbook_progress_v1';

export const DEFAULT_PROGRESS: UserProgress = {
  completedChapters: [],
  bookmarks: [],
  quizScores: {},
  activeTrack: 'molbio',
  activeChapterId: 'molbio-ch1',
  theme: 'light',
  fontSize: 17,
  language: 'en',
};

export function loadProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const validTracks: TrackId[] = ['molbio', 'evolution', 'cellbio', 'bioinformatics', 'bioinformetrics'];
    const completed = Array.isArray(parsed.completedChapters) ? parsed.completedChapters : [];
    const bookmarks = Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [];
    const quizScores =
      parsed.quizScores && typeof parsed.quizScores === 'object' ? parsed.quizScores : {};
    const isUntouchedLegacyDefault =
      completed.length === 0 &&
      bookmarks.length === 0 &&
      Object.keys(quizScores).length === 0 &&
      parsed.activeTrack === 'bioinformatics' &&
      parsed.activeChapterId === 'bioinfo-ch1';

    if (isUntouchedLegacyDefault) {
      return {
        ...DEFAULT_PROGRESS,
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        fontSize:
          typeof parsed.fontSize === 'number' && parsed.fontSize >= 14 && parsed.fontSize <= 22
            ? parsed.fontSize
            : DEFAULT_PROGRESS.fontSize,
        language: parsed.language === 'bn' ? 'bn' : 'en',
      };
    }

    const validTrack: TrackId =
      parsed.activeTrack && validTracks.includes(parsed.activeTrack as TrackId)
        ? (parsed.activeTrack as TrackId)
        : 'molbio';
    return {
      completedChapters: completed,
      bookmarks,
      quizScores,
      activeTrack: validTrack,
      activeChapterId:
        typeof parsed.activeChapterId === 'string' && parsed.activeChapterId
          ? parsed.activeChapterId
          : DEFAULT_PROGRESS.activeChapterId,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      fontSize:
        typeof parsed.fontSize === 'number' && parsed.fontSize >= 14 && parsed.fontSize <= 22
          ? parsed.fontSize
          : DEFAULT_PROGRESS.fontSize,
      language: parsed.language === 'bn' ? 'bn' : 'en',
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}
