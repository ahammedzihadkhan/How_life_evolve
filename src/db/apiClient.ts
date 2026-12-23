import type { CommonsPost } from '../content/loader';
import type { ActiveActor } from '../context/AuthContext';
import { BLOG_POSTS, type BlogPost } from '../data/blogPosts';
import type { BlogDraftPayload, BlogItemV2, BlogStatusV2 } from '../types/blog';
import type {
  PaperDetail,
  PaperItem,
  PaperPrerequisiteNode,
  PaperSummaryItem,
  PapersFeedResponse,
} from '../types/paper';
import type {
  ProfileBlogItem,
  ProfileData,
  ProfilePaginatedResponse,
  ProfilePaperItem,
  ProfilePatchPayload,
  ProfilePostItem,
} from '../types/profile';
import type {
  NextRoadmapNodeResponse,
  NodeProgressRecord,
  NodeProgressSummary,
  PlacementResult,
  PlacementSubmission,
  RoadmapDetailResponse,
  RoadmapSummary,
} from '../types/roadmap';
import {
  resolveLearningHook,
  type AdminReportItem,
  type FeedResponse,
  type NotificationItem,
  type SocialComment,
  type SocialFeedTab,
  type SocialPost,
  type SocialPostKind,
  type SocialReactionKind,
} from '../types/social';
import type {
  ChapterData,
  Language,
  PostEngagement,
  ReadingStats,
  UserAccount,
  UserProgress,
  UserRole,
} from '../types/textbook';

const LEGACY_API_TOKEN_KEY = 'hle_api_token_v1';

// Keep active JWT strictly in memory; never persist access tokens in localStorage.
let inMemoryAccessToken: string | null = null;
let inMemorySessionActive = false;

if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem(LEGACY_API_TOKEN_KEY);
  } catch {
    // Ignore storage issues
  }
}

export function getApiToken(): string | null {
  return inMemoryAccessToken;
}

export function setApiToken(token: string | null): void {
  inMemoryAccessToken = token;
  inMemorySessionActive = Boolean(token);
  if (typeof window !== 'undefined' && !token) {
    try {
      window.localStorage.removeItem(LEGACY_API_TOKEN_KEY);
    } catch {
      // Ignore storage issues
    }
  }
}

