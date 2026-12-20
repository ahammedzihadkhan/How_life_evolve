import type { CommonsPost, CommonsPostKind } from '../content/loader';
import type { ActiveActor } from '../context/AuthContext';
import type { BlogPost, BlogSeries } from '../data/blogPosts';
import type { LearnerLevel, ProfessionKind, ProfileData, ProfilePatchPayload } from '../types/profile';
import type {
  BlogComment,
  DepthMode,
  Language,
  PostEngagement,
  QuizResult,
  ReadingStats,
  TrackId,
  UserAccount,
  UserProgress,
  UserRole,
} from '../types/textbook';
import { DEFAULT_PROGRESS } from '../utils/storage';
import { supabase } from './supabaseClient';
import type {
  BlogPostRow,
  ChapterProgressRow,
  CommentRow,
  CommonsPostRow,
  PostReactionRow,
  ProfileRow,
  QuizAttemptRow,
  ReactionKind,
  ReactionTargetType,
  UserPreferencesRow,
} from './types';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_REGEX.test(value));
}

function normalizeHandle(rawHandle: string | undefined, fallbackName: string): string {
  const cleaned = (rawHandle?.trim() || fallbackName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_'))
    .replace(/^@+/, '');
  return `@${cleaned || 'member'}`;
}

export function profileRowToActor(row: ProfileRow, email = ''): ActiveActor {
  return {
    id: row.id,
    name: row.display_name,
    handle: row.handle,
    bio: row.bio,
    avatarColor: row.avatar_color,
    email,
    role: row.role,
  };
}

export function profileRowToAccount(row: ProfileRow): UserAccount {
  return {
    id: row.id,
    name: row.display_name,
    handle: row.handle,
    bio: row.bio,
    avatarColor: row.avatar_color,
    email: '',
    password: '',
    role: row.role,
    createdAt: row.created_at.slice(0, 10),
  };
}

// ============================================================================
// AUTH & PROFILES
// ============================================================================

export async function dbGetSessionProfile(): Promise<ActiveActor | null> {
  if (!supabase) return null;
  try {
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr || !sessionData.session?.user) return null;
    const authUser = sessionData.session.user;
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();
    if (error || !profile) return null;
    return profileRowToActor(profile as ProfileRow, authUser.email ?? '');
  } catch {
    return null;
  }
}

export async function dbSignIn(
  email: string,
  password: string
): Promise<{ ok: boolean; actor?: ActiveActor; error?: string }> {
  if (!supabase) return { ok: false, error: 'Database client unavailable.' };
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) {
      return { ok: false, error: error?.message ?? 'Invalid email or password.' };
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();
    if (!profile) {
      return {
        ok: true,
        actor: {
          id: data.user.id,
          name: (data.user.user_metadata?.display_name as string) || data.user.email || 'Member',
          handle: (data.user.user_metadata?.handle as string) || '@member',
          bio: (data.user.user_metadata?.bio as string) || '',
          avatarColor: '#0f766e',
          email: data.user.email ?? email.trim().toLowerCase(),
          role: 'member',
        },
      };
    }
    return { ok: true, actor: profileRowToActor(profile as ProfileRow, data.user.email ?? '') };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to sign in.',
    };
  }
}

export async function dbSignUp(params: {
  name: string;
  email: string;
  password: string;
  role: 'member' | 'blogger';
  handle?: string;
  bio?: string;
}): Promise<{ ok: boolean; actor?: ActiveActor; needsConfirmation?: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Database client unavailable.' };
  try {
    const handle = normalizeHandle(params.handle, params.name);
    const avatarColor = '#059669';
    const { data, error } = await supabase.auth.signUp({
      email: params.email.trim().toLowerCase(),
      password: params.password,
      options: {
        data: {
          display_name: params.name.trim(),
          handle,
          bio: params.bio?.trim() ?? '',
          avatar_color: avatarColor,
          role: params.role,
        },
      },
    });
    if (error || !data.user) {
      return { ok: false, error: error?.message ?? 'Could not create account.' };
    }
    if (!data.session) {
      return {
        ok: true,
        needsConfirmation: true,
        error: 'Account created! Check your email to confirm sign in.',
      };
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();
    const actor = profile
      ? profileRowToActor(profile as ProfileRow, data.user.email ?? '')
      : {
          id: data.user.id,
          name: params.name.trim(),
          handle,
          bio: params.bio?.trim() ?? '',
          avatarColor,
          email: data.user.email ?? params.email.trim().toLowerCase(),
          role: params.role,
        };
    return { ok: true, actor };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not register account.',
    };
  }
}

