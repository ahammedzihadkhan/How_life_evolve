import type { SocialComment, SocialReactionKind } from './social';

export interface PaperAuthorItem {
  name: string;
  orcid?: string | null;
  affiliation?: string | null;
}

export interface PaperPrerequisiteNode {
  id: string;
  roadmapId: string;
  titleEn: string;
  titleBn: string;
  kind?: string;
}

export interface PaperSummaryItem {
  id: string;
  paperId: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  isVerifiedResearcher?: boolean;
  lang: 'en' | 'bn';
  body: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface PaperItem {
  id: string;
  doi: string | null;
  pmid: string | null;
  preprintId: string | null;
  title: string;
  authors: PaperAuthorItem[];
  journal: string | null;
  publishedAt: string | null;
  isPreprint: boolean;
  abstract: string | null;
  abstractLicense: string | null;
  url: string;
  topics: string[];
  prerequisiteNodeIds: string[];
  citationCount: number | null;
  source: string;
  isSaved?: boolean;
  myReactions?: SocialReactionKind[];
  counts?: {
    like: number;
    star: number;
    brain: number;
    comments: number;
    summaries: number;
  };
}

export interface PaperDetail extends PaperItem {
  prerequisiteNodes: PaperPrerequisiteNode[];
  summaries: PaperSummaryItem[];
  authorships: Array<{
    profileId: string;
    handle: string;
    displayName: string;
    verifiedVia: 'orcid' | 'admin';
  }>;
  commentsCount: number;
  comments?: SocialComment[];
}

export interface PapersFeedResponse {
  items: PaperItem[];
  nextCursor: string | null;
  hasMore: boolean;
}

export const PAPER_TOPIC_OPTIONS: ReadonlyArray<{
  value: string;
  en: string;
  bn: string;
}> = [
  { value: 'evolutionary-biology', en: 'Evolutionary Biology', bn: 'বিবর্তনমূলক জীববিজ্ঞান' },
  { value: 'population-genetics', en: 'Population Genetics', bn: 'জনসংখ্যা জেনেটিক্স' },
  { value: 'phylogenetics', en: 'Phylogenetics', bn: 'ফাইলোজেনেটিক্স' },
  { value: 'molecular-evolution', en: 'Molecular Evolution', bn: 'আণবিক বিবর্তন' },
  { value: 'genomics', en: 'Genomics', bn: 'জিনোমিক্স' },
  { value: 'bioinformatics', en: 'Bioinformatics', bn: 'বায়োইনফরমেটিক্স' },
  { value: 'antibiotic-resistance', en: 'Antibiotic Resistance', bn: 'অ্যান্টিবায়োটিক প্রতিরোধ' },
];