export function hasApiSession(): boolean {
  return Boolean(inMemoryAccessToken || inMemorySessionActive);
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status?: number; data?: T; error?: string }> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { ok: false, error: 'SSR context' };
  }
  const token = getApiToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(path, {
      ...options,
      headers,
      credentials: 'include',
    });
    const text = await res.text();
    let json: Record<string, unknown> = {};
    if (text) {
      try {
        json = JSON.parse(text) as Record<string, unknown>;
      } catch {
        json = {};
      }
    }
    if (!res.ok) {
      const detail =
        typeof json.error === 'string'
          ? json.error
          : typeof json.detail === 'string'
            ? json.detail
            : `HTTP ${res.status}`;
      return { ok: false, status: res.status, error: detail };
    }
    return { ok: true, status: res.status, data: json as T };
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
  if (res.ok && res.data?.actor) {
    setApiToken(res.data.token ?? null);
    inMemorySessionActive = true;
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
  if (res.ok && res.data?.actor) {
    setApiToken(res.data.token ?? null);
    inMemorySessionActive = true;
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
  if (res.ok && res.data?.actor) {
    setApiToken(res.data.token ?? null);
    inMemorySessionActive = true;
    return { ok: true, actor: res.data.actor };
  }
  return { ok: false };
}

export async function apiMe(): Promise<ActiveActor | null> {
  const sentToken = getApiToken();
  const res = await apiFetch<{ ok: boolean; actor?: ActiveActor }>('/api/auth/me');
  if (!res.ok || !res.data?.actor) {
    // A Supabase sign-in may have set a newer token while this request was in flight.
    if (getApiToken() === sentToken) setApiToken(null);
    return null;
  }
  inMemorySessionActive = true;
  return res.data.actor;
}

export async function apiLogout(): Promise<void> {
  setApiToken(null);
  await apiFetch('/api/auth/logout', { method: 'POST' });
}

export async function apiListProfiles(): Promise<UserAccount[]> {
  const res = await apiFetch<{ ok: boolean; accounts?: UserAccount[] }>('/api/profiles');
  return res.data?.accounts ?? [];
}

export interface ChapterOverride {
  chapterId: string;
  title?: string | null;
  shortTitle?: string | null;
  subtitle?: string | null;
  level?: ChapterData['level'] | null;
  estimatedMinutes?: number | null;
  analogy?: Partial<ChapterData['analogy']>;
  coreConcept?: Partial<ChapterData['coreConcept']>;
}

/** Admin edits stored on the server; the full chapters ship with the site. */
export async function apiFetchChapterOverrides(lang: Language): Promise<ChapterOverride[]> {
  const res = await apiFetch<{ ok: boolean; overrides?: ChapterOverride[] }>(
    `/api/curriculum?lang=${lang}`
  );
  return res.data?.overrides ?? [];
}

export function applyChapterOverride(chapter: ChapterData, edit?: ChapterOverride): ChapterData {
  if (!edit) return chapter;
  return {
    ...chapter,
    title: edit.title ?? chapter.title,
    shortTitle: edit.shortTitle ?? chapter.shortTitle,
    subtitle: edit.subtitle ?? chapter.subtitle,
    level: edit.level ?? chapter.level,
    estimatedMinutes: edit.estimatedMinutes ?? chapter.estimatedMinutes,
    analogy: { ...chapter.analogy, ...edit.analogy },
    coreConcept: { ...chapter.coreConcept, ...edit.coreConcept },
  };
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
): Promise<{ ok: boolean; override?: ChapterOverride; error?: string }> {
  const res = await apiFetch<{ ok: boolean; override?: ChapterOverride }>(
    `/api/chapters/${encodeURIComponent(chapterId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ lang, ...patch }),
    }
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, override: res.data?.override };
}

export async function apiLoadProgress(): Promise<{
  progress: UserProgress;
  readingStats: ReadingStats;
} | null> {
  if (!hasApiSession()) return null;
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
  if (!hasApiSession()) return;
  await apiFetch('/api/progress', {
    method: 'PUT',
    body: JSON.stringify({ progress }),
  });
}

export async function apiSaveReadingTime(chapterId: string, readingSeconds: number): Promise<void> {
  if (!hasApiSession()) return;
  await apiFetch('/api/reading-time', {
    method: 'POST',
    body: JSON.stringify({ chapterId, readingSeconds }),
  });
}

function blogItemToPost(item: BlogItemV2): BlogPost {
  const chapterId = item.relatedChapterId ?? 'evo-ch1';
  return {
    id: item.slug,
    date: (item.publishedAt ?? item.createdAt).slice(0, 10),
    readMinutes: item.readMinutes,
    category: item.category === 'bioinformatics' ? 'bioinformatics' : 'evolution',
    series: (item.series ?? undefined) as BlogPost['series'],
    title: item.titleEn || item.titleBn,
    titleBn: item.titleBn || item.titleEn,
    excerpt: item.excerptEn || item.excerptBn,
    excerptBn: item.excerptBn || item.excerptEn,
    paragraphs: [],
    paragraphsBn: [],
    htmlEn: item.htmlEn || item.htmlBn || undefined,
    htmlBn: item.htmlBn || item.htmlEn || undefined,
    authorId: item.authorId,
    authorName: item.authorName,
    status: item.status === 'draft' ? 'pending' : item.status,
    reviewNote: item.reviewNote ?? undefined,
    references: item.referencesList.map((r) => r.text),
    referenceUrls: item.referencesList.map((r) => r.url ?? ''),
    relatedChapterId: chapterId,
    relatedLabel: 'Open related chapter',
    relatedLabelBn: 'সম্পর্কিত অধ্যায় খোলো',
    tags: item.tagsEn,
    tagsBn: item.tagsBn.length > 0 ? item.tagsBn : item.tagsEn,
  };
}

/** Published posts written on the site. Built-in essays keep their richer bundled version. */
export async function apiFetchBlogs(): Promise<BlogPost[]> {
  const builtIn = new Set(BLOG_POSTS.map((p) => p.id));
  return (await apiFetchBlogsV2()).filter((b) => !builtIn.has(b.slug)).map(blogItemToPost);
}

/** Save a post, submit it for review and, for admins, approve it. */
export async function apiPublishBlog(
  post: BlogPost,
  approve: boolean
): Promise<{ ok: boolean; post?: BlogPost; error?: string }> {
  const payload: BlogDraftPayload = {
    titleEn: post.title,
    titleBn: post.titleBn,
    excerptEn: post.excerpt,
    excerptBn: post.excerptBn,
    htmlEn: post.htmlEn,
    htmlBn: post.htmlBn,
    category: post.category,
    series: post.series ?? null,
    relatedChapterId: post.relatedChapterId,
    tagsEn: post.tags,
    tagsBn: post.tagsBn,
    referencesList: post.references.map((text, i) => ({
      text,
      url: post.referenceUrls?.[i] || undefined,
    })),
  };
  const isNew = post.id.startsWith('post-');
  let step = isNew ? await apiCreateBlogDraft(payload) : await apiUpdateBlogDraft(post.id, payload);
  if (step.ok && step.blog && step.blog.status !== 'pending') {
    step = await apiSubmitBlogForReview(step.blog.id);
  }
  if (approve && step.ok && step.blog) step = await apiDecideAdminBlog(step.blog.id, 'approve');
  if (!step.ok || !step.blog) return { ok: false, error: step.error };
  return { ok: true, post: blogItemToPost(step.blog) };
}

export async function apiDeleteBlog(slug: string): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch(`/api/blogs/${encodeURIComponent(slug)}`, { method: 'DELETE' });
  return { ok: res.ok || res.status === 404, error: res.error };
}

// ============================================================================
// PROFILES V2 (Architecture v2 Postgres-backed endpoints)
// ============================================================================

export async function apiFetchProfile(
  handle: string
): Promise<{ ok: boolean; profile?: ProfileData; status?: number; error?: string }> {
  const cleanHandle = handle.trim().replace(/^@+/, '');
  const res = await apiFetch<{ ok?: boolean; profile?: Record<string, unknown> } & Record<string, unknown>>(
    `/api/profiles/${encodeURIComponent(cleanHandle)}`
  );
  if (!res.ok || !res.data) {
    return { ok: false, status: res.status, error: res.error ?? 'Profile not found.' };
  }
  const raw = (res.data.profile ?? (res.data.handle ? res.data : undefined)) as
    | Record<string, unknown>
    | undefined;
  if (!raw) {
    return { ok: false, status: res.status, error: 'Profile not found.' };
  }
  const profile: ProfileData = {
    ...(raw as unknown as ProfileData),
    followers_count: Number(raw.followers_count ?? raw.followersCount ?? 0),
    following_count: Number(raw.following_count ?? raw.followingCount ?? 0),
    is_following: Boolean(raw.is_following ?? raw.isFollowing),
  };
  return { ok: true, profile };
}

export async function apiUpdateMyProfile(
  patch: ProfilePatchPayload
): Promise<{ ok: boolean; profile?: ProfileData; error?: string }> {
  // Match server PATCH /api/profiles/me allowlist; never send role or is_verified_researcher.
  const safePatch: ProfilePatchPayload = {
    ...(patch.display_name !== undefined ? { display_name: patch.display_name } : {}),
    ...(patch.handle !== undefined ? { handle: patch.handle.trim().replace(/^@+/, '') } : {}),
    ...(patch.bio !== undefined ? { bio: patch.bio.slice(0, 500) } : {}),
    ...(patch.profession_kind !== undefined ? { profession_kind: patch.profession_kind } : {}),
    ...(patch.profession_title !== undefined ? { profession_title: patch.profession_title } : {}),
    ...(patch.institution !== undefined ? { institution: patch.institution } : {}),
    ...(patch.field !== undefined ? { field: patch.field } : {}),
    ...(patch.orcid !== undefined ? { orcid: patch.orcid } : {}),
    ...(patch.scholar_url !== undefined ? { scholar_url: patch.scholar_url } : {}),
    ...(patch.website !== undefined ? { website: patch.website } : {}),
    ...(patch.learner_level !== undefined ? { learner_level: patch.learner_level } : {}),
    ...(patch.interests !== undefined ? { interests: patch.interests } : {}),
    ...(patch.preferred_lang !== undefined ? { preferred_lang: patch.preferred_lang } : {}),
    ...(patch.preferences !== undefined ? { preferences: patch.preferences } : {}),
  };

  const res = await apiFetch<{ ok?: boolean; profile?: ProfileData } & Partial<ProfileData>>(
    '/api/profiles/me',
    {
      method: 'PATCH',
      body: JSON.stringify(safePatch),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not update profile.' };
  }
  const profile = (res.data.profile ?? (res.data.handle ? res.data : undefined)) as
    | ProfileData
    | undefined;
  return { ok: true, profile };
}

async function fileToDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

async function uploadProfileImage(
  endpoint: '/api/profiles/me/avatar' | '/api/profiles/me/cover',
  file: File
): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (typeof window === 'undefined') return { ok: false, error: 'SSR context' };
  const dataUrl = await fileToDataUrl(file);
  if (!dataUrl) return { ok: false, error: 'Could not read image file.' };

  const res = await apiFetch<{
    ok?: boolean;
    url?: string;
    public_url?: string;
    signed_url?: string;
    upload_url?: string;
    avatar_url?: string;
    cover_url?: string;
  }>(endpoint, {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      content_type: file.type || 'image/png',
      dataUrl,
    }),
  });

  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Upload failed.' };
  }

  // Support signed upload URL response pattern cleanly
  const uploadTarget = res.data.upload_url ?? res.data.signed_url;
  if (uploadTarget && !res.data.url && !res.data.public_url) {
    try {
      const putRes = await fetch(uploadTarget, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
      });
      if (!putRes.ok) {
        return { ok: false, error: `Upload PUT failed (${putRes.status})` };
      }
      return {
        ok: true,
        url: res.data.public_url ?? res.data.avatar_url ?? res.data.cover_url ?? uploadTarget.split('?')[0],
      };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Upload failed.' };
    }
  }

  const finalUrl = res.data.url ?? res.data.public_url ?? res.data.avatar_url ?? res.data.cover_url;
  return { ok: Boolean(finalUrl), url: finalUrl };
}

export async function apiUploadAvatar(file: File) {
  return uploadProfileImage('/api/profiles/me/avatar', file);
}

export async function apiUploadCover(file: File) {
  return uploadProfileImage('/api/profiles/me/cover', file);
}

function normalizePaginated<T>(
  data: ({ items?: T[]; total?: number; page?: number; page_size?: number; posts?: T[]; blogs?: T[]; papers?: T[] } & Record<string, unknown>) | undefined,
  page: number
): ProfilePaginatedResponse<T> {
  if (!data) return { items: [], total: 0, page, page_size: 20 };
  const items = Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.posts)
      ? data.posts
      : Array.isArray(data.blogs)
        ? data.blogs
        : Array.isArray(data.papers)
          ? data.papers
          : [];
  return {
    items,
    total: typeof data.total === 'number' ? data.total : items.length,
    page: typeof data.page === 'number' ? data.page : page,
    page_size: typeof data.page_size === 'number' ? data.page_size : 20,
  };
}

export async function apiFetchProfilePosts(
  handle: string,
  page = 1
): Promise<ProfilePaginatedResponse<ProfilePostItem>> {
  const cleanHandle = handle.trim().replace(/^@+/, '');
  const res = await apiFetch<{
    items?: ProfilePostItem[];
    posts?: ProfilePostItem[];
    total?: number;
    page?: number;
    page_size?: number;
  }>(`/api/profiles/${encodeURIComponent(cleanHandle)}/posts?page=${page}`);
  return normalizePaginated<ProfilePostItem>(
    res.data as Record<string, unknown> | undefined,
    page
  );
}

export async function apiFetchProfileBlogs(
  handle: string,
  page = 1
): Promise<ProfilePaginatedResponse<ProfileBlogItem>> {
  const cleanHandle = handle.trim().replace(/^@+/, '');
  const res = await apiFetch<{
    items?: ProfileBlogItem[];
    blogs?: ProfileBlogItem[];
    total?: number;
    page?: number;
    page_size?: number;
  }>(`/api/profiles/${encodeURIComponent(cleanHandle)}/blogs?page=${page}`);
  return normalizePaginated<ProfileBlogItem>(
    res.data as Record<string, unknown> | undefined,
    page
  );
}

export async function apiFetchProfilePapers(
  handle: string,
  page = 1
): Promise<ProfilePaginatedResponse<ProfilePaperItem>> {
  const cleanHandle = handle.trim().replace(/^@+/, '');
  const res = await apiFetch<{
    items?: ProfilePaperItem[];
    papers?: ProfilePaperItem[];
    total?: number;
    page?: number;
    page_size?: number;
  }>(`/api/profiles/${encodeURIComponent(cleanHandle)}/papers?page=${page}`);
  return normalizePaginated<ProfilePaperItem>(
    res.data as Record<string, unknown> | undefined,
    page
  );
}

export async function apiFetchEngagements(): Promise<Record<string, PostEngagement>> {
  const res = await apiFetch<{ ok: boolean; engagements?: Record<string, PostEngagement> }>(
    '/api/engagements'
  );
  return res.data?.engagements ?? {};
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Posts have UUID ids and blogs have slugs; bundled demo items exist in neither table. */
function engagementPath(targetId: string): string {
  const kind = UUID_REGEX.test(targetId) ? 'posts' : 'blogs';
  return `/api/${kind}/${encodeURIComponent(targetId)}`;
}

export async function apiToggleReaction(
  targetId: string,
  kind: SocialReactionKind
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch(`${engagementPath(targetId)}/reactions`, {
    method: 'POST',
    body: JSON.stringify({ kind }),
  });
  // 404 = bundled demo item: the reaction stays on this device.
  return { ok: res.ok || res.status === 404, error: res.error };
}

export async function apiAddComment(
  targetId: string,
  body: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch(`${engagementPath(targetId)}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body: body.slice(0, 2000) }),
  });
  return { ok: res.ok || res.status === 404, error: res.error };
}

