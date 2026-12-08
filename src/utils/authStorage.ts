import type { BlogPost } from '../data/blogPosts';
import type { PostEngagement, ReadingStats, UserAccount, UserProgress } from '../types/textbook';
import { DEFAULT_PROGRESS } from './storage';

const ACCOUNTS_KEY = 'hle_accounts_v1';
const SESSION_KEY = 'hle_active_user_id_v1';
const CUSTOM_POSTS_KEY = 'hle_custom_blog_posts_v1';
const ENGAGEMENTS_KEY = 'hle_post_engagements_v1';
const USER_PROGRESS_PREFIX = 'hle_user_progress_v1_';
const USER_READING_PREFIX = 'hle_user_reading_v1_';

export const DEFAULT_ACCOUNTS: UserAccount[] = [
  {
    id: 'admin-1',
    name: 'Site Admin',
    handle: '@site_admin',
    bio: 'Managing open biology publishing and community review.',
    avatarColor: '#0f766e',
    email: 'admin@howlifeevolves.org',
    password: 'admin123',
    role: 'admin',
    createdAt: '2026-12-01',
  },
  {
    id: 'blogger-1',
    name: 'Tariq Hasan (Blogger)',
    handle: '@tariq_essays',
    bio: 'Long-form essays on molecular evolution and bioinformatics.',
    avatarColor: '#0284c7',
    email: 'blogger@howlifeevolves.org',
    password: 'blogger123',
    role: 'blogger',
    createdAt: '2026-12-02',
  },
  {
    id: 'student-1',
    name: 'Amina Rahman',
    handle: '@amina_bio',
    bio: 'Genetics undergrad turning lab papers into bite-sized visual memes.',
    avatarColor: '#059669',
    email: 'student@howlifeevolves.org',
    password: 'student123',
    role: 'member',
    createdAt: '2026-12-02',
  },
  {
    id: 'member-2',
    name: 'Rafiul Islam',
    handle: '@rafi_curious',
    bio: 'CS student learning evolutionary trees and natural selection via reels.',
    avatarColor: '#d97706',
    email: 'rafi@howlifeevolves.org',
    password: 'member123',
    role: 'member',
    createdAt: '2026-12-04',
  },
  {
    id: 'member-3',
    name: 'Nabila Chowdhury',
    handle: '@nabila_med',
    bio: 'Medical student tracking bacterial resistance & Lenski LTEE data.',
    avatarColor: '#e11d48',
    email: 'nabila@howlifeevolves.org',
    password: 'member123',
    role: 'member',
    createdAt: '2026-12-05',
  },
  {
    id: 'member-4',
    name: 'Sohan Ahmed',
    handle: '@sohan_fossils',
    bio: 'Fossil nerd debunking classic evolution myths with dry humor.',
    avatarColor: '#4f46e5',
    email: 'sohan@howlifeevolves.org',
    password: 'member123',
    role: 'member',
    createdAt: '2026-12-06',
  },
];

export const DEFAULT_ENGAGEMENTS: Record<string, PostEngagement> = {
  'blind-watchmaker-habitats': {
    likes: 24,
    stars: 14,
    likedByUserIds: [],
    starredByUserIds: [],
    comments: [
      {
        id: 'c-init-1',
        authorName: 'Amina Rahman',
        authorRole: 'member',
        text: 'Switching from Green Leaf to Volcanic Rock made camouflage selection click immediately!',
        createdAt: '2026-12-03',
      },
    ],
  },
  'genetic-drift-luck': {
    likes: 18,
    stars: 11,
    likedByUserIds: [],
    starredByUserIds: [],
    comments: [],
  },
  'dna-typos-speciation': {
    likes: 15,
    stars: 9,
    likedByUserIds: [],
    starredByUserIds: [],
    comments: [],
  },
  'bioinformetrics-knowledge-evolution': {
    likes: 21,
    stars: 16,
    likedByUserIds: [],
    starredByUserIds: [],
    comments: [],
  },
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or SSR errors
  }
}

export function loadAccounts(): UserAccount[] {
  const stored = safeRead<UserAccount[] | null>(ACCOUNTS_KEY, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    safeWrite(ACCOUNTS_KEY, DEFAULT_ACCOUNTS);
    return DEFAULT_ACCOUNTS;
  }
  const byId = new globalThis.Map<string, UserAccount>();
  for (const def of DEFAULT_ACCOUNTS) {
    byId.set(def.id, def);
  }
  for (const acc of stored) {
    const base = byId.get(acc.id);
    byId.set(acc.id, base ? { ...base, ...acc } : acc);
  }
  return Array.from(byId.values());
}

export function saveAccounts(accounts: UserAccount[]): void {
  safeWrite(ACCOUNTS_KEY, accounts);
}

export function loadActiveUserId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveUserId(userId: string | null): void {
  try {
    if (userId) window.localStorage.setItem(SESSION_KEY, userId);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function loadCustomPosts(): BlogPost[] {
  const list = safeRead<BlogPost[]>(CUSTOM_POSTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomPosts(posts: BlogPost[]): void {
  safeWrite(CUSTOM_POSTS_KEY, posts);
}

export function loadEngagements(): Record<string, PostEngagement> {
  const stored = safeRead<Record<string, PostEngagement>>(ENGAGEMENTS_KEY, {});
  return { ...DEFAULT_ENGAGEMENTS, ...stored };
}

export function saveEngagements(map: Record<string, PostEngagement>): void {
  safeWrite(ENGAGEMENTS_KEY, map);
}

export function loadUserProgress(userId: string): UserProgress {
  const stored = safeRead<Partial<UserProgress> | null>(
    `${USER_PROGRESS_PREFIX}${userId}`,
    null
  );
  if (!stored) return { ...DEFAULT_PROGRESS };
  return {
    ...DEFAULT_PROGRESS,
    ...stored,
    completedChapters: Array.isArray(stored.completedChapters) ? stored.completedChapters : [],
    bookmarks: Array.isArray(stored.bookmarks) ? stored.bookmarks : [],
    quizScores: stored.quizScores && typeof stored.quizScores === 'object' ? stored.quizScores : {},
  };
}

export function saveUserProgress(userId: string, progress: UserProgress): void {
  safeWrite(`${USER_PROGRESS_PREFIX}${userId}`, progress);
}

export function loadReadingStats(userId: string): ReadingStats {
  const stored = safeRead<ReadingStats | null>(
    `${USER_READING_PREFIX}${userId}`,
    null
  );
  if (!stored) return { totalSeconds: 0, byItemSeconds: {} };
  return {
    totalSeconds: typeof stored.totalSeconds === 'number' ? stored.totalSeconds : 0,
    byItemSeconds: stored.byItemSeconds && typeof stored.byItemSeconds === 'object' ? stored.byItemSeconds : {},
  };
}

export function saveReadingStats(userId: string, stats: ReadingStats): void {
  safeWrite(`${USER_READING_PREFIX}${userId}`, stats);
}

export function formatReadingDuration(totalSeconds: number, isBn: boolean): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  if (mins === 0) {
    return isBn ? `${secs} সে.` : `${secs}s`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) {
    return isBn ? `${hrs} ঘ. ${remMins} মি.` : `${hrs}h ${remMins}m`;
  }
  return isBn ? `${mins} মি. ${secs} সে.` : `${mins}m ${secs}s`;
}
