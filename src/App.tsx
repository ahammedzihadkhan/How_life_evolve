import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ProofSectionTab } from './components/EvolutionProofView';
import { type TreeRoomTab } from './components/TreeRoomView';
import { type GossipTopicId } from './data/evolutionGossipStories';
import { HomePage } from './components/HomePage';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OneZoomExplorer } from './components/OneZoomExplorer';
import { SidebarToc } from './components/SidebarToc';
import { SiteFooter } from './components/SiteFooter';
import { TopBar } from './components/TopBar';
import { AuthContext, GUEST_ACTOR, type ActiveActor } from './context/AuthContext';
import { LanguageContext } from './context/LanguageContext';
import { BLOG_POSTS, type BlogPost } from './data/blogPosts';
import {
  apiAddComment,
  apiDeleteBlog,
  apiFetchBlogs,
  apiFetchCurriculum,
  apiFetchEngagements,
  apiFetchNotifications,
  apiHealth,
  apiListProfiles,
  apiLoadProgress,
  apiLogin,
  apiLogout,
  apiMe,
  apiRegister,
  apiSaveProgress,
  apiSaveReadingTime,
  apiSwitchDemoAccount,
  apiToggleReaction,
  apiUpdateBlogStatus,
  apiUpdateChapter,
  apiUpdateMyProfile,
  apiUpsertBlog,
  type ChapterCmsPatch,
} from './db/apiClient';
import {
  dbAddComment,
  dbDeleteBlogPost,
  dbFetchBlogPosts,
  dbFetchEngagements,
  dbGetSessionProfile,
  dbListProfiles,
  dbLoadReadingStats,
  dbLoadUserProgress,
  dbSaveReadingSeconds,
  dbSaveUserProgress,
  dbSignIn,
  dbSignInWithGoogle,
  dbSignOut,
  dbSignUp,
  dbToggleReaction,
  dbUpdateBlogPostStatus,
  dbUpdateProfile,
  dbUpsertBlogPost,
  isUuid,
} from './db/repository';
import { dbMode, isSupabaseConfigured, supabase } from './db/supabaseClient';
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
  const [showOneZoomModal, setShowOneZoomModal] = useState(false);
  const [bnBundle, setBnBundle] = useState<BnLocalizationBundle | null>(null);
  const [liveDbMode, setLiveDbMode] = useState<'api' | 'supabase' | 'local'>(dbMode);
  const [isRefreshingPosts, setIsRefreshingPosts] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => Date.now());
  const [dynamicTracks, setDynamicTracks] = useState<TrackMeta[] | null>(null);
  const [dynamicChapters, setDynamicChapters] = useState<ChapterData[] | null>(null);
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
      const remotePosts =
        liveDbMode === 'api'
          ? await apiFetchBlogs()
          : await dbFetchBlogPosts();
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
        } else if (isSupabaseConfigured && isUuid(actor.id) && next.totalSeconds % 15 === 0) {
          void dbSaveReadingSeconds(actor.id, itemKey, next.byItemSeconds[itemKey]);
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
    root.style.fontSize = `${progress.fontSize}px`;
    root.style.setProperty('--graphics-scale', String(progress.graphicsScale ?? 0.85));
    document.title = 'How Life Evolves';
    if (actor.role === 'visitor') {
      saveProgress(progress);
    } else {
      saveUserProgress(actor.id, progress);
    }
  }, [progress, lang, actor.id, actor.role, viewMode, activeBlogId, allPosts]);

  // Connect to dynamic Node + SQLite API if running (dev proxy / production server)
  useEffect(() => {
    let cancelled = false;
    apiHealth().then(async (alive) => {
      if (cancelled || !alive) return;
      setLiveDbMode('api');
      const [meActor, profiles, blogs, remoteEng, curriculum] = await Promise.all([
        apiMe(),
        apiListProfiles(),
        apiFetchBlogs(),
        apiFetchEngagements(),
        apiFetchCurriculum(lang),
      ]);
      if (cancelled) return;

      if (profiles.length > 0) setAccounts(profiles);
      if (blogs.length > 0) setCustomPosts(blogs);
      if (Object.keys(remoteEng).length > 0) {
        setEngagements((prev) => ({ ...prev, ...remoteEng }));
      }
      if (curriculum) {
        setDynamicTracks(curriculum.tracks);
        setDynamicChapters(curriculum.chapters);
      }
      if (meActor) {
        setAccounts((prev) => {
          const exists = prev.some((a) => a.id === meActor.id);
          if (exists) return prev;
          return [
            {
              id: meActor.id,
              name: meActor.name,
              handle: meActor.handle,
              bio: meActor.bio,
              avatarColor: meActor.avatarColor,
              avatarUrl: meActor.avatarUrl ?? null,
              coverUrl: meActor.coverUrl ?? null,
              isVerifiedResearcher: Boolean(meActor.isVerifiedResearcher),
              professionKind: meActor.professionKind ?? null,
              professionTitle: meActor.professionTitle ?? null,
              institution: meActor.institution ?? null,
              field: meActor.field ?? null,
              orcid: meActor.orcid ?? null,
              scholarUrl: meActor.scholarUrl ?? null,
              website: meActor.website ?? null,
              learnerLevel: meActor.learnerLevel ?? null,
              interests: meActor.interests ?? [],
              preferredLang: meActor.preferredLang,
              email: meActor.email,
              password: '',
              role: meActor.role === 'visitor' ? 'member' : meActor.role,
              createdAt: new Date().toISOString().slice(0, 10),
            },
            ...prev,
          ];
        });
        setActiveUserId(meActor.id);
        saveActiveUserId(meActor.id);
        if (!normalizeCleanHandle(meActor.handle)) {
          setViewMode('onboarding');
        }
        const loaded = await apiLoadProgress();
        if (!cancelled && loaded) {
          setProgress((cur) => ({
            ...loaded.progress,
            language: cur.language,
            theme: cur.theme,
          }));
          setReadingStats(loaded.readingStats);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-fetch dynamic tracks/chapters from SQLite when switching language
  useEffect(() => {
    if (liveDbMode !== 'api') return;
    let cancelled = false;
    apiFetchCurriculum(lang).then((curriculum) => {
      if (!cancelled && curriculum) {
        setDynamicTracks(curriculum.tracks);
        setDynamicChapters(curriculum.chapters);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [liveDbMode, lang]);

  // Debounced SQLite API progress sync for signed-in users
  useEffect(() => {
    if (liveDbMode !== 'api' || actor.role === 'visitor') return;
    const timer = window.setTimeout(() => {
      void apiSaveProgress(progress);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [liveDbMode, actor.id, actor.role, progress]);

  // Hydrate cloud PostgreSQL state on mount & auth updates when Supabase is configured (and API server is absent)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || liveDbMode === 'api') return;
    let cancelled = false;

    const hydrateFromDb = async () => {
      const [sessionActor, profiles, remotePosts, remoteEng] = await Promise.all([
        dbGetSessionProfile(),
        dbListProfiles(),
        dbFetchBlogPosts(),
        dbFetchEngagements(),
      ]);
      if (cancelled) return;

      if (profiles.length > 0 || sessionActor) {
        setAccounts((prev) => {
          const map = new globalThis.Map<string, UserAccount>();
          for (const a of prev) map.set(a.id, a);
          for (const p of profiles) map.set(p.id, p);
          if (sessionActor && !map.has(sessionActor.id)) {
            map.set(sessionActor.id, {
              id: sessionActor.id,
              name: sessionActor.name,
              handle: sessionActor.handle,
              bio: sessionActor.bio,
              avatarColor: sessionActor.avatarColor,
              email: sessionActor.email,
              password: '',
              role: sessionActor.role === 'visitor' ? 'member' : sessionActor.role,
              createdAt: new Date().toISOString().slice(0, 10),
            });
          }
          return Array.from(map.values());
        });
      }

      if (remotePosts.length > 0) {
        setCustomPosts((prev) => {
          const seen = new Set(remotePosts.map((r) => r.id));
          return [...remotePosts, ...prev.filter((p) => !seen.has(p.id))];
        });
      }

      if (Object.keys(remoteEng).length > 0) {
        setEngagements((prev) => ({ ...prev, ...remoteEng }));
      }

      if (sessionActor && isUuid(sessionActor.id)) {
        setActiveUserId(sessionActor.id);
        saveActiveUserId(sessionActor.id);
        const [remoteProg, remoteReading] = await Promise.all([
          dbLoadUserProgress(sessionActor.id),
          dbLoadReadingStats(sessionActor.id),
        ]);
        if (cancelled) return;
        if (remoteProg) {
          setProgress((cur) => ({
            ...remoteProg,
            language: cur.language,
            theme: cur.theme,
          }));
        }
        if (remoteReading) setReadingStats(remoteReading);
      }
    };

    void hydrateFromDb();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setActiveUserId(null);
        saveActiveUserId(null);
      } else if (event === 'SIGNED_IN') {
        void dbGetSessionProfile().then((signedActor) => {
          if (cancelled || !signedActor) return;
          setAccounts((prev) => {
            const rest = prev.filter((a) => a.id !== signedActor.id);
            return [
              {
                id: signedActor.id,
                name: signedActor.name,
                handle: signedActor.handle,
                bio: signedActor.bio,
                avatarColor: signedActor.avatarColor,
                avatarUrl: signedActor.avatarUrl ?? null,
                coverUrl: signedActor.coverUrl ?? null,
                isVerifiedResearcher: Boolean(signedActor.isVerifiedResearcher),
                professionKind: signedActor.professionKind ?? null,
                professionTitle: signedActor.professionTitle ?? null,
                institution: signedActor.institution ?? null,
                field: signedActor.field ?? null,
                orcid: signedActor.orcid ?? null,
                scholarUrl: signedActor.scholarUrl ?? null,
                website: signedActor.website ?? null,
                learnerLevel: signedActor.learnerLevel ?? null,
                interests: signedActor.interests ?? [],
                preferredLang: signedActor.preferredLang,
                email: signedActor.email,
                password: '',
                role: signedActor.role === 'visitor' ? 'member' : signedActor.role,
                createdAt: new Date().toISOString().slice(0, 10),
              },
              ...rest,
            ];
          });
          setActiveUserId(signedActor.id);
          saveActiveUserId(signedActor.id);
          if (!normalizeCleanHandle(signedActor.handle)) {
            setViewMode('onboarding');
          }
        });
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Debounced cloud sync for user preferences, completed chapters & quiz scores
  useEffect(() => {
    if (liveDbMode !== 'supabase' || !isSupabaseConfigured || !isUuid(actor.id)) return;
    const timer = window.setTimeout(() => {
      void dbSaveUserProgress(actor.id, progress);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [liveDbMode, actor.id, progress]);

  const switchActorSession = (nextUserId: string | null) => {
    setActiveUserId(nextUserId);
    saveActiveUserId(nextUserId);
    setProgress((prev) => {
      const loaded = nextUserId ? loadUserProgress(nextUserId) : loadProgress();
      return { ...loaded, language: prev.language, theme: prev.theme };
    });
    setReadingStats(loadReadingStats(nextUserId ?? 'visitor'));
    if (liveDbMode === 'api' && nextUserId) {
      void Promise.all([apiLoadProgress(), apiFetchBlogs()]).then(([loaded, blogs]) => {
        if (loaded) {
          setProgress((prev) => ({
            ...loaded.progress,
            language: prev.language,
            theme: prev.theme,
          }));
          setReadingStats(loaded.readingStats);
        }
        if (blogs.length > 0) setCustomPosts(blogs);
      });
    } else if (isSupabaseConfigured && isUuid(nextUserId)) {
      void Promise.all([dbLoadUserProgress(nextUserId), dbLoadReadingStats(nextUserId)]).then(
        ([remoteProg, remoteReading]) => {
          if (remoteProg) {
            setProgress((prev) => ({
              ...remoteProg,
              language: prev.language,
              theme: prev.theme,
            }));
          }
          if (remoteReading) setReadingStats(remoteReading);
        }
      );
    }
  };

  const loginWithGoogle = async () => {
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
    return dbSignInWithGoogle(redirectTo);
  };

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

    if (isSupabaseConfigured && isUuid(actor.id)) {
      const res = await dbUpdateProfile(actor.id, patch);
      if (res.ok) {
        applyLocalPatch(res.profile);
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
      completed_chapters_count: progress.completedChapters.length,
    };
    applyLocalPatch(localProfile);
    return { ok: true, profile: localProfile };
  };

  const loginWithCredentials = async (email: string, password: string) => {
    if (liveDbMode === 'api') {
      const remote = await apiLogin(email, password);
      if (remote.ok && remote.actor) {
        const signed = remote.actor;
        setAccounts((prev) => {
          const rest = prev.filter((a) => a.id !== signed.id);
          return [
            {
              id: signed.id,
              name: signed.name,
              handle: signed.handle,
              bio: signed.bio,
              avatarColor: signed.avatarColor,
              email: signed.email,
              password: '',
              role: signed.role === 'visitor' ? 'member' : signed.role,
              createdAt: new Date().toISOString().slice(0, 10),
            },
            ...rest,
          ];
        });
        switchActorSession(signed.id);
        return { ok: true, needsOnboarding: !normalizeCleanHandle(signed.handle) };
      }
      return { ok: false, error: remote.error ?? 'Invalid email or password.' };
    }
    if (isSupabaseConfigured) {
      const remote = await dbSignIn(email, password);
      if (remote.ok && remote.actor) {
        const signed = remote.actor;
        setAccounts((prev) => {
          const rest = prev.filter((a) => a.id !== signed.id);
          return [
            {
              id: signed.id,
              name: signed.name,
              handle: signed.handle,
              bio: signed.bio,
              avatarColor: signed.avatarColor,
              email: signed.email,
              password: '',
              role: signed.role === 'visitor' ? 'member' : signed.role,
              createdAt: new Date().toISOString().slice(0, 10),
            },
            ...rest,
          ];
        });
        switchActorSession(signed.id);
        return { ok: true, needsOnboarding: !normalizeCleanHandle(signed.handle) };
      }
      return { ok: false, error: remote.error ?? 'Invalid email or password.' };
    }
    const found = accounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
    );
    if (!found) return { ok: false, error: 'Invalid email or password.' };
    switchActorSession(found.id);
    return { ok: true, needsOnboarding: !normalizeCleanHandle(found.handle) };
  };

  const registerAccount = async (
    name: string,
    email: string,
    password: string,
    role: 'member' | 'blogger' = 'member',
    handle?: string,
    bio?: string
  ) => {
    if (liveDbMode === 'api') {
      const remote = await apiRegister({ name, email, password, role, handle, bio });
      if (remote.ok && remote.actor) {
        const createdActor = remote.actor;
        setAccounts((prev) => [
          remote.account ?? {
            id: createdActor.id,
            name: createdActor.name,
            handle: createdActor.handle,
            bio: createdActor.bio,
            avatarColor: createdActor.avatarColor,
            email: createdActor.email,
            password: '',
            role: createdActor.role === 'visitor' ? role : createdActor.role,
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.filter((a) => a.id !== createdActor.id),
        ]);
        switchActorSession(createdActor.id);
        return { ok: true, needsOnboarding: !normalizeCleanHandle(createdActor.handle) };
      }
      return { ok: false, error: remote.error ?? 'Could not register account.' };
    }
    if (isSupabaseConfigured) {
      const remote = await dbSignUp({ name, email, password, role, handle, bio });
      if (remote.needsConfirmation) {
        return { ok: false, error: remote.error };
      }
      if (remote.ok && remote.actor) {
        const createdActor = remote.actor;
        setAccounts((prev) => [
          {
            id: createdActor.id,
            name: createdActor.name,
            handle: createdActor.handle,
            bio: createdActor.bio,
            avatarColor: createdActor.avatarColor,
            email: createdActor.email,
            password: '',
            role: createdActor.role === 'visitor' ? role : createdActor.role,
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.filter((a) => a.id !== createdActor.id),
        ]);
        switchActorSession(createdActor.id);
        return { ok: true, needsOnboarding: !normalizeCleanHandle(createdActor.handle) };
      }
      return { ok: false, error: remote.error ?? 'Could not register account.' };
    }

    const exists = accounts.some(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (exists) return { ok: false, error: 'An account with this email already exists.' };
    const cleanHandle = handle?.trim()
      ? `@${handle.trim().replace(/^@+/, '')}`
      : '';
    const palette = ['#0f766e', '#0284c7', '#d97706', '#e11d48', '#4f46e5'];
    const created: UserAccount = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      handle: cleanHandle,
      bio: bio?.trim() || '',
      avatarColor: palette[accounts.length % palette.length],
      email: email.trim().toLowerCase(),
      password,
      role,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const nextAccounts = [...accounts, created];
    setAccounts(nextAccounts);
    saveAccounts(nextAccounts);
    switchActorSession(created.id);
    return { ok: true, needsOnboarding: !normalizeCleanHandle(cleanHandle) };
  };

  const quickSwitchRole = (role: UserRole) => {
    if (role === 'visitor') {
      if (liveDbMode === 'api') void apiLogout();
      else if (isSupabaseConfigured) void dbSignOut();
      switchActorSession(null);
      return;
    }
    if (liveDbMode === 'api') {
      void apiSwitchDemoAccount({ role }).then((res) => {
        if (res.ok && res.actor) switchActorSession(res.actor.id);
      });
      return;
    }
    const target = accounts.find((a) => a.role === role);
    if (target) switchActorSession(target.id);
  };

  const switchAccountById = (userId: string) => {
    if (liveDbMode === 'api') {
      void apiSwitchDemoAccount({ userId }).then((res) => {
        if (res.ok && res.actor) switchActorSession(res.actor.id);
        else switchActorSession(userId);
      });
      return;
    }
    switchActorSession(userId);
  };

  const logout = () => {
    if (liveDbMode === 'api') void apiLogout();
    else if (isSupabaseConfigured) void dbSignOut();
    switchActorSession(null);
  };

  const saveCustomPost = (post: BlogPost) => {
    setCustomPosts((prev) => {
      const filtered = prev.filter((p) => p.id !== post.id);
      const next = [post, ...filtered];
      saveCustomPosts(next);
      return next;
    });
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      void apiUpsertBlog(post);
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      void dbUpsertBlogPost(post, actor.id);
    }
  };

  const updatePostStatus = (
    postId: string,
    status: 'approved' | 'pending' | 'revision_requested' | 'rejected',
    reviewNote?: string
  ) => {
    setCustomPosts((prev) => {
      const next = prev.map((p) =>
        p.id === postId
          ? {
            ...p,
            status,
            reviewNote: reviewNote !== undefined ? reviewNote : p.reviewNote,
          }
          : p
      );
      saveCustomPosts(next);
      return next;
    });
    if (liveDbMode === 'api' && actor.role === 'admin') {
      void apiUpdateBlogStatus(postId, status, reviewNote);
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      void dbUpdateBlogPostStatus(postId, status, actor.id, reviewNote);
    }
  };

  const deleteCustomPost = (postId: string) => {
    setCustomPosts((prev) => {
      const next = prev.filter((p) => p.id !== postId);
      saveCustomPosts(next);
      return next;
    });
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      void apiDeleteBlog(postId);
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      void dbDeleteBlogPost(postId);
    }
  };

  const resolveReactionTargetType = (postId: string): 'blog' | 'commons' | 'visual' => {
    if (allPosts.some((p) => p.id === postId)) return 'blog';
    if (
      postId.startsWith('post-') ||
      postId.startsWith('db-') ||
      postId.startsWith('meme-') ||
      postId.startsWith('reel-') ||
      postId.startsWith('thought-') ||
      postId.startsWith('user-') ||
      postId.startsWith('reddit-')
    ) {
      return 'commons';
    }
    return 'visual';
  };

  const getEngagement = (postId: string): PostEngagement =>
    engagements[postId] ?? {
      likes: 0,
      stars: 0,
      likedByUserIds: [],
      starredByUserIds: [],
      comments: [],
    };

  const toggleLikePost = (postId: string) => {
    const curEng = engagements[postId];
    const willLike = !(curEng?.likedByUserIds.includes(actor.id) ?? false);
    setEngagements((prev) => {
      const cur = prev[postId] ?? {
        likes: 0,
        stars: 0,
        likedByUserIds: [],
        starredByUserIds: [],
        comments: [],
      };
      const hasLiked = cur.likedByUserIds.includes(actor.id);
      const nextItem: PostEngagement = {
        ...cur,
        likes: Math.max(0, cur.likes + (hasLiked ? -1 : 1)),
        likedByUserIds: hasLiked
          ? cur.likedByUserIds.filter((id) => id !== actor.id)
          : [...cur.likedByUserIds, actor.id],
      };
      const next = { ...prev, [postId]: nextItem };
      saveEngagements(next);
      return next;
    });
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      void apiToggleReaction(resolveReactionTargetType(postId), postId, 'like');
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      void dbToggleReaction(
        actor.id,
        resolveReactionTargetType(postId),
        postId,
        'like',
        willLike
      );
    }
  };

  const toggleStarPost = (postId: string) => {
    const curEng = engagements[postId];
    const willStar = !(curEng?.starredByUserIds.includes(actor.id) ?? false);
    setEngagements((prev) => {
      const cur = prev[postId] ?? {
        likes: 0,
        stars: 0,
        likedByUserIds: [],
        starredByUserIds: [],
        comments: [],
      };
      const hasStarred = cur.starredByUserIds.includes(actor.id);
      const nextItem: PostEngagement = {
        ...cur,
        stars: Math.max(0, cur.stars + (hasStarred ? -1 : 1)),
        starredByUserIds: hasStarred
          ? cur.starredByUserIds.filter((id) => id !== actor.id)
          : [...cur.starredByUserIds, actor.id],
      };
      const next = { ...prev, [postId]: nextItem };
      saveEngagements(next);
      return next;
    });
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      void apiToggleReaction(resolveReactionTargetType(postId), postId, 'star');
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      void dbToggleReaction(
        actor.id,
        resolveReactionTargetType(postId),
        postId,
        'star',
        willStar
      );
    }
  };

  const addCommentToPost = (postId: string, text: string) => {
    if (!text.trim()) return;
    setEngagements((prev) => {
      const cur = prev[postId] ?? {
        likes: 0,
        stars: 0,
        likedByUserIds: [],
        starredByUserIds: [],
        comments: [],
      };
      const nextItem: PostEngagement = {
        ...cur,
        comments: [
          {
            id: `cmt-${Date.now()}`,
            authorName: actor.name,
            authorRole: actor.role,
            text: text.trim(),
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...cur.comments,
        ],
      };
      const next = { ...prev, [postId]: nextItem };
      saveEngagements(next);
      return next;
    });
    if (liveDbMode === 'api' && actor.role !== 'visitor') {
      void apiAddComment(resolveReactionTargetType(postId), postId, text.trim());
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      void dbAddComment(
        actor.id,
        actor.name,
        actor.role,
        resolveReactionTargetType(postId),
        postId,
        text.trim()
      );
    }
  };

  const updateChapterContent = async (
    chapterId: string,
    targetLang: Language,
    patch: ChapterCmsPatch
  ): Promise<{ ok: boolean; error?: string }> => {
    if (liveDbMode !== 'api') {
      return { ok: false, error: 'Start the dynamic API server (`npm run server`) to save chapters to SQLite.' };
    }
    const res = await apiUpdateChapter(chapterId, targetLang, patch);
    if (!res.ok || !res.chapter) {
      return { ok: false, error: res.error ?? 'Could not update chapter.' };
    }
    if (targetLang === lang) {
      setDynamicChapters((prev) =>
        (prev ?? localizedChapters).map((c) => (c.id === chapterId ? res.chapter! : c))
      );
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
      liveDbMode === 'api' && dynamicTracks && dynamicTracks.length > 0
        ? dynamicTracks
        : lang === 'bn' && bnBundle
          ? TRACKS.map((t) => bnBundle.getLocalizedTrack(t, lang))
          : TRACKS,
    [liveDbMode, dynamicTracks, lang, bnBundle]
  );

  const localizedChapters = useMemo(
    () =>
      liveDbMode === 'api' && dynamicChapters && dynamicChapters.length > 0
        ? dynamicChapters
        : lang === 'bn' && bnBundle
          ? ALL_CHAPTERS.map((c) => bnBundle.getLocalizedChapter(c, lang))
          : ALL_CHAPTERS,
    [liveDbMode, dynamicChapters, lang, bnBundle]
  );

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
      fontSize: Math.max(12, Math.min(22, prev.fontSize + delta)),
    }));
  }

  function handleSetFontSize(next: number) {
    setProgress((prev) => ({
      ...prev,
      fontSize: Math.max(12, Math.min(22, Math.round(next))),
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
      }}
    >
      <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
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
            showOneZoom={showOneZoomModal}
            onToggleOneZoom={() => setShowOneZoomModal((v) => !v)}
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
              mode={viewMode === 'chapter' ? 'docked' : 'floating'}
              activeTrackMeta={activeTrackMeta}
              chapters={localizedChapters}
              activeChapterId={activeChapter.id}
              onSelectChapter={(chapterId) => {
                setIsFloatingSidebarOpen(false);
                handleSelectChapter(chapterId);
              }}
              completedChapters={progress.completedChapters}
              bookmarks={progress.bookmarks}
              quizScores={progress.quizScores}
              isOpenDesktop={viewMode === 'chapter' ? isDesktopSidebarOpen : isFloatingSidebarOpen}
              isOpenMobile={isMobileSidebarOpen}
              onToggleMobile={() => setIsMobileSidebarOpen((o) => !o)}
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
              onToggleDesktop={() =>
                viewMode === 'chapter'
                  ? setIsDesktopSidebarOpen((o) => !o)
                  : setIsFloatingSidebarOpen((o) => !o)
              }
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
                  completedChapters={progress.completedChapters}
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
                  onOpenOneZoom={() => setShowOneZoomModal(true)}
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
                    <div className="mx-auto max-w-[960px] px-6 py-12 text-center text-xs text-[var(--ink-muted)]">
                      {lang === 'bn' ? 'অংশটি লোড হচ্ছে...' : 'Loading section...'}
                    </div>
                  }
                >
                  {viewMode === 'evo101' ? (
                    <Evolution101View
                      initialUnitId={evo101Unit}
                      onSelectUnit={(id) => setEvo101Unit(id)}
                      chapters={localizedChapters}
                      onGoHome={() => {
                        setViewMode('home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onSelectChapter={handleSelectChapter}
                      onOpenTreeRoom={handleOpenTreeRoom}
                      onOpenProof={handleOpenProof}
                      onOpenOneZoom={() => setShowOneZoomModal(true)}
                      onOpenTeachLearn={handleOpenTeachLearn}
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
                      completedChapters={progress.completedChapters}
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
                      completedChapters={progress.completedChapters}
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
                      completedChapters={progress.completedChapters}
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
                      completedChapters={progress.completedChapters}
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
            onOpenOneZoom={() => setShowOneZoomModal(true)}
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
            showOneZoom={showOneZoomModal}
            onToggleOneZoom={() => setShowOneZoomModal((v) => !v)}
            onOpenBlogger={() => {
              setViewMode('blogger');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAdmin={() => {
              setViewMode('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
          {showOneZoomModal && (
            <OneZoomExplorer
              variant="modal"
              onClose={() => setShowOneZoomModal(false)}
            />
          )}
        </div>
      </LanguageContext.Provider>
    </AuthContext.Provider>
  );
}

export default App;
