export type SocialPostKind = 'meme' | 'thought' | 'reel' | 'video_link' | 'paper_share';

export type SocialReactionKind = 'like' | 'star' | 'brain';

export type SocialFeedTab = 'for-you' | 'following' | 'latest' | 'topic';

export interface RelatedLessonHook {
  tag: string;
  labelEn: string;
  labelBn: string;
  kind: 'chapter' | 'myth' | 'evidence';
  ref: string;
}

export interface SocialPostAuthor {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  avatarColor: string;
  isVerifiedResearcher?: boolean;
  isFollowing?: boolean;
}

export interface SocialPost {
  id: string;
  kind: SocialPostKind;
  body: string;
  mediaUrl: string | null;
  mediaKey: string | null;
  youtubeId: string | null;
  paperId: string | null;
  topicTags: string[];
  factCheckNote: string | null;
  factCheckMythId: string | null;
  status: 'visible' | 'hidden' | 'removed';
  createdAt: string;
  author: SocialPostAuthor;
  counts: {
    like: number;
    star: number;
    brain: number;
    comments: number;
  };
  myReactions: SocialReactionKind[];
  relatedLesson: RelatedLessonHook | null;
}

export interface SocialComment {
  id: string;
  postId: string;
  parentId: string | null;
  body: string;
  depth: number;
  isAuthorResponse: boolean;
  createdAt: string;
  author: {
    id: string;
    handle: string;
    displayName: string;
    avatarUrl: string | null;
    avatarColor: string;
  };
  replies?: SocialComment[];
}

export interface FeedResponse {
  items: SocialPost[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface NotificationItem {
  id: number | string;
  type: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export interface AdminReportItem {
  id: string;
  reporterId: string;
  reporterHandle?: string;
  postId: string | null;
  commentId: string | null;
  blogPostId: string | null;
  reason: string;
  status: 'open' | 'actioned' | 'dismissed';
  createdAt: string;
  postPreview?: string;
  postStatus?: 'visible' | 'hidden' | 'removed';
  factCheckNote?: string | null;
}

export const TOPIC_TAG_OPTIONS: ReadonlyArray<{
  tag: string;
  labelEn: string;
  labelBn: string;
}> = [
  { tag: 'drift', labelEn: '#drift', labelBn: '#ড্রিফট' },
  { tag: 'selection', labelEn: '#selection', labelBn: '#নির্বাচন' },
  { tag: 'mutation', labelEn: '#mutation', labelBn: '#মিউটেশন' },
  { tag: 'speciation', labelEn: '#speciation', labelBn: '#প্রজাতিকরণ' },
  { tag: 'alignment', labelEn: '#alignment', labelBn: '#অ্যালাইনমেন্ট' },
  { tag: 'antibiotics', labelEn: '#antibiotics', labelBn: '#অ্যান্টিবায়োটিক' },
  { tag: 'phylogenetics', labelEn: '#phylogenetics', labelBn: '#ফাইলোজেনেটিক্স' },
];

export const LEARNING_HOOK_MAP: Record<string, RelatedLessonHook> = {
  drift: {
    tag: 'drift',
    labelEn: 'Genetic Drift Lab & Simulation',
    labelBn: 'জেনেটিক ড্রিফট ল্যাব ও সিমুলেশন',
    kind: 'chapter',
    ref: 'evo-ch1',
  },
  selection: {
    tag: 'selection',
    labelEn: 'Natural Selection & Fitness',
    labelBn: 'প্রাকৃতিক নির্বাচন ও যোগ্যতা',
    kind: 'chapter',
    ref: 'futuyma-ch3',
  },
  mutation: {
    tag: 'mutation',
    labelEn: 'DNA Mutations & New Variation',
    labelBn: 'ডিএনএ মিউটেশন ও নতুন বৈচিত্র্য',
    kind: 'chapter',
    ref: 'molbio-ch1',
  },
  speciation: {
    tag: 'speciation',
    labelEn: 'How New Species Arise',
    labelBn: 'কীভাবে নতুন প্রজাতি তৈরি হয়',
    kind: 'chapter',
    ref: 'futuyma-ch9',
  },
  alignment: {
    tag: 'alignment',
    labelEn: 'Global & Local Sequence Alignment',
    labelBn: 'গ্লোবাল ও লোকাল সিকোয়েন্স অ্যালাইনমেন্ট',
    kind: 'chapter',
    ref: 'bioinfo-ch4',
  },
  antibiotics: {
    tag: 'antibiotics',
    labelEn: 'Antibiotic Resistance in Real Life',
    labelBn: 'বাস্তব জীবনে অ্যান্টিবায়োটিক প্রতিরোধ',
    kind: 'evidence',
    ref: 'medicine-survival',
  },
  phylogenetics: {
    tag: 'phylogenetics',
    labelEn: 'Building Evolutionary Trees',
    labelBn: 'বিবর্তনীয় বৃক্ষ তৈরি',
    kind: 'chapter',
    ref: 'bioinfo-ch7',
  },
};

export function resolveLearningHook(tags: string[]): RelatedLessonHook | null {
  for (const raw of tags) {
    const clean = raw.trim().replace(/^#+/, '').toLowerCase();
    if (LEARNING_HOOK_MAP[clean]) {
      return LEARNING_HOOK_MAP[clean];
    }
  }
  return null;
}

export function normalizePostBodyLength(raw: string): string {
  return raw.slice(0, 1000);
}
