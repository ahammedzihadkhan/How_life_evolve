import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ProofSectionTab } from './components/EvolutionProofView';
import { type TreeRoomTab } from './components/TreeRoomView';
import { type GossipTopicId } from './data/evolutionGossipStories';
import { getEvo101Units } from './content/loader';
import { HomePage } from './components/HomePage';
import { MobileBottomNav } from './components/MobileBottomNav';
import { SidebarToc, type TocChapter } from './components/SidebarToc';
import { DnaLoader } from './components/DnaLoader';
import { SiteFooter } from './components/SiteFooter';
import { TopBar } from './components/TopBar';
import { AuthContext, GUEST_ACTOR, type ActiveActor } from './context/AuthContext';
import { LanguageContext } from './context/LanguageContext';
import { BLOG_POSTS, type BlogPost } from './data/blogPosts';
import {
  apiAddComment,
  apiDecideAdminBlog,
  apiDeleteBlog,
  apiFetchBlogs,
  apiFetchChapterOverrides,
  apiFetchEngagements,
  apiFetchNotifications,
  apiHealth,
  apiListProfiles,
  apiLoadProgress,
  apiLogin,
  apiLogout,
  apiMe,
  apiPublishBlog,
  apiRegister,
  apiSaveProgress,
  apiSaveReadingTime,
  apiSwitchDemoAccount,
  apiToggleReaction,
  apiUpdateChapter,
  apiUpdateMyProfile,
  applyChapterOverride,
  setApiToken,
  type ChapterCmsPatch,
  type ChapterOverride,
} from './db/apiClient';
import {
  supabase,
  supabaseSignIn,
  supabaseSignInWithGoogle,
  supabaseSignUp,
} from './db/supabaseClient';
import { useCinematicScroll } from './hooks/useCinematicScroll';
import { ALL_CHAPTERS } from './data/chapters';
import { TRACKS } from './data/tracks';
import {
  normalizeCleanHandle,
  type LearnerLevel,
  type ProfessionKind,
  type ProfileData,
  type ProfilePatchPayload,
} from './types/profile';
import type {
  ChapterData,
  DepthMode,
  Language,
  PostEngagement,
  QuizResult,
  ReadingStats,
  TrackId,
  TrackMeta,
  UserAccount,
  UserProgress,
  UserRole,
} from './types/textbook';
import {
  buildRouteHash,
  buildRoutePath,
  parseHashRoute,
  parsePathRoute,
  readInitialRoute,
  type AppViewMode,
  type ParsedRoute,
} from './utils/router';

