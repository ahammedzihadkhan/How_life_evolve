import type { CommonsPost, CommonsPostKind } from '../content/loader';
import type { ActiveActor } from '../context/AuthContext';
import type { BlogPost } from '../data/blogPosts';
import type {
  BlogComment,
  ChapterData,
  Language,
  PostEngagement,
  ReadingStats,
  TrackMeta,
  UserAccount,
  UserProgress,
  UserRole,
} from '../types/textbook';

const API_TOKEN_KEY = 'hle_api_token_v1';

export function getApiToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(API_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setApiToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.localStorage.setItem(API_TOKEN_KEY, token);
    else window.localStorage.removeItem(API_TOKEN_KEY);
  } catch {
    // Ignore storage issues
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; data?: T; error?: string }> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { ok: false, error: 'SSR context' };
  }
  const token = getApiToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(path, { ...options, headers });
    const text = await res.text();
    const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    if (!res.ok) {
      return {
        ok: false,
        error: typeof json.error === 'string' ? json.error : `HTTP ${res.status}`,
      };
    }
    return { ok: true, data: json as T };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function apiHealth(): Promise<boolean> {
  const res = await apiFetch<{ ok: boolean; engine?: string }>('/api/health');
  return Boolean(res.ok && res.data?.ok);
}

export async function apiLogin(
  email: string,
  password: string
): Promise<{ ok: boolean; actor?: ActiveActor; error?: string }> {
  const res = await apiFetch<{ ok: boolean; token?: string; actor?: ActiveActor; error?: string }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }
  );
  if (res.ok && res.data?.token && res.data?.actor) {
    setApiToken(res.data.token);
    return { ok: true, actor: res.data.actor };
  }
  return { ok: false, error: res.error ?? 'Invalid email or password.' };
}

export async function apiRegister(params: {
  name: string;
  email: string;
  password: string;
  role: 'member' | 'blogger';
  handle?: string;
  bio?: string;
}): Promise<{ ok: boolean; actor?: ActiveActor; account?: UserAccount; error?: string }> {
  const res = await apiFetch<{
    ok: boolean;
    token?: string;
    actor?: ActiveActor;
    account?: UserAccount;
  }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  if (res.ok && res.data?.token && res.data?.actor) {
    setApiToken(res.data.token);
    return { ok: true, actor: res.data.actor, account: res.data.account };
  }
  return { ok: false, error: res.error ?? 'Could not register account.' };
}

export async function apiSwitchDemoAccount(opts: {
  role?: UserRole;
  userId?: string;
}): Promise<{ ok: boolean; actor?: ActiveActor }> {
  const res = await apiFetch<{ ok: boolean; token?: string; actor?: ActiveActor }>(
    '/api/auth/demo',
    {
      method: 'POST',
      body: JSON.stringify(opts),
    }
  );
  if (res.ok && res.data?.token && res.data?.actor) {
    setApiToken(res.data.token);
    return { ok: true, actor: res.data.actor };
  }
  return { ok: false };
}

export async function apiMe(): Promise<ActiveActor | null> {
  if (!getApiToken()) return null;
  const res = await apiFetch<{ ok: boolean; actor?: ActiveActor }>('/api/auth/me');
  if (!res.ok) {
    setApiToken(null);
    return null;
  }
  return res.data?.actor ?? null;
}

export async function apiLogout(): Promise<void> {
  setApiToken(null);
  await apiFetch('/api/auth/logout', { method: 'POST' });
}

export async function apiListProfiles(): Promise<UserAccount[]> {
  const res = await apiFetch<{ ok: boolean; accounts?: UserAccount[] }>('/api/profiles');
  return res.data?.accounts ?? [];
}

export async function apiFetchCurriculum(lang: Language): Promise<{
  tracks: TrackMeta[];
  chapters: ChapterData[];
} | null> {
  const res = await apiFetch<{ ok: boolean; tracks?: TrackMeta[]; chapters?: ChapterData[] }>(
    `/api/curriculum?lang=${lang}`
  );
  if (!res.ok || !res.data?.tracks || !res.data?.chapters) return null;
  return { tracks: res.data.tracks, chapters: res.data.chapters };
}

export interface ChapterCmsPatch {
  title: string;
  shortTitle: string;
  subtitle: string;
  estimatedMinutes: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  analogyTitle: string;
  analogyStory: string;
  analogyKeyTakeaway: string;
  coreSummary: string;
}