export async function dbSignInWithGoogle(
  redirectTo?: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Google OAuth requires Supabase configuration.' };
  }
  try {
    const targetRedirect =
      redirectTo ??
      (typeof window !== 'undefined' ? `${window.location.origin}/` : undefined);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: targetRedirect,
      },
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to start Google sign-in.',
    };
  }
}

export async function dbSignOut(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign-out errors gracefully
  }
}

export async function dbListProfiles(): Promise<UserAccount[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !data) return [];
    return (data as ProfileRow[]).map(profileRowToAccount);
  } catch {
    return [];
  }
}

// ============================================================================
// PROGRESS, PREFERENCES, READING TIME & QUIZZES
// ============================================================================

export async function dbLoadUserProgress(userId: string): Promise<UserProgress | null> {
  if (!supabase || !isUuid(userId)) return null;
  try {
    const [prefsRes, progRes, quizRes] = await Promise.all([
      supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('chapter_progress').select('*').eq('user_id', userId),
      supabase.from('quiz_attempts').select('*').eq('user_id', userId),
    ]);
    const prefs = prefsRes.data as UserPreferencesRow | null;
    const chapters = (progRes.data ?? []) as ChapterProgressRow[];
    const quizzes = (quizRes.data ?? []) as QuizAttemptRow[];

    const completedChapters = chapters.filter((c) => c.is_completed).map((c) => c.chapter_id);
    const bookmarks = chapters.filter((c) => c.is_bookmarked).map((c) => c.chapter_id);
    const quizScores: Record<string, QuizResult> = {};
    for (const q of quizzes) {
      quizScores[q.chapter_id] = {
        score: q.score,
        total: q.total,
        selectedAnswers: q.selected_answers ?? {},
      };
    }

    return {
      completedChapters,
      bookmarks,
      quizScores,
      activeTrack: (prefs?.active_track as TrackId) ?? DEFAULT_PROGRESS.activeTrack,
      activeChapterId: prefs?.active_chapter_id ?? DEFAULT_PROGRESS.activeChapterId,
      theme: prefs?.theme === 'dark' ? 'dark' : 'light',
      fontSize: prefs?.font_size ?? DEFAULT_PROGRESS.fontSize,
      graphicsScale: Number(prefs?.graphics_scale ?? DEFAULT_PROGRESS.graphicsScale ?? 0.85),
      language: (prefs?.language as Language) ?? DEFAULT_PROGRESS.language,
      depthMode: (prefs?.depth_mode as DepthMode) ?? DEFAULT_PROGRESS.depthMode,
    };
  } catch {
    return null;
  }
}

export async function dbSaveUserProgress(userId: string, progress: UserProgress): Promise<void> {
  if (!supabase || !isUuid(userId)) return;
  try {
    await supabase.from('user_preferences').upsert(
      {
        user_id: userId,
        theme: progress.theme,
        language: progress.language ?? 'en',
        font_size: progress.fontSize,
        graphics_scale: Number((progress.graphicsScale ?? 0.85).toFixed(2)),
        depth_mode: progress.depthMode ?? 'student',
        active_track: progress.activeTrack,
        active_chapter_id: progress.activeChapterId,
      },
      { onConflict: 'user_id' }
    );

    const chapterIds = Array.from(
      new Set([...progress.completedChapters, ...progress.bookmarks, progress.activeChapterId])
    ).filter(Boolean);

    if (chapterIds.length > 0) {
      const rows = chapterIds.map((chapterId) => {
        const done = progress.completedChapters.includes(chapterId);
        return {
          user_id: userId,
          chapter_id: chapterId,
          is_completed: done,
          is_bookmarked: progress.bookmarks.includes(chapterId),
          completed_at: done ? new Date().toISOString() : null,
          last_read_at: new Date().toISOString(),
        };
      });
      await supabase
        .from('chapter_progress')
        .upsert(rows, { onConflict: 'user_id,chapter_id' });
    }

    const quizEntries = Object.entries(progress.quizScores);
    if (quizEntries.length > 0) {
      const quizRows = quizEntries.map(([chapterId, q]) => ({
        user_id: userId,
        chapter_id: chapterId,
        score: q.score,
        total: Math.max(1, q.total),
        selected_answers: q.selectedAnswers,
      }));
      await supabase.from('quiz_attempts').upsert(quizRows, { onConflict: 'user_id,chapter_id' });
    }
  } catch {
    // Graceful silent failure in background sync
  }
}