export interface MyCommunityState {
  followingIds: string[];
  brainPostIds: string[];
  pollVotes: Record<string, string>;
  storyIds: string[];
}

export async function apiFetchMyCommunity(): Promise<MyCommunityState | null> {
  if (!hasApiSession()) return null;
  const res = await apiFetch<MyCommunityState>('/api/me/community');
  return res.ok && res.data ? res.data : null;
}

export async function apiSavePollVote(
  pollId: string,
  optionId: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch('/api/polls/vote', {
    method: 'POST',
    body: JSON.stringify({ pollId, optionId }),
  });
  return { ok: res.ok, error: res.error };
}

export async function apiMarkStorySeen(storyId: string): Promise<void> {
  await apiFetch('/api/stories/seen', { method: 'POST', body: JSON.stringify({ storyId }) });
}

// ============================================================================
// PHASE 2 ROADMAPS & NODE PROGRESS
// ============================================================================

function normalizeRoadmapSummary(raw: Record<string, unknown>): RoadmapSummary {
  const level = (raw.level === 'intermediate' || raw.level === 'advanced'
    ? raw.level
    : 'beginner') as RoadmapSummary['level'];
  const toBilingual = (val: unknown, fallbackEn = '', fallbackBn = '') => {
    if (val && typeof val === 'object') {
      const obj = val as Record<string, unknown>;
      return {
        en: typeof obj.en === 'string' ? obj.en : fallbackEn,
        bn: typeof obj.bn === 'string' ? obj.bn : fallbackBn,
      };
    }
    const text = typeof val === 'string' ? val : fallbackEn;
    return { en: text, bn: fallbackBn || text };
  };
  return {
    id: String(raw.id ?? raw.slug ?? ''),
    title: toBilingual(raw.title, String(raw.titleEn ?? ''), String(raw.titleBn ?? '')),
    description: toBilingual(
      raw.description,
      String(raw.descriptionEn ?? ''),
      String(raw.descriptionBn ?? '')
    ),
    level,
    sort_order: Number(raw.sort_order ?? raw.sortOrder ?? 0),
    node_count: Number(raw.node_count ?? raw.nodeCount ?? 0),
    started_count: Number(raw.started_count ?? raw.startedCount ?? 0),
    completed_count: Number(raw.completed_count ?? raw.completedCount ?? 0),
    completion_pct: Number(raw.completion_pct ?? raw.completionPct ?? 0),
  };
}

export async function apiFetchRoadmaps(): Promise<RoadmapSummary[] | null> {
  const res = await apiFetch<{
    ok?: boolean;
    roadmaps?: Array<Record<string, unknown>>;
    items?: Array<Record<string, unknown>>;
  }>('/api/roadmaps');
  if (!res.ok || !res.data) return null;
  const list = res.data.roadmaps ?? res.data.items;
  return Array.isArray(list) ? list.map(normalizeRoadmapSummary) : null;
}

export async function apiFetchRoadmapDetail(
  roadmapId: string
): Promise<RoadmapDetailResponse | null> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/roadmaps/${encodeURIComponent(roadmapId)}`
  );
  if (!res.ok || !res.data || !res.data.roadmap) return null;
  const rawRoadmap = res.data.roadmap as Record<string, unknown>;
  const summaryRaw = (res.data.summary ?? {}) as Record<string, unknown>;
  const normalizedMeta = normalizeRoadmapSummary(rawRoadmap);
  const rawNodes = Array.isArray(res.data.nodes)
    ? (res.data.nodes as RoadmapDetailResponse['nodes'])
    : [];
  const rawEdges = Array.isArray(res.data.edges)
    ? (res.data.edges as Array<Record<string, unknown>>).map((e) => ({
        from_node: String(e.from_node ?? e.fromNode ?? ''),
        to_node: String(e.to_node ?? e.toNode ?? ''),
      }))
    : [];
  const progressObj = (res.data.progress ?? res.data.nodeProgress ?? {}) as Record<
    string,
    NodeProgressRecord
  >;
  return {
    roadmap: {
      id: normalizedMeta.id,
      title: normalizedMeta.title,
      description: normalizedMeta.description,
      level: normalizedMeta.level,
      sort_order: normalizedMeta.sort_order,
    },
    nodes: rawNodes,
    edges: rawEdges,
    progress: progressObj,
    completed_count: Number(
      res.data.completed_count ?? summaryRaw.completedCount ?? summaryRaw.completed_count ?? 0
    ),
    started_count: Number(
      res.data.started_count ?? summaryRaw.startedCount ?? summaryRaw.started_count ?? 0
    ),
    completion_pct: Number(
      res.data.completion_pct ?? summaryRaw.completionPct ?? summaryRaw.completion_pct ?? 0
    ),
  };
}

export async function apiFetchNodeProgress(): Promise<NodeProgressSummary | null> {
  if (!hasApiSession()) return null;
  const res = await apiFetch<Record<string, unknown>>('/api/progress/nodes');
  if (!res.ok || !res.data) return null;
  const streakObj = (res.data.streak ?? {}) as Record<string, unknown>;
  return {
    items: Array.isArray(res.data.items)
      ? (res.data.items as NodeProgressRecord[])
      : [],
    completed_count: Number(res.data.completed_count ?? res.data.completedCount ?? 0),
    started_count: Number(res.data.started_count ?? res.data.startedCount ?? 0),
    streak_days: Number(
      res.data.streak_days ?? streakObj.currentDays ?? streakObj.current_days ?? 0
    ),
    badges: Array.isArray(res.data.badges)
      ? (res.data.badges as NodeProgressSummary['badges'])
      : [],
  };
}

export async function apiUpdateNodeProgress(
  nodeId: string,
  state: 'started' | 'completed'
): Promise<{
  ok: boolean;
  progress?: NodeProgressRecord;
  newly_unlocked_node_ids?: string[];
  error?: string;
}> {
  if (!hasApiSession()) {
    return { ok: false, error: 'Not authenticated' };
  }
  const res = await apiFetch<Record<string, unknown>>(
    `/api/progress/nodes/${encodeURIComponent(nodeId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ state }),
    }
  );
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  const unlocked = res.data?.newly_unlocked_node_ids ?? res.data?.newlyUnlocked;
  return {
    ok: true,
    progress: res.data?.progress as NodeProgressRecord | undefined,
    newly_unlocked_node_ids: Array.isArray(unlocked) ? (unlocked as string[]) : [],
  };
}

