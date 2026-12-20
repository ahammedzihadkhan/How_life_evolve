import type { Language, UserRole } from './textbook';

export type ProfessionKind =
  | 'school_student'
  | 'undergrad'
  | 'grad_student'
  | 'teacher'
  | 'researcher'
  | 'bioinformatician'
  | 'clinician'
  | 'developer'
  | 'curious_learner'
  | 'other';

export type LearnerLevel = 'beginner' | 'intermediate' | 'advanced';

export interface BilingualOption<T extends string = string> {
  value: T;
  labelEn: string;
  labelBn: string;
  descEn?: string;
  descBn?: string;
}

export const PROFESSION_KIND_OPTIONS: ReadonlyArray<BilingualOption<ProfessionKind>> = [
  { value: 'school_student', labelEn: 'School Student', labelBn: 'স্কুল শিক্ষার্থী' },
  { value: 'undergrad', labelEn: 'Undergraduate', labelBn: 'স্নাতক শিক্ষার্থী' },
  { value: 'grad_student', labelEn: 'Graduate Student', labelBn: 'স্নাতকোত্তর / পিএইচডি' },
  { value: 'teacher', labelEn: 'Teacher / Educator', labelBn: 'শিক্ষক' },
  { value: 'researcher', labelEn: 'Researcher', labelBn: 'গবেষক' },
  { value: 'bioinformatician', labelEn: 'Bioinformatician', labelBn: 'বায়োইনফরমেটিশিয়ান' },
  { value: 'clinician', labelEn: 'Clinician / Doctor', labelBn: 'চিকিৎসক' },
  { value: 'developer', labelEn: 'Software Developer', labelBn: 'সফটওয়্যার ডেভেলপার' },
  { value: 'curious_learner', labelEn: 'Curious Learner', labelBn: 'আগ্রহী পাঠক' },
  { value: 'other', labelEn: 'Other', labelBn: 'অন্যান্য' },
];

export const INTEREST_OPTIONS: ReadonlyArray<BilingualOption<string>> = [
  { value: 'evolution', labelEn: 'Evolution', labelBn: 'বিবর্তন' },
  { value: 'genomics', labelEn: 'Genomics', labelBn: 'জিনোমিক্স' },
  { value: 'phylogenetics', labelEn: 'Phylogenetics', labelBn: 'ফাইলোজেনেটিক্স' },
  { value: 'bioinformatics', labelEn: 'Bioinformatics', labelBn: 'বায়োইনফরমেটিক্স' },
  { value: 'molecular biology', labelEn: 'Molecular Biology', labelBn: 'আণবিক জীববিজ্ঞান' },
  { value: 'cell biology', labelEn: 'Cell Biology', labelBn: 'কোষ জীববিজ্ঞান' },
  { value: 'ecology', labelEn: 'Ecology', labelBn: 'বাস্তুবিদ্যা' },
  { value: 'medicine', labelEn: 'Medicine', labelBn: 'চিকিৎসা বিজ্ঞান' },
];

export const LEARNER_LEVEL_OPTIONS: ReadonlyArray<BilingualOption<LearnerLevel>> = [
  {
    value: 'beginner',
    labelEn: 'Beginner',
    labelBn: 'নতুন শিক্ষার্থী',
    descEn: 'Clear analogies and intuitive visual guides with zero jargon.',
    descBn: 'সহজ উপমা এবং ছবিভিত্তিক ব্যাখ্যা, জটিল পরিভাষা ছাড়াই।',
  },
  {
    value: 'intermediate',
    labelEn: 'Intermediate',
    labelBn: 'মাধ্যমিক স্তর',
    descEn: 'Core equations, mechanisms, and interactive lab experiments.',
    descBn: 'মূল সূত্র, প্রক্রিয়া এবং হাতেকলমে সিমুলেশন ল্যাব।',
  },
  {
    value: 'advanced',
    labelEn: 'Advanced',
    labelBn: 'উচ্চতর / গবেষক',
    descEn: 'Algorithms, statistical derivations, and primary literature.',
    descBn: 'অ্যালগরিদম, পরিসংখ্যান ও গবেষণাপত্রভিত্তিক গভীর পাঠ।',
  },
];

export function getProfessionLabel(kind: string | null | undefined, isBn: boolean): string {
  if (!kind) return '';
  const match = PROFESSION_KIND_OPTIONS.find((opt) => opt.value === kind);
  if (!match) return kind;
  return isBn ? match.labelBn : match.labelEn;
}

export function getInterestLabel(interest: string, isBn: boolean): string {
  const normalized = interest.trim().toLowerCase();
  const match = INTEREST_OPTIONS.find((opt) => opt.value === normalized);
  if (!match) return interest;
  return isBn ? match.labelBn : match.labelEn;
}

export function getLearnerLevelLabel(level: string | null | undefined, isBn: boolean): string {
  if (!level) return '';
  const match = LEARNER_LEVEL_OPTIONS.find((opt) => opt.value === level);
  if (!match) return level;
  return isBn ? match.labelBn : match.labelEn;
}

export function normalizeCleanHandle(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_.-]/g, '');
}

export function formatDisplayHandle(raw: string | null | undefined): string {
  const clean = normalizeCleanHandle(raw);
  return clean ? `@${clean}` : '';
}

export interface ProfileData {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  cover_url: string | null;
  avatar_color: string;
  role: UserRole | 'reviewer';
  is_verified_researcher: boolean;
  profession_kind: ProfessionKind | null;
  profession_title: string | null;
  institution: string | null;
  field: string | null;
  orcid: string | null;
  scholar_url: string | null;
  website: string | null;
  learner_level: LearnerLevel | null;
  interests: string[];
  preferred_lang: Language;
  preferences?: Record<string, unknown>;
  followers_count: number;
  following_count: number;
  is_following?: boolean;
  completed_chapters_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProfilePatchPayload {
  display_name?: string;
  handle?: string;
  bio?: string;
  profession_kind?: ProfessionKind | null;
  profession_title?: string | null;
  institution?: string | null;
  field?: string | null;
  orcid?: string | null;
  scholar_url?: string | null;
  website?: string | null;
  learner_level?: LearnerLevel | null;
  interests?: string[];
  preferred_lang?: Language;
  preferences?: Record<string, unknown>;
  avatar_url?: string | null;
  cover_url?: string | null;
}

export interface ProfilePostItem {
  id: string;
  title?: string;
  body?: string;
  caption?: string;
  kind?: string;
  tag?: string;
  topicTags?: string[];
  topic_tags?: string[];
  image?: string | null;
  mediaUrl?: string | null;
  media_url?: string | null;
  youtubeId?: string | null;
  youtube_id?: string | null;
  created_at?: string;
  createdAt?: string;
  likes?: number;
  comments_count?: number;
}

export interface ProfileBlogItem {
  id: string;
  slug?: string;
  title?: string;
  title_en?: string;
  title_bn?: string;
  excerpt?: string;
  excerpt_en?: string;
  excerpt_bn?: string;
  category?: string;
  status?: string;
  read_minutes?: number;
  published_at?: string;
  created_at?: string;
}

export interface ProfilePaperItem {
  id: string;
  title: string;
  authors?: string;
  journal?: string;
  year?: number;
  doi?: string;
  url?: string;
  summary?: string;
}

export interface ProfilePaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