export async function dbLoadReadingStats(userId: string): Promise<ReadingStats | null> {
  if (!supabase || !isUuid(userId)) return null;
  try {
    const { data, error } = await supabase
      .from('chapter_progress')
      .select('chapter_id, reading_seconds')
      .eq('user_id', userId);
    if (error || !data) return null;
    const byItemSeconds: Record<string, number> = {};
    let totalSeconds = 0;
    for (const row of data as Array<{ chapter_id: string; reading_seconds: number }>) {
      if (row.reading_seconds > 0) {
        byItemSeconds[row.chapter_id] = row.reading_seconds;
        totalSeconds += row.reading_seconds;
      }
    }
    return { totalSeconds, byItemSeconds };
  } catch {
    return null;
  }
}

export async function dbSaveReadingSeconds(
  userId: string,
  chapterId: string,
  readingSeconds: number
): Promise<void> {
  if (!supabase || !isUuid(userId) || !chapterId) return;
  try {
    await supabase.from('chapter_progress').upsert(
      {
        user_id: userId,
        chapter_id: chapterId,
        reading_seconds: Math.max(0, Math.floor(readingSeconds)),
        last_read_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,chapter_id' }
    );
  } catch {
    // Graceful silent failure
  }
}

// ============================================================================
// BLOG POSTS & ADMIN MODERATION
// ============================================================================

function blogRowToPost(row: BlogPostRow, profileById: globalThis.Map<string, ProfileRow>): BlogPost {
  const author = profileById.get(row.author_id);
  const refs = Array.isArray(row.references_list) ? row.references_list : [];
  return {
    id: row.slug,
    date: (row.published_at ?? row.created_at).slice(0, 10),
    readMinutes: row.read_minutes,
    category: row.category,
    series: (row.series as BlogSeries) ?? undefined,
    title: row.title_en,
    titleBn: row.title_bn,
    excerpt: row.excerpt_en,
    excerptBn: row.excerpt_bn,
    paragraphs: row.excerpt_en ? [row.excerpt_en] : [],
    paragraphsBn: row.excerpt_bn ? [row.excerpt_bn] : [],
    htmlEn: row.html_en ?? undefined,
    htmlBn: row.html_bn ?? undefined,
    blocks: Array.isArray(row.blocks) ? row.blocks : [],
    authorId: row.author_id,
    authorName: author?.display_name ?? 'Contributor',
    status: row.status,
    reviewNote: row.review_note ?? undefined,
    references: refs.map((r) => r.text),
    referenceUrls: refs.map((r) => r.url ?? ''),
    relatedChapterId: row.related_chapter_id,
    relatedLabel: row.related_chapter_id,
    relatedLabelBn: row.related_chapter_id,
    tags: row.tags_en ?? [],
    tagsBn: row.tags_bn ?? [],
  };
}

export async function dbFetchBlogPosts(): Promise<BlogPost[]> {
  if (!supabase) return [];
  try {
    const [postsRes, profilesRes] = await Promise.all([
      supabase.from('blog_posts').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('profiles').select('*'),
    ]);
    if (postsRes.error || !postsRes.data) return [];
    const profileById = new globalThis.Map<string, ProfileRow>(
      ((profilesRes.data ?? []) as ProfileRow[]).map((p) => [p.id, p])
    );
    return (postsRes.data as BlogPostRow[]).map((r) => blogRowToPost(r, profileById));
  } catch {
    return [];
  }
}

export async function dbUpsertBlogPost(post: BlogPost, authorId: string): Promise<boolean> {
  if (!supabase || !isUuid(authorId)) return false;
  try {
    const references = post.references.map((text, idx) => ({
      text,
      url: post.referenceUrls?.[idx] ?? '',
    }));
    const status = post.status ?? 'pending';
    const { error } = await supabase.from('blog_posts').upsert(
      {
        slug: post.id,
        author_id: isUuid(post.authorId) ? post.authorId : authorId,
        category: post.category,
        series: post.series ?? null,
        status,
        review_note: post.reviewNote ?? null,
        read_minutes: Math.max(1, post.readMinutes || 4),
        title_en: post.title,
        title_bn: post.titleBn || post.title,
        excerpt_en: post.excerpt || post.paragraphs[0] || '',
        excerpt_bn: post.excerptBn || post.paragraphsBn[0] || post.excerpt || '',
        html_en: post.htmlEn ?? post.paragraphs.map((p) => `<p>${p}</p>`).join('\n'),
        html_bn: post.htmlBn ?? post.paragraphsBn.map((p) => `<p>${p}</p>`).join('\n'),
        blocks: post.blocks ?? [],
        references_list: references,
        related_chapter_id: post.relatedChapterId || 'molbio-ch1',
        tags_en: post.tags ?? [],
        tags_bn: post.tagsBn ?? [],
        published_at: status === 'approved' ? new Date().toISOString() : null,
      },
      { onConflict: 'slug' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function dbUpdateBlogPostStatus(
  slug: string,
  status: 'approved' | 'pending' | 'revision_requested' | 'rejected',
  actorId: string,
  reviewNote?: string
): Promise<boolean> {
  if (!supabase || !isUuid(actorId)) return false;
  try {
    const payload: Record<string, unknown> = {
      status,
      ...(reviewNote !== undefined ? { review_note: reviewNote } : {}),
      ...(status === 'approved' ? { published_at: new Date().toISOString() } : {}),
    };
    const { error } = await supabase.from('blog_posts').update(payload).eq('slug', slug);
    if (error) return false;

    await supabase.from('moderation_logs').insert({
      actor_id: actorId,
      target_type: 'blog',
      target_id: slug,
      action: `status:${status}`,
      note: reviewNote ?? null,
    });
    return true;
  } catch {
    return false;
  }
}

export async function dbDeleteBlogPost(slug: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('blog_posts').delete().eq('slug', slug);
    return !error;
  } catch {
    return false;
  }
}

// ============================================================================
// REACTIONS & COMMENTS
// ============================================================================

export async function dbFetchEngagements(): Promise<Record<string, PostEngagement>> {
  if (!supabase) return {};
  try {
    const [reactRes, cmtRes, profRes] = await Promise.all([
      supabase.from('post_reactions').select('*').limit(2000),
      supabase
        .from('comments')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(1000),
      supabase.from('profiles').select('id, display_name, role'),
    ]);

    const profileMap = new globalThis.Map<string, { display_name: string; role: UserRole }>(
      ((profRes.data ?? []) as Array<{ id: string; display_name: string; role: UserRole }>).map(
        (p) => [p.id, { display_name: p.display_name, role: p.role }]
      )
    );

    const out: Record<string, PostEngagement> = {};
    const ensure = (targetId: string) => {
      if (!out[targetId]) {
        out[targetId] = {
          likes: 0,
          stars: 0,
          likedByUserIds: [],
          starredByUserIds: [],
          comments: [],
        };
      }
      return out[targetId];
    };

    for (const r of (reactRes.data ?? []) as PostReactionRow[]) {
      const bucket = ensure(r.target_id);
      if (r.reaction_type === 'like') {
        bucket.likes += 1;
        bucket.likedByUserIds.push(r.user_id);
      } else if (r.reaction_type === 'star') {
        bucket.stars += 1;
        bucket.starredByUserIds.push(r.user_id);
      }
    }

    for (const c of (cmtRes.data ?? []) as CommentRow[]) {
      const bucket = ensure(c.target_id);
      const author = profileMap.get(c.author_id);
      const comment: BlogComment = {
        id: `db-cmt-${c.id}`,
        authorName: author?.display_name ?? 'Member',
        authorRole: author?.role ?? 'member',
        text: c.body,
        createdAt: c.created_at.slice(0, 10),
      };
      bucket.comments.push(comment);
    }

    return out;
  } catch {
    return {};
  }
}

export async function dbToggleReaction(
  userId: string,
  targetType: ReactionTargetType,
  targetId: string,
  reactionType: ReactionKind,
  shouldActivate: boolean
): Promise<boolean> {
  if (!supabase || !isUuid(userId)) return false;
  try {
    const cleanTargetId = targetId.startsWith('db-') ? targetId.slice(3) : targetId;
    if (shouldActivate) {
      const { error } = await supabase.from('post_reactions').upsert(
        {
          user_id: userId,
          target_type: targetType,
          target_id: cleanTargetId,
          reaction_type: reactionType,
        },
        { onConflict: 'user_id,target_type,target_id,reaction_type' }
      );
      return !error;
    }
    const { error } = await supabase
      .from('post_reactions')
      .delete()
      .match({
        user_id: userId,
        target_type: targetType,
        target_id: cleanTargetId,
        reaction_type: reactionType,
      });
    return !error;
  } catch {
    return false;
  }
}

export async function dbAddComment(
  authorId: string,
  authorName: string,
  authorRole: UserRole,
  targetType: ReactionTargetType,
  targetId: string,
  body: string
): Promise<BlogComment | null> {
  if (!supabase || !isUuid(authorId) || !body.trim()) return null;
  try {
    const cleanTargetId = targetId.startsWith('db-') ? targetId.slice(3) : targetId;
    const { data, error } = await supabase
      .from('comments')
      .insert({
        author_id: authorId,
        target_type: targetType,
        target_id: cleanTargetId,
        body: body.trim(),
      })
      .select('*')
      .single();
    if (error || !data) return null;
    const row = data as CommentRow;
    return {
      id: `db-cmt-${row.id}`,
      authorName,
      authorRole,
      text: row.body,
      createdAt: row.created_at.slice(0, 10),
    };
  } catch {
    return null;
  }
}

// ============================================================================
// EVOCOMMONS (MEMES, REELS, THOUGHTS, MEDIA STORAGE & FOLLOWS)
// ============================================================================

function commonsRowToPost(
  row: CommonsPostRow,
  profileMap: globalThis.Map<string, ProfileRow>,
  lang: Language
): CommonsPost {
  const author = profileMap.get(row.author_id);
  const caption = (lang === 'bn' && row.caption_bn) || row.caption_en;
  const scienceBreakdown =
    (lang === 'bn' && row.science_breakdown_bn) || row.science_breakdown_en || undefined;
  return {
    id: `db-${row.id}`,
    kind: row.kind as CommonsPostKind,
    authorId: row.author_id,
    authorName: author?.display_name ?? 'Member',
    authorHandle: author?.handle ?? '@member',
    avatarColor: author?.avatar_color ?? '#0f766e',
    createdAt: row.created_at.slice(0, 10),
    tag: row.tag,
    image: row.media_url ?? undefined,
    isFullMemeImage: row.is_full_meme_image,
    sourceCredit: row.source_credit ?? undefined,
    sourceUrl: row.source_url ?? undefined,
    videoEmbedUrl: row.video_embed_url ?? undefined,
    topText: row.top_text ?? undefined,
    bottomText: row.bottom_text ?? undefined,
    caption,
    scienceBreakdown,
    chapterId: row.chapter_id ?? undefined,
    likeSeed: row.like_count,
    brainSeed: row.brain_count,
    reelSlides: row.reel_slides ?? undefined,
    isUserCreated: true,
  };
}

export async function dbFetchCommonsPosts(lang: Language): Promise<CommonsPost[]> {
  if (!supabase) return [];
  try {
    const [postsRes, profilesRes] = await Promise.all([
      supabase
        .from('commons_posts')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(80),
      supabase.from('profiles').select('*'),
    ]);
    if (postsRes.error || !postsRes.data) return [];
    const profileMap = new globalThis.Map<string, ProfileRow>(
      ((profilesRes.data ?? []) as ProfileRow[]).map((p) => [p.id, p])
    );
    return (postsRes.data as CommonsPostRow[]).map((row) =>
      commonsRowToPost(row, profileMap, lang)
    );
  } catch {
    return [];
  }
}

export async function dbCreateCommonsPost(
  post: CommonsPost,
  authorId: string,
  lang: Language
): Promise<CommonsPost | null> {
  if (!supabase || !isUuid(authorId)) return null;
  try {
    const { data, error } = await supabase
      .from('commons_posts')
      .insert({
        author_id: authorId,
        kind: post.kind,
        tag: post.tag,
        media_url: post.image ?? null,
        is_full_meme_image: Boolean(post.isFullMemeImage),
        source_credit: post.sourceCredit ?? null,
        source_url: post.sourceUrl ?? null,
        video_embed_url: post.videoEmbedUrl ?? null,
        top_text: post.topText ?? null,
        bottom_text: post.bottomText ?? null,
        caption_en: post.caption,
        caption_bn: lang === 'bn' ? post.caption : null,
        science_breakdown_en: post.scienceBreakdown ?? null,
        science_breakdown_bn: lang === 'bn' ? post.scienceBreakdown ?? null : null,
        reel_slides: post.reelSlides ?? null,
        chapter_id: post.chapterId ?? null,
      })
      .select('*')
      .single();
    if (error || !data) return null;
    const row = data as CommonsPostRow;
    return {
      ...post,
      id: `db-${row.id}`,
      authorId,
      createdAt: row.created_at.slice(0, 10),
    };
  } catch {
    return null;
  }
}

export async function dbDeleteCommonsPost(postId: string): Promise<boolean> {
  if (!supabase || !postId.startsWith('db-')) return false;
  const numericId = Number(postId.slice(3));
  if (!Number.isFinite(numericId)) return false;
  try {
    const { error } = await supabase
      .from('commons_posts')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', numericId);
    return !error;
  } catch {
    return false;
  }
}

export async function dbUploadCommonsMedia(userId: string, file: File): Promise<string | null> {
  if (!supabase || !isUuid(userId)) return null;
  try {
    const rawExt = file.name.split('.').pop()?.toLowerCase() ?? 'png';
    const ext = ['png', 'jpg', 'jpeg', 'webp', 'mp4', 'webm'].includes(rawExt) ? rawExt : 'png';
    const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('commons-media').upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) return null;
    const { data } = supabase.storage.from('commons-media').getPublicUrl(filePath);
    return data.publicUrl ?? null;
  } catch {
    return null;
  }
}

export async function dbFetchFollowing(userId: string): Promise<string[]> {
  if (!supabase || !isUuid(userId)) return [];
  try {
    const { data, error } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', userId);
    if (error || !data) return [];
    return (data as Array<{ following_id: string }>).map((r) => r.following_id);
  } catch {
    return [];
  }
}

export async function dbToggleFollow(
  followerId: string,
  followingId: string,
  shouldFollow: boolean
): Promise<boolean> {
  if (!supabase || !isUuid(followerId) || !isUuid(followingId) || followerId === followingId) {
    return false;
  }
  try {
    if (shouldFollow) {
      const { error } = await supabase
        .from('follows')
        .upsert({ follower_id: followerId, following_id: followingId }, { onConflict: 'follower_id,following_id' });
      return !error;
    }
    const { error } = await supabase
      .from('follows')
      .delete()
      .match({ follower_id: followerId, following_id: followingId });
    return !error;
  } catch {
    return false;
  }
}

export async function dbFetchUserBrainReactions(userId: string): Promise<string[]> {
  if (!supabase || !isUuid(userId)) return [];
  try {
    const { data, error } = await supabase
      .from('post_reactions')
      .select('target_id')
      .eq('user_id', userId)
      .eq('target_type', 'commons')
      .eq('reaction_type', 'brain');
    if (error || !data) return [];
    return (data as Array<{ target_id: string }>).map((r) =>
      /^\d+$/.test(r.target_id) ? `db-${r.target_id}` : r.target_id
    );
  } catch {
    return [];
  }
}

// ============================================================================
// POLL VOTES & STORY VIEWS
// ============================================================================

export async function dbFetchPollVotes(userId: string): Promise<Record<string, string>> {
  if (!supabase || !isUuid(userId)) return {};
  try {
    const { data, error } = await supabase
      .from('poll_votes')
      .select('poll_id, option_id')
      .eq('user_id', userId);
    if (error || !data) return {};
    const map: Record<string, string> = {};
    for (const row of data as Array<{ poll_id: string; option_id: string }>) {
      map[row.poll_id] = row.option_id;
    }
    return map;
  } catch {
    return {};
  }
}

export async function dbSavePollVote(
  userId: string,
  pollId: string,
  optionId: string
): Promise<boolean> {
  if (!supabase || !isUuid(userId)) return false;
  try {
    const { error } = await supabase
      .from('poll_votes')
      .upsert({ user_id: userId, poll_id: pollId, option_id: optionId }, { onConflict: 'user_id,poll_id' });
    return !error;
  } catch {
    return false;
  }
}

export async function dbFetchStoryViews(userId: string): Promise<string[]> {
  if (!supabase || !isUuid(userId)) return [];
  try {
    const { data, error } = await supabase
      .from('story_views')
      .select('story_id')
      .eq('user_id', userId);
    if (error || !data) return [];
    return (data as Array<{ story_id: string }>).map((r) => r.story_id);
  } catch {
    return [];
  }
}

export async function dbMarkStoryViewed(userId: string, storyId: string): Promise<boolean> {
  if (!supabase || !isUuid(userId)) return false;
  try {
    const { error } = await supabase
      .from('story_views')
      .upsert({ user_id: userId, story_id: storyId }, { onConflict: 'user_id,story_id' });
    return !error;
  } catch {
    return false;
  }
}

// ============================================================================
// PROFILES V2 (Supabase fallback helpers)
// ============================================================================

function toProfileData(row: Record<string, unknown>): ProfileData {
  return {
    id: String(row.id ?? ''),
    handle: String(row.handle ?? '').replace(/^@+/, ''),
    display_name: String(row.display_name ?? 'Member'),
    bio: String(row.bio ?? ''),
    avatar_url: (row.avatar_url as string | null) ?? null,
    cover_url: (row.cover_url as string | null) ?? null,
    avatar_color: String(row.avatar_color ?? '#0f766e'),
    role: (row.role as ProfileData['role']) ?? 'member',
    is_verified_researcher: Boolean(row.is_verified_researcher),
    profession_kind: (row.profession_kind as ProfessionKind | null) ?? null,
    profession_title: (row.profession_title as string | null) ?? null,
    institution: (row.institution as string | null) ?? null,
    field: (row.field as string | null) ?? null,
    orcid: (row.orcid as string | null) ?? null,
    scholar_url: (row.scholar_url as string | null) ?? null,
    website: (row.website as string | null) ?? null,
    learner_level: (row.learner_level as LearnerLevel | null) ?? null,
    interests: Array.isArray(row.interests) ? (row.interests as string[]) : [],
    preferred_lang: row.preferred_lang === 'bn' ? 'bn' : 'en',
    followers_count: Number(row.followers_count ?? 0),
    following_count: Number(row.following_count ?? 0),
    created_at: typeof row.created_at === 'string' ? row.created_at : undefined,
    updated_at: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

export async function dbFetchProfileByHandle(handle: string): Promise<ProfileData | null> {
  if (!supabase) return null;
  const clean = handle.trim().replace(/^@+/, '');
  if (!clean) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .or(`handle.ilike.${clean},handle.ilike.@${clean}`)
      .maybeSingle();
    if (error || !data) return null;
    return toProfileData(data as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function dbUpdateProfile(
  userId: string,
  patch: ProfilePatchPayload
): Promise<{ ok: boolean; profile?: ProfileData; error?: string }> {
  if (!supabase || !isUuid(userId)) {
    return { ok: false, error: 'Database client unavailable.' };
  }
  try {
    const payload: Record<string, unknown> = {};
    if (patch.display_name !== undefined) payload.display_name = patch.display_name.trim();
    if (patch.handle !== undefined) payload.handle = patch.handle.trim().replace(/^@+/, '').toLowerCase();
    if (patch.bio !== undefined) payload.bio = patch.bio.slice(0, 500);
    if (patch.profession_kind !== undefined) payload.profession_kind = patch.profession_kind;
    if (patch.profession_title !== undefined) payload.profession_title = patch.profession_title;
    if (patch.institution !== undefined) payload.institution = patch.institution;
    if (patch.field !== undefined) payload.field = patch.field;
    if (patch.orcid !== undefined) payload.orcid = patch.orcid;
    if (patch.scholar_url !== undefined) payload.scholar_url = patch.scholar_url;
    if (patch.website !== undefined) payload.website = patch.website;
    if (patch.learner_level !== undefined) payload.learner_level = patch.learner_level;
    if (patch.interests !== undefined) payload.interests = patch.interests;
    if (patch.preferred_lang !== undefined) payload.preferred_lang = patch.preferred_lang;
    if (patch.avatar_url !== undefined) payload.avatar_url = patch.avatar_url;
    if (patch.cover_url !== undefined) payload.cover_url = patch.cover_url;

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single();
    if (error || !data) {
      return { ok: false, error: error?.message ?? 'Could not update profile.' };
    }
    return { ok: true, profile: toProfileData(data as Record<string, unknown>) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Update failed.' };
  }
}