export async function apiFetchNextRoadmapNode(
  roadmapId: string
): Promise<NextRoadmapNodeResponse | null> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/roadmaps/${encodeURIComponent(roadmapId)}/next`
  );
  if (!res.ok || !res.data) return null;
  return {
    roadmap_id: String(res.data.roadmap_id ?? res.data.roadmapId ?? roadmapId),
    node: (res.data.node as NextRoadmapNodeResponse['node']) ?? null,
    all_completed: Boolean(res.data.all_completed ?? res.data.allCompleted),
  };
}

export async function apiSubmitPlacementQuiz(
  submission: PlacementSubmission
): Promise<PlacementResult | null> {
  const res = await apiFetch<Record<string, unknown>>('/api/roadmaps/placement', {
    method: 'POST',
    body: JSON.stringify(submission),
  });
  if (!res.ok || !res.data) return null;
  const quizScore = Number(res.data.quiz_score ?? res.data.score ?? 0);
  const quizTotal = Number(res.data.quiz_total ?? res.data.total ?? 5);
  const misconceptionScore = Number(
    res.data.misconception_score ?? res.data.misconceptionScore ?? 0
  );
  const wrongMythIds = res.data.wrong_myth_ids ?? res.data.wrongMythIds;
  const recLevel = (res.data.recommended_level ?? res.data.recommendedLevel ?? 'beginner') as PlacementResult['recommended_level'];
  const recRoadmap = String(
    res.data.recommended_roadmap_id ?? res.data.recommendedRoadmapId ?? 'evolution-from-zero'
  );
  return {
    misconception_score: misconceptionScore,
    misconception_total: Number(res.data.misconception_total ?? 6),
    wrong_myth_ids: Array.isArray(wrongMythIds) ? (wrongMythIds as string[]) : [],
    quiz_score: quizScore,
    quiz_total: quizTotal,
    total_score: Number(res.data.total_score ?? quizScore + misconceptionScore),
    total_questions: Number(res.data.total_questions ?? quizTotal + 6),
    recommended_level: recLevel,
    recommended_roadmap_id: recRoadmap,
    persisted: Boolean(res.data.persisted),
  };
}

// ============================================================================
// PHASE 3: POSTS, REACTIONS, COMMENTS, FOLLOWS, REPORTS & NOTIFICATIONS
// ============================================================================

function normalizeSocialPost(raw: Record<string, unknown>): SocialPost {
  const authorRaw = (raw.author ?? {}) as Record<string, unknown>;
  const countsRaw = (raw.counts ?? raw.reactionCounts ?? {}) as Record<string, unknown>;
  const tagsRaw = raw.topicTags ?? raw.topic_tags ?? [];
  const topicTags = Array.isArray(tagsRaw) ? tagsRaw.map((t) => String(t)) : [];
  const myReactionsRaw = raw.myReactions ?? raw.my_reactions ?? [];
  const myReactions = Array.isArray(myReactionsRaw)
    ? (myReactionsRaw.filter((r) => r === 'like' || r === 'star' || r === 'brain') as SocialReactionKind[])
    : [];

  const relRaw = (raw.relatedLesson ?? raw.related_lesson) as Record<string, unknown> | null | undefined;
  const relatedLesson = relRaw && typeof relRaw === 'object'
    ? {
        tag: String(relRaw.tag ?? ''),
        labelEn: String(relRaw.labelEn ?? relRaw.label_en ?? relRaw.title ?? 'Related lesson'),
        labelBn: String(relRaw.labelBn ?? relRaw.label_bn ?? relRaw.titleBn ?? 'সম্পর্কিত পাঠ'),
        kind: (relRaw.kind === 'myth' || relRaw.kind === 'evidence' ? relRaw.kind : 'chapter') as 'chapter' | 'myth' | 'evidence',
        ref: String(relRaw.ref ?? relRaw.contentRef ?? relRaw.chapterId ?? 'evo-ch1'),
      }
    : resolveLearningHook(topicTags);

  return {
    id: String(raw.id ?? ''),
    kind: (raw.kind ?? 'thought') as SocialPostKind,
    body: String(raw.body ?? ''),
    mediaUrl: (raw.mediaUrl ?? raw.media_url ?? null) as string | null,
    mediaKey: (raw.mediaKey ?? raw.media_key ?? null) as string | null,
    youtubeId: (raw.youtubeId ?? raw.youtube_id ?? null) as string | null,
    paperId: (raw.paperId ?? raw.paper_id ?? null) as string | null,
    topicTags,
    factCheckNote: (raw.factCheckNote ?? raw.fact_check_note ?? null) as string | null,
    factCheckMythId: (raw.factCheckMythId ?? raw.fact_check_myth_id ?? null) as string | null,
    status: (raw.status === 'hidden' || raw.status === 'removed' ? raw.status : 'visible'),
    createdAt: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
    author: {
      id: String(authorRaw.id ?? raw.authorId ?? raw.author_id ?? ''),
      handle: String(authorRaw.handle ?? raw.authorHandle ?? '').replace(/^@+/, ''),
      displayName: String(authorRaw.displayName ?? authorRaw.display_name ?? raw.authorName ?? 'Member'),
      avatarUrl: (authorRaw.avatarUrl ?? authorRaw.avatar_url ?? null) as string | null,
      avatarColor: String(authorRaw.avatarColor ?? authorRaw.avatar_color ?? '#0f766e'),
      isVerifiedResearcher: Boolean(authorRaw.isVerifiedResearcher ?? authorRaw.is_verified_researcher),
      isFollowing: Boolean(authorRaw.isFollowing ?? authorRaw.is_following),
    },
    counts: {
      like: Number(countsRaw.like ?? raw.likeCount ?? raw.like_count ?? 0),
      star: Number(countsRaw.star ?? raw.starCount ?? raw.star_count ?? 0),
      brain: Number(countsRaw.brain ?? raw.brainCount ?? raw.brain_count ?? 0),
      comments: Number(countsRaw.comments ?? raw.commentCount ?? raw.comment_count ?? 0),
    },
    myReactions,
    relatedLesson,
  };
}

function normalizeSocialComment(raw: Record<string, unknown>, postIdFallback: string): SocialComment {
  const authorRaw = (raw.author ?? {}) as Record<string, unknown>;
  const repliesRaw = Array.isArray(raw.replies) ? raw.replies : undefined;
  const postId = String(raw.postId ?? raw.post_id ?? postIdFallback);
  return {
    id: String(raw.id ?? ''),
    postId,
    parentId: (raw.parentId ?? raw.parent_id ?? null) as string | null,
    body: String(raw.body ?? ''),
    depth: Number(raw.depth ?? 0),
    isAuthorResponse: Boolean(raw.isAuthorResponse ?? raw.is_author_response),
    createdAt: String(raw.createdAt ?? raw.created_at ?? ''),
    author: {
      id: String(authorRaw.id ?? raw.authorId ?? raw.author_id ?? ''),
      handle: String(authorRaw.handle ?? raw.authorHandle ?? '').replace(/^@+/, ''),
      displayName: String(authorRaw.displayName ?? authorRaw.display_name ?? raw.authorName ?? 'Member'),
      avatarUrl: (authorRaw.avatarUrl ?? authorRaw.avatar_url ?? null) as string | null,
      avatarColor: String(authorRaw.avatarColor ?? authorRaw.avatar_color ?? '#0f766e'),
    },
    replies: repliesRaw
      ? repliesRaw.map((r) => normalizeSocialComment(r as Record<string, unknown>, postId))
      : undefined,
  };
}

export async function apiFetchPostsFeed(params: {
  tab?: SocialFeedTab;
  topic?: string;
  cursor?: string | null;
  limit?: number;
} = {}): Promise<FeedResponse | null> {
  const query = new URLSearchParams();
  if (params.tab) query.set('tab', params.tab);
  if (params.topic) query.set('topic', params.topic);
  if (params.cursor) query.set('cursor', params.cursor);
  if (params.limit) query.set('limit', String(params.limit));
  const res = await apiFetch<Record<string, unknown>>(`/api/posts?${query.toString()}`);
  if (!res.ok || !res.data) return null;
  const itemsRaw = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.posts)
      ? res.data.posts
      : [];
  const nextCursor = (res.data.nextCursor ?? res.data.next_cursor ?? null) as string | null;
  return {
    items: itemsRaw.map((item) => normalizeSocialPost(item as Record<string, unknown>)),
    nextCursor,
    hasMore: Boolean(res.data.hasMore ?? res.data.has_more ?? nextCursor),
  };
}

export async function apiCreatePost(payload: {
  kind: SocialPostKind;
  body: string;
  mediaKey?: string | null;
  youtubeUrl?: string | null;
  topicTags?: string[];
  paperId?: string | null;
}): Promise<{ ok: boolean; post?: SocialPost; error?: string; status?: number }> {
  const res = await apiFetch<Record<string, unknown>>('/api/posts', {
    method: 'POST',
    body: JSON.stringify({
      kind: payload.kind,
      body: payload.body.slice(0, 1000),
      mediaKey: payload.mediaKey ?? undefined,
      youtubeUrl: payload.youtubeUrl ?? undefined,
      topicTags: payload.topicTags ?? [],
      paperId: payload.paperId ?? undefined,
    }),
  });
  if (!res.ok || !res.data) {
    return { ok: false, status: res.status, error: res.error ?? 'Could not create post.' };
  }
  const postRaw = (res.data.post ?? res.data) as Record<string, unknown>;
  return { ok: true, post: normalizeSocialPost(postRaw) };
}

function socialToCommons(post: SocialPost): CommonsPost {
  return {
    id: post.id,
    kind: post.youtubeId ? 'reel' : post.kind === 'meme' ? 'meme' : 'thought',
    authorId: post.author.id,
    authorName: post.author.displayName,
    authorHandle: `@${post.author.handle}`,
    avatarColor: post.author.avatarColor,
    createdAt: post.createdAt.slice(0, 10),
    tag: post.topicTags[0] ? `#${post.topicTags[0]}` : '',
    image: post.mediaUrl ?? undefined,
    isFullMemeImage: true,
    videoEmbedUrl: post.youtubeId
      ? `https://www.youtube-nocookie.com/embed/${post.youtubeId}`
      : undefined,
    caption: post.body,
    scienceBreakdown: post.factCheckNote ?? undefined,
    likeSeed: 0,
    brainSeed: 0,
    isUserCreated: true,
  };
}