export async function apiUpdateChapter(
  chapterId: string,
  lang: Language,
  patch: ChapterCmsPatch
): Promise<{ ok: boolean; chapter?: ChapterData; error?: string }> {
  const res = await apiFetch<{ ok: boolean; chapter?: ChapterData }>(
    `/api/chapters/${encodeURIComponent(chapterId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ lang, ...patch }),
    }
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, chapter: res.data?.chapter };
}

export async function apiLoadProgress(): Promise<{
  progress: UserProgress;
  readingStats: ReadingStats;
} | null> {
  if (!getApiToken()) return null;
  const res = await apiFetch<{
    ok: boolean;
    progress?: UserProgress;
    readingStats?: ReadingStats;
  }>('/api/progress');
  if (!res.ok || !res.data?.progress) return null;
  return {
    progress: res.data.progress,
    readingStats: res.data.readingStats ?? { totalSeconds: 0, byItemSeconds: {} },
  };
}

export async function apiSaveProgress(progress: UserProgress): Promise<void> {
  if (!getApiToken()) return;
  await apiFetch('/api/progress', {
    method: 'PUT',
    body: JSON.stringify({ progress }),
  });
}

export async function apiSaveReadingTime(chapterId: string, readingSeconds: number): Promise<void> {
  if (!getApiToken()) return;
  await apiFetch('/api/reading-time', {
    method: 'POST',
    body: JSON.stringify({ chapterId, readingSeconds }),
  });
}

export async function apiFetchBlogs(): Promise<BlogPost[]> {
  const res = await apiFetch<{ ok: boolean; posts?: BlogPost[] }>('/api/blogs');
  return res.data?.posts ?? [];
}

export async function apiUpsertBlog(post: BlogPost): Promise<BlogPost | null> {
  const res = await apiFetch<{ ok: boolean; post?: BlogPost }>('/api/blogs', {
    method: 'POST',
    body: JSON.stringify(post),
  });
  return res.data?.post ?? null;
}

export async function apiUpdateBlogStatus(
  slug: string,
  status: 'approved' | 'pending' | 'revision_requested' | 'rejected',
  reviewNote?: string
): Promise<boolean> {
  const res = await apiFetch(`/api/blogs/${encodeURIComponent(slug)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reviewNote }),
  });
  return res.ok;
}

export async function apiDeleteBlog(slug: string): Promise<boolean> {
  const res = await apiFetch(`/api/blogs/${encodeURIComponent(slug)}`, { method: 'DELETE' });
  return res.ok;
}

export async function apiFetchCommons(lang: Language): Promise<CommonsPost[]> {
  const res = await apiFetch<{ ok: boolean; posts?: CommonsPost[] }>(
    `/api/commons?lang=${lang}`
  );
  return res.data?.posts ?? [];
}

export async function apiCreateCommons(
  post: CommonsPost,
  lang: Language
): Promise<CommonsPost | null> {
  const res = await apiFetch<{ ok: boolean; post?: CommonsPost }>('/api/commons', {
    method: 'POST',
    body: JSON.stringify({ ...post, lang }),
  });
  return res.data?.post ?? null;
}

export async function apiDeleteCommons(postId: string): Promise<boolean> {
  const res = await apiFetch(`/api/commons/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
  return res.ok;
}

export async function apiUploadMedia(file: File): Promise<string | null> {
  if (typeof window === 'undefined' || !getApiToken()) return null;
  const dataUrl = await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
  if (!dataUrl) return null;
  const res = await apiFetch<{ ok: boolean; url?: string }>('/api/uploads', {
    method: 'POST',
    body: JSON.stringify({ dataUrl, filename: file.name }),
  });
  return res.data?.url ?? null;
}

export async function apiFetchEngagements(): Promise<Record<string, PostEngagement>> {
  const res = await apiFetch<{ ok: boolean; engagements?: Record<string, PostEngagement> }>(
    '/api/engagements'
  );
  return res.data?.engagements ?? {};
}

export async function apiToggleReaction(
  targetType: 'blog' | 'commons' | 'visual',
  targetId: string,
  reactionType: 'like' | 'star' | 'brain'
): Promise<boolean | null> {
  const res = await apiFetch<{ ok: boolean; active?: boolean }>('/api/reactions/toggle', {
    method: 'POST',
    body: JSON.stringify({ targetType, targetId, reactionType }),
  });
  return res.ok ? Boolean(res.data?.active) : null;
}

export async function apiAddComment(
  targetType: 'blog' | 'commons' | 'visual',
  targetId: string,
  body: string
): Promise<BlogComment | null> {
  const res = await apiFetch<{ ok: boolean; comment?: BlogComment }>('/api/comments', {
    method: 'POST',
    body: JSON.stringify({ targetType, targetId, body }),
  });
  return res.data?.comment ?? null;
}

export async function apiFetchFollows(): Promise<string[]> {
  const res = await apiFetch<{ ok: boolean; followingIds?: string[] }>('/api/follows');
  return res.data?.followingIds ?? [];
}

export async function apiToggleFollow(followingId: string): Promise<boolean | null> {
  const res = await apiFetch<{ ok: boolean; following?: boolean }>('/api/follows/toggle', {
    method: 'POST',
    body: JSON.stringify({ followingId }),
  });
  return res.ok ? Boolean(res.data?.following) : null;
}

export async function apiFetchBrainReactions(): Promise<string[]> {
  const res = await apiFetch<{ ok: boolean; postIds?: string[] }>('/api/reactions/brain');
  return res.data?.postIds ?? [];
}

export async function apiFetchPollVotes(): Promise<Record<string, string>> {
  const res = await apiFetch<{ ok: boolean; votes?: Record<string, string> }>('/api/polls');
  return res.data?.votes ?? {};
}

export async function apiSavePollVote(pollId: string, optionId: string): Promise<boolean> {
  const res = await apiFetch('/api/polls/vote', {
    method: 'POST',
    body: JSON.stringify({ pollId, optionId }),
  });
  return res.ok;
}

export async function apiFetchStoryViews(): Promise<string[]> {
  const res = await apiFetch<{ ok: boolean; storyIds?: string[] }>('/api/stories/seen');
  return res.data?.storyIds ?? [];
}

export async function apiMarkStorySeen(storyId: string): Promise<boolean> {
  const res = await apiFetch('/api/stories/seen', {
    method: 'POST',
    body: JSON.stringify({ storyId }),
  });
  return res.ok;
}

export type { CommonsPostKind };
