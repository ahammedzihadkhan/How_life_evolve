import type { BlogPost } from '../data/blogPosts';
import type { ChapterData, TrackMeta } from '../types/textbook';
import { getShareableUrl } from './router';

export function formatChapterApa(chapter: ChapterData, track?: TrackMeta): string {
  const volume = track ? track.englishTitle : chapter.trackId;
  const url = getShareableUrl({ viewMode: 'chapter', chapterId: chapter.id });
  return `How Life Evolves Editorial Project. (2026). ${chapter.title} (Chapter ${chapter.number}, ${volume}). How Life Evolves Interactive Textbook. ${url}`;
}

export function formatChapterBibtex(chapter: ChapterData, track?: TrackMeta): string {
  const key = `howlifeevolves_${chapter.id.replace(/[^a-zA-Z0-9]/g, '_')}_2026`;
  const booktitle = track ? `How Life Evolves: ${track.englishTitle}` : 'How Life Evolves';
  const url = getShareableUrl({ viewMode: 'chapter', chapterId: chapter.id });
  return `@incollection{${key},
  title = {${chapter.title}},
  author = {{How Life Evolves Editorial Project}},
  booktitle = {${booktitle}},
  chapter = {${chapter.number}},
  year = {2026},
  url = {${url}}
}`;
}

export function formatBlogApa(post: BlogPost): string {
  const author = post.authorName ?? 'How Life Evolves Editorial Project';
  const url = getShareableUrl({ viewMode: 'blog', blogId: post.id });
  return `${author}. (${post.date}). ${post.title}. How Life Evolves Science Blog. ${url}`;
}

export function formatBlogBibtex(post: BlogPost): string {
  const year = post.date.slice(0, 4) || '2026';
  const key = `hle_${post.id.replace(/[^a-zA-Z0-9]/g, '_')}_${year}`;
  const author = post.authorName ?? '{How Life Evolves Editorial Project}';
  const url = getShareableUrl({ viewMode: 'blog', blogId: post.id });
  return `@online{${key},
  title = {${post.title}},
  author = {${author}},
  year = {${year}},
  journal = {How Life Evolves Science Blog},
  url = {${url}}
}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
