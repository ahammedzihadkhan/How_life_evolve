import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  Camera,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  FileText,
  Flame,
  FlaskConical,
  Globe,
  GraduationCap,
  Heart,
  Link2,
  MessageSquare,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  computeLocalBadges,
  computeLocalStreakDays,
  getAllLocalRoadmapSummaries,
  loadGuestNodeProgress,
} from '../data/roadmaps';
import {
  apiFetchNodeProgress,
  apiFetchProfile,
  apiFetchProfileBlogs,
  apiFetchProfilePapers,
  apiFetchProfilePosts,
  apiFetchRoadmaps,
  apiFetchSavedPapers,
  apiToggleFollowHandle,
  apiUploadAvatar,
  apiUploadCover,
} from '../db/apiClient';
import type { PaperItem } from '../types/paper';
import {
  resolveBilingual,
  type NodeProgressSummary,
  type RoadmapSummary,
} from '../types/roadmap';
import { ProgressRing } from './ProgressRing';
import { YouTubeEmbed } from './YouTubeEmbed';
import { BLOG_STATUS_META, type BlogStatusV2 } from '../types/blog';
import {
  INTEREST_OPTIONS,
  LEARNER_LEVEL_OPTIONS,
  PROFESSION_KIND_OPTIONS,
  formatDisplayHandle,
  getInterestLabel,
  getLearnerLevelLabel,
  getProfessionLabel,
  normalizeCleanHandle,
  type LearnerLevel,
  type ProfessionKind,
  type ProfileBlogItem,
  type ProfileData,
  type ProfilePaperItem,
  type ProfilePostItem,
} from '../types/profile';
import type {
  ChapterData,
  Language,
  QuizResult,
  TrackMeta,
  UserAccount,
} from '../types/textbook';
import { formatReadingDuration } from '../utils/authStorage';

type ProfileTab = 'posts' | 'blogs' | 'papers' | 'saved' | 'about' | 'learning';

interface ProfileViewProps {
  handle: string;
  tracks: TrackMeta[];
  chapters: ChapterData[];
  completedChapters: string[];
  bookmarkedChapters: string[];
  quizScores: Record<string, QuizResult>;
  onGoHome: () => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenBlogPost: (postId: string) => void;
  onNavigateProfile: (nextHandle: string) => void;
  onOpenRoadmap?: (roadmapId: string) => void;
  onOpenPaper?: (paperId: string) => void;
}