/** Commons shows memes, thoughts and YouTube reels; uploaded videos and paper shares live in the feed. */
export async function apiFetchCommons(): Promise<CommonsPost[]> {
  const feed = await apiFetchPostsFeed({ limit: 50 });
  return (feed?.items ?? [])
    .filter((p) => p.youtubeId || p.kind === 'meme' || p.kind === 'thought')
    .map(socialToCommons);
}

export async function apiCreateCommons(
  post: CommonsPost,
  image?: File
): Promise<{ post?: CommonsPost; error?: string }> {
  let mediaKey: string | undefined;
  if (image) {
    const upload = await apiUploadPostImage(image);
    if (!upload.ok) return { error: upload.error };
    mediaKey = upload.mediaKey;
  }
  const slides = (post.reelSlides ?? []).slice(1).map((s) => `${s.headline}\n${s.subtext}`.trim());
  const res = await apiCreatePost({
    kind: post.videoEmbedUrl ? 'video_link' : mediaKey ? 'meme' : 'thought',
    body: [post.caption, ...slides, post.scienceBreakdown].filter(Boolean).join('\n\n'),
    mediaKey,
    youtubeUrl: post.videoEmbedUrl,
    topicTags: [post.tag],
  });
  return res.post ? { post: socialToCommons(res.post) } : { error: res.error };
}

export async function apiDeletePost(postId: string): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
  return { ok: res.ok, error: res.error };
}

export async function apiUploadPostImage(
  file: File
): Promise<{ ok: boolean; mediaKey?: string; url?: string; error?: string }> {
  if (typeof window === 'undefined') return { ok: false, error: 'SSR context' };
  const form = new FormData();
  form.append('file', file);
  const res = await apiFetch<Record<string, unknown>>('/api/posts/upload-image', {
    method: 'POST',
    body: form,
  });
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Image upload failed.' };
  }
  return {
    ok: true,
    mediaKey: String(res.data.mediaKey ?? res.data.media_key ?? ''),
    url: String(res.data.url ?? res.data.publicUrl ?? res.data.public_url ?? ''),
  };
}

export async function apiUploadPostReel(
  file: File
): Promise<{ ok: boolean; mediaKey?: string; url?: string; error?: string }> {
  if (typeof window === 'undefined') return { ok: false, error: 'SSR context' };
  const form = new FormData();
  form.append('file', file);
  const res = await apiFetch<Record<string, unknown>>('/api/posts/upload-reel', {
    method: 'POST',
    body: form,
  });
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Reel upload failed.' };
  }
  return {
    ok: true,
    mediaKey: String(res.data.mediaKey ?? res.data.media_key ?? ''),
    url: String(res.data.url ?? res.data.publicUrl ?? res.data.public_url ?? ''),
  };
}

export async function apiTogglePostReaction(
  postId: string,
  kind: SocialReactionKind
): Promise<{ ok: boolean; active?: boolean; counts?: SocialPost['counts']; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/posts/${encodeURIComponent(postId)}/reactions`,
    {
      method: 'POST',
      body: JSON.stringify({ kind }),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error };
  }
  const countsRaw = res.data.counts as Record<string, unknown> | undefined;
  return {
    ok: true,
    active: Boolean(res.data.active),
    counts: countsRaw
      ? {
          like: Number(countsRaw.like ?? 0),
          star: Number(countsRaw.star ?? 0),
          brain: Number(countsRaw.brain ?? 0),
          comments: Number(countsRaw.comments ?? 0),
        }
      : undefined,
  };
}

export async function apiFetchPostComments(postId: string): Promise<SocialComment[]> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/posts/${encodeURIComponent(postId)}/comments`
  );
  if (!res.ok || !res.data) return [];
  const rawList = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.comments)
      ? res.data.comments
      : [];
  return rawList.map((c) => normalizeSocialComment(c as Record<string, unknown>, postId));
}

export async function apiAddPostComment(
  postId: string,
  body: string,
  parentId?: string | null
): Promise<{ ok: boolean; comment?: SocialComment; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/posts/${encodeURIComponent(postId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify({
        body: body.trim().slice(0, 2000),
        parentId: parentId ?? undefined,
      }),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not add comment.' };
  }
  const raw = (res.data.comment ?? res.data) as Record<string, unknown>;
  return { ok: true, comment: normalizeSocialComment(raw, postId) };
}

export async function apiDeleteComment(commentId: string): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch(`/api/comments/${encodeURIComponent(commentId)}`, {
    method: 'DELETE',
  });
  return { ok: res.ok, error: res.error };
}

export async function apiToggleFollowHandle(
  handle: string
): Promise<{
  ok: boolean;
  following?: boolean;
  followersCount?: number;
  followingCount?: number;
  error?: string;
}> {
  const clean = handle.trim().replace(/^@+/, '');
  const res = await apiFetch<Record<string, unknown>>(
    `/api/profiles/${encodeURIComponent(clean)}/follow`,
    { method: 'POST' }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error };
  }
  return {
    ok: true,
    following: Boolean(res.data.following ?? res.data.isFollowing),
    followersCount:
      typeof (res.data.followersCount ?? res.data.followers_count) === 'number'
        ? Number(res.data.followersCount ?? res.data.followers_count)
        : undefined,
    followingCount:
      typeof (res.data.followingCount ?? res.data.following_count) === 'number'
        ? Number(res.data.followingCount ?? res.data.following_count)
        : undefined,
  };
}

export async function apiCreateReport(payload: {
  postId?: string;
  commentId?: string;
  blogPostId?: string;
  reason: string;
}): Promise<{ ok: boolean; autoHidden?: boolean; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, autoHidden: Boolean(res.data?.autoHidden ?? res.data?.auto_hidden) };
}

export async function apiFetchNotifications(): Promise<{
  items: NotificationItem[];
  unreadCount: number;
}> {
  const res = await apiFetch<Record<string, unknown>>('/api/notifications');
  if (!res.ok || !res.data) return { items: [], unreadCount: 0 };
  const list = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.notifications)
      ? res.data.notifications
      : [];
  const items = list.map((raw) => {
    const r = raw as Record<string, unknown>;
    return {
      id: (r.id ?? '') as number | string,
      type: String(r.type ?? 'info'),
      payload: (r.payload && typeof r.payload === 'object' ? r.payload : {}) as Record<string, unknown>,
      readAt: (r.readAt ?? r.read_at ?? null) as string | null,
      createdAt: String(r.createdAt ?? r.created_at ?? ''),
    };
  });
  const unreadCount = Number(
    res.data.unreadCount ??
      res.data.unread_count ??
      items.filter((i) => !i.readAt).length
  );
  return { items, unreadCount };
}

export async function apiMarkNotificationsRead(ids?: Array<number | string>): Promise<boolean> {
  const res = await apiFetch('/api/notifications/read', {
    method: 'POST',
    body: JSON.stringify(ids && ids.length > 0 ? { ids } : { all: true }),
  });
  return res.ok;
}