const AdminPanelView = lazy(() =>
  import('./components/AdminPanelView').then((m) => ({ default: m.AdminPanelView }))
);
const AuthPage = lazy(() =>
  import('./components/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const OnboardingView = lazy(() =>
  import('./components/OnboardingView').then((m) => ({ default: m.OnboardingView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const RoadmapView = lazy(() =>
  import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView }))
);
const SocialFeedView = lazy(() =>
  import('./components/SocialFeedView').then((m) => ({ default: m.SocialFeedView }))
);
const NotificationsView = lazy(() =>
  import('./components/NotificationsView').then((m) => ({ default: m.NotificationsView }))
);
const AuthorBlogDashboard = lazy(() =>
  import('./components/AuthorBlogDashboard').then((m) => ({ default: m.AuthorBlogDashboard }))
);
const PapersView = lazy(() =>
  import('./components/PapersView').then((m) => ({ default: m.PapersView }))
);
const SavedView = lazy(() =>
  import('./components/SavedView').then((m) => ({ default: m.SavedView }))
);
const BlogArchiveView = lazy(() =>
  import('./components/BlogArchiveView').then((m) => ({ default: m.BlogArchiveView }))
);
const ChapterView = lazy(() =>
  import('./components/ChapterView').then((m) => ({ default: m.ChapterView }))
);
const CourseVisualMap = lazy(() =>
  import('./components/CourseVisualMap').then((m) => ({ default: m.CourseVisualMap }))
);
const EvolutionProofView = lazy(() =>
  import('./components/EvolutionProofView').then((m) => ({ default: m.EvolutionProofView }))
);
const EvolutionGossipView = lazy(() =>
  import('./components/EvolutionGossipView').then((m) => ({ default: m.EvolutionGossipView }))
);
const Evolution101View = lazy(() =>
  import('./components/Evolution101View').then((m) => ({ default: m.Evolution101View }))
);
const TreeRoomView = lazy(() =>
  import('./components/TreeRoomView').then((m) => ({ default: m.TreeRoomView }))
);
const TeachLearnView = lazy(() =>
  import('./components/TeachLearnView').then((m) => ({ default: m.TeachLearnView }))
);
const EvolutionCommonsView = lazy(() =>
  import('./components/EvolutionCommonsView').then((m) => ({
    default: m.EvolutionCommonsView,
  }))
);
const BooksLibraryView = lazy(() =>
  import('./components/BooksLibraryView').then((m) => ({
    default: m.BooksLibraryView,
  }))
);

interface BnLocalizationBundle {
  getLocalizedChapter: (chapter: ChapterData, lang: Language) => ChapterData;
  getLocalizedTrack: (track: TrackMeta, lang: Language) => TrackMeta;
}
import {
  loadAccounts,
  loadActiveUserId,
  loadCustomPosts,
  loadEngagements,
  loadReadingStats,
  loadUserProgress,
  saveAccounts,
  saveActiveUserId,
  saveCustomPosts,
  saveEngagements,
  saveReadingStats,
  saveUserProgress,
} from './utils/authStorage';
import { loadProgress, saveProgress } from './utils/storage';

function actorToAccount(signed: ActiveActor): UserAccount {
  return {
    ...signed,
    role: signed.role === 'visitor' ? 'member' : signed.role,
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

const EMPTY_ENGAGEMENT: PostEngagement = {
  likes: 0,
  stars: 0,
  likedByUserIds: [],
  starredByUserIds: [],
  comments: [],
};

export function App() {
  const [accounts, setAccounts] = useState<UserAccount[]>(() => loadAccounts());
  const [activeUserId, setActiveUserId] = useState<string | null>(() => loadActiveUserId());
  const [customPosts, setCustomPosts] = useState<BlogPost[]>(() => loadCustomPosts());
  const [engagements, setEngagements] = useState<Record<string, PostEngagement>>(() =>
    loadEngagements()
  );

  const actor: ActiveActor = useMemo(() => {
    if (!activeUserId) return GUEST_ACTOR;
    const found = accounts.find((a) => a.id === activeUserId);
    if (!found) return GUEST_ACTOR;
    return {
      id: found.id,
      name: found.name,
      handle: found.handle,
      bio: found.bio,
      avatarColor: found.avatarColor,
      avatarUrl: found.avatarUrl ?? null,
      coverUrl: found.coverUrl ?? null,
      isVerifiedResearcher: Boolean(found.isVerifiedResearcher),
      professionKind: (found.professionKind as ProfessionKind | null) ?? null,
      professionTitle: found.professionTitle ?? null,
      institution: found.institution ?? null,
      field: found.field ?? null,
      orcid: found.orcid ?? null,
      scholarUrl: found.scholarUrl ?? null,
      website: found.website ?? null,
      learnerLevel: (found.learnerLevel as LearnerLevel | null) ?? null,
      interests: found.interests ?? [],
      preferredLang: found.preferredLang,
      email: found.email,
      role: found.role,
    };
  }, [accounts, activeUserId]);

  const initialRoute = useMemo(() => readInitialRoute(), []);

  const [progress, setProgress] = useState<UserProgress>(() => {
    const base = activeUserId ? loadUserProgress(activeUserId) : loadProgress();
    if (initialRoute?.chapterId) {
      const target = ALL_CHAPTERS.find((c) => c.id === initialRoute.chapterId);
      if (target) {
        return { ...base, activeChapterId: target.id, activeTrack: target.trackId };
      }
    }
    const resolved = ALL_CHAPTERS.find((c) => c.id === base.activeChapterId) ?? ALL_CHAPTERS[0];
    return resolved
      ? { ...base, activeChapterId: resolved.id, activeTrack: resolved.trackId }
      : base;
  });
  const [readingStats, setReadingStats] = useState<ReadingStats>(() =>
    loadReadingStats(activeUserId ?? 'visitor')
  );
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isFloatingSidebarOpen, setIsFloatingSidebarOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<AppViewMode>(() => initialRoute?.viewMode ?? 'home');
  const [activeProfileHandle, setActiveProfileHandle] = useState<string>(
    () => initialRoute?.handle ?? ''
  );
  const [activeRoadmapId, setActiveRoadmapId] = useState<string>(
    () => initialRoute?.roadmapId ?? 'evolution-from-zero'
  );
  const [activeAdminSection, setActiveAdminSection] = useState<
    'blogs' | 'reports' | 'users' | undefined
  >(() => initialRoute?.adminSection);
  const [activePaperId, setActivePaperId] = useState<string | null>(
    () => initialRoute?.paperId ?? null
  );
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [activeBlogId, setActiveBlogId] = useState<string | null>(() => initialRoute?.blogId ?? null);
  const [proofTab, setProofTab] = useState<ProofSectionTab>(() => initialRoute?.proofTab ?? 'stage0');
  const [evo101Unit, setEvo101Unit] = useState<string>(() => initialRoute?.evo101Unit ?? 'intro');
  const [treeRoomTab, setTreeRoomTab] = useState<TreeRoomTab>(() => initialRoute?.treeRoomTab ?? 'primer');
  const [gossipTopicId, setGossipTopicId] = useState<GossipTopicId>(
    () => initialRoute?.gossipTopicId ?? 'genetic-drift'
  );
  const [bnBundle, setBnBundle] = useState<BnLocalizationBundle | null>(null);
  const [liveDbMode, setLiveDbMode] = useState<'api' | 'local'>('local');
  const [syncNotice, setSyncNotice] = useState('');
  const supabaseUserRef = useRef<string | null>(null);
  /** The editor keeps its temporary post id after the server assigns a slug. */
  const blogSlugRef = useRef<Record<string, string>>({});
  const [isRefreshingPosts, setIsRefreshingPosts] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => Date.now());

  const [chapterOverrides, setChapterOverrides] = useState<ChapterOverride[]>([]);
  const skipHashPushRef = useRef(false);

  const lang: Language = progress.language === 'bn' ? 'bn' : 'en';
  useCinematicScroll(`${viewMode}-${progress.activeChapterId}-${activeBlogId ?? ''}-${lang}`);

  useEffect(() => {
    setIsFloatingSidebarOpen(false);
  }, [viewMode]);

  const allPosts = useMemo(() => {
    const customApproved = customPosts.filter((p) => (p.status ?? 'approved') === 'approved');
    const seen = new Set(customApproved.map((p) => p.id));
    const merged = [...customApproved, ...BLOG_POSTS.filter((p) => !seen.has(p.id))];
    return merged.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [customPosts]);

  const refreshPosts = useCallback(async () => {
    setIsRefreshingPosts(true);
    try {
      const remotePosts = liveDbMode === 'api' ? await apiFetchBlogs() : [];
      if (remotePosts.length > 0) {
        setCustomPosts((prev) => {
          const seen = new Set(remotePosts.map((r) => r.id));
          return [...remotePosts, ...prev.filter((p) => !seen.has(p.id))];
        });
      }
      setLastRefreshedAt(Date.now());
    } finally {
      setIsRefreshingPosts(false);
    }
  }, [liveDbMode]);

  // Live active Reading Time tracker (increments every 5s when reading a chapter or blog post)
  useEffect(() => {
    if (viewMode !== 'chapter' && viewMode !== 'blog') return;
    const itemKey =
      viewMode === 'chapter'
        ? progress.activeChapterId
        : activeBlogId ?? allPosts[0]?.id ?? 'blog';
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setReadingStats((prev) => {
        const next: ReadingStats = {
          totalSeconds: prev.totalSeconds + 5,
          byItemSeconds: {
            ...prev.byItemSeconds,
            [itemKey]: (prev.byItemSeconds[itemKey] ?? 0) + 5,
          },
        };
        saveReadingStats(actor.id, next);
        if (liveDbMode === 'api' && actor.role !== 'visitor' && next.totalSeconds % 15 === 0) {
          void apiSaveReadingTime(itemKey, next.byItemSeconds[itemKey]);
        }
        return next;
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [viewMode, progress.activeChapterId, activeBlogId, allPosts, actor.id, actor.role, liveDbMode]);

  useEffect(() => {
    if (lang !== 'bn' || bnBundle) return;
    let cancelled = false;
    Promise.all([import('./data/bn'), import('./data/bn/tracks')]).then(([chMod, trMod]) => {
      if (!cancelled) {
        setBnBundle({
          getLocalizedChapter: chMod.getLocalizedChapter,
          getLocalizedTrack: trMod.getLocalizedTrack,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [lang, bnBundle]);

  // Sync React state -> clean path URL (/u/:handle, /onboarding) or shareable hash URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (skipHashPushRef.current) {
      skipHashPushRef.current = false;
      return;
    }
    const route: ParsedRoute =
      viewMode === 'chapter'
        ? { viewMode: 'chapter', chapterId: progress.activeChapterId }
        : viewMode === 'blog'
          ? { viewMode: 'blog', blogId: activeBlogId }
          : viewMode === 'proof'
            ? { viewMode: 'proof', proofTab }
            : viewMode === 'evo101'
              ? { viewMode: 'evo101', evo101Unit }
              : viewMode === 'treeroom'
                ? { viewMode: 'treeroom', treeRoomTab }
                : viewMode === 'gossip'
                  ? { viewMode: 'gossip', gossipTopicId }
                  : viewMode === 'profile'
                    ? { viewMode: 'profile', handle: activeProfileHandle }
                    : viewMode === 'roadmaps'
                      ? { viewMode: 'roadmaps', roadmapId: activeRoadmapId }
                      : viewMode === 'papers'
                        ? { viewMode: 'papers', paperId: activePaperId }
                        : viewMode === 'admin' && activeAdminSection
                          ? { viewMode: 'admin', adminSection: activeAdminSection }
                          : { viewMode };

    const cleanPath = buildRoutePath(route);
    if (cleanPath) {
      if (window.location.pathname !== cleanPath || window.location.hash) {
        window.history.pushState(null, '', cleanPath);
      }
      return;
    }

    const nextHash = buildRouteHash(route);
    const leavingPathRoute =
      window.location.pathname.startsWith('/u/') ||
      window.location.pathname.startsWith('/onboarding') ||
      window.location.pathname.startsWith('/roadmaps') ||
      window.location.pathname.startsWith('/feed') ||
      window.location.pathname.startsWith('/papers') ||
      window.location.pathname.startsWith('/saved') ||
      window.location.pathname.startsWith('/notifications') ||
      window.location.pathname.startsWith('/admin/');
    if (leavingPathRoute) {
      window.history.pushState(null, '', `/${nextHash}`);
    } else if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
  }, [
    viewMode,
    progress.activeChapterId,
    activeBlogId,
    proofTab,
    evo101Unit,
    treeRoomTab,
    gossipTopicId,
    activeProfileHandle,
    activeRoadmapId,
    activePaperId,
    activeAdminSection,
    allPosts,
  ]);

  // Sync browser Back/Forward hash & path navigation -> React state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const applyParsedRoute = (parsed: ParsedRoute | null) => {
      if (!parsed) {
        skipHashPushRef.current = true;
        setViewMode('home');
        return;
      }
      skipHashPushRef.current = true;
      setViewMode(parsed.viewMode);
      if (parsed.viewMode === 'chapter' && parsed.chapterId) {
        const target = ALL_CHAPTERS.find((c) => c.id === parsed.chapterId);
        if (target) {
          setProgress((prev) => ({
            ...prev,
            activeChapterId: target.id,
            activeTrack: target.trackId,
          }));
        }
      } else if (parsed.viewMode === 'blog') {
        setActiveBlogId(parsed.blogId ?? null);
      } else if (parsed.viewMode === 'proof' && parsed.proofTab) {
        setProofTab(parsed.proofTab);
      } else if (parsed.viewMode === 'evo101' && parsed.evo101Unit) {
        setEvo101Unit(parsed.evo101Unit);
      } else if (parsed.viewMode === 'treeroom' && parsed.treeRoomTab) {
        setTreeRoomTab(parsed.treeRoomTab);
      } else if (parsed.viewMode === 'gossip' && parsed.gossipTopicId) {
        setGossipTopicId(parsed.gossipTopicId);
      } else if (parsed.viewMode === 'profile' && parsed.handle) {
        setActiveProfileHandle(parsed.handle);
      } else if (parsed.viewMode === 'roadmaps') {
        if (parsed.roadmapId) setActiveRoadmapId(parsed.roadmapId);
      } else if (parsed.viewMode === 'papers') {
        setActivePaperId(parsed.paperId ?? null);
      } else if (parsed.viewMode === 'admin') {
        setActiveAdminSection(parsed.adminSection);
      }
    };

    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      if (parsed) {
        const cleanPath = buildRoutePath(parsed);
        if (cleanPath) {
          window.history.replaceState(null, '', cleanPath);
        }
      }
      applyParsedRoute(parsed);
    };

    const onPopState = () => {
      if (window.location.hash) {
        applyParsedRoute(parseHashRoute(window.location.hash));
      } else if (window.location.pathname && window.location.pathname !== '/') {
        applyParsedRoute(parsePathRoute(window.location.pathname));
      } else {
        applyParsedRoute(null);
      }
    };

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (progress.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = lang;
    root.style.removeProperty('font-size');
    root.style.setProperty('--content-text-scale', (progress.fontSize / 12).toFixed(4));
    root.style.setProperty('--content-font-size', `${progress.fontSize}px`);
    root.style.setProperty('--graphics-scale', String(progress.graphicsScale ?? 0.85));
    document.title = 'How Life Evolves';
    if (actor.role === 'visitor') {
      saveProgress(progress);
    } else {
      saveUserProgress(actor.id, progress);
    }
  }, [progress, lang, actor.id, actor.role, viewMode, activeBlogId, allPosts]);

  const notifySyncError = useCallback(
    (reason?: string) => {
      const base = lang === 'bn' ? 'সংরক্ষণ করা যায়নি।' : 'That was not saved.';
      setSyncNotice(reason ? `${base} ${reason}` : base);
    },
    [lang]
  );

  useEffect(() => {
    if (!syncNotice) return;
    const timer = window.setTimeout(() => setSyncNotice(''), 7000);
    return () => window.clearTimeout(timer);
  }, [syncNotice]);

  /** Undo an optimistic change and tell the user when the server rejects it. */
  const saveRemote = (request: Promise<{ ok: boolean; error?: string }>, undo?: () => void) => {
    void request.then((res) => {
      if (res.ok) return;
      undo?.();
      notifySyncError(res.error);
    });
  };

  const mergeRemotePosts = (remote: BlogPost[]) => {
    if (remote.length === 0) return;
    const ids = new Set(remote.map((r) => r.id));
    setCustomPosts((prev) => [...remote, ...prev.filter((p) => !ids.has(p.id))]);
  };

  const signInActor = (signed: ActiveActor) => {
    setAccounts((prev) => [actorToAccount(signed), ...prev.filter((a) => a.id !== signed.id)]);
    switchActorSession(signed.id, true);
  };

  // Use the API when it is reachable; otherwise the site runs from this browser's storage.
  useEffect(() => {
    let cancelled = false;
    void apiHealth().then(async (alive) => {
      if (cancelled || !alive) return;
      setLiveDbMode('api');
      const [meActor, profiles, blogs, remoteEng] = await Promise.all([
        apiMe(),
        apiListProfiles(),
        apiFetchBlogs(),
        apiFetchEngagements(),
      ]);
      if (cancelled) return;

      if (profiles.length > 0) setAccounts(profiles);
      mergeRemotePosts(blogs);
      setEngagements((prev) => ({ ...prev, ...remoteEng }));
      if (meActor) {
        signInActor(meActor);
        if (!normalizeCleanHandle(meActor.handle)) setViewMode('onboarding');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Supabase only proves who the user is; its token is then used for every API call.
  useEffect(() => {
    if (!supabase || liveDbMode !== 'api') return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        supabaseUserRef.current = null;
        switchActorSession(null);
        return;
      }
      if (!session) return;
      setApiToken(session.access_token);
      if (supabaseUserRef.current === session.user.id) return;
      supabaseUserRef.current = session.user.id;
      void apiMe().then((signed) => {
        if (!signed) return;
        signInActor(signed);
        if (!normalizeCleanHandle(signed.handle)) setViewMode('onboarding');
      });
    });
    return () => data.subscription.unsubscribe();
  }, [liveDbMode]);

  // Admin chapter edits for the current language
  useEffect(() => {
    if (liveDbMode !== 'api') return;
    let cancelled = false;
    void apiFetchChapterOverrides(lang).then((overrides) => {
      if (!cancelled) setChapterOverrides(overrides);
    });
    return () => {
      cancelled = true;
    };
  }, [liveDbMode, lang]);

  // Debounced progress sync for signed-in users
  useEffect(() => {
    if (liveDbMode !== 'api' || actor.role === 'visitor') return;
    const timer = window.setTimeout(() => {
      void apiSaveProgress(progress);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [liveDbMode, actor.id, actor.role, progress]);

  const switchActorSession = (nextUserId: string | null, fromApi = liveDbMode === 'api') => {
    setActiveUserId(nextUserId);
    saveActiveUserId(nextUserId);
    setProgress((prev) => {
      const loaded = nextUserId ? loadUserProgress(nextUserId) : loadProgress();
      return { ...loaded, language: prev.language, theme: prev.theme };
    });
    setReadingStats(loadReadingStats(nextUserId ?? 'visitor'));
    if (fromApi && nextUserId) {
      void Promise.all([apiLoadProgress(), apiFetchEngagements()]).then(([loaded, remoteEng]) => {
        if (loaded) {
          setProgress((prev) => ({
            ...loaded.progress,
            language: prev.language,
            theme: prev.theme,
          }));
          setReadingStats(loaded.readingStats);
        }
        setEngagements((prev) => ({ ...prev, ...remoteEng }));
      });
    }
  };

  const loginWithGoogle = supabaseSignInWithGoogle;

  const updateMyProfile = async (
    patch: ProfilePatchPayload
  ): Promise<{ ok: boolean; profile?: ProfileData; error?: string }> => {
    if (actor.role === 'visitor') {
      return { ok: false, error: 'Please sign in first.' };
    }

    const applyLocalPatch = (updated?: ProfileData) => {
      const cleanHandle = normalizeCleanHandle(updated?.handle ?? patch.handle ?? actor.handle);
      setAccounts((prev) => {
        const next = prev.map((a) =>
          a.id === actor.id
            ? {
                ...a,
                name: updated?.display_name ?? patch.display_name ?? a.name,
                handle: cleanHandle ? `@${cleanHandle}` : a.handle,
                bio: updated?.bio ?? patch.bio ?? a.bio,
                avatarUrl: updated?.avatar_url ?? patch.avatar_url ?? a.avatarUrl,
                coverUrl: updated?.cover_url ?? patch.cover_url ?? a.coverUrl,
                professionKind:
                  updated?.profession_kind ?? patch.profession_kind ?? a.professionKind,
                professionTitle:
                  updated?.profession_title ?? patch.profession_title ?? a.professionTitle,
                institution: updated?.institution ?? patch.institution ?? a.institution,
                field: updated?.field ?? patch.field ?? a.field,
                orcid: updated?.orcid ?? patch.orcid ?? a.orcid,
                scholarUrl: updated?.scholar_url ?? patch.scholar_url ?? a.scholarUrl,
                website: updated?.website ?? patch.website ?? a.website,
                learnerLevel: updated?.learner_level ?? patch.learner_level ?? a.learnerLevel,
                interests: updated?.interests ?? patch.interests ?? a.interests,
                preferredLang: updated?.preferred_lang ?? patch.preferred_lang ?? a.preferredLang,
              }
            : a
        );
        saveAccounts(next);
        return next;
      });
    };

    if (liveDbMode === 'api') {
      const res = await apiUpdateMyProfile(patch);
      if (res.ok) {
        applyLocalPatch(res.profile);
        return res;
      }
      return res;
    }

    // Local mode fallback
    const cleanHandle = normalizeCleanHandle(patch.handle ?? actor.handle);
    const localProfile: ProfileData = {
      id: actor.id,
      handle: cleanHandle,
      display_name: patch.display_name ?? actor.name,
      bio: (patch.bio ?? actor.bio ?? '').slice(0, 500),
      avatar_url: patch.avatar_url ?? actor.avatarUrl ?? null,
      cover_url: patch.cover_url ?? actor.coverUrl ?? null,
      avatar_color: actor.avatarColor ?? '#0f766e',
      role: actor.role,
      is_verified_researcher: Boolean(actor.isVerifiedResearcher),
      profession_kind: patch.profession_kind ?? actor.professionKind ?? null,
      profession_title: patch.profession_title ?? actor.professionTitle ?? null,
      institution: patch.institution ?? actor.institution ?? null,
      field: patch.field ?? actor.field ?? null,
      orcid: patch.orcid ?? actor.orcid ?? null,
      scholar_url: patch.scholar_url ?? actor.scholarUrl ?? null,
      website: patch.website ?? actor.website ?? null,
      learner_level: patch.learner_level ?? actor.learnerLevel ?? null,
      interests: patch.interests ?? actor.interests ?? [],
      preferred_lang: patch.preferred_lang ?? actor.preferredLang ?? lang,
      followers_count: 0,
      following_count: 0,
      completed_chapters_count: progress.completedChapters.filter((id) => !id.startsWith('evo101:')).length,
    };
    applyLocalPatch(localProfile);
    return { ok: true, profile: localProfile };
  };

  /** Turn a Supabase session into a signed-in API user. */
  const adoptSupabaseSession = async (session: {
    token?: string;
    userId?: string;
    error?: string;
  }): Promise<{ ok: boolean; actor?: ActiveActor; error?: string }> => {
    if (!session.token) return { ok: false, error: session.error };
    supabaseUserRef.current = session.userId ?? null;
    setApiToken(session.token);
    const signed = await apiMe();
    return signed ? { ok: true, actor: signed } : { ok: false, error: 'Profile not found.' };
  };

  const loginWithCredentials = async (email: string, password: string) => {
    if (liveDbMode === 'api') {
      const remote = supabase
        ? await adoptSupabaseSession(await supabaseSignIn(email, password))
        : await apiLogin(email, password);
      if (!remote.ok || !remote.actor) {
        return { ok: false, error: remote.error ?? 'Invalid email or password.' };
      }
      signInActor(remote.actor);
      return { ok: true, needsOnboarding: !normalizeCleanHandle(remote.actor.handle) };
    }
    // Without a server a profile is only a label in this browser, so there is no password to check.
    const found = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) return { ok: false, error: 'No profile with this email in this browser.' };
    switchActorSession(found.id);
    return { ok: true, needsOnboarding: !normalizeCleanHandle(found.handle) };
  };

  const registerAccount = async (
    name: string,
    email: string,
    password: string,
    role: 'member' | 'blogger' = 'member',
    handle?: string,
    bio?: string,
    professionKind?: ProfessionKind
  ) => {
    if (liveDbMode === 'api') {
      const remote = supabase
        ? await adoptSupabaseSession(await supabaseSignUp({ name, email, password }))
        : await apiRegister({ name, email, password, role, handle, bio });
      if (!remote.ok || !remote.actor) {
        return { ok: false, error: remote.error ?? 'Could not register account.' };
      }
      let signedIn = remote.actor;
      // The new session token is set by now; a failed save is fine, onboarding asks again.
      if (professionKind) {
        const saved = await apiUpdateMyProfile({ profession_kind: professionKind });
        if (saved.ok) signedIn = { ...signedIn, professionKind };
      }
      signInActor(signedIn);
      return { ok: true, needsOnboarding: !normalizeCleanHandle(signedIn.handle) };
    }

    const exists = accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) return { ok: false, error: 'An account with this email already exists.' };
    const cleanHandle = handle?.trim() ? `@${handle.trim().replace(/^@+/, '')}` : '';
    const palette = ['#0f766e', '#0284c7', '#d97706', '#e11d48', '#4f46e5'];
    const created: UserAccount = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      handle: cleanHandle,
      bio: bio?.trim() || '',
      avatarColor: palette[accounts.length % palette.length],
      email: email.trim().toLowerCase(),
      role,
      professionKind: professionKind ?? null,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const nextAccounts = [...accounts, created];
    setAccounts(nextAccounts);
    saveAccounts(nextAccounts);
    switchActorSession(created.id);
    return { ok: true, needsOnboarding: !normalizeCleanHandle(cleanHandle) };
  };

  const switchDemoAccount = (opts: { role?: UserRole; userId?: string }) => {
    void apiSwitchDemoAccount(opts).then((res) => {
      if (res.ok && res.actor) signInActor(res.actor);
      else notifySyncError(lang === 'bn' ? 'ডেমো সাইন-ইন বন্ধ আছে।' : 'Demo sign-in is turned off.');
    });
  };

  const quickSwitchRole = (role: UserRole) => {
    if (role === 'visitor') {
      logout();
      return;
    }
    if (liveDbMode === 'api') {
      switchDemoAccount({ role });
      return;
    }
    const target = accounts.find((a) => a.role === role);
    if (target) switchActorSession(target.id);
  };

  const switchAccountById = (userId: string) => {
    if (liveDbMode === 'api') switchDemoAccount({ userId });
    else switchActorSession(userId);
  };

  const logout = () => {
    if (supabase) void supabase.auth.signOut();
    if (liveDbMode === 'api') void apiLogout();
    supabaseUserRef.current = null;
    switchActorSession(null);
  };

  const updateCustomPosts = (change: (prev: BlogPost[]) => BlogPost[]) => {
    setCustomPosts((prev) => {
      const next = change(prev);
      saveCustomPosts(next);
      return next;
    });
  };

  const saveCustomPost = (draft: BlogPost) => {
    const post = { ...draft, id: blogSlugRef.current[draft.id] ?? draft.id };
    updateCustomPosts((prev) => [post, ...prev.filter((p) => p.id !== post.id)]);
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      void apiPublishBlog(post, actor.role === 'admin').then((res) => {
        if (res.ok && res.post) {
          const saved = res.post;
          blogSlugRef.current[draft.id] = saved.id;
          updateCustomPosts((prev) => prev.map((p) => (p.id === post.id ? saved : p)));
        } else {
          notifySyncError(res.error);
        }
      });
    }
  };

  const updatePostStatus = (
    postId: string,
    status: 'approved' | 'pending' | 'revision_requested' | 'rejected',
    reviewNote?: string
  ) => {
    const before = customPosts.find((p) => p.id === postId);
    updateCustomPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, status, reviewNote: reviewNote ?? p.reviewNote } : p
      )
    );
    if (liveDbMode === 'api' && status !== 'pending') {
      const action =
        status === 'approved' ? 'approve' : status === 'rejected' ? 'reject' : 'request_revision';
      saveRemote(apiDecideAdminBlog(postId, action, reviewNote), () => {
        if (before) updateCustomPosts((prev) => prev.map((p) => (p.id === postId ? before : p)));
      });
    }
  };

  const deleteCustomPost = (postId: string) => {
    const before = customPosts.find((p) => p.id === postId);
    updateCustomPosts((prev) => prev.filter((p) => p.id !== postId));
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      saveRemote(apiDeleteBlog(postId), () => {
        if (before) updateCustomPosts((prev) => [before, ...prev]);
      });
    }
  };

  const getEngagement = (postId: string): PostEngagement => engagements[postId] ?? EMPTY_ENGAGEMENT;

  const updateEngagement = (postId: string, change: (cur: PostEngagement) => PostEngagement) => {
    setEngagements((prev) => {
      const next = { ...prev, [postId]: change(prev[postId] ?? EMPTY_ENGAGEMENT) };
      saveEngagements(next);
      return next;
    });
  };

  const toggleReaction = (postId: string, kind: 'like' | 'star') => {
    const [countKey, idsKey] =
      kind === 'like'
        ? (['likes', 'likedByUserIds'] as const)
        : (['stars', 'starredByUserIds'] as const);
    const flip = () =>
      updateEngagement(postId, (cur) => {
        const active = cur[idsKey].includes(actor.id);
        return {
          ...cur,
          [countKey]: Math.max(0, cur[countKey] + (active ? -1 : 1)),
          [idsKey]: active
            ? cur[idsKey].filter((id) => id !== actor.id)
            : [...cur[idsKey], actor.id],
        };
      });
    flip();
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      saveRemote(apiToggleReaction(postId, kind), flip);
    }
  };

  const toggleLikePost = (postId: string) => toggleReaction(postId, 'like');
  const toggleStarPost = (postId: string) => toggleReaction(postId, 'star');

  const addCommentToPost = (postId: string, text: string) => {
    const body = text.trim();
    if (!body) return;
    const id = `cmt-${Date.now()}`;
    updateEngagement(postId, (cur) => ({
      ...cur,
      comments: [
        {
          id,
          authorName: actor.name,
          authorRole: actor.role,
          text: body,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...cur.comments,
      ],
    }));
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      saveRemote(apiAddComment(postId, body), () =>
        updateEngagement(postId, (cur) => ({
          ...cur,
          comments: cur.comments.filter((c) => c.id !== id),
        }))
      );
    }
  };

  const updateChapterContent = async (
    chapterId: string,
    targetLang: Language,
    patch: ChapterCmsPatch
  ): Promise<{ ok: boolean; error?: string }> => {
    if (liveDbMode !== 'api') {
      return { ok: false, error: 'Start the API server to save chapter edits.' };
    }
    const res = await apiUpdateChapter(chapterId, targetLang, patch);
    if (!res.ok || !res.override) {
      return { ok: false, error: res.error ?? 'Could not update chapter.' };
    }
    const saved = res.override;
    if (targetLang === lang) {
      setChapterOverrides((prev) => [
        ...prev.filter((o) => o.chapterId !== saved.chapterId),
        saved,
      ]);
    }
    return { ok: true };
  };

  function setLang(nextLang: Language) {
    setProgress((prev) => ({ ...prev, language: nextLang }));
  }

  function toggleLang() {
    setProgress((prev) => ({
      ...prev,
      language: prev.language === 'bn' ? 'en' : 'bn',
    }));
  }

  const localizedTracks = useMemo(
    () =>
      lang === 'bn' && bnBundle
        ? TRACKS.map((t) => bnBundle.getLocalizedTrack(t, lang))
        : TRACKS,
    [lang, bnBundle]
  );

  const localizedChapters = useMemo(() => {
    const edits = new globalThis.Map(chapterOverrides.map((o) => [o.chapterId, o]));
    return ALL_CHAPTERS.map((c) =>
      applyChapterOverride(
        lang === 'bn' && bnBundle ? bnBundle.getLocalizedChapter(c, lang) : c,
        edits.get(c.id)
      )
    );
  }, [chapterOverrides, lang, bnBundle]);

  const activeTrackMeta = useMemo(
    () =>
      localizedTracks.find((t) => t.id === progress.activeTrack) ??
      localizedTracks[0],
    [localizedTracks, progress.activeTrack]
  );

  const trackChapters = useMemo(
    () => localizedChapters.filter((c) => c.trackId === activeTrackMeta.id),
    [localizedChapters, activeTrackMeta.id]
  );

  const activeChapter = useMemo(() => {
    return (
      localizedChapters.find((c) => c.id === progress.activeChapterId) ??
      trackChapters[0] ??
      localizedChapters[0]
    );
  }, [localizedChapters, progress.activeChapterId, trackChapters]);

  const activeIndexInTrack = trackChapters.findIndex(
    (c) => c.id === activeChapter.id
  );
  const prevChapter =
    activeIndexInTrack > 0 ? trackChapters[activeIndexInTrack - 1] : undefined;
  const nextChapter =
    activeIndexInTrack >= 0 && activeIndexInTrack < trackChapters.length - 1
      ? trackChapters[activeIndexInTrack + 1]
      : undefined;

  function handleSelectTrack(trackId: TrackId) {
    const firstInTrack = ALL_CHAPTERS.find((c) => c.trackId === trackId);
    setProgress((prev) => ({
      ...prev,
      activeTrack: trackId,
      activeChapterId: firstInTrack ? firstInTrack.id : prev.activeChapterId,
    }));
    setViewMode('chapter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectChapter(chapterId: string) {
    const target = ALL_CHAPTERS.find((c) => c.id === chapterId);
    if (!target) return;
    setProgress((prev) => ({
      ...prev,
      activeTrack: target.trackId,
      activeChapterId: target.id,
    }));
    setViewMode('chapter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleToggleComplete(chapterId: string) {
    setProgress((prev) => {
      const exists = prev.completedChapters.includes(chapterId);
      const completedChapters = exists
        ? prev.completedChapters.filter((id) => id !== chapterId)
        : [...prev.completedChapters, chapterId];
      return { ...prev, completedChapters };
    });
  }

  function handleToggleBookmark(chapterId: string) {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(chapterId);
      const bookmarks = exists
        ? prev.bookmarks.filter((id) => id !== chapterId)
        : [...prev.bookmarks, chapterId];
      return { ...prev, bookmarks };
    });
  }

  function handleUpdateQuizResult(chapterId: string, result: QuizResult) {
    setProgress((prev) => ({
      ...prev,
      quizScores: {
        ...prev.quizScores,
        [chapterId]: result,
      },
    }));
  }

  function handleToggleTheme() {
    setProgress((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }

  function handleChangeFontSize(delta: number) {
    setProgress((prev) => ({
      ...prev,
      fontSize: Math.max(11, Math.min(22, prev.fontSize + delta)),
    }));
  }

  function handleSetFontSize(next: number) {
    setProgress((prev) => ({
      ...prev,
      fontSize: Math.max(11, Math.min(22, Math.round(next))),
    }));
  }

  function handleSetGraphicsScale(next: number) {
    const clamped = Math.max(0.65, Math.min(1.2, Number(next.toFixed(2))));
    setProgress((prev) => ({
      ...prev,
      graphicsScale: clamped,
    }));
  }

  function handleSetDepthMode(depthMode: DepthMode) {
    setProgress((prev) => ({
      ...prev,
      depthMode,
    }));
  }

  function handleOpenProof(tab: ProofSectionTab = 'stage0') {
    setProofTab(tab);
    setViewMode('proof');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const isReading = viewMode === 'chapter' || viewMode === 'evo101';

  // Reading reminder: after 5 min of reels/memes (commons, feed) with no reading, the collapsed book tree blinks.
  const [nudgeBook, setNudgeBook] = useState(false);
  const scrollTimeRef = useRef(0);
  useEffect(() => {
    if (isReading) {
      scrollTimeRef.current = 0;
      setNudgeBook(false);
      return;
    }
    if (viewMode !== 'commons' && viewMode !== 'feed') return;
    const TICK_MS = 5000;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      scrollTimeRef.current += TICK_MS;
      if (scrollTimeRef.current >= 5 * 60 * 1000) setNudgeBook(true);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [viewMode, isReading]);
  const clearBookNudge = () => {
    scrollTimeRef.current = 0;
    setNudgeBook(false);
  };
  /** Evolution 101 shown to the shared sidebar as if it were one more book. */
  const evo101Book = useMemo(() => {
    const isBn = lang === 'bn';
    return {
      meta: {
        id: 'evo101',
        volumeLabel: '101',
        title: isBn ? 'বিবর্তন ১০১' : 'Evolution 101',
        englishTitle: 'Evolution 101',
        description: '',
        badge: isBn ? 'শুরুর কোর্স' : 'Beginner course',
      },
      chapters: getEvo101Units(lang).map((u): TocChapter => ({
        id: `evo101:${u.id}`,
        trackId: 'evo101',
        level: u.level,
        number: Number(u.number),
        shortTitle: u.shortTitle,
        toc: [
          ...u.sections.map((s, i) => ({
            id: s.id,
            anchorId: s.id,
            tag: `${Number(u.number)}.${i + 1}`,
            label: s.title,
            kind: s.visual ? ('lab' as const) : ('section' as const),
          })),
          { id: 'evo101-words', anchorId: 'evo101-words', tag: 'Key', label: isBn ? 'মনে রাখার মতো' : 'Worth remembering', kind: 'concept' },
          { id: 'evo101-check', anchorId: 'evo101-check', tag: 'Quiz', label: isBn ? 'নিজেকে যাচাই করো' : 'Check yourself', kind: 'quiz' },
        ],
      })),
    };
  }, [lang]);
  /** Book counters must not include Evolution 101 lessons. */
  const completedBookChapters = progress.completedChapters.filter((id) => !id.startsWith('evo101:'));

  function handleOpenEvo101(unitId = 'intro') {
    setEvo101Unit(unitId);
    setViewMode('evo101');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenTreeRoom(tab: TreeRoomTab = 'primer') {
    setTreeRoomTab(tab);
    setViewMode('treeroom');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenTeachLearn() {
    setViewMode('teach');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenCommons() {
    setViewMode('commons');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenGossip(topicId: GossipTopicId = 'genetic-drift') {
    setGossipTopicId(topicId);
    setViewMode('gossip');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenProfile(rawHandle: string) {
    const clean = normalizeCleanHandle(rawHandle);
    if (!clean) {
      setViewMode('onboarding');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActiveProfileHandle(clean);
    setViewMode('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenOnboarding() {
    setViewMode('onboarding');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Poll unread notifications count when signed in against the API
  useEffect(() => {
    if (liveDbMode !== 'api' || actor.role === 'visitor') {
      setUnreadNotificationsCount(0);
      return;
    }
    let cancelled = false;
    void apiFetchNotifications().then((res) => {
      if (!cancelled) setUnreadNotificationsCount(res.unreadCount);
    });
    return () => {
      cancelled = true;
    };
  }, [liveDbMode, actor.id, actor.role]);

  function handleOpenRoadmaps(roadmapId?: string) {
    if (roadmapId) setActiveRoadmapId(roadmapId);
    setViewMode('roadmaps');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenFeed() {
    setViewMode('feed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenPapers(paperId: string | null = null) {
    setActivePaperId(paperId);
    setViewMode('papers');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenSaved() {
    setViewMode('saved');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenNotifications() {
    setViewMode('notifications');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <AuthContext.Provider
      value={{
        actor,
        accounts,
        customPosts,
        allPosts,
        isRefreshingPosts,
        lastRefreshedAt,
        refreshPosts,
        engagements,
        readingStats,
        dbMode: liveDbMode,
        loginWithCredentials,
        loginWithGoogle,
        registerAccount,
        updateMyProfile,
        updateChapterContent,
        quickSwitchRole,
        switchAccountById,
        logout,
        saveCustomPost,
        updatePostStatus,
        deleteCustomPost,
        toggleLikePost,
        toggleStarPost,
        addCommentToPost,
        getEngagement,
        notifySyncError,
      }}
    >
      <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
        {syncNotice && (
          <div
            role="alert"
            className="fixed inset-x-4 bottom-20 z-[90] mx-auto max-w-md rounded-[10px] bg-[var(--inv-bg)] px-4 py-3 text-sm text-[var(--inv-ink)] shadow-lg"
          >
            {syncNotice}
          </div>
        )}
        <div
          className="min-h-screen flex flex-col"
          style={{
            backgroundColor: 'var(--bg-page)',
            color: 'var(--ink-primary)',
          }}
        >
          <TopBar
            allChapters={localizedChapters}
            tracks={localizedTracks}
            theme={progress.theme}
            onToggleTheme={handleToggleTheme}
            fontSize={progress.fontSize}
            onChangeFontSize={handleChangeFontSize}
            onSetFontSize={handleSetFontSize}
            graphicsScale={progress.graphicsScale ?? 0.85}
            onSetGraphicsScale={handleSetGraphicsScale}
            onJumpToChapter={handleSelectChapter}
            activeView={viewMode}
            onGoHome={() => {
              setViewMode('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenBooks={() => {
              setViewMode('books');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenEvo101={handleOpenEvo101}
            onOpenTreeRoom={handleOpenTreeRoom}
            onOpenTeachLearn={handleOpenTeachLearn}
            onOpenCommons={handleOpenCommons}
            onOpenProofTab={handleOpenProof}
            onOpenRoadmaps={handleOpenRoadmaps}
            onOpenFeed={handleOpenFeed}
            onOpenPapers={() => handleOpenPapers(null)}
            onOpenSaved={handleOpenSaved}
            onOpenNotifications={handleOpenNotifications}
            unreadNotificationsCount={unreadNotificationsCount}
            showVisualMap={viewMode === 'map'}
            onToggleVisualMap={() => {
              setViewMode('map');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            showBlog={viewMode === 'blog'}
            onToggleBlog={() => {
              setActiveBlogId(null);
              setViewMode('blog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            showProof={viewMode === 'proof'}
            depthMode={progress.depthMode ?? 'student'}
            onSetDepthMode={handleSetDepthMode}
            onOpenAccount={() => {
              setViewMode('auth');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenProfile={handleOpenProfile}
            onOpenBlogger={() => {
              setViewMode('blogger');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAdmin={() => {
              setViewMode('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

          <div className="flex min-w-0 flex-1">
            <SidebarToc
              mode={isReading ? 'docked' : 'floating'}
              activeTrackMeta={viewMode === 'evo101' ? evo101Book.meta : activeTrackMeta}
              chapters={viewMode === 'evo101' ? evo101Book.chapters : localizedChapters}
              activeChapterId={viewMode === 'evo101' ? `evo101:${evo101Unit}` : activeChapter.id}
              onChapterPage={isReading}
              remindToRead={nudgeBook}
              onSelectChapter={(chapterId) => {
                setIsFloatingSidebarOpen(false);
                if (chapterId.startsWith('evo101:')) {
                  handleOpenEvo101(chapterId.slice('evo101:'.length));
                  return;
                }
                handleSelectChapter(chapterId);
              }}
              completedChapters={progress.completedChapters}
              bookmarks={progress.bookmarks}
              quizScores={progress.quizScores}
              isOpenDesktop={isReading ? isDesktopSidebarOpen : isFloatingSidebarOpen}
              isOpenMobile={isMobileSidebarOpen}
              onToggleMobile={() => {
                clearBookNudge();
                setIsMobileSidebarOpen((o) => !o);
              }}
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
              onToggleDesktop={() => {
                clearBookNudge();
                if (isReading) setIsDesktopSidebarOpen((o) => !o);
                else setIsFloatingSidebarOpen((o) => !o);
              }}
              onGoHome={() => {
                setIsFloatingSidebarOpen(false);
                setViewMode('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenBooks={() => {
                setIsFloatingSidebarOpen(false);
                setViewMode('books');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            <main className="min-w-0 flex-1">
              {viewMode === 'home' ? (
                <HomePage
                  tracks={localizedTracks}
                  chapters={localizedChapters}
                  activeChapter={activeChapter}
                  completedChapters={completedBookChapters}
                  onSelectChapter={handleSelectChapter}
                  onSelectTrack={handleSelectTrack}
                  onOpenBooks={() => {
                    setViewMode('books');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenRoadmap={() => setViewMode('map')}
                  onOpenRoadmaps={handleOpenRoadmaps}
                  onOpenBlog={(postId) => {
                    setActiveBlogId(postId ?? null);
                    setViewMode('blog');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenProof={handleOpenProof}
                  onOpenEvo101={handleOpenEvo101}
                  onOpenTreeRoom={handleOpenTreeRoom}
                  onOpenOneZoom={() => handleOpenTreeRoom('onezoom')}
                  onOpenCommons={handleOpenCommons}
                  onOpenGossip={handleOpenGossip}
                  onOpenBlogger={() => {
                    setViewMode('blogger');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              ) : (
                <Suspense
                  fallback={
                    <DnaLoader label={lang === 'bn' ? 'অংশটি লোড হচ্ছে...' : 'Loading section...'} />
                  }
                >
                  {viewMode === 'evo101' ? (
                    <Evolution101View
                      unitId={evo101Unit}
                      onSelectUnit={handleOpenEvo101}
                      completedChapters={progress.completedChapters}
                      onToggleComplete={handleToggleComplete}
                      chapters={localizedChapters}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectChapter={handleSelectChapter}
                      onOpenTreeRoom={handleOpenTreeRoom}
                      onOpenProof={handleOpenProof}
                      onOpenOneZoom={() => handleOpenTreeRoom('onezoom')}
                      onOpenBooks={() => {
                        setViewMode('books');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'treeroom' ? (
                    <TreeRoomView
                      initialTab={treeRoomTab}
                      onSelectTab={(t) => setTreeRoomTab(t)}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenEvo101={handleOpenEvo101}
                      onOpenProof={() => handleOpenProof('experiments')}
                    />
                  ) : viewMode === 'teach' ? (
                    <TeachLearnView
                      tracks={localizedTracks}
                      chapters={localizedChapters}
                      completedChapters={completedBookChapters}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectTrack={handleSelectTrack}
                      onSelectChapter={handleSelectChapter}
                      onOpenEvo101={handleOpenEvo101}
                      onOpenTreeRoom={handleOpenTreeRoom}
                      onOpenProof={handleOpenProof}
                      onOpenRoadmap={() => {
                        setViewMode('map');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenBlog={() => {
                        setActiveBlogId(null);
                        setViewMode('blog');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'commons' ? (
                    <EvolutionCommonsView
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectChapter={handleSelectChapter}
                      onOpenProof={() => handleOpenProof('experiments')}
                    />
                  ) : viewMode === 'books' ? (
                    <BooksLibraryView
                      tracks={localizedTracks}
                      chapters={localizedChapters}
                      activeChapter={activeChapter}
                      completedChapters={progress.completedChapters}
                      bookmarks={progress.bookmarks}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectTrack={handleSelectTrack}
                      onSelectChapter={handleSelectChapter}
                      onOpenEvo101={handleOpenEvo101}
                    />
                  ) : viewMode === 'proof' ? (
                    <EvolutionProofView
                      initialTab={proofTab}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectChapter={handleSelectChapter}
                      onOpenRoadmap={() => {
                        setViewMode('map');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'gossip' ? (
                    <EvolutionGossipView
                      topicId={gossipTopicId}
                      onSelectTopic={(id) => {
                        setGossipTopicId(id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onBackToSim={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenChapter={handleSelectChapter}
                    />
                  ) : viewMode === 'auth' ? (
                    <AuthPage
                      tracks={localizedTracks}
                      chapters={localizedChapters}
                      completedChapters={completedBookChapters}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenAdmin={() => {
                        setViewMode('admin');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenBlogger={() => {
                        setViewMode('blogger');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectChapter={handleSelectChapter}
                      onOpenProfile={handleOpenProfile}
                      onNeedsOnboarding={handleOpenOnboarding}
                    />
                  ) : viewMode === 'onboarding' ? (
                    <OnboardingView
                      onComplete={(savedHandle) => handleOpenProfile(savedHandle)}
                      onGoAuth={() => {
                        setViewMode('auth');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenMyths={() => handleOpenProof('myths')}
                      onSelectRoadmap={(roadmapId) => handleOpenRoadmaps(roadmapId)}
                    />
                  ) : viewMode === 'roadmaps' ? (
                    <RoadmapView
                      initialRoadmapId={activeRoadmapId}
                      onSelectRoadmapId={(id) => setActiveRoadmapId(id)}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectChapter={handleSelectChapter}
                      onOpenProof={handleOpenProof}
                      onOpenEvo101={handleOpenEvo101}
                      onOpenTreeRoom={handleOpenTreeRoom}
                      onOpenBlog={(postId) => {
                        setActiveBlogId(postId ?? null);
                        setViewMode('blog');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenClassicMap={() => {
                        setViewMode('map');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'feed' ? (
                    <SocialFeedView
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenProfile={handleOpenProfile}
                      onSelectChapter={handleSelectChapter}
                      onOpenProof={handleOpenProof}
                      onOpenPaper={(paperId) => handleOpenPapers(paperId)}
                      onOpenAuth={() => {
                        setViewMode('auth');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'papers' ? (
                    <PapersView
                      initialPaperId={activePaperId}
                      onSelectPaperId={(id) => setActivePaperId(id)}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenAuth={() => {
                        setViewMode('auth');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenRoadmap={(roadmapId) => handleOpenRoadmaps(roadmapId)}
                      onOpenProfile={handleOpenProfile}
                      onGoFeed={handleOpenFeed}
                    />
                  ) : viewMode === 'saved' ? (
                    <SavedView
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenPapers={() => handleOpenPapers(null)}
                      onOpenPaper={(paperId) => handleOpenPapers(paperId)}
                      onOpenAuth={() => {
                        setViewMode('auth');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'notifications' ? (
                    <NotificationsView
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onGoFeed={handleOpenFeed}
                      onOpenProfile={handleOpenProfile}
                      onUnreadCountChange={setUnreadNotificationsCount}
                    />
                  ) : viewMode === 'profile' ? (
                    <ProfileView
                      handle={activeProfileHandle || normalizeCleanHandle(actor.handle)}
                      tracks={localizedTracks}
                      chapters={localizedChapters}
                      completedChapters={completedBookChapters}
                      bookmarkedChapters={progress.bookmarks}
                      quizScores={progress.quizScores}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectChapter={handleSelectChapter}
                      onOpenBlogPost={(postId) => {
                        setActiveBlogId(postId);
                        setViewMode('blog');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onNavigateProfile={handleOpenProfile}
                      onOpenRoadmap={(roadmapId) => handleOpenRoadmaps(roadmapId)}
                      onOpenPaper={(paperId) => handleOpenPapers(paperId)}
                    />
                  ) : viewMode === 'blogger' ? (
                    <AuthorBlogDashboard
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenAuth={() => {
                        setViewMode('auth');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenBlogPost={(postId) => {
                        setActiveBlogId(postId);
                        setViewMode('blog');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'admin' ? (
                    <AdminPanelView
                      mode="admin"
                      initialSection={activeAdminSection}
                      chapters={localizedChapters}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenBlogPost={(postId) => {
                        setActiveBlogId(postId);
                        setViewMode('blog');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'blog' ? (
                    <BlogArchiveView
                      initialPostId={activeBlogId}
                      onSelectPost={(postId) => setActiveBlogId(postId)}
                      onOpenGossip={handleOpenGossip}
                      onSelectChapter={handleSelectChapter}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenAdmin={() => {
                        setViewMode('admin');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onOpenWriteBlog={() => {
                        setViewMode('blogger');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  ) : viewMode === 'map' ? (
                    <CourseVisualMap
                      tracks={localizedTracks}
                      chapters={localizedChapters}
                      activeChapterId={activeChapter.id}
                      completedChapters={completedBookChapters}
                      onSelectChapter={handleSelectChapter}
                      onClose={() => setViewMode('chapter')}
                      onOpenProof={() => handleOpenProof('stage0')}
                    />
                  ) : (
                    <ChapterView
                      key={`${activeChapter.id}-${lang}`}
                      chapter={activeChapter}
                      isCompleted={progress.completedChapters.includes(activeChapter.id)}
                      isBookmarked={progress.bookmarks.includes(activeChapter.id)}
                      fontSize={progress.fontSize}
                      quizResult={progress.quizScores[activeChapter.id]}
                      depthMode={progress.depthMode ?? 'student'}
                      prevChapter={prevChapter}
                      nextChapter={nextChapter}
                      onToggleComplete={handleToggleComplete}
                      onToggleBookmark={handleToggleBookmark}
                      onUpdateQuizResult={handleUpdateQuizResult}
                      onSelectChapter={handleSelectChapter}
                    />
                  )}
                </Suspense>
              )}
            </main>
          </div>
          <SiteFooter
            onGoHome={() => {
              setViewMode('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenBooks={() => {
              setViewMode('books');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenEvo101={handleOpenEvo101}
            onOpenTreeRoom={handleOpenTreeRoom}
            onOpenTeachLearn={handleOpenTeachLearn}
            onOpenCommons={handleOpenCommons}
            onOpenProof={handleOpenProof}
            onOpenRoadmap={() => {
              setViewMode('map');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenBlog={() => {
              setActiveBlogId(null);
              setViewMode('blog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenOneZoom={() => handleOpenTreeRoom('onezoom')}
          />
          <MobileBottomNav
            tracks={localizedTracks}
            activeView={viewMode}
            onGoHome={() => {
              setViewMode('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenBooks={() => {
              setViewMode('books');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenEvo101={handleOpenEvo101}
            onOpenTreeRoom={handleOpenTreeRoom}
            onOpenTeachLearn={handleOpenTeachLearn}
            onOpenCommons={handleOpenCommons}
            onOpenProofTab={handleOpenProof}
            onOpenRoadmaps={handleOpenRoadmaps}
            onOpenFeed={handleOpenFeed}
            onOpenPapers={() => handleOpenPapers(null)}
            onOpenSaved={handleOpenSaved}
            onOpenNotifications={handleOpenNotifications}
            unreadNotificationsCount={unreadNotificationsCount}
            showVisualMap={viewMode === 'map'}
            onToggleVisualMap={() => {
              setViewMode('map');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            showBlog={viewMode === 'blog'}
            onToggleBlog={() => {
              setActiveBlogId(null);
              setViewMode('blog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            showProof={viewMode === 'proof'}
            onOpenBlogger={() => {
              setViewMode('blogger');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAdmin={() => {
              setViewMode('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      </LanguageContext.Provider>
    </AuthContext.Provider>
  );
}

export default App;