function accountToProfileFallback(
  account: UserAccount,
  completedCount: number
): ProfileData {
  return {
    id: account.id,
    handle: normalizeCleanHandle(account.handle) || account.id,
    display_name: account.name,
    bio: account.bio ?? '',
    avatar_url: account.avatarUrl ?? null,
    cover_url: account.coverUrl ?? null,
    avatar_color: account.avatarColor ?? '#0f766e',
    role: account.role,
    is_verified_researcher: Boolean(account.isVerifiedResearcher),
    profession_kind: (account.professionKind as ProfessionKind | null) ?? null,
    profession_title: account.professionTitle ?? null,
    institution: account.institution ?? null,
    field: account.field ?? null,
    orcid: account.orcid ?? null,
    scholar_url: account.scholarUrl ?? null,
    website: account.website ?? null,
    learner_level: (account.learnerLevel as LearnerLevel | null) ?? null,
    interests: account.interests ?? [],
    preferred_lang: account.preferredLang ?? 'en',
    followers_count: 0,
    following_count: 0,
    is_following: false,
    completed_chapters_count: completedCount,
    created_at: account.createdAt,
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[parts.length - 1][0]}`;
}

export function ProfileView({
  handle,
  tracks,
  chapters,
  completedChapters,
  bookmarkedChapters,
  quizScores,
  onGoHome,
  onSelectChapter,
  onOpenBlogPost,
  onNavigateProfile,
  onOpenRoadmap,
  onOpenPaper,
}: ProfileViewProps) {
  const { lang, setLang } = useLanguage();
  const isBn = lang === 'bn';
  const {
    actor,
    accounts,
    allPosts,
    readingStats,
    dbMode,
    updateMyProfile,
    getEngagement,
    notifySyncError,
  } = useAuth();

  const cleanHandle = normalizeCleanHandle(handle);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');

  const [posts, setPosts] = useState<ProfilePostItem[]>([]);
  const [blogs, setBlogs] = useState<ProfileBlogItem[]>([]);
  const [papers, setPapers] = useState<ProfilePaperItem[]>([]);
  const [loadingTab, setLoadingTab] = useState(false);

  const [roadmapSummaries, setRoadmapSummaries] = useState<RoadmapSummary[]>(() =>
    getAllLocalRoadmapSummaries(loadGuestNodeProgress())
  );
  const [nodeProgressSummary, setNodeProgressSummary] = useState<NodeProgressSummary | null>(null);
  const [savedPapers, setSavedPapers] = useState<PaperItem[]>([]);

  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followBusy, setFollowBusy] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const isOwner = Boolean(
    actor.role !== 'visitor' &&
      ((profile && profile.id === actor.id) ||
        (cleanHandle && normalizeCleanHandle(actor.handle) === cleanHandle))
  );

  // Load profile from API, Supabase, or local account fallback
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);

    const resolveFallback = (): ProfileData | null => {
      const actorMatch =
        actor.role !== 'visitor' &&
        normalizeCleanHandle(actor.handle) === cleanHandle;
      if (actorMatch) {
        return {
          id: actor.id,
          handle: cleanHandle,
          display_name: actor.name,
          bio: actor.bio ?? '',
          avatar_url: actor.avatarUrl ?? null,
          cover_url: actor.coverUrl ?? null,
          avatar_color: actor.avatarColor ?? '#0f766e',
          role: actor.role,
          is_verified_researcher: Boolean(actor.isVerifiedResearcher),
          profession_kind: actor.professionKind ?? null,
          profession_title: actor.professionTitle ?? null,
          institution: actor.institution ?? null,
          field: actor.field ?? null,
          orcid: actor.orcid ?? null,
          scholar_url: actor.scholarUrl ?? null,
          website: actor.website ?? null,
          learner_level: actor.learnerLevel ?? null,
          interests: actor.interests ?? [],
          preferred_lang: actor.preferredLang ?? lang,
          followers_count: 0,
          following_count: 0,
          completed_chapters_count: completedChapters.length,
        };
      }
      const matched = accounts.find(
        (acc) => normalizeCleanHandle(acc.handle) === cleanHandle
      );
      if (matched) {
        return accountToProfileFallback(matched, 0);
      }
      return null;
    };

    const load = async () => {
      if (!cleanHandle) {
        if (!cancelled) {
          setProfile(null);
          setNotFound(true);
          setIsLoading(false);
        }
        return;
      }

      if (dbMode === 'api') {
        const res = await apiFetchProfile(cleanHandle);
        if (!cancelled && res.ok && res.profile) {
          setProfile(res.profile);
          setIsFollowing(Boolean(res.profile.is_following));
          setFollowersCount(res.profile.followers_count ?? 0);
          setIsLoading(false);
          return;
        }
      }

      const fallback = resolveFallback();
      if (!cancelled) {
        if (fallback) {
          setProfile(fallback);
          setFollowersCount(fallback.followers_count ?? 0);
          setIsFollowing(Boolean(fallback.is_following));
          setNotFound(false);
        } else {
          setProfile(null);
          setNotFound(true);
        }
        setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [cleanHandle, dbMode, accounts, actor, completedChapters.length, lang]);

  // Load tab data (Posts, Blogs, Papers)
  useEffect(() => {
    if (!profile || !cleanHandle) return;
    if (activeTab !== 'posts' && activeTab !== 'blogs' && activeTab !== 'papers') return;

    let cancelled = false;
    setLoadingTab(true);

    const loadTabData = async () => {
      if (activeTab === 'posts') {
        if (dbMode === 'api') {
          const res = await apiFetchProfilePosts(cleanHandle, 1);
          if (!cancelled) setPosts(res.items);
        } else {
          if (!cancelled) setPosts([]);
        }
      } else if (activeTab === 'blogs') {
        if (dbMode === 'api') {
          const res = await apiFetchProfileBlogs(cleanHandle, 1);
          if (!cancelled) {
            if (res.items.length > 0) {
              setBlogs(res.items);
            } else {
              const authored = allPosts
                .filter((p) => p.authorId === profile.id)
                .map((p) => ({
                  id: p.id,
                  slug: p.id,
                  title_en: p.title,
                  title_bn: p.titleBn,
                  excerpt_en: p.excerpt,
                  excerpt_bn: p.excerptBn,
                  category: p.category,
                  status: p.status ?? 'approved',
                  read_minutes: p.readMinutes,
                  published_at: p.date,
                }));
              setBlogs(authored);
            }
          }
        } else {
          const authored = allPosts
            .filter((p) => p.authorId === profile.id)
            .map((p) => ({
              id: p.id,
              slug: p.id,
              title_en: p.title,
              title_bn: p.titleBn,
              excerpt_en: p.excerpt,
              excerpt_bn: p.excerptBn,
              category: p.category,
              status: p.status ?? 'approved',
              read_minutes: p.readMinutes,
              published_at: p.date,
            }));
          if (!cancelled) setBlogs(authored);
        }
      } else if (activeTab === 'papers') {
        if (dbMode === 'api') {
          const res = await apiFetchProfilePapers(cleanHandle, 1);
          if (!cancelled) setPapers(res.items);
        } else {
          if (!cancelled) setPapers([]);
        }
      }
      if (!cancelled) setLoadingTab(false);
    };

    void loadTabData();
    return () => {
      cancelled = true;
    };
  }, [activeTab, cleanHandle, dbMode, profile, allPosts]);

  // Load roadmap & node progress data when Learning tab is active for owner
  useEffect(() => {
    if (!isOwner || activeTab !== 'learning') return;
    let cancelled = false;

    const loadLearning = async () => {
      if (dbMode === 'api') {
        const [remoteRoadmaps, remoteNodes] = await Promise.all([
          apiFetchRoadmaps(),
          apiFetchNodeProgress(),
        ]);
        if (!cancelled) {
          if (remoteRoadmaps && remoteRoadmaps.length > 0) {
            setRoadmapSummaries(remoteRoadmaps);
          }
          if (remoteNodes) {
            setNodeProgressSummary(remoteNodes);
          }
          return;
        }
      }
      if (!cancelled) {
        const localMap = loadGuestNodeProgress();
        setRoadmapSummaries(getAllLocalRoadmapSummaries(localMap));
        setNodeProgressSummary(null);
      }
    };

    void loadLearning();
    return () => {
      cancelled = true;
    };
  }, [isOwner, activeTab, dbMode]);

  useEffect(() => {
    if (!isOwner || activeTab !== 'saved' || dbMode !== 'api') return;
    let cancelled = false;
    void apiFetchSavedPapers().then((list) => {
      if (!cancelled) setSavedPapers(list);
    });
    return () => {
      cancelled = true;
    };
  }, [isOwner, activeTab, dbMode]);

  const savedBlogPosts = useMemo(() => {
    if (!isOwner) return [];
    return allPosts.filter((post) => {
      const eng = getEngagement(post.id);
      return eng.starredByUserIds.includes(actor.id);
    });
  }, [isOwner, allPosts, getEngagement, actor.id]);

  const savedChapterList = useMemo(() => {
    if (!isOwner) return [];
    return chapters.filter((ch) => bookmarkedChapters.includes(ch.id));
  }, [isOwner, chapters, bookmarkedChapters]);

  const quizHistory = useMemo(() => {
    return Object.entries(quizScores)
      .map(([chapterId, result]) => {
        const chapter = chapters.find((ch) => ch.id === chapterId);
        return { chapterId, chapter, result };
      })
      .filter((entry) => entry.result && entry.result.total > 0);
  }, [quizScores, chapters]);

  const handleFollowToggle = async () => {
    if (!profile || isOwner || followBusy) return;
    const nextState = !isFollowing;
    setIsFollowing(nextState);
    setFollowersCount((c) => Math.max(0, c + (nextState ? 1 : -1)));
    setFollowBusy(true);
    try {
      if (dbMode === 'api' && actor.role !== 'visitor') {
        const res = await apiToggleFollowHandle(profile.handle);
        if (res.ok) {
          if (typeof res.following === 'boolean') setIsFollowing(res.following);
          if (typeof res.followersCount === 'number') setFollowersCount(res.followersCount);
        } else {
          setIsFollowing(!nextState);
          setFollowersCount((c) => Math.max(0, c + (nextState ? -1 : 1)));
          notifySyncError(res.error);
        }
      }
    } finally {
      setFollowBusy(false);
    }
  };

  const uploadPhoto = async (kind: 'avatar' | 'cover', file: File) => {
    const setBusy = kind === 'avatar' ? setUploadingAvatar : setUploadingCover;
    const field = kind === 'avatar' ? 'avatar_url' : 'cover_url';
    const failText = isBn ? 'ছবি আপলোড করা যায়নি।' : 'Could not upload the photo.';
    setBusy(true);
    setUploadMessage('');
    try {
      if (!file.type.startsWith('image/')) {
        throw new Error(isBn ? 'একটি ছবি ফাইল বেছে নিন।' : 'Choose an image file.');
      }
      let url: string;
      if (dbMode === 'api') {
        const res = kind === 'avatar' ? await apiUploadAvatar(file) : await apiUploadCover(file);
        if (!res.ok || !res.url) throw new Error(res.error ?? failText);
        url = res.url;
      } else {
        url = await imageFileToDataUrl(file, kind === 'avatar' ? 320 : 1400).catch(() => {
          throw new Error(isBn ? 'ছবিটি পড়া যায়নি।' : 'Could not read this image.');
        });
      }
      // Server mode: the upload already stored the URL; this also refreshes the signed-in user (top bar, posts).
      const saved = await updateMyProfile({ [field]: url });
      if (!saved.ok) throw new Error(saved.error ?? failText);
      setProfile((prev) => (prev ? { ...prev, [field]: url } : prev));
      setUploadMessage(
        kind === 'avatar'
          ? isBn ? 'প্রোফাইল ছবি আপডেট হয়েছে।' : 'Profile photo updated.'
          : isBn ? 'কভার ছবি আপডেট হয়েছে।' : 'Cover photo updated.'
      );
    } catch (err) {
      setUploadMessage(err instanceof Error ? err.message : failText);
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && isOwner) void uploadPhoto('avatar', file);
  };

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && isOwner) void uploadPhoto('cover', file);
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[980px] px-4 py-12 text-center text-sm text-[var(--ink-muted)]">
        {isBn ? 'প্রোফাইল লোড হচ্ছে...' : 'Loading profile...'}
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-14">
        <div className="surface-card rounded-[16px] p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-raised)] text-[var(--ink-muted)]">
            <Users className="h-6 w-6" strokeWidth={1.6} />
          </div>
          <h1 className="font-display text-2xl text-[var(--ink-primary)]">
            {isBn ? 'প্রোফাইলটি পাওয়া যায়নি' : 'Profile not found'}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            {isBn
              ? `@${cleanHandle || handle} নামে কোনো ব্যবহারকারী খুঁজে পাওয়া যায়নি।`
              : `We could not find a profile for @${cleanHandle || handle}.`}
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex h-10 items-center gap-2 rounded-[10px] px-5 text-sm font-medium"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
            <span>{isBn ? 'হোম পেজে ফিরুন' : 'Back to Home'}</span>
          </button>
        </div>
      </div>
    );
  }

  const completedBadgeCount = isOwner
    ? completedChapters.length
    : profile.completed_chapters_count ?? 0;

  const tabs: Array<{ id: ProfileTab; labelEn: string; labelBn: string; count?: number }> = [
    { id: 'posts', labelEn: 'Posts', labelBn: 'পোস্ট', count: posts.length > 0 ? posts.length : undefined },
    { id: 'blogs', labelEn: 'Blogs', labelBn: 'ব্লগ', count: blogs.length > 0 ? blogs.length : undefined },
    { id: 'papers', labelEn: 'Papers', labelBn: 'পেপার', count: papers.length > 0 ? papers.length : undefined },
    { id: 'saved', labelEn: 'Saved', labelBn: 'সংরক্ষিত', count: isOwner ? savedChapterList.length + savedBlogPosts.length : undefined },
    { id: 'about', labelEn: 'About', labelBn: 'পরিচিতি' },
    { id: 'learning', labelEn: 'Learning', labelBn: 'শিক্ষা অগ্রগতি', count: completedBadgeCount },
  ];

  const professionSummary = [
    profile.profession_title || getProfessionLabel(profile.profession_kind, isBn),
    profile.institution,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="mx-auto w-full max-w-[1040px] px-2.5 py-4 sm:px-6 sm:py-6 space-y-5">
      {/* Hidden File Inputs for Owner Media Uploads */}
      {isOwner && (
        <>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleAvatarFile}
          />
          <input
            ref={coverInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleCoverFile}
          />
        </>
      )}

      {/* Back link */}
      <button
        type="button"
        onClick={onGoHome}
        className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
        <span>{isBn ? 'হোম পেজে ফিরুন' : 'Back to Home'}</span>
      </button>

      {/* Hero Cover + Identity Card (Facebook-style layout) */}
      <section className="surface-card overflow-hidden rounded-[18px]">
        {/* Cover Photo Banner */}
        <div
          className="relative h-40 sm:h-56 w-full"
          style={
            profile.cover_url
              ? {
                  backgroundImage: `url(${profile.cover_url})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : {
                  background: `linear-gradient(135deg, ${profile.avatar_color || '#0f766e'} 0%, #111815 62%, #0b5d57 100%)`,
                }
          }
        >
          <div className="absolute inset-0 bg-black/15" />
          {isOwner && (
            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => coverInputRef.current?.click()}
              className="btn-transition absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-[8px] border border-white/30 bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm hover:bg-black/75 disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>
                {uploadingCover
                  ? isBn
                    ? 'আপলোড হচ্ছে...'
                    : 'Uploading...'
                  : isBn
                    ? 'কভার বদলান'
                    : 'Edit Cover'}
              </span>
            </button>
          )}
        </div>

        {/* Profile Identity Row */}
        <div className="px-4 pb-4 sm:px-6 sm:pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col sm:flex-row sm:items-start gap-3.5 sm:gap-4 min-w-0">
              {/* Avatar: only it overlaps the cover, so the name never sits on the dark cover */}
              <div className="relative -mt-12 h-24 w-24 shrink-0 sm:-mt-14 sm:h-28 sm:w-28">
                <div
                  className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-[var(--bg-card)] text-2xl sm:text-3xl font-display text-white"
                  style={{
                    backgroundColor: profile.avatar_color || '#0f766e',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.display_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{getInitials(profile.display_name)}</span>
                  )}
                </div>
                {isOwner && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label={isBn ? 'প্রোফাইল ছবি আপলোড' : 'Upload avatar'}
                    className="btn-transition absolute right-0.5 bottom-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--bg-card)] bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90 disabled:opacity-60"
                  >
                    <Camera className="h-3.5 w-3.5" strokeWidth={1.9} />
                  </button>
                )}
              </div>

              {/* Name, @handle, Badges */}
              <div className="min-w-0 space-y-1 sm:pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)] truncate">
                    {profile.display_name}
                  </h1>
                  {profile.is_verified_researcher && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-ink)]"
                      title={isBn ? 'যাচাইকৃত গবেষক' : 'Verified Researcher'}
                    >
                      <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2} />
                      <span>{isBn ? 'যাচাইকৃত গবেষক' : 'Verified Researcher'}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-amber-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-amber)]">
                    <Award className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>
                      {isBn
                        ? `${completedBadgeCount}টি অধ্যায় সম্পন্ন`
                        : `${completedBadgeCount} Chapters`}
                    </span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[var(--ink-muted)]">
                  <span className="font-code text-[var(--accent-ink)]">
                    {formatDisplayHandle(profile.handle)}
                  </span>
                  {professionSummary && (
                    <span className="inline-flex items-center gap-1 text-[var(--ink-secondary)]">
                      <Briefcase className="h-3.5 w-3.5 text-[var(--ink-muted)]" strokeWidth={1.6} />
                      <span>{professionSummary}</span>
                    </span>
                  )}
                </div>

                {/* Followers & Following counts */}
                <div className="flex items-center gap-4 pt-0.5 text-xs sm:text-sm">
                  <span className="text-[var(--ink-secondary)]">
                    <strong className="font-semibold text-[var(--ink-primary)] tabular-nums">
                      {followersCount}
                    </strong>{' '}
                    {isBn ? 'অনুসারী' : 'Followers'}
                  </span>
                  <span className="text-[var(--ink-secondary)]">
                    <strong className="font-semibold text-[var(--ink-primary)] tabular-nums">
                      {profile.following_count ?? 0}
                    </strong>{' '}
                    {isBn ? 'অনুসরণ করছে' : 'Following'}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons: Edit Profile (owner) or Follow */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pb-1">
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] px-4 text-xs sm:text-sm font-medium"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <Edit3 className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>{isBn ? 'প্রোফাইল সম্পাদনা' : 'Edit Profile'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={followBusy || actor.role === 'visitor'}
                  onClick={handleFollowToggle}
                  title={
                    actor.role === 'visitor'
                      ? isBn
                        ? 'অনুসরণ করতে সাইন ইন করুন'
                        : 'Sign in to follow'
                      : undefined
                  }
                  className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-4 text-xs sm:text-sm font-medium disabled:opacity-60"
                  style={
                    isFollowing
                      ? {
                          backgroundColor: 'var(--bg-raised)',
                          borderColor: 'var(--hairline-strong)',
                          color: 'var(--ink-primary)',
                        }
                      : {
                          backgroundColor: 'var(--accent)',
                          borderColor: 'var(--accent)',
                          color: 'var(--on-accent)',
                        }
                  }
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="h-4 w-4" strokeWidth={1.8} />
                      <span>{isBn ? 'অনুসরণ করছেন' : 'Following'}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" strokeWidth={1.8} />
                      <span>{isBn ? 'অনুসরণ করুন' : 'Follow'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {uploadMessage && (
            <p className="mt-2 text-xs text-[var(--accent-ink)]">{uploadMessage}</p>
          )}

          {/* Bio */}
          {profile.bio && (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
              {profile.bio}
            </p>
          )}

          {/* Interest Chips */}
          {profile.interests && profile.interests.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.interests.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {getInterestLabel(item, isBn)}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Profile Navigation Tabs */}
        <div className="flex overflow-x-auto border-t border-[var(--hairline)] px-3 sm:px-5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="btn-transition relative shrink-0 px-3.5 py-3 text-xs sm:text-sm font-medium whitespace-nowrap"
                style={{
                  color: active ? 'var(--accent-ink)' : 'var(--ink-secondary)',
                }}
              >
                <span>{isBn ? tab.labelBn : tab.labelEn}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-1.5 rounded-full bg-[var(--bg-raised)] px-1.5 py-0.5 font-code text-[10px] text-[var(--ink-muted)] tabular-nums">
                    {tab.count}
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[var(--accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Content Grid: Left Profession Rail + Right Tab Feed */}
      <div className="grid gap-5 lg:grid-cols-[310px_1fr]">
        {/* Left Profession & Credentials Sidebar */}
        <aside className="space-y-4">
          <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3.5">
            <h2 className="font-display text-base text-[var(--ink-primary)]">
              {isBn ? 'পেশাগত পরিচিতি' : 'Profession & Info'}
            </h2>

            <div className="space-y-2.5 text-xs sm:text-[13px] text-[var(--ink-secondary)]">
              {profile.profession_kind && (
                <div className="flex items-start gap-2.5">
                  <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
                  <div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {isBn ? 'পেশার ধরন' : 'Role / Category'}
                    </div>
                    <div className="font-medium text-[var(--ink-primary)]">
                      {getProfessionLabel(profile.profession_kind, isBn)}
                    </div>
                  </div>
                </div>
              )}

              {profile.profession_title && (
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
                  <div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {isBn ? 'পদবি' : 'Title'}
                    </div>
                    <div className="text-[var(--ink-primary)]">{profile.profession_title}</div>
                  </div>
                </div>
              )}

              {profile.institution && (
                <div className="flex items-start gap-2.5">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
                  <div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {isBn ? 'প্রতিষ্ঠান' : 'Institution'}
                    </div>
                    <div className="text-[var(--ink-primary)]">{profile.institution}</div>
                  </div>
                </div>
              )}

              {profile.field && (
                <div className="flex items-start gap-2.5">
                  <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
                  <div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {isBn ? 'ক্ষেত্র' : 'Field'}
                    </div>
                    <div className="text-[var(--ink-primary)]">{profile.field}</div>
                  </div>
                </div>
              )}

              {profile.learner_level && (
                <div className="flex items-start gap-2.5">
                  <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
                  <div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {isBn ? 'শেখার স্তর' : 'Learner Level'}
                    </div>
                    <div className="text-[var(--ink-primary)]">
                      {getLearnerLevelLabel(profile.learner_level, isBn)}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2.5">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.6} />
                <div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {isBn ? 'পছন্দের ভাষা' : 'Preferred Language'}
                  </div>
                  <div className="text-[var(--ink-primary)]">
                    {profile.preferred_lang === 'bn' ? 'বাংলা (BN)' : 'English (EN)'}
                  </div>
                </div>
              </div>
            </div>

            {/* External Academic Links */}
            {(profile.orcid || profile.scholar_url || profile.website) && (
              <div className="space-y-2 border-t border-[var(--hairline)] pt-3">
                {profile.orcid && (
                  <a
                    href={
                      profile.orcid.startsWith('http')
                        ? profile.orcid
                        : `https://orcid.org/${profile.orcid}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="btn-transition flex items-center justify-between gap-2 rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span className="truncate">ORCID: {profile.orcid}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                  </a>
                )}
                {profile.scholar_url && (
                  <a
                    href={profile.scholar_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-transition flex items-center justify-between gap-2 rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span className="truncate">{isBn ? 'গুগল স্কলার' : 'Google Scholar'}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                  </a>
                )}
                {profile.website && (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-transition flex items-center justify-between gap-2 rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Link2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                      <span className="truncate">{profile.website.replace(/^https?:\/\//, '')}</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                  </a>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Right Tab Content */}
        <section className="space-y-4 min-w-0">
          {activeTab === 'posts' && (
            <div className="space-y-3">
              {loadingTab ? (
                <div className="surface-card rounded-[14px] p-6 text-center text-xs text-[var(--ink-muted)]">
                  {isBn ? 'পোস্ট লোড হচ্ছে...' : 'Loading posts...'}
                </div>
              ) : posts.length === 0 ? (
                <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
                  <MessageSquare className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
                  <h3 className="font-display text-lg text-[var(--ink-primary)]">
                    {isBn ? 'এখনও কোনো পোস্ট নেই' : 'No posts yet'}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {isBn
                      ? 'এই ব্যবহারকারী এখনও কোনো কমিউনিটি পোস্ট শেয়ার করেননি।'
                      : 'Community posts shared by this user will appear here.'}
                  </p>
                </div>
              ) : (
                posts.map((post) => {
                  const textBody = post.body ?? post.caption ?? '';
                  const imgUrl = post.mediaUrl ?? post.media_url ?? post.image ?? null;
                  const ytId = post.youtubeId ?? post.youtube_id ?? null;
                  const dateLabel = (post.createdAt ?? post.created_at ?? '').slice(0, 10);
                  const tags = post.topicTags ?? post.topic_tags ?? [];
                  return (
                    <article key={post.id} className="surface-card rounded-[14px] p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                        <span>{post.tag ?? post.kind ?? (isBn ? 'পোস্ট' : 'Post')}</span>
                        <span>{dateLabel}</span>
                      </div>
                      {post.title && (
                        <h3 className="font-display text-lg text-[var(--ink-primary)]">
                          {post.title}
                        </h3>
                      )}
                      {textBody && (
                        <p className="whitespace-pre-wrap break-words text-sm text-[var(--ink-secondary)]">
                          {textBody}
                        </p>
                      )}
                      {imgUrl && (
                        <img
                          src={imgUrl}
                          alt={post.title ?? 'Post media'}
                          loading="lazy"
                          className="max-h-80 w-full rounded-[10px] object-cover border border-[var(--hairline)]"
                        />
                      )}
                      {ytId && (
                        <YouTubeEmbed
                          videoId={ytId}
                          title={textBody.slice(0, 80) || (isBn ? 'বিজ্ঞান ভিডিও' : 'Science Video')}
                        />
                      )}
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {tags.map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-[var(--bg-raised)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-ink)] border border-[var(--hairline)]"
                            >
                              #{t.replace(/^#+/, '')}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-4 pt-1 text-xs text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>{post.likes ?? 0}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>{post.comments_count ?? 0}</span>
                        </span>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'blogs' && (
            <div className="space-y-3">
              {loadingTab ? (
                <div className="surface-card rounded-[14px] p-6 text-center text-xs text-[var(--ink-muted)]">
                  {isBn ? 'ব্লগ লোড হচ্ছে...' : 'Loading blogs...'}
                </div>
              ) : blogs.length === 0 ? (
                <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
                  <FileText className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
                  <h3 className="font-display text-lg text-[var(--ink-primary)]">
                    {isBn ? 'এখনও কোনো ব্লগ প্রকাশিত হয়নি' : 'No blogs published yet'}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {isBn
                      ? 'প্রকাশিত বিজ্ঞান প্রবন্ধ ও নোট এখানে দেখা যাবে।'
                      : 'Published science essays and notes from this profile will appear here.'}
                  </p>
                </div>
              ) : (
                blogs.map((blog) => {
                  const title = isBn
                    ? blog.title_bn || blog.title_en || blog.title || ''
                    : blog.title_en || blog.title || blog.title_bn || '';
                  const excerpt = isBn
                    ? blog.excerpt_bn || blog.excerpt_en || blog.excerpt || ''
                    : blog.excerpt_en || blog.excerpt || blog.excerpt_bn || '';
                  const targetSlug = blog.slug || blog.id;
                  const statusKey = (blog.status ?? 'approved') as BlogStatusV2;
                  const statusMeta = BLOG_STATUS_META[statusKey] ?? BLOG_STATUS_META.approved;
                  return (
                    <button
                      key={blog.id}
                      type="button"
                      onClick={() => onOpenBlogPost(targetSlug)}
                      className="surface-card btn-transition block w-full rounded-[14px] p-4 sm:p-5 text-left hover:border-[var(--accent)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent-ink)]">
                            {blog.category ?? (isBn ? 'প্রবন্ধ' : 'Essay')}
                          </span>
                          {(isOwner || statusKey !== 'approved') && (
                            <span
                              className="rounded-full px-2 py-0.5 font-medium"
                              style={{
                                backgroundColor: statusMeta.bgVar,
                                color: statusMeta.colorVar,
                              }}
                            >
                              {isBn ? statusMeta.bn : statusMeta.en}
                            </span>
                          )}
                        </div>
                        <span>
                          {(blog.published_at ?? blog.created_at ?? '').slice(0, 10)}
                          {blog.read_minutes
                            ? ` · ${blog.read_minutes} ${isBn ? 'মিনিট' : 'min'}`
                            : ''}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-lg text-[var(--ink-primary)]">
                        {title}
                      </h3>
                      {excerpt && (
                        <p className="mt-1 line-clamp-2 text-xs sm:text-sm text-[var(--ink-secondary)]">
                          {excerpt}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'papers' && (
            <div className="space-y-3">
              {loadingTab ? (
                <div className="surface-card rounded-[14px] p-6 text-center text-xs text-[var(--ink-muted)]">
                  {isBn ? 'গবেষণাপত্র লোড হচ্ছে...' : 'Loading papers...'}
                </div>
              ) : papers.length === 0 ? (
                <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
                  <BookOpen className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
                  <h3 className="font-display text-lg text-[var(--ink-primary)]">
                    {isBn ? 'কোনো গবেষণাপত্র যুক্ত নেই' : 'No papers linked yet'}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {isBn
                      ? 'প্রি-প্রিন্ট, পিয়ার-রিভিউড পেপার বা নোট যুক্ত হলে এখানে দেখা যাবে।'
                      : 'Peer-reviewed papers, preprints, and reading notes will appear here.'}
                  </p>
                </div>
              ) : (
                papers.map((paper) => (
                  <article key={paper.id} className="surface-card rounded-[14px] p-4 sm:p-5 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => (onOpenPaper ? onOpenPaper(paper.id) : paper.url && window.open(paper.url, '_blank', 'noreferrer'))}
                      className="text-left font-display text-base sm:text-lg text-[var(--ink-primary)] hover:text-[var(--accent-ink)]"
                    >
                      {paper.title}
                    </button>
                    {(paper.authors || paper.journal || paper.year) && (
                      <p className="text-xs text-[var(--ink-muted)]">
                        {[paper.authors, paper.journal, paper.year].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {paper.summary && (
                      <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
                        {paper.summary}
                      </p>
                    )}
                    {(paper.url || paper.doi) && (
                      <a
                        href={paper.url || `https://doi.org/${paper.doi}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                      >
                        <span>{paper.doi ? `DOI: ${paper.doi}` : isBn ? 'পেপার পড়ুন' : 'Read paper'}</span>
                        <ExternalLink className="h-3 w-3" strokeWidth={1.7} />
                      </a>
                    )}
                  </article>
                ))
              )}
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-4">
              {!isOwner ? (
                <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
                  <Bookmark className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
                  <h3 className="font-display text-lg text-[var(--ink-primary)]">
                    {isBn ? 'সংরক্ষিত তালিকা ব্যক্তিগত' : 'Saved items are private'}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {isBn
                      ? 'কেবল প্রোফাইল মালিক নিজের সংরক্ষিত অধ্যায় ও ব্লগ দেখতে পারেন।'
                      : 'Only the profile owner can view saved chapters and articles.'}
                  </p>
                </div>
              ) : savedChapterList.length === 0 && savedBlogPosts.length === 0 && savedPapers.length === 0 ? (
                <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
                  <Bookmark className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
                  <h3 className="font-display text-lg text-[var(--ink-primary)]">
                    {isBn ? 'এখনও কিছু সংরক্ষণ করা হয়নি' : 'No saved items yet'}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {isBn
                      ? 'যেকোনো অধ্যায় বুকমার্ক বা ব্লগে স্টার দিলে এখানে জমা থাকবে।'
                      : 'Bookmark chapters, papers, or star essays to find them quickly here.'}
                  </p>
                </div>
              ) : (
                <>
                  {savedPapers.length > 0 && (
                    <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3">
                      <h3 className="font-display text-base text-[var(--ink-primary)]">
                        {isBn ? 'সংরক্ষিত গবেষণাপত্র' : 'Saved Research Papers'}
                      </h3>
                      <div className="space-y-2">
                        {savedPapers.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onOpenPaper?.(p.id)}
                            className="btn-transition flex w-full items-center justify-between gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5 text-left hover:border-[var(--accent)]"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                                {p.title}
                              </div>
                              <div className="truncate text-xs text-[var(--ink-muted)]">
                                {[p.journal, p.publishedAt?.slice(0, 10)].filter(Boolean).join(' · ')}
                              </div>
                            </div>
                            <span className="font-code text-xs text-[var(--accent-ink)] shrink-0">
                              {isBn ? 'পড়ুন' : 'Open'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {savedChapterList.length > 0 && (
                    <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3">
                      <h3 className="font-display text-base text-[var(--ink-primary)]">
                        {isBn ? 'বুকমার্ক করা অধ্যায়' : 'Bookmarked Chapters'}
                      </h3>
                      <div className="space-y-2">
                        {savedChapterList.map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => onSelectChapter(ch.id)}
                            className="btn-transition flex w-full items-center justify-between gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5 text-left hover:border-[var(--accent)]"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                                {ch.title}
                              </div>
                              <div className="truncate text-xs text-[var(--ink-muted)]">
                                {ch.subtitle}
                              </div>
                            </div>
                            <span className="font-code text-xs text-[var(--accent-ink)] shrink-0">
                              {isBn ? 'পড়ুন' : 'Open'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {savedBlogPosts.length > 0 && (
                    <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3">
                      <h3 className="font-display text-base text-[var(--ink-primary)]">
                        {isBn ? 'সংরক্ষিত ব্লগ' : 'Starred Blogs'}
                      </h3>
                      <div className="space-y-2">
                        {savedBlogPosts.map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => onOpenBlogPost(post.id)}
                            className="btn-transition block w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5 text-left hover:border-[var(--accent)]"
                          >
                            <div className="text-sm font-medium text-[var(--ink-primary)]">
                              {isBn ? post.titleBn || post.title : post.title}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--ink-muted)] line-clamp-1">
                              {isBn ? post.excerptBn || post.excerpt : post.excerpt}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'about' && (
            <div className="surface-card rounded-[16px] p-5 sm:p-6 space-y-5">
              <div>
                <h3 className="font-display text-lg text-[var(--ink-primary)]">
                  {isBn ? 'বিস্তারিত পরিচিতি' : 'About'}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {profile.bio ||
                    (isBn
                      ? 'কোনো পরিচিতি যুক্ত করা হয়নি।'
                      : 'No bio added yet.')}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 border-t border-[var(--hairline)] pt-4 text-xs sm:text-sm">
                <div className="surface-tonal rounded-[10px] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {isBn ? 'পেশার ধরন' : 'Profession Kind'}
                  </div>
                  <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    {getProfessionLabel(profile.profession_kind, isBn) || (isBn ? 'উল্লেখ নেই' : 'Not set')}
                  </div>
                </div>
                <div className="surface-tonal rounded-[10px] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {isBn ? 'পদবি' : 'Profession Title'}
                  </div>
                  <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    {profile.profession_title || (isBn ? 'উল্লেখ নেই' : 'Not set')}
                  </div>
                </div>
                <div className="surface-tonal rounded-[10px] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {isBn ? 'প্রতিষ্ঠান' : 'Institution'}
                  </div>
                  <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    {profile.institution || (isBn ? 'উল্লেখ নেই' : 'Not set')}
                  </div>
                </div>
                <div className="surface-tonal rounded-[10px] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {isBn ? 'ক্ষেত্র' : 'Field'}
                  </div>
                  <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    {profile.field || (isBn ? 'উল্লেখ নেই' : 'Not set')}
                  </div>
                </div>
                <div className="surface-tonal rounded-[10px] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">ORCID</div>
                  <div className="mt-0.5 font-code text-xs text-[var(--ink-primary)]">
                    {profile.orcid || (isBn ? 'উল্লেখ নেই' : 'Not set')}
                  </div>
                </div>
                <div className="surface-tonal rounded-[10px] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {isBn ? 'গুগল স্কলার' : 'Google Scholar'}
                  </div>
                  <div className="mt-0.5 truncate text-[var(--accent-ink)]">
                    {profile.scholar_url ? (
                      <a href={profile.scholar_url} target="_blank" rel="noreferrer" className="hover:underline">
                        {profile.scholar_url}
                      </a>
                    ) : (
                      <span className="text-[var(--ink-primary)]">{isBn ? 'উল্লেখ নেই' : 'Not set'}</span>
                    )}
                  </div>
                </div>
                <div className="surface-tonal rounded-[10px] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {isBn ? 'ওয়েবসাইট' : 'Website'}
                  </div>
                  <div className="mt-0.5 truncate text-[var(--accent-ink)]">
                    {profile.website ? (
                      <a href={profile.website} target="_blank" rel="noreferrer" className="hover:underline">
                        {profile.website}
                      </a>
                    ) : (
                      <span className="text-[var(--ink-primary)]">{isBn ? 'উল্লেখ নেই' : 'Not set'}</span>
                    )}
                  </div>
                </div>
                <div className="surface-tonal rounded-[10px] p-3">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {isBn ? 'শেখার স্তর' : 'Learner Level'}
                  </div>
                  <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    {getLearnerLevelLabel(profile.learner_level, isBn) || (isBn ? 'উল্লেখ নেই' : 'Not set')}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'learning' && (() => {
            const localMap = loadGuestNodeProgress();
            const localCompletedNodes = Object.values(localMap).filter(
              (p) => p.state === 'completed'
            ).length;
            const totalCompletedNodes = nodeProgressSummary
              ? nodeProgressSummary.completed_count
              : localCompletedNodes;
            const streakDays = nodeProgressSummary
              ? nodeProgressSummary.streak_days
              : computeLocalStreakDays(localMap);
            const badges = computeLocalBadges(localMap, completedBadgeCount);

            return (
              <div className="space-y-4">
                {/* Summary Metrics */}
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="surface-card rounded-[14px] p-4">
                    <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                      <span>{isBn ? 'সম্পন্ন অধ্যায়' : 'Chapters'}</span>
                    </div>
                    <div className="mt-1 font-code text-xl font-medium text-[var(--ink-primary)] tabular-nums">
                      {completedBadgeCount}/{chapters.length}
                    </div>
                  </div>
                  <div className="surface-card rounded-[14px] p-4">
                    <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                      <span>{isBn ? 'সম্পন্ন ধাপ' : 'Nodes Done'}</span>
                    </div>
                    <div className="mt-1 font-code text-xl font-medium text-[var(--ink-primary)] tabular-nums">
                      {isOwner ? totalCompletedNodes : 0}
                    </div>
                  </div>
                  <div className="surface-card rounded-[14px] p-4">
                    <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      <Flame className="h-3.5 w-3.5 text-[var(--accent-amber)]" strokeWidth={1.7} />
                      <span>{isBn ? 'ধারাবাহিক দিন' : 'Active Streak'}</span>
                    </div>
                    <div className="mt-1 font-code text-xl font-medium text-[var(--ink-primary)] tabular-nums">
                      {isOwner ? `${streakDays}d` : '0d'}
                    </div>
                  </div>
                  <div className="surface-card rounded-[14px] p-4">
                    <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                      <span>{isBn ? 'পড়ার সময়' : 'Reading Time'}</span>
                    </div>
                    <div className="mt-1 font-code text-xl font-medium text-[var(--ink-primary)] tabular-nums">
                      {isOwner ? formatReadingDuration(readingStats.totalSeconds, isBn) : '0s'}
                    </div>
                  </div>
                </div>

                {isOwner ? (
                  <>
                    {/* Roadmap Progress Rings */}
                    <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base text-[var(--ink-primary)]">
                          {isBn ? 'শেখার রোডম্যাপ অগ্রগতি' : 'Learning Roadmaps Progress'}
                        </h3>
                        {onOpenRoadmap && (
                          <button
                            type="button"
                            onClick={() => onOpenRoadmap('evolution-from-zero')}
                            className="text-xs font-medium text-[var(--accent-ink)] hover:underline"
                          >
                            {isBn ? 'সব রোডম্যাপ দেখুন' : 'Open Roadmaps'}
                          </button>
                        )}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {roadmapSummaries.map((rm) => (
                          <button
                            key={rm.id}
                            type="button"
                            onClick={() => onOpenRoadmap?.(rm.id)}
                            className="btn-transition flex items-center justify-between gap-3 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 text-left hover:border-[var(--accent)]"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-xs font-medium text-[var(--ink-primary)] leading-snug line-clamp-2">
                                {resolveBilingual(rm.title, isBn)}
                              </div>
                              <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                                {isBn
                                  ? `${rm.completed_count}/${rm.node_count} ধাপ`
                                  : `${rm.completed_count}/${rm.node_count} nodes`}
                              </div>
                            </div>
                            <ProgressRing
                              percent={rm.completion_pct}
                              size={48}
                              strokeWidth={4.5}
                              label={resolveBilingual(rm.title, isBn)}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Earned Badges */}
                    <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3">
                      <h3 className="font-display text-base text-[var(--ink-primary)]">
                        {isBn ? 'অর্জিত ব্যাজসমূহ' : 'Badges & Milestones'}
                      </h3>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {badges.map((badge) => (
                          <div
                            key={badge.id}
                            className="flex items-start gap-3 rounded-[10px] border p-3"
                            style={
                              badge.earned
                                ? {
                                    backgroundColor: 'var(--accent-soft)',
                                    borderColor: 'var(--accent)',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-raised)',
                                    borderColor: 'var(--hairline)',
                                    opacity: 0.65,
                                  }
                            }
                          >
                            <Award
                              className="mt-0.5 h-5 w-5 shrink-0"
                              style={{
                                color: badge.earned ? 'var(--accent)' : 'var(--ink-muted)',
                              }}
                              strokeWidth={1.8}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-[var(--ink-primary)]">
                                {isBn ? badge.labelBn : badge.labelEn}
                              </div>
                              <div className="text-[11px] text-[var(--ink-muted)]">
                                {isBn ? badge.descBn : badge.descEn}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Track Progress */}
                    <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3">
                      <h3 className="font-display text-base text-[var(--ink-primary)]">
                        {isBn ? 'বইভিত্তিক অগ্রগতি' : 'Track Progress'}
                      </h3>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {tracks.map((track) => {
                          const list = chapters.filter((c) => c.trackId === track.id);
                          const done = list.filter((c) => completedChapters.includes(c.id)).length;
                          const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
                          return (
                            <button
                              key={track.id}
                              type="button"
                              onClick={() => {
                                if (list[0]) onSelectChapter(list[0].id);
                              }}
                              className="btn-transition rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 text-left hover:border-[var(--accent)]"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-[var(--ink-primary)] truncate">
                                  {isBn ? track.title : track.englishTitle}
                                </span>
                                <span className="font-code text-[11px] text-[var(--ink-muted)] shrink-0 tabular-nums">
                                  {done}/{list.length} ({pct}%)
                                </span>
                              </div>
                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                                <div
                                  className="h-full rounded-full"
                                  style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quiz History */}
                    <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3">
                      <h3 className="font-display text-base text-[var(--ink-primary)]">
                        {isBn ? 'কুইজ ইতিহাস' : 'Quiz History'}
                      </h3>
                      {quizHistory.length === 0 ? (
                        <p className="text-xs text-[var(--ink-muted)]">
                          {isBn
                            ? 'এখনও কোনো অধ্যায়ের কুইজ দেওয়া হয়নি।'
                            : 'No quiz attempts yet. Complete a chapter quiz to track your score.'}
                        </p>
                      ) : (
                        <div className="divide-y divide-[var(--hairline)]">
                          {quizHistory.map(({ chapterId, chapter, result }) => {
                            const pct = Math.round((result.score / result.total) * 100);
                            return (
                              <button
                                key={chapterId}
                                type="button"
                                onClick={() => onSelectChapter(chapterId)}
                                className="btn-transition flex w-full items-center justify-between gap-3 py-2.5 text-left hover:text-[var(--accent-ink)]"
                              >
                                <div className="min-w-0">
                                  <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                                    {chapter?.title ?? chapterId}
                                  </div>
                                </div>
                                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-code text-xs text-[var(--accent-ink)] tabular-nums shrink-0">
                                  {result.score}/{result.total} ({pct}%)
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
                    <GraduationCap className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
                    <h3 className="font-display text-lg text-[var(--ink-primary)]">
                      {isBn
                        ? `${completedBadgeCount}টি অধ্যায় সম্পন্ন করেছেন`
                        : `${completedBadgeCount} chapters completed`}
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {isBn
                        ? 'বিস্তারিত কুইজ ও পড়ার ইতিহাস কেবল প্রোফাইল মালিক দেখতে পারেন।'
                        : 'Detailed quiz attempts and reading history are visible only to the owner.'}
                    </p>
                  </div>
                )}
              </div>
            );
          })()}
        </section>
      </div>

      {/* Edit Profile Modal for Owner */}
      {isOwner && editOpen && (
        <EditProfileModal
          profile={profile}
          isBn={isBn}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            setProfile((prev) => ({
              ...(prev ?? updated),
              ...updated,
            }));
            setLang(updated.preferred_lang);
            setEditOpen(false);
            const nextHandle = normalizeCleanHandle(updated.handle);
            if (nextHandle && nextHandle !== cleanHandle) {
              onNavigateProfile(nextHandle);
            }
          }}
          updateMyProfile={updateMyProfile}
          onTriggerAvatarUpload={() => avatarInputRef.current?.click()}
          onTriggerCoverUpload={() => coverInputRef.current?.click()}
          uploadingAvatar={uploadingAvatar}
          uploadingCover={uploadingCover}
        />
      )}
    </div>
  );
}

interface EditProfileModalProps {
  profile: ProfileData;
  isBn: boolean;
  onClose: () => void;
  onSaved: (updated: ProfileData) => void;
  updateMyProfile: (
    patch: Parameters<ReturnType<typeof useAuth>['updateMyProfile']>[0]
  ) => ReturnType<ReturnType<typeof useAuth>['updateMyProfile']>;
  onTriggerAvatarUpload: () => void;
  onTriggerCoverUpload: () => void;
  uploadingAvatar: boolean;
  uploadingCover: boolean;
}

function EditProfileModal({
  profile,
  isBn,
  onClose,
  onSaved,
  updateMyProfile,
  onTriggerAvatarUpload,
  onTriggerCoverUpload,
  uploadingAvatar,
  uploadingCover,
}: EditProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [handle, setHandle] = useState(normalizeCleanHandle(profile.handle));
  const [bio, setBio] = useState(profile.bio ?? '');
  const [professionKind, setProfessionKind] = useState<ProfessionKind>(
    profile.profession_kind ?? 'curious_learner'
  );
  const [professionTitle, setProfessionTitle] = useState(profile.profession_title ?? '');
  const [institution, setInstitution] = useState(profile.institution ?? '');
  const [field, setField] = useState(profile.field ?? '');
  const [orcid, setOrcid] = useState(profile.orcid ?? '');
  const [scholarUrl, setScholarUrl] = useState(profile.scholar_url ?? '');
  const [website, setWebsite] = useState(profile.website ?? '');
  const [learnerLevel, setLearnerLevel] = useState<LearnerLevel>(
    profile.learner_level ?? 'beginner'
  );
  const [preferredLang, setPreferredLang] = useState<Language>(profile.preferred_lang ?? 'en');
  const [interests, setInterests] = useState<string[]>(profile.interests ?? []);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const toggleInterest = (val: string) => {
    setInterests((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeCleanHandle(handle);
    if (!displayName.trim()) {
      setErrorMsg(isBn ? 'দয়া করে আপনার নাম লিখুন।' : 'Display name is required.');
      return;
    }
    if (clean.length < 3 || clean.length > 30) {
      setErrorMsg(
        isBn
          ? 'হ্যান্ডেল ৩ থেকে ৩০ অক্ষরের হতে হবে।'
          : 'Handle must be 3 to 30 characters.'
      );
      return;
    }
    if (bio.length > 500) {
      setErrorMsg(isBn ? 'পরিচিতি সর্বোচ্চ ৫০০ অক্ষরের হতে পারবে।' : 'Bio cannot exceed 500 characters.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const res = await updateMyProfile({
        display_name: displayName.trim(),
        handle: clean,
        bio: bio.trim().slice(0, 500),
        profession_kind: professionKind,
        profession_title: professionTitle.trim() || null,
        institution: institution.trim() || null,
        field: field.trim() || null,
        orcid: orcid.trim() || null,
        scholar_url: scholarUrl.trim() || null,
        website: website.trim() || null,
        learner_level: learnerLevel,
        preferred_lang: preferredLang,
        interests,
      });

      if (!res.ok) {
        setErrorMsg(
          res.error ?? (isBn ? 'সংরক্ষণ করা যায়নি।' : 'Could not update profile.')
        );
        return;
      }

      onSaved(
        res.profile ?? {
          ...profile,
          display_name: displayName.trim(),
          handle: clean,
          bio: bio.trim().slice(0, 500),
          profession_kind: professionKind,
          profession_title: professionTitle.trim() || null,
          institution: institution.trim() || null,
          field: field.trim() || null,
          orcid: orcid.trim() || null,
          scholar_url: scholarUrl.trim() || null,
          website: website.trim() || null,
          learner_level: learnerLevel,
          preferred_lang: preferredLang,
          interests,
        }
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'প্রোফাইল সম্পাদনা' : 'Edit Profile'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="surface-card flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[18px]"
        style={{ boxShadow: 'var(--shadow-popover)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-3.5">
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'প্রোফাইল সম্পাদনা করুন' : 'Edit Profile'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করো' : 'Close'}
            className="btn-transition flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)]"
          >
            <X className="h-4 w-4" strokeWidth={1.7} />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Media upload triggers */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={onTriggerAvatarUpload}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
            >
              <Camera className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
              <span>{uploadingAvatar ? (isBn ? 'আপলোড হচ্ছে...' : 'Uploading...') : isBn ? 'প্রোফাইল ছবি আপলোড' : 'Change Avatar'}</span>
            </button>
            <button
              type="button"
              disabled={uploadingCover}
              onClick={onTriggerCoverUpload}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
            >
              <Camera className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
              <span>{uploadingCover ? (isBn ? 'আপলোড হচ্ছে...' : 'Uploading...') : isBn ? 'কভার ছবি আপলোড' : 'Change Cover'}</span>
            </button>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'নাম' : 'Display Name'}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'হ্যান্ডেল' : '@handle'}
              </label>
              <input
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(normalizeCleanHandle(e.target.value))}
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 font-code text-sm text-[var(--ink-primary)] hairline-all"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label className="font-medium text-[var(--ink-secondary)]">
                {isBn ? 'পরিচিতি (Bio)' : 'Bio'}
              </label>
              <span className="font-code text-[11px] text-[var(--ink-muted)]">
                {bio.length}/500
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-sm text-[var(--ink-primary)] hairline-all"
            />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'পেশার ধরন' : 'Profession Kind'}
              </label>
              <select
                value={professionKind}
                onChange={(e) => setProfessionKind(e.target.value as ProfessionKind)}
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
              >
                {PROFESSION_KIND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isBn ? opt.labelBn : opt.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'পদবি' : 'Profession Title'}
              </label>
              <input
                type="text"
                value={professionTitle}
                onChange={(e) => setProfessionTitle(e.target.value)}
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'প্রতিষ্ঠান' : 'Institution'}
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'গবেষণার ক্ষেত্র' : 'Field'}
              </label>
              <input
                type="text"
                value={field}
                onChange={(e) => setField(e.target.value)}
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">ORCID</label>
              <input
                type="text"
                value={orcid}
                onChange={(e) => setOrcid(e.target.value)}
                placeholder="0000-0000-0000-0000"
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 font-code text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'গুগল স্কলার URL' : 'Google Scholar URL'}
              </label>
              <input
                type="url"
                value={scholarUrl}
                onChange={(e) => setScholarUrl(e.target.value)}
                placeholder="https://scholar.google.com/..."
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'ওয়েবসাইট' : 'Website'}
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'শেখার স্তর' : 'Learner Level'}
              </label>
              <select
                value={learnerLevel}
                onChange={(e) => setLearnerLevel(e.target.value as LearnerLevel)}
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
              >
                {LEARNER_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isBn ? opt.labelBn : opt.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'পছন্দের ভাষা' : 'Preferred Language'}
              </label>
              <select
                value={preferredLang}
                onChange={(e) => setPreferredLang(e.target.value as Language)}
                className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
              >
                <option value="en">English (EN)</option>
                <option value="bn">বাংলা (BN)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--ink-secondary)]">
              {isBn ? 'আগ্রহের বিষয়' : 'Interests'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((opt) => {
                const selected = interests.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleInterest(opt.value)}
                    className="btn-transition inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium"
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--accent)',
                            borderColor: 'var(--accent)',
                            color: 'var(--on-accent)',
                          }
                        : {
                            backgroundColor: 'var(--bg-raised)',
                            borderColor: 'var(--hairline)',
                            color: 'var(--ink-secondary)',
                          }
                    }
                  >
                    {selected && <Check className="h-3 w-3" strokeWidth={2.2} />}
                    <span>{isBn ? opt.labelBn : opt.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-[var(--semantic-neg)]">{errorMsg}</p>
          )}

          <div className="flex justify-end gap-2 border-t border-[var(--hairline)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-transition h-9 rounded-[8px] border border-[var(--hairline)] px-4 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
            >
              {isBn ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-transition h-9 rounded-[8px] px-5 text-xs font-medium disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              {saving
                ? isBn
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Saving...'
                : isBn
                  ? 'পরিবর্তন সংরক্ষণ করুন'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Local (no-server) mode keeps photos with the profile as a downscaled JPEG data URL. */
async function imageFileToDataUrl(file: File, maxSide: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