export async function apiFetchAdminReports(status = 'open'): Promise<AdminReportItem[]> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/admin/reports?status=${encodeURIComponent(status)}`
  );
  if (!res.ok || !res.data) return [];
  const list = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.reports)
      ? res.data.reports
      : [];
  return list.map((raw) => {
    const r = raw as Record<string, unknown>;
    return {
      id: String(r.id ?? ''),
      reporterId: String(r.reporterId ?? r.reporter_id ?? ''),
      reporterHandle: (r.reporterHandle ?? r.reporter_handle) as string | undefined,
      postId: (r.postId ?? r.post_id ?? null) as string | null,
      commentId: (r.commentId ?? r.comment_id ?? null) as string | null,
      blogPostId: (r.blogPostId ?? r.blog_post_id ?? null) as string | null,
      reason: String(r.reason ?? ''),
      status: (r.status === 'actioned' || r.status === 'dismissed' ? r.status : 'open'),
      createdAt: String(r.createdAt ?? r.created_at ?? ''),
      postPreview: (r.postPreview ?? r.post_preview) as string | undefined,
      postStatus: (r.postStatus ?? r.post_status) as AdminReportItem['postStatus'],
      factCheckNote: (r.factCheckNote ?? r.fact_check_note ?? null) as string | null,
    };
  });
}

export async function apiResolveAdminReport(
  reportId: string,
  status: 'actioned' | 'dismissed',
  note?: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, note }),
  });
  return { ok: res.ok, error: res.error };
}

export async function apiModeratePost(
  postId: string,
  payload: {
    status: 'visible' | 'hidden' | 'removed';
    factCheckNote?: string;
    factCheckMythId?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch(`/api/admin/posts/${encodeURIComponent(postId)}/moderate`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return { ok: res.ok, error: res.error };
}

// ============================================================================
// PHASE 4: BLOG AUTHORING, APPROVAL STATE MACHINE & ADMIN QUEUE
// ============================================================================

function normalizeBlogItemV2(raw: Record<string, unknown>): BlogItemV2 {
  const authorRaw = (raw.author ?? {}) as Record<string, unknown>;
  const refsRaw = raw.referencesList ?? raw.references_list ?? raw.references ?? [];
  const referencesList = Array.isArray(refsRaw)
    ? refsRaw.map((item) => {
        if (typeof item === 'string') return { text: item };
        const obj = item as Record<string, unknown>;
        return { text: String(obj.text ?? ''), url: obj.url ? String(obj.url) : undefined };
      })
    : [];
  const tagsEnRaw = raw.tagsEn ?? raw.tags_en ?? raw.tags ?? [];
  const tagsBnRaw = raw.tagsBn ?? raw.tags_bn ?? [];
  const flaggedRaw = raw.flaggedKeywords ?? raw.flagged_keywords ?? [];
  return {
    id: String(raw.id ?? raw.slug ?? ''),
    slug: String(raw.slug ?? raw.id ?? ''),
    authorId: String(raw.authorId ?? raw.author_id ?? authorRaw.id ?? ''),
    authorName: String(
      raw.authorName ?? raw.author_name ?? authorRaw.displayName ?? authorRaw.display_name ?? 'Contributor'
    ),
    authorHandle: String(
      raw.authorHandle ?? raw.author_handle ?? authorRaw.handle ?? ''
    ).replace(/^@+/, ''),
    authorProfessionKind: (raw.authorProfessionKind ??
      raw.professionKind ??
      authorRaw.professionKind ??
      authorRaw.profession_kind ??
      null) as string | null,
    authorProfessionTitle: (raw.authorProfessionTitle ??
      raw.professionTitle ??
      authorRaw.professionTitle ??
      authorRaw.profession_title ??
      null) as string | null,
    authorInstitution: (raw.authorInstitution ??
      raw.institution ??
      authorRaw.institution ??
      null) as string | null,
    category: String(raw.category ?? 'evolution'),
    series: (raw.series ?? null) as string | null,
    status: (raw.status ?? 'draft') as BlogStatusV2,
    reviewNote: (raw.reviewNote ?? raw.review_note ?? null) as string | null,
    reviewedAt: (raw.reviewedAt ?? raw.reviewed_at ?? null) as string | null,
    readMinutes: Number(raw.readMinutes ?? raw.read_minutes ?? 4),
    titleEn: String(raw.titleEn ?? raw.title_en ?? raw.title ?? ''),
    titleBn: String(raw.titleBn ?? raw.title_bn ?? ''),
    excerptEn: String(raw.excerptEn ?? raw.excerpt_en ?? raw.excerpt ?? ''),
    excerptBn: String(raw.excerptBn ?? raw.excerpt_bn ?? ''),
    htmlEn: (raw.htmlEn ?? raw.html_en ?? null) as string | null,
    htmlBn: (raw.htmlBn ?? raw.html_bn ?? null) as string | null,
    referencesList,
    relatedChapterId: (raw.relatedChapterId ?? raw.related_chapter_id ?? null) as string | null,
    tagsEn: Array.isArray(tagsEnRaw) ? tagsEnRaw.map(String) : [],
    tagsBn: Array.isArray(tagsBnRaw) ? tagsBnRaw.map(String) : [],
    wordCount: Number(raw.wordCount ?? raw.word_count ?? 0),
    hasReferences: Boolean(raw.hasReferences ?? raw.has_references ?? referencesList.length > 0),
    isBilingual: Boolean(raw.isBilingual ?? raw.is_bilingual),
    flaggedKeywords: Array.isArray(flaggedRaw) ? flaggedRaw.map(String) : [],
    submittedAt: (raw.submittedAt ?? raw.submitted_at ?? null) as string | null,
    publishedAt: (raw.publishedAt ?? raw.published_at ?? null) as string | null,
    createdAt: String(raw.createdAt ?? raw.created_at ?? ''),
    updatedAt: (raw.updatedAt ?? raw.updated_at ?? undefined) as string | undefined,
  };
}

export async function apiFetchBlogsV2(params: {
  category?: string;
  series?: string;
  tag?: string;
  q?: string;
} = {}): Promise<BlogItemV2[]> {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.series) qs.set('series', params.series);
  if (params.tag) qs.set('tag', params.tag);
  if (params.q) qs.set('q', params.q);
  qs.set('page_size', '50');
  const res = await apiFetch<Record<string, unknown>>(
    `/api/blogs${qs.toString() ? `?${qs.toString()}` : ''}`
  );
  if (!res.ok || !res.data) return [];
  const list = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.posts)
      ? res.data.posts
      : [];
  return list.map((item) => normalizeBlogItemV2(item as Record<string, unknown>));
}

export async function apiFetchMyBlogs(): Promise<BlogItemV2[]> {
  if (!hasApiSession()) return [];
  const res = await apiFetch<Record<string, unknown>>('/api/blogs/mine');
  if (!res.ok || !res.data) return [];
  const list = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.posts)
      ? res.data.posts
      : [];
  return list.map((item) => normalizeBlogItemV2(item as Record<string, unknown>));
}

export async function apiCreateBlogDraft(
  payload: BlogDraftPayload
): Promise<{ ok: boolean; blog?: BlogItemV2; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>('/api/blogs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not save draft.' };
  }
  const raw = (res.data.blog ?? res.data.post ?? res.data) as Record<string, unknown>;
  return { ok: true, blog: normalizeBlogItemV2(raw) };
}

export async function apiUpdateBlogDraft(
  blogId: string,
  payload: BlogDraftPayload
): Promise<{ ok: boolean; blog?: BlogItemV2; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/blogs/${encodeURIComponent(blogId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not update draft.' };
  }
  const raw = (res.data.blog ?? res.data.post ?? res.data) as Record<string, unknown>;
  return { ok: true, blog: normalizeBlogItemV2(raw) };
}

export async function apiSubmitBlogForReview(
  blogId: string
): Promise<{ ok: boolean; blog?: BlogItemV2; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/blogs/${encodeURIComponent(blogId)}/submit`,
    { method: 'POST' }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not submit blog for review.' };
  }
  const raw = (res.data.blog ?? res.data.post ?? res.data) as Record<string, unknown>;
  return { ok: true, blog: normalizeBlogItemV2(raw) };
}

