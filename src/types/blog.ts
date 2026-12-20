export type BlogStatusV2 =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'revision_requested'
  | 'rejected';

export interface BlogItemV2 {
  id: string;
  slug: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorProfessionKind?: string | null;
  authorProfessionTitle?: string | null;
  authorInstitution?: string | null;
  category: string;
  series?: string | null;
  status: BlogStatusV2;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  readMinutes: number;
  titleEn: string;
  titleBn: string;
  excerptEn: string;
  excerptBn: string;
  htmlEn?: string | null;
  htmlBn?: string | null;
  referencesList: Array<{ text: string; url?: string }>;
  relatedChapterId?: string | null;
  tagsEn: string[];
  tagsBn: string[];
  wordCount: number;
  hasReferences: boolean;
  isBilingual: boolean;
  flaggedKeywords: string[];
  submittedAt?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface BlogDraftPayload {
  titleEn?: string;
  titleBn?: string;
  excerptEn?: string;
  excerptBn?: string;
  htmlEn?: string;
  htmlBn?: string;
  category?: string;
  series?: string | null;
  relatedChapterId?: string;
  tagsEn?: string[];
  tagsBn?: string[];
  referencesList?: Array<{ text: string; url?: string }>;
}

export const BLOG_STATUS_META: Record<
  BlogStatusV2,
  { en: string; bn: string; colorVar: string; bgVar: string }
> = {
  draft: {
    en: 'Draft',
    bn: 'খসড়া',
    colorVar: 'var(--ink-secondary)',
    bgVar: 'var(--bg-raised)',
  },
  pending: {
    en: 'Pending Review',
    bn: 'পর্যালোচনায়',
    colorVar: 'var(--accent-amber)',
    bgVar: 'var(--accent-amber-soft)',
  },
  approved: {
    en: 'Published',
    bn: 'প্রকাশিত',
    colorVar: 'var(--semantic-pos)',
    bgVar: 'var(--accent-soft)',
  },
  revision_requested: {
    en: 'Needs Revision',
    bn: 'সংশোধন প্রয়োজন',
    colorVar: 'var(--accent-amber)',
    bgVar: 'var(--accent-amber-soft)',
  },
  rejected: {
    en: 'Rejected',
    bn: 'প্রত্যাখ্যাত',
    colorVar: 'var(--semantic-neg)',
    bgVar: 'var(--bg-raised)',
  },
};
