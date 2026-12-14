import { createContext, useContext } from 'react';
import type { BlogPost } from '../data/blogPosts';
import type { ChapterCmsPatch } from '../db/apiClient';
import type { Language, PostEngagement, ReadingStats, UserAccount, UserRole } from '../types/textbook';

export interface ActiveActor {
  id: string;
  name: string;
  handle?: string;
  bio?: string;
  avatarColor?: string;
  email: string;
  role: UserRole;
}

export interface AuthContextValue {
  actor: ActiveActor;
  accounts: UserAccount[];
  customPosts: BlogPost[];
  allPosts: BlogPost[];
  isRefreshingPosts: boolean;
  lastRefreshedAt: number;
  refreshPosts: () => Promise<void>;
  engagements: Record<string, PostEngagement>;
  readingStats: ReadingStats;
  dbMode: 'api' | 'supabase' | 'local';
  loginWithCredentials: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (
    name: string,
    email: string,
    password: string,
    role?: 'member' | 'blogger',
    handle?: string,
    bio?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateChapterContent?: (
    chapterId: string,
    targetLang: Language,
    patch: ChapterCmsPatch
  ) => Promise<{ ok: boolean; error?: string }>;
  quickSwitchRole: (role: UserRole) => void;
  switchAccountById: (userId: string) => void;
  logout: () => void;
  saveCustomPost: (post: BlogPost) => void;
  updatePostStatus: (
    postId: string,
    status: 'approved' | 'pending' | 'revision_requested' | 'rejected',
    reviewNote?: string
  ) => void;
  deleteCustomPost: (postId: string) => void;
  toggleLikePost: (postId: string) => void;
  toggleStarPost: (postId: string) => void;
  addCommentToPost: (postId: string, text: string) => void;
  getEngagement: (postId: string) => PostEngagement;
}

export const GUEST_ACTOR: ActiveActor = {
  id: 'visitor',
  name: 'Visitor',
  handle: '@guest_explorer',
  avatarColor: '#64748b',
  email: '',
  role: 'visitor',
};

export const AuthContext = createContext<AuthContextValue>({
  actor: GUEST_ACTOR,
  accounts: [],
  customPosts: [],
  allPosts: [],
  isRefreshingPosts: false,
  lastRefreshedAt: 0,
  refreshPosts: async () => {},
  engagements: {},
  readingStats: { totalSeconds: 0, byItemSeconds: {} },
  dbMode: 'local',
  loginWithCredentials: async () => ({ ok: false }),
  registerAccount: async () => ({ ok: false }),
  quickSwitchRole: () => {},
  switchAccountById: () => {},
  logout: () => {},
  saveCustomPost: () => {},
  updatePostStatus: () => {},
  deleteCustomPost: () => {},
  toggleLikePost: () => {},
  toggleStarPost: () => {},
  addCommentToPost: () => {},
  getEngagement: () => ({
    likes: 0,
    stars: 0,
    likedByUserIds: [],
    starredByUserIds: [],
    comments: [],
  }),
});

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