export async function apiFetchAdminBlogsQueue(
  status: BlogStatusV2 | 'all' = 'pending'
): Promise<BlogItemV2[]> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/admin/blogs?status=${encodeURIComponent(status)}`
  );
  if (!res.ok || !res.data) return [];
  const list = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.blogs)
      ? res.data.blogs
      : Array.isArray(res.data.posts)
        ? res.data.posts
        : [];
  return list.map((item) => normalizeBlogItemV2(item as Record<string, unknown>));
}

export async function apiDecideAdminBlog(
  blogId: string,
  action: 'approve' | 'request_revision' | 'reject',
  note?: string
): Promise<{ ok: boolean; blog?: BlogItemV2; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/admin/blogs/${encodeURIComponent(blogId)}/decision`,
    {
      method: 'POST',
      body: JSON.stringify({ action, note }),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not record decision.' };
  }
  const raw = (res.data.blog ?? res.data.post ?? res.data) as Record<string, unknown>;
  return { ok: true, blog: normalizeBlogItemV2(raw) };
}

export async function apiToggleBlogReaction(
  blogId: string,
  kind: SocialReactionKind
): Promise<{ ok: boolean; active?: boolean; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/blogs/${encodeURIComponent(blogId)}/reactions`,
    {
      method: 'POST',
      body: JSON.stringify({ kind }),
    }
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, active: Boolean(res.data?.active) };
}

export async function apiFetchBlogComments(blogId: string): Promise<SocialComment[]> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/blogs/${encodeURIComponent(blogId)}/comments`
  );
  if (!res.ok || !res.data) return [];
  const rawList = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.comments)
      ? res.data.comments
      : [];
  return rawList.map((c) => normalizeSocialComment(c as Record<string, unknown>, blogId));
}

export async function apiAddBlogComment(
  blogId: string,
  body: string,
  parentId?: string | null
): Promise<{ ok: boolean; comment?: SocialComment; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/blogs/${encodeURIComponent(blogId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify({
        body: body.trim().slice(0, 2000),
        parentId: parentId ?? undefined,
      }),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not add comment.' };
  }
  const raw = (res.data.comment ?? res.data) as Record<string, unknown>;
  return { ok: true, comment: normalizeSocialComment(raw, blogId) };
}

// ============================================================================
// PHASE 5: RESEARCH PAPERS, SAVED LIST, AUTHORSHIP & SUMMARIES
// ============================================================================

function normalizePaperItem(raw: Record<string, unknown>): PaperItem {
  const authorsRaw = Array.isArray(raw.authors) ? raw.authors : [];
  const countsRaw = (raw.counts ?? raw.reactionCounts ?? {}) as Record<string, unknown>;
  const myReactionsRaw = raw.myReactions ?? raw.my_reactions ?? [];
  return {
    id: String(raw.id ?? ''),
    doi: (raw.doi ?? null) as string | null,
    pmid: (raw.pmid ?? null) as string | null,
    preprintId: (raw.preprintId ?? raw.preprint_id ?? null) as string | null,
    title: String(raw.title ?? ''),
    authors: authorsRaw.map((a) => {
      if (typeof a === 'string') return { name: a };
      const obj = a as Record<string, unknown>;
      return {
        name: String(obj.name ?? obj.fullName ?? 'Unknown'),
        orcid: (obj.orcid ?? null) as string | null,
        affiliation: (obj.affiliation ?? null) as string | null,
      };
    }),
    journal: (raw.journal ?? null) as string | null,
    publishedAt: (raw.publishedAt ?? raw.published_at ?? null) as string | null,
    isPreprint: Boolean(raw.isPreprint ?? raw.is_preprint),
    abstract: (raw.abstract ?? null) as string | null,
    abstractLicense: (raw.abstractLicense ?? raw.abstract_license ?? null) as string | null,
    url: String(raw.url ?? (raw.doi ? `https://doi.org/${String(raw.doi)}` : '#')),
    topics: Array.isArray(raw.topics) ? raw.topics.map(String) : [],
    prerequisiteNodeIds: Array.isArray(raw.prerequisiteNodeIds ?? raw.prerequisite_node_ids)
      ? ((raw.prerequisiteNodeIds ?? raw.prerequisite_node_ids) as unknown[]).map(String)
      : [],
    citationCount:
      raw.citationCount !== undefined && raw.citationCount !== null
        ? Number(raw.citationCount)
        : raw.citation_count !== undefined && raw.citation_count !== null
          ? Number(raw.citation_count)
          : null,
    source: String(raw.source ?? 'openalex'),
    isNature: Boolean(
      raw.isNature ??
        raw.is_nature ??
        (String(raw.source ?? '').toLowerCase() === 'nature' ||
          String(raw.journal ?? '').toLowerCase().includes('nature') ||
          String(raw.doi ?? '').toLowerCase().startsWith('10.1038/'))
    ),
    fetchedAt: (raw.fetchedAt ?? raw.fetched_at ?? null) as string | null,
    isSaved: Boolean(raw.isSaved ?? raw.is_saved),
    myReactions: Array.isArray(myReactionsRaw)
      ? (myReactionsRaw.filter((r) => r === 'like' || r === 'star' || r === 'brain') as SocialReactionKind[])
      : [],
    counts: {
      like: Number(countsRaw.like ?? raw.likeCount ?? 0),
      star: Number(countsRaw.star ?? raw.starCount ?? 0),
      brain: Number(countsRaw.brain ?? raw.brainCount ?? 0),
      comments: Number(countsRaw.comments ?? raw.commentCount ?? raw.commentsCount ?? 0),
      summaries: Number(countsRaw.summaries ?? raw.summaryCount ?? 0),
    },
  };
}

function normalizePaperDetail(raw: Record<string, unknown>): PaperDetail {
  const base = normalizePaperItem(raw);
  const prereqsRaw = Array.isArray(raw.prerequisiteNodes ?? raw.prerequisite_nodes)
    ? ((raw.prerequisiteNodes ?? raw.prerequisite_nodes) as Array<Record<string, unknown>>)
    : [];
  const prerequisiteNodes: PaperPrerequisiteNode[] = prereqsRaw.map((n) => {
    const titleObj = n.title && typeof n.title === 'object' ? (n.title as Record<string, unknown>) : null;
    return {
      id: String(n.id ?? ''),
      roadmapId: String(n.roadmapId ?? n.roadmap_id ?? 'evolution-from-zero'),
      titleEn: String(n.titleEn ?? n.title_en ?? titleObj?.en ?? n.id ?? ''),
      titleBn: String(n.titleBn ?? n.title_bn ?? titleObj?.bn ?? n.titleEn ?? n.id ?? ''),
      kind: (n.kind as string | undefined) ?? undefined,
    };
  });
  const summariesRaw = Array.isArray(raw.summaries)
    ? (raw.summaries as Array<Record<string, unknown>>)
    : [];
  const summaries: PaperSummaryItem[] = summariesRaw.map((s) => {
    const author = (s.author ?? {}) as Record<string, unknown>;
    return {
      id: String(s.id ?? ''),
      paperId: String(s.paperId ?? s.paper_id ?? base.id),
      authorId: String(s.authorId ?? s.author_id ?? author.id ?? ''),
      authorName: String(s.authorName ?? s.author_name ?? author.displayName ?? author.display_name ?? 'Contributor'),
      authorHandle: String(s.authorHandle ?? s.author_handle ?? author.handle ?? '').replace(/^@+/, ''),
      isVerifiedResearcher: Boolean(s.isVerifiedResearcher ?? author.isVerifiedResearcher ?? author.is_verified_researcher),
      lang: s.lang === 'bn' ? 'bn' : 'en',
      body: String(s.body ?? ''),
      status: (s.status === 'approved' || s.status === 'rejected' ? s.status : 'pending'),
      createdAt: String(s.createdAt ?? s.created_at ?? ''),
    };
  });
  const authorshipsRaw = Array.isArray(raw.authorships)
    ? (raw.authorships as Array<Record<string, unknown>>)
    : [];
  return {
    ...base,
    prerequisiteNodes,
    summaries,
    authorships: authorshipsRaw.map((a) => ({
      profileId: String(a.profileId ?? a.profile_id ?? ''),
      handle: String(a.handle ?? '').replace(/^@+/, ''),
      displayName: String(a.displayName ?? a.display_name ?? 'Researcher'),
      verifiedVia: a.verifiedVia === 'admin' || a.verified_via === 'admin' ? 'admin' : 'orcid',
    })),
    commentsCount: Number(raw.commentCount ?? raw.commentsCount ?? raw.comment_count ?? base.counts?.comments ?? 0),
  };
}

export async function apiFetchPapers(params: {
  topic?: string;
  source?: string;
  since?: string;
  preprint?: 'all' | 'true' | 'false';
  following?: boolean;
  forMe?: boolean;
  q?: string;
  cursor?: string | null;
  limit?: number;
} = {}): Promise<PapersFeedResponse | null> {
  const qs = new URLSearchParams();
  if (params.topic) qs.set('topic', params.topic);
  if (params.source) qs.set('source', params.source);
  if (params.since) qs.set('since', params.since);
  if (params.preprint === 'true' || params.preprint === 'false') {
    qs.set('preprint', params.preprint);
  }
  if (params.following) qs.set('following', 'true');
  if (params.forMe) qs.set('for_me', 'true');
  if (params.q) qs.set('q', params.q);
  if (params.cursor) qs.set('cursor', params.cursor);
  if (params.limit) qs.set('limit', String(params.limit));
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers${qs.toString() ? `?${qs.toString()}` : ''}`
  );
  if (!res.ok || !res.data) return null;
  const list = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.papers)
      ? res.data.papers
      : [];
  const nextCursor = (res.data.nextCursor ?? res.data.next_cursor ?? null) as string | null;
  return {
    items: list.map((p) => normalizePaperItem(p as Record<string, unknown>)),
    nextCursor,
    hasMore: Boolean(res.data.hasMore ?? res.data.has_more ?? nextCursor),
    lastRefreshedAt: (res.data.lastRefreshedAt ?? res.data.last_refreshed_at ?? null) as string | null,
    autoRefreshSeconds:
      typeof res.data.autoRefreshSeconds === 'number'
        ? res.data.autoRefreshSeconds
        : undefined,
  };
}

export async function apiRefreshPapers(): Promise<{
  ok: boolean;
  created?: number;
  updated?: number;
  fetched?: number;
  sources?: string[];
  refreshedAt?: string;
  error?: string;
}> {
  const res = await apiFetch<Record<string, unknown>>('/api/papers/refresh', {
    method: 'POST',
  });
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not refresh papers right now.' };
  }
  return {
    ok: true,
    created: Number(res.data.created ?? 0),
    updated: Number(res.data.updated ?? 0),
    fetched: Number(res.data.fetched ?? 0),
    sources: Array.isArray(res.data.sources) ? res.data.sources.map(String) : [],
    refreshedAt: (res.data.refreshedAt ?? null) as string | undefined,
  };
}

export async function apiFetchPaperDetail(paperId: string): Promise<PaperDetail | null> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers/${encodeURIComponent(paperId)}`
  );
  if (!res.ok || !res.data) return null;
  const raw = (res.data.paper ?? res.data) as Record<string, unknown>;
  if (!raw.id) return null;
  return normalizePaperDetail({
    ...raw,
    prerequisiteNodes: res.data.prerequisiteNodes ?? raw.prerequisiteNodes,
    summaries: res.data.summaries ?? raw.summaries,
    authorships: res.data.authorships ?? raw.authorships,
    isSaved: res.data.isSaved ?? raw.isSaved,
    myReactions: res.data.myReactions ?? raw.myReactions,
    counts: res.data.counts ?? res.data.reactionCounts ?? raw.counts,
    commentCount: res.data.commentCount ?? raw.commentCount,
  });
}

