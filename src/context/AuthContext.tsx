import { createContext, useContext } from 'react';
import type { BlogPost } from '../data/blogPosts';
import type { PostEngagement, ReadingStats, UserAccount, UserRole } from '../types/textbook';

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
  engagements: Record<string, PostEngagement>;
  readingStats: ReadingStats;
  loginWithCredentials: (email: string, password: string) => { ok: boolean; error?: string };
  registerAccount: (
    name: string,
    email: string,
    password: string,
    role?: 'member' | 'blogger',
    handle?: string,
    bio?: string
  ) => { ok: boolean; error?: string };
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
  engagements: {},
  readingStats: { totalSeconds: 0, byItemSeconds: {} },
  loginWithCredentials: () => ({ ok: false }),
  registerAccount: () => ({ ok: false }),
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
