import type { ChapterData, DifficultyLevel } from '../types/textbook';

export function normalizeText(text: string): string {
  return text.normalize('NFC').trim().toLowerCase();
}

export function formatLevelLabel(level: DifficultyLevel): {
  label: string;
  dotColor: string;
} {
  switch (level) {
    case 'beginner':
      return { label: 'Beginner', dotColor: 'var(--semantic-pos)' };
    case 'intermediate':
      return { label: 'Intermediate', dotColor: 'var(--semantic-warn)' };
    case 'advanced':
      return { label: 'Advanced', dotColor: 'var(--accent)' };
  }
}

export interface SearchMatch {
  chapter: ChapterData;
  matchedIn: string;
}

export function searchChapters(
  rawQuery: string,
  chapters: ChapterData[]
): SearchMatch[] {
  const query = normalizeText(rawQuery);
  if (!query) {
    return [];
  }

  const results: SearchMatch[] = [];
  for (const ch of chapters) {
    if (
      normalizeText(ch.title).includes(query) ||
      normalizeText(ch.shortTitle).includes(query)
    ) {
      results.push({ chapter: ch, matchedIn: 'Title' });
      continue;
    }
    const matchedKeyword = ch.keywords.find((kw) => normalizeText(kw).includes(query));
    if (matchedKeyword) {
      results.push({ chapter: ch, matchedIn: matchedKeyword });
      continue;
    }
    if (normalizeText(ch.subtitle).includes(query)) {
      results.push({ chapter: ch, matchedIn: 'Overview' });
      continue;
    }
    if (
      normalizeText(ch.analogy.story).includes(query) ||
      normalizeText(ch.coreConcept.summary).includes(query)
    ) {
      results.push({ chapter: ch, matchedIn: 'Concept' });
    }
  }
  return results;
}