export async function apiImportPaperByDoi(
  doi: string
): Promise<{ ok: boolean; paper?: PaperItem; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>('/api/papers/import', {
    method: 'POST',
    body: JSON.stringify({ doi: doi.trim() }),
  });
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not import paper by DOI.' };
  }
  const raw = (res.data.paper ?? res.data) as Record<string, unknown>;
  return { ok: true, paper: normalizePaperItem(raw) };
}

export async function apiToggleSavePaper(
  paperId: string
): Promise<{ ok: boolean; saved?: boolean; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers/${encodeURIComponent(paperId)}/save`,
    { method: 'POST' }
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, saved: Boolean(res.data?.saved ?? res.data?.isSaved) };
}

export async function apiFetchSavedPapers(): Promise<PaperItem[]> {
  if (!hasApiSession()) return [];
  const res = await apiFetch<Record<string, unknown>>('/api/saved');
  if (!res.ok || !res.data) return [];
  const list = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.papers)
      ? res.data.papers
      : [];
  return list.map((p) => normalizePaperItem({ ...(p as Record<string, unknown>), isSaved: true }));
}

export async function apiTogglePaperReaction(
  paperId: string,
  kind: SocialReactionKind
): Promise<{ ok: boolean; active?: boolean; counts?: PaperItem['counts']; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers/${encodeURIComponent(paperId)}/reactions`,
    {
      method: 'POST',
      body: JSON.stringify({ kind }),
    }
  );
  if (!res.ok) return { ok: false, error: res.error };
  const countsRaw = res.data?.counts as Record<string, unknown> | undefined;
  return {
    ok: true,
    active: Boolean(res.data?.active),
    counts: countsRaw
      ? {
          like: Number(countsRaw.like ?? 0),
          star: Number(countsRaw.star ?? 0),
          brain: Number(countsRaw.brain ?? 0),
          comments: Number(countsRaw.comments ?? 0),
          summaries: Number(countsRaw.summaries ?? 0),
        }
      : undefined,
  };
}

export async function apiFetchPaperComments(paperId: string): Promise<SocialComment[]> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers/${encodeURIComponent(paperId)}/comments`
  );
  if (!res.ok || !res.data) return [];
  const rawList = Array.isArray(res.data.items)
    ? res.data.items
    : Array.isArray(res.data.comments)
      ? res.data.comments
      : [];
  return rawList.map((c) => normalizeSocialComment(c as Record<string, unknown>, paperId));
}

export async function apiAddPaperComment(
  paperId: string,
  body: string,
  parentId?: string | null
): Promise<{ ok: boolean; comment?: SocialComment; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers/${encodeURIComponent(paperId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify({
        body: body.trim().slice(0, 2000),
        parentId: parentId ?? undefined,
      }),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not add comment.' };
  }
  const raw = (res.data.comment ?? res.data) as Record<string, unknown>;
  return { ok: true, comment: normalizeSocialComment(raw, paperId) };
}

export async function apiSharePaperToFeed(
  paperId: string,
  body?: string
): Promise<{ ok: boolean; postId?: string; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers/${encodeURIComponent(paperId)}/share`,
    {
      method: 'POST',
      body: JSON.stringify({ body: body?.trim() || '' }),
    }
  );
  if (!res.ok) return { ok: false, error: res.error ?? 'Could not share paper.' };
  const postRaw = res.data?.post as Record<string, unknown> | undefined;
  return { ok: true, postId: postRaw ? String(postRaw.id ?? '') : undefined };
}

export async function apiClaimPaperAuthorship(
  paperId: string
): Promise<{ ok: boolean; verified?: boolean; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers/${encodeURIComponent(paperId)}/claim`,
    { method: 'POST' }
  );
  if (!res.ok) return { ok: false, error: res.error ?? 'Could not verify authorship.' };
  return { ok: true, verified: true };
}

export async function apiSubmitPaperSummary(
  paperId: string,
  lang: 'en' | 'bn',
  body: string
): Promise<{ ok: boolean; summary?: PaperSummaryItem; error?: string }> {
  const res = await apiFetch<Record<string, unknown>>(
    `/api/papers/${encodeURIComponent(paperId)}/summaries`,
    {
      method: 'POST',
      body: JSON.stringify({ lang, body: body.trim() }),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error ?? 'Could not submit summary.' };
  }
  const s = (res.data.summary ?? res.data) as Record<string, unknown>;
  return {
    ok: true,
    summary: {
      id: String(s.id ?? ''),
      paperId: String(s.paperId ?? s.paper_id ?? paperId),
      authorId: String(s.authorId ?? s.author_id ?? ''),
      authorName: String(s.authorName ?? 'Contributor'),
      authorHandle: String(s.authorHandle ?? '').replace(/^@+/, ''),
      lang: s.lang === 'bn' ? 'bn' : 'en',
      body: String(s.body ?? body),
      status: (s.status === 'approved' || s.status === 'rejected' ? s.status : 'pending'),
      createdAt: String(s.createdAt ?? s.created_at ?? new Date().toISOString()),
    },
  };
}
