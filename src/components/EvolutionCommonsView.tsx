import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ExternalLink,
  Flame,
  Hash,
  Heart,
  ImagePlus,
  Lightbulb,
  MessageCircle,
  MessageSquareText,
  Plus,
  Send,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  getMemeCommonsSeed,
  type CommonsPost,
  type CommonsPostKind,
} from '../content/loader';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  apiCreateCommons,
  apiDeleteCommons,
  apiFetchBrainReactions,
  apiFetchCommons,
  apiFetchFollows,
  apiToggleFollow,
  apiToggleReaction,
  apiUploadMedia,
} from '../db/apiClient';
import {
  dbCreateCommonsPost,
  dbDeleteCommonsPost,
  dbFetchCommonsPosts,
  dbFetchFollowing,
  dbFetchUserBrainReactions,
  dbToggleFollow,
  dbToggleReaction,
  dbUploadCommonsMedia,
  isUuid,
} from '../db/repository';
import { isSupabaseConfigured } from '../db/supabaseClient';
import { copyToClipboard } from '../utils/citations';

const COMMONS_POSTS_KEY = 'hle_commons_posts_v1';
const COMMONS_FOLLOWING_KEY = 'hle_commons_following_v1';
const COMMONS_BRAIN_KEY = 'hle_commons_brain_v1';

const MEME_TEMPLATES = [
  { id: 'always-has-been', label: 'Always Has Been', src: './memes/tpl-always-has-been.png' },
  { id: 'drake', label: 'Drake Approve/Reject', src: './memes/tpl-drake.jpg' },
  { id: 'distracted', label: 'Distracted Look', src: './memes/tpl-distracted.jpg' },
  { id: 'two-buttons', label: 'Two Buttons', src: './memes/tpl-two-buttons.jpg' },
  { id: 'anakin-padme', label: 'Anakin & Padme', src: './memes/tpl-anakin-padme.png' },
  { id: 'evo', label: 'Camouflage Leaf', src: './thumb-evolution.jpg' },
  { id: 'ape', label: 'Specimen Fossil', src: './hero-specimen.jpg' },
];

const TOPIC_TAGS = [
  'All',
  '#ChimpCousin',
  '#NaturalSelection',
  '#Superbugs',
  '#LenskiLTEE',
  '#Chr2Fusion',
  '#TreeNotLadder',
  '#Bioinformatics',
];

function parseYoutubeEmbedUrl(raw: string): string | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const m = cleaned.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/
  );
  if (m && m[1]) {
    return `https://www.youtube.com/embed/${m[1]}?rel=0`;
  }
  return null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || 'EX';
}

interface EvolutionCommonsViewProps {
  onGoHome: () => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenProof: () => void;
}

export function EvolutionCommonsView({
  onGoHome,
  onSelectChapter,
  onOpenProof,
}: EvolutionCommonsViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const {
    actor,
    accounts,
    dbMode,
    registerAccount,
    switchAccountById,
    toggleLikePost,
    toggleStarPost,
    addCommentToPost,
    getEngagement,
  } = useAuth();

  const seedPosts = useMemo(() => getMemeCommonsSeed(lang), [lang]);
  const [userPosts, setUserPosts] = useState<CommonsPost[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>(['student-1', 'member-2']);
  const [brainReactedIds, setBrainReactedIds] = useState<string[]>([]);

  // Feed filters & interactive states
  const [feedMode, setFeedMode] = useState<
    'for-you' | 'meme' | 'reel' | 'thought' | 'following' | 'mine'
  >('for-you');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [authorProfileId, setAuthorProfileId] = useState<string | null>(null);
  const [openScienceFor, setOpenScienceFor] = useState<Record<string, boolean>>({});
  const [openCommentsFor, setOpenCommentsFor] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [reelSlideById, setReelSlideById] = useState<Record<string, number>>({});
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Composer state (collapsed by default as a clean dropdown menu)
  const [composerKind, setComposerKind] = useState<CommonsPostKind>('meme');
  const [composerOpen, setComposerOpen] = useState(false);
  const [memeTemplate, setMemeTemplate] = useState(MEME_TEMPLATES[0].src);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [topText, setTopText] = useState('');
  const [bottomText, setBottomText] = useState('');
  const [reelSlide1Title, setReelSlide1Title] = useState('');
  const [reelSlide1Sub, setReelSlide1Sub] = useState('');
  const [reelSlide2Title, setReelSlide2Title] = useState('');
  const [reelSlide2Sub, setReelSlide2Sub] = useState('');
  const [reelYoutubeUrl, setReelYoutubeUrl] = useState('');
  const [captionText, setCaptionText] = useState('');
  const [scienceText, setScienceText] = useState('');
  const [composerTag, setComposerTag] = useState('#NaturalSelection');
  const [composerError, setComposerError] = useState('');

  // Quick inline Normal-ID Signup state (for visitors & left rail)
  const [signupOpen, setSignupOpen] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [signupHandle, setSignupHandle] = useState('');
  const [signupBio, setSignupBio] = useState('');
  const [signupPass, setSignupPass] = useState('evo2026');
  const [signupError, setSignupError] = useState('');

  useEffect(() => {
    try {
      const rawPosts = window.localStorage.getItem(COMMONS_POSTS_KEY);
      if (rawPosts) {
        const parsed = JSON.parse(rawPosts);
        if (Array.isArray(parsed)) setUserPosts(parsed);
      }
      const rawFollow = window.localStorage.getItem(COMMONS_FOLLOWING_KEY);
      if (rawFollow) {
        const parsed = JSON.parse(rawFollow);
        if (Array.isArray(parsed)) setFollowingIds(parsed);
      }
      const rawBrain = window.localStorage.getItem(COMMONS_BRAIN_KEY);
      if (rawBrain) {
        const parsed = JSON.parse(rawBrain);
        if (Array.isArray(parsed)) setBrainReactedIds(parsed);
      }
    } catch {
      // Ignore storage read errors
    }

    if (dbMode === 'api') {
      apiFetchCommons(lang).then((remotePosts) => {
        if (remotePosts.length > 0) {
          setUserPosts(remotePosts);
        }
      });
    } else if (isSupabaseConfigured) {
      dbFetchCommonsPosts(lang).then((remotePosts) => {
        if (remotePosts.length > 0) {
          setUserPosts((prev) => {
            const seen = new Set(remotePosts.map((r) => r.id));
            return [...remotePosts, ...prev.filter((p) => !seen.has(p.id))];
          });
        }
      });
    }
  }, [lang, dbMode]);

  useEffect(() => {
    if (dbMode === 'api' && actor.role !== 'visitor') {
      Promise.all([apiFetchFollows(), apiFetchBrainReactions()]).then(
        ([remoteFollowing, remoteBrains]) => {
          setFollowingIds(remoteFollowing);
          setBrainReactedIds(remoteBrains);
        }
      );
      return;
    }
    if (!isSupabaseConfigured || !isUuid(actor.id)) return;
    Promise.all([
      dbFetchFollowing(actor.id),
      dbFetchUserBrainReactions(actor.id),
    ]).then(([remoteFollowing, remoteBrains]) => {
      if (remoteFollowing.length > 0) setFollowingIds(remoteFollowing);
      if (remoteBrains.length > 0) setBrainReactedIds(remoteBrains);
    });
  }, [actor.id, actor.role, dbMode]);

  const persistUserPosts = (next: CommonsPost[]) => {
    setUserPosts(next);
    try {
      window.localStorage.setItem(COMMONS_POSTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const toggleFollow = (targetUserId: string) => {
    const shouldFollow = !followingIds.includes(targetUserId);
    setFollowingIds((prev) => {
      const next = prev.includes(targetUserId)
        ? prev.filter((id) => id !== targetUserId)
        : [...prev, targetUserId];
      try {
        window.localStorage.setItem(COMMONS_FOLLOWING_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    if (dbMode === 'api' && actor.role !== 'visitor') {
      void apiToggleFollow(targetUserId);
    } else if (isSupabaseConfigured && isUuid(actor.id) && isUuid(targetUserId)) {
      void dbToggleFollow(actor.id, targetUserId, shouldFollow);
    }
  };

  const toggleBrainReaction = (postId: string) => {
    const shouldActivate = !brainReactedIds.includes(postId);
    setBrainReactedIds((prev) => {
      const next = prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId];
      try {
        window.localStorage.setItem(COMMONS_BRAIN_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    if (dbMode === 'api' && actor.role !== 'visitor') {
      void apiToggleReaction('commons', postId, 'brain');
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      void dbToggleReaction(actor.id, 'commons', postId, 'brain', shouldActivate);
    }
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (dbMode === 'api' && actor.role !== 'visitor') {
      if (file.size > 15_000_000) {
        setComposerError(
          isBn ? 'ছবি ১৫ মেগাবাইটের কম হতে হবে।' : 'Image must be under 15 MB.'
        );
        return;
      }
      const uploadedUrl = await apiUploadMedia(file);
      if (uploadedUrl) {
        setCustomImageUrl(uploadedUrl);
        setComposerError('');
        return;
      }
    }
    if (isSupabaseConfigured && isUuid(actor.id)) {
      if (file.size > 15_000_000) {
        setComposerError(
          isBn ? 'ছবি ১৫ মেগাবাইটের কম হতে হবে।' : 'Image must be under 15 MB.'
        );
        return;
      }
      const remoteUrl = await dbUploadCommonsMedia(actor.id, file);
      if (remoteUrl) {
        setCustomImageUrl(remoteUrl);
        setComposerError('');
        return;
      }
    }
    if (file.size > 1_250_000) {
      setComposerError(
        isBn
          ? 'ছবিটি ১.২ মেগাবাইটের কম হতে হবে।'
          : 'Image must be under 1.2 MB so it saves smoothly.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImageUrl(reader.result);
        setComposerError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateNormalId = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = signupName.trim();
    if (!cleanName) {
      setSignupError(isBn ? 'আপনার নাম লিখুন।' : 'Enter your display name.');
      return;
    }
    const handleClean = (signupHandle.trim() || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_')).replace(/^@+/, '');
    const emailSlug = `${handleClean || 'member'}_${Date.now().toString().slice(-4)}@howlifeevolves.org`;
    const res = await registerAccount(
      cleanName,
      emailSlug,
      signupPass.trim() || 'evo2026',
      'member',
      `@${handleClean}`,
      signupBio.trim() ||
        (isBn ? 'মিম ও রিলসের মাধ্যমে বিবর্তন শিখছি।' : 'Learning evolution through memes & reels.')
    );
    if (!res.ok) {
      setSignupError(res.error ?? 'Could not create ID.');
      return;
    }
    setSignupName('');
    setSignupHandle('');
    setSignupBio('');
    setSignupError('');
    setSignupOpen(false);
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (actor.role === 'visitor') {
      setComposerError(
        isBn
          ? 'পোস্ট করতে বাম পাশের Normal @ID বাটনে ক্লিক করে নিজের আইডি নিন বা বেছে নিন!'
          : 'Pick a Normal People @ID on the left or create your own @handle in 5 seconds to post.'
      );
      setSignupOpen(true);
      return;
    }

    const activeImage = customImageUrl.trim() || memeTemplate;

    if (composerKind === 'meme') {
      if (!topText.trim() && !bottomText.trim() && !captionText.trim()) {
        setComposerError(
          isBn ? 'মিমে অন্তত একটি লেখা বা ক্যাপশন দিন।' : 'Add top/bottom meme text or a caption.'
        );
        return;
      }
      const created: CommonsPost = {
        id: `user-meme-${Date.now()}`,
        kind: 'meme',
        authorId: actor.id,
        authorName: actor.name,
        authorHandle: actor.handle ?? `@${actor.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        avatarColor: actor.avatarColor ?? '#0f766e',
        createdAt: isBn ? 'এইমাত্র' : 'Just now',
        tag: composerTag,
        image: activeImage,
        topText: topText.trim(),
        bottomText: bottomText.trim(),
        caption: captionText.trim() || (isBn ? 'নতুন বিবর্তন মিম!' : 'Fresh evolutionary meme'),
        scienceBreakdown: scienceText.trim() || undefined,
        chapterId: 'evo-ch1',
        likeSeed: 1,
        brainSeed: 1,
        isUserCreated: true,
      };
      persistUserPosts([created, ...userPosts]);
      if (dbMode === 'api') {
        void apiCreateCommons(created, lang).then((saved) => {
          if (saved) {
            setUserPosts((prev) => prev.map((p) => (p.id === created.id ? saved : p)));
          }
        });
      } else if (isSupabaseConfigured && isUuid(actor.id)) {
        void dbCreateCommonsPost(created, actor.id, lang).then((saved) => {
          if (saved) {
            setUserPosts((prev) => prev.map((p) => (p.id === created.id ? saved : p)));
          }
        });
      }
      setTopText('');
      setBottomText('');
      setCaptionText('');
      setScienceText('');
      setCustomImageUrl('');
      setComposerError('');
      setComposerOpen(false);
      return;
    }

    if (composerKind === 'reel') {
      const ytEmbed = parseYoutubeEmbedUrl(reelYoutubeUrl);
      if (!ytEmbed && !reelSlide1Title.trim()) {
        setComposerError(
          isBn
            ? 'একটি YouTube Shorts লিংক দিন অথবা অন্তত স্লাইড ১-এর শিরোনাম লিখুন।'
            : 'Paste a YouTube / Shorts URL or write Slide 1 headline for your 9:16 kinetic reel.'
        );
        return;
      }
      const created: CommonsPost = {
        id: `user-reel-${Date.now()}`,
        kind: 'reel',
        authorId: actor.id,
        authorName: actor.name,
        authorHandle: actor.handle ?? `@${actor.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        avatarColor: actor.avatarColor ?? '#0f766e',
        createdAt: isBn ? 'এইমাত্র' : 'Just now',
        tag: composerTag,
        image: activeImage,
        videoEmbedUrl: ytEmbed ?? undefined,
        reelSlides: ytEmbed
          ? undefined
          : [
              {
                badge: '01 · Hook',
                headline: reelSlide1Title.trim(),
                subtext: reelSlide1Sub.trim() || captionText.trim(),
                image: activeImage,
              },
              ...(reelSlide2Title.trim()
                ? [
                    {
                      badge: '02 · Twist',
                      headline: reelSlide2Title.trim(),
                      subtext: reelSlide2Sub.trim(),
                      image: './thumb-biology.jpg',
                    },
                  ]
                : []),
            ],
        caption: captionText.trim() || reelSlide1Title.trim() || '9:16 Science Reel',
        scienceBreakdown: scienceText.trim() || undefined,
        chapterId: 'evo-ch4',
        likeSeed: 1,
        brainSeed: 1,
        isUserCreated: true,
      };
      persistUserPosts([created, ...userPosts]);
      if (dbMode === 'api') {
        void apiCreateCommons(created, lang).then((saved) => {
          if (saved) {
            setUserPosts((prev) => prev.map((p) => (p.id === created.id ? saved : p)));
          }
        });
      } else if (isSupabaseConfigured && isUuid(actor.id)) {
        void dbCreateCommonsPost(created, actor.id, lang).then((saved) => {
          if (saved) {
            setUserPosts((prev) => prev.map((p) => (p.id === created.id ? saved : p)));
          }
        });
      }
      setReelSlide1Title('');
      setReelSlide1Sub('');
      setReelSlide2Title('');
      setReelSlide2Sub('');
      setReelYoutubeUrl('');
      setCaptionText('');
      setScienceText('');
      setComposerError('');
      setComposerOpen(false);
      return;
    }

    if (!captionText.trim()) {
      setComposerError(isBn ? 'আপনার বিজ্ঞানের মতামতটি লিখুন।' : 'Write your science thought first.');
      return;
    }
    const created: CommonsPost = {
      id: `user-thought-${Date.now()}`,
      kind: 'thought',
      authorId: actor.id,
      authorName: actor.name,
      authorHandle: actor.handle ?? `@${actor.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      avatarColor: actor.avatarColor ?? '#0f766e',
      createdAt: isBn ? 'এইমাত্র' : 'Just now',
      tag: composerTag,
      caption: captionText.trim(),
      scienceBreakdown: scienceText.trim() || undefined,
      chapterId: 'evo-ch1',
      likeSeed: 1,
      brainSeed: 1,
      isUserCreated: true,
    };
    persistUserPosts([created, ...userPosts]);
    if (dbMode === 'api') {
      void apiCreateCommons(created, lang).then((saved) => {
        if (saved) {
          setUserPosts((prev) => prev.map((p) => (p.id === created.id ? saved : p)));
        }
      });
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      void dbCreateCommonsPost(created, actor.id, lang).then((saved) => {
        if (saved) {
          setUserPosts((prev) => prev.map((p) => (p.id === created.id ? saved : p)));
        }
      });
    }
    setCaptionText('');
    setScienceText('');
    setComposerError('');
    setComposerOpen(false);
  };

  const allCommonsPosts = useMemo(() => {
    const seen = new Set(userPosts.map((p) => p.id));
    return [...userPosts, ...seedPosts.filter((p) => !seen.has(p.id))];
  }, [userPosts, seedPosts]);

  const visiblePosts = useMemo(() => {
    return allCommonsPosts.filter((p) => {
      if (authorProfileId && p.authorId !== authorProfileId) return false;
      if (selectedTag !== 'All' && p.tag !== selectedTag) return false;
      if (feedMode === 'following') return followingIds.includes(p.authorId);
      if (feedMode === 'mine') return p.authorId === actor.id;
      if (feedMode !== 'for-you' && p.kind !== feedMode) return false;
      return true;
    });
  }, [allCommonsPosts, authorProfileId, selectedTag, feedMode, followingIds, actor.id]);

  // Top scholars leaderboard ranked across all normal accounts
  const leaderboard = useMemo(() => {
    const scoreMap = new globalThis.Map<
      string,
      { id: string; name: string; handle: string; avatarColor: string; score: number; posts: number }
    >();
    for (const acc of accounts) {
      scoreMap.set(acc.id, {
        id: acc.id,
        name: acc.name,
        handle: acc.handle ?? `@${acc.id}`,
        avatarColor: acc.avatarColor ?? '#0f766e',
        score: 0,
        posts: 0,
      });
    }
    for (const post of allCommonsPosts) {
      const eng = getEngagement(post.id);
      const pts =
        post.likeSeed +
        eng.likes +
        post.brainSeed +
        (brainReactedIds.includes(post.id) ? 5 : 0);
      const existing = scoreMap.get(post.authorId) ?? {
        id: post.authorId,
        name: post.authorName,
        handle: post.authorHandle,
        avatarColor: post.avatarColor ?? '#0f766e',
        score: 0,
        posts: 0,
      };
      existing.score += pts;
      existing.posts += 1;
      scoreMap.set(post.authorId, existing);
    }
    return Array.from(scoreMap.values())
      .filter((item) => item.posts > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [accounts, allCommonsPosts, getEngagement, brainReactedIds]);

  const triggerHeartBurst = (postId: string, onlyIfNotLiked = false) => {
    const eng = getEngagement(postId);
    const alreadyLiked = eng.likedByUserIds.includes(actor.id);
    if (!onlyIfNotLiked || !alreadyLiked) {
      toggleLikePost(postId);
    }
    setHeartBurstId(postId);
    setTimeout(() => {
      setHeartBurstId((cur) => (cur === postId ? null : cur));
    }, 680);
  };

  const sharePostLink = async (postId: string) => {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}#/commons`
        : '#/commons';
    if (await copyToClipboard(url)) {
      setCopiedId(postId);
      setTimeout(() => setCopiedId((c) => (c === postId ? null : c)), 1800);
    }
  };

  const submitComment = (postId: string) => {
    const txt = (commentDrafts[postId] ?? '').trim();
    if (!txt) return;
    addCommentToPost(postId, txt);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    setOpenCommentsFor((prev) => ({ ...prev, [postId]: true }));
  };

  const normalPeopleAccounts = accounts.filter((a) => a.role === 'member');
  const activeAuthorObj = authorProfileId
    ? accounts.find((a) => a.id === authorProfileId) ??
      allCommonsPosts.find((p) => p.authorId === authorProfileId)
    : null;

  return (
    <div className="mx-auto w-full max-w-[1600px] px-2.5 py-3 sm:px-6 sm:py-6 chapter-enter">
      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)_255px] xl:grid-cols-[265px_minmax(0,1fr)_285px] lg:items-start">
        {/* ============================================================
            LEFT RAIL: Normal People Profile IDs, Create Handle, Topics
           ============================================================ */}
        <aside className="rail-scroll order-2 space-y-4 lg:order-1 lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1.5 lg:pb-6">
          {/* Active Normal User Profile Card */}
          <div className="feed-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 hairline-b">
              <button
                type="button"
                onClick={onGoHome}
                className="btn-transition inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{isBn ? 'হোম ফিড' : 'Home Feed'}</span>
              </button>
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)]">
                EvoCommons
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-medium text-white"
                style={{ backgroundColor: actor.avatarColor ?? '#0f766e' }}
              >
                {getInitials(actor.name)}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                  {actor.name}
                </div>
                <div className="truncate font-code text-[11px] text-[var(--accent-ink)]">
                  {actor.handle ?? '@guest_explorer'}
                </div>
              </div>
            </div>

            {actor.bio && (
              <p className="text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                {actor.bio}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 rounded-[10px] bg-[var(--bg-raised)] p-2 text-center text-[11px]">
              <div>
                <div className="font-code font-medium text-[var(--ink-primary)] tabular-nums">
                  {followingIds.length}
                </div>
                <div className="text-[var(--ink-muted)]">
                  {isBn ? 'অনুসরণ' : 'Following'}
                </div>
              </div>
              <div>
                <div className="font-code font-medium text-[var(--ink-primary)] tabular-nums">
                  {allCommonsPosts.filter((p) => p.authorId === actor.id).length}
                </div>
                <div className="text-[var(--ink-muted)]">
                  {isBn ? 'আমার পোস্ট' : 'Posts'}
                </div>
              </div>
            </div>

            {/* Instant 1-Tap Switch Among Normal People IDs */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                {isBn ? 'সাধারণ ইউজার আইডি বেছে নিন:' : 'Switch Normal User @ID:'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {normalPeopleAccounts.map((acc) => {
                  const active = acc.id === actor.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => switchAccountById(acc.id)}
                      className="btn-transition rounded-full px-2.5 py-1 font-code text-[11px] font-medium"
                      style={
                        active
                          ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                          : {
                              backgroundColor: 'var(--bg-raised)',
                              color: 'var(--ink-secondary)',
                              border: '1px solid var(--hairline)',
                            }
                      }
                    >
                      {acc.handle ?? acc.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSignupOpen((v) => !v)}
              className="btn-transition inline-flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] py-2 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
            >
              <UserPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{isBn ? 'নিজের @ID তৈরি করুন' : 'Create Your Own @ID'}</span>
            </button>

            {signupOpen && (
              <form onSubmit={handleCreateNormalId} className="space-y-2 pt-2 border-t border-[var(--hairline)]">
                <input
                  type="text"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder={isBn ? 'আপনার নাম (যেমন: Tanvir)' : 'Full name (e.g. Maya Karim)'}
                  className="h-8 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                />
                <input
                  type="text"
                  value={signupHandle}
                  onChange={(e) => setSignupHandle(e.target.value)}
                  placeholder="@handle (e.g. @maya_evo)"
                  className="h-8 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 font-code text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                />
                <input
                  type="text"
                  value={signupBio}
                  onChange={(e) => setSignupBio(e.target.value)}
                  placeholder={isBn ? 'সংক্ষিপ্ত পরিচয় (ঐচ্ছিক)' : 'Short bio (optional)'}
                  className="h-8 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                />
                <input
                  type="password"
                  value={signupPass}
                  onChange={(e) => setSignupPass(e.target.value)}
                  placeholder="Password"
                  className="h-8 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                />
                {signupError && (
                  <p className="text-[11px] text-[var(--semantic-neg)]">{signupError}</p>
                )}
                <button
                  type="submit"
                  className="btn-transition w-full rounded-[8px] py-1.5 text-xs font-medium"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  {isBn ? 'তৈরি করে লগইন করুন' : 'Create ID & Join Commons'}
                </button>
              </form>
            )}
          </div>

          {/* Topic Filter List */}
          <div className="feed-card p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)] pb-2 hairline-b">
              <Hash className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{isBn ? 'টপিক অনুযায়ী মিম ও রিলস' : 'Filter by Science Tag'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TOPIC_TAGS.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className="btn-transition rounded-full px-2.5 py-1 font-code text-[11px] font-medium"
                    style={
                      active
                        ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                        : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
                    }
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* ============================================================
            CENTER COLUMN: Composer + Meme/Reel Stream
           ============================================================ */}
        <div className="order-1 mx-auto w-full min-w-0 max-w-[720px] space-y-5 lg:order-2">
          {/* Page Intro Banner */}
          <header className="feed-card p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-code text-[var(--accent-ink)]">
                <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[var(--accent)]" />
                <Flame className="h-3.5 w-3.5 text-[var(--like-color)]" />
                <span>
                  {isBn
                    ? 'EvoCommons · মিম, রিলস ও বুদ্ধিবৃত্তিক বিজ্ঞান আড্ডা'
                    : 'EvoCommons · Intellectual Memes, 9:16 Reels & Science Community'}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenProof}
                className="text-xs font-medium text-[var(--accent-ink)] hover:underline"
              >
                {isBn ? 'মূল প্রমাণ ও মিথ দেখো' : 'Verify in Proof Labs'}
              </button>
            </div>
            <h1 className="font-display text-xl sm:text-2xl text-[var(--ink-primary)]">
              {isBn
                ? 'মিম ও রিলসের মাধ্যমে বিবর্তন শিখুন এবং শেয়ার করুন'
                : 'Learn and Share Evolution Through Smart Memes & Short Reels'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
              {isBn
                ? 'যেকোনো সাধারণ মানুষ নিজের @ID দিয়ে মিম তৈরি করতে, শর্টস/রিলস পোস্ট করতে এবং প্রতিটি মিমের পেছনের আসল বিজ্ঞান পড়ে বুঝতে পারেন।'
                : 'Anyone with a normal @handle can make memes, publish 9:16 science reels, debate real evolutionary mechanisms, and tap "Science Behind This Meme" to trace peer-reviewed chapters.'}
            </p>
          </header>

          {/* Interactive Meme & Reel Post Composer Dropdown */}
          <section className="feed-card p-3.5 sm:p-4 space-y-3.5">
            <div
              className={`flex flex-wrap items-center justify-between gap-2 ${
                composerOpen ? 'pb-3 hairline-b' : ''
              }`}
            >
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'meme', en: 'Meme Maker', bn: 'মিম বানান', icon: ImagePlus },
                    { id: 'reel', en: '9:16 Reel', bn: '৯:১৬ রিলস', icon: Clapperboard },
                    { id: 'thought', en: 'Science Take', bn: 'বিজ্ঞান ভাবনা', icon: MessageSquareText },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = composerOpen && composerKind === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        if (composerOpen && composerKind === mode.id) {
                          setComposerOpen(false);
                        } else {
                          setComposerKind(mode.id);
                          setComposerOpen(true);
                        }
                      }}
                      className="btn-transition inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
                      style={
                        active
                          ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                          : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
                      }
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{isBn ? mode.bn : mode.en}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-expanded={composerOpen}
                onClick={() => setComposerOpen((o) => !o)}
                className="btn-transition inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
              >
                <span>
                  {composerOpen
                    ? isBn
                      ? 'বন্ধ করুন'
                      : 'Close'
                    : isBn
                      ? 'পোস্ট লিখুন'
                      : 'Create Post'}
                </span>
                <ChevronDown
                  className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                  style={{
                    transform: composerOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 160ms ease',
                  }}
                />
              </button>
            </div>

            {composerOpen && (
              <form onSubmit={handlePublishPost} className="space-y-3">
                {composerKind === 'meme' && (
                  <>
                    {/* Compact Template Dropdown + Preview + Photo Upload */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-[var(--ink-secondary)]">
                          {isBn ? 'টেমপ্লেট:' : 'Template:'}
                        </span>
                        <img
                          src={customImageUrl.trim() || memeTemplate}
                          alt="Selected meme template"
                          className="h-7 w-10 rounded-[6px] object-cover border border-[var(--hairline)] bg-[#11181c]"
                        />
                        <select
                          aria-label={isBn ? 'মিম টেমপ্লেট বেছে নিন' : 'Choose meme template'}
                          value={customImageUrl ? '' : memeTemplate}
                          onChange={(e) => {
                            if (!e.target.value) return;
                            setCustomImageUrl('');
                            setMemeTemplate(e.target.value);
                          }}
                          className="h-8 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                        >
                          {customImageUrl && (
                            <option value="">
                              {isBn ? 'কাস্টম ছবি নির্বাচিত' : 'Custom Image Selected'}
                            </option>
                          )}
                          {MEME_TEMPLATES.map((tpl) => (
                            <option key={tpl.id} value={tpl.src}>
                              {tpl.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <label className="btn-transition inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-[11px] font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]">
                        <Plus className="h-3 w-3" />
                        <span>{isBn ? 'ছবি আপলোড' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <input
                      type="url"
                      value={customImageUrl}
                      onChange={(e) => setCustomImageUrl(e.target.value)}
                      placeholder={
                        isBn
                          ? 'অথবা ছবির লিংক দিন (ঐচ্ছিক)'
                          : 'Or paste a custom image URL (optional)'
                      }
                      className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                    />

                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={topText}
                        onChange={(e) => setTopText(e.target.value)}
                        placeholder={isBn ? 'ওপরের মিম লেখা (Setup)' : 'Top meme text (Setup)'}
                        className="h-9 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                      />
                      <input
                        type="text"
                        value={bottomText}
                        onChange={(e) => setBottomText(e.target.value)}
                        placeholder={isBn ? 'নিচের পাঞ্চলাইন (Punchline)' : 'Bottom meme text (Punchline)'}
                        className="h-9 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </div>

                    {/* Live Meme Canvas Preview */}
                    {(topText.trim() || bottomText.trim() || customImageUrl.trim()) && (
                      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[12px] bg-[#11181c] text-white">
                        <img
                          src={customImageUrl.trim() || memeTemplate}
                          alt="Meme preview"
                          className="h-full w-full object-cover opacity-80"
                        />
                        {topText.trim() && (
                          <div className="absolute inset-x-3 top-3 rounded-[8px] bg-black/75 px-3 py-1.5 text-center text-xs sm:text-sm font-medium tracking-tight text-white">
                            {topText}
                          </div>
                        )}
                        {bottomText.trim() && (
                          <div className="absolute inset-x-3 bottom-3 rounded-[8px] bg-black/80 px-3 py-1.5 text-center text-xs sm:text-sm font-medium tracking-tight text-amber-200">
                            {bottomText}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {composerKind === 'reel' && (
                  <div className="space-y-2.5">
                    <input
                      type="url"
                      value={reelYoutubeUrl}
                      onChange={(e) => setReelYoutubeUrl(e.target.value)}
                      placeholder={
                        isBn
                          ? 'YouTube / YouTube Shorts লিংক দিন (অথবা নিচে স্লাইড রিলস লিখুন)'
                          : 'Paste YouTube / Shorts URL (or leave blank to build a 2-slide kinetic reel below)'
                      }
                      className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={reelSlide1Title}
                        onChange={(e) => setReelSlide1Title(e.target.value)}
                        placeholder={isBn ? 'রিল স্লাইড ১: হুক শিরোনাম' : 'Reel Slide 1: Hook headline'}
                        className="h-9 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                      />
                      <input
                        type="text"
                        value={reelSlide1Sub}
                        onChange={(e) => setReelSlide1Sub(e.target.value)}
                        placeholder={isBn ? 'স্লাইড ১ বিস্তারিত' : 'Slide 1 detail'}
                        className="h-9 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                      />
                      <input
                        type="text"
                        value={reelSlide2Title}
                        onChange={(e) => setReelSlide2Title(e.target.value)}
                        placeholder={isBn ? 'রিল স্লাইড ২: মূল টুইস্ট (ঐচ্ছিক)' : 'Reel Slide 2: Reveal (optional)'}
                        className="h-9 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                      />
                      <input
                        type="text"
                        value={reelSlide2Sub}
                        onChange={(e) => setReelSlide2Sub(e.target.value)}
                        placeholder={isBn ? 'স্লাইড ২ বিস্তারিত' : 'Slide 2 explanation'}
                        className="h-9 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>
                )}

                <textarea
                  rows={2}
                  value={captionText}
                  onChange={(e) => setCaptionText(e.target.value)}
                  placeholder={
                    isBn
                      ? 'আপনার পোস্টের ক্যাপশন বা বৈজ্ঞানিক প্রশ্ন লিখুন...'
                      : 'Write a witty caption or question for fellow thinkers...'
                  }
                  className="w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-2 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                />

                <input
                  type="text"
                  value={scienceText}
                  onChange={(e) => setScienceText(e.target.value)}
                  placeholder={
                    isBn
                      ? 'এর পেছনের আসল বিজ্ঞান (ঐচ্ছিক · পাঠকেরা ট্যাপ করে দেখবে)'
                      : 'Real science behind this meme/reel (optional, reveals on tap)'
                  }
                  className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                />

                {composerError && (
                  <p className="text-xs text-[var(--semantic-neg)]">{composerError}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[var(--ink-muted)]">Tag:</span>
                    <select
                      value={composerTag}
                      onChange={(e) => setComposerTag(e.target.value)}
                      className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 font-code text-xs text-[var(--ink-primary)]"
                    >
                      {TOPIC_TAGS.filter((t) => t !== 'All').map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }}
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      {isBn
                        ? `পোস্ট করুন (${actor.handle ?? '@guest'})`
                        : `Post as ${actor.handle ?? '@guest'}`}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Feed Mode Tabs + Active Profile Banner */}
          <div className="feed-card p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'for-you', en: 'For You', bn: 'সব পোস্ট' },
                  { id: 'meme', en: 'Memes', bn: 'মিম' },
                  { id: 'reel', en: 'Reels (9:16)', bn: 'রিলস' },
                  { id: 'thought', en: 'Science Takes', bn: 'বিজ্ঞান মতামত' },
                  { id: 'following', en: 'Following', bn: 'অনুসরণ' },
                  { id: 'mine', en: 'My Posts', bn: 'আমার পোস্ট' },
                ] as const
              ).map((t) => {
                const active = feedMode === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFeedMode(t.id)}
                    className="btn-transition rounded-full px-3 py-1.5 text-xs font-medium"
                    style={
                      active
                        ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                        : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
                    }
                  >
                    {isBn ? t.bn : t.en}
                  </button>
                );
              })}
            </div>

            {authorProfileId && (
              <div className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--accent-soft)] px-3 py-2 text-xs">
                <span className="font-medium text-[var(--accent-ink)]">
                  {isBn ? 'প্রোফাইল ফিল্টার:' : 'Viewing profile:'}{' '}
                  {'authorHandle' in (activeAuthorObj ?? {})
                    ? (activeAuthorObj as CommonsPost).authorHandle
                    : (activeAuthorObj as { handle?: string } | null)?.handle ?? authorProfileId}
                </span>
                <button
                  type="button"
                  onClick={() => setAuthorProfileId(null)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{isBn ? 'ফিল্টার সরান' : 'Show Everyone'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Meme, Reel & Thought Cards Stream */}
          {visiblePosts.length === 0 ? (
            <div className="feed-card p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {isBn ? 'এই ফিল্টারে এখনো কোনো পোস্ট নেই' : 'No posts match this filter yet'}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                {isBn
                  ? 'ওপরের ফর্ম ব্যবহার করে আপনার প্রথম মিম বা রিলস শেয়ার করুন।'
                  : 'Use the Meme Maker or 9:16 Reel composer above to publish the first one.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {visiblePosts.map((post) => {
                const eng = getEngagement(post.id);
                const hasLiked = eng.likedByUserIds.includes(actor.id);
                const hasSaved = eng.starredByUserIds.includes(actor.id);
                const hasBrain = brainReactedIds.includes(post.id);
                const isFollowing = followingIds.includes(post.authorId);
                const scienceOpen = Boolean(openScienceFor[post.id]);
                const commentsOpen = Boolean(openCommentsFor[post.id]);
                const activeSlideIdx = reelSlideById[post.id] ?? 0;

                return (
                  <article key={post.id} className="feed-card p-4 sm:p-5 space-y-3">
                    {/* Post Header */}
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setAuthorProfileId(post.authorId)}
                        className="flex items-center gap-2.5 text-left group"
                      >
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-medium text-white"
                          style={{ backgroundColor: post.avatarColor ?? '#0f766e' }}
                        >
                          {getInitials(post.authorName)}
                        </div>
                        <div>
                          <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-primary)] group-hover:underline">
                            <span>{post.authorName}</span>
                            <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                          </div>
                          <div className="font-code text-[11px] text-[var(--ink-muted)]">
                            {post.authorHandle} · {post.createdAt}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedTag(post.tag)}
                          className="rounded-full bg-[var(--bg-raised)] px-2.5 py-0.5 font-code text-[11px] text-[var(--accent-ink)] hover:bg-[var(--accent-soft)]"
                        >
                          {post.tag}
                        </button>

                        {post.authorId !== actor.id && (
                          <button
                            type="button"
                            onClick={() => toggleFollow(post.authorId)}
                            className="btn-transition rounded-full px-2.5 py-1 text-[11px] font-medium"
                            style={
                              isFollowing
                                ? {
                                    backgroundColor: 'var(--accent-soft)',
                                    color: 'var(--accent-ink)',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-raised)',
                                    color: 'var(--ink-primary)',
                                    border: '1px solid var(--hairline)',
                                  }
                            }
                          >
                            {isFollowing
                              ? isBn
                                ? 'অনুসরিত'
                                : 'Following'
                              : isBn
                                ? '+ ফলো'
                                : '+ Follow'}
                          </button>
                        )}

                        {post.isUserCreated && post.authorId === actor.id && (
                          <button
                            type="button"
                            onClick={() => {
                              persistUserPosts(userPosts.filter((u) => u.id !== post.id));
                              if (dbMode === 'api' && actor.role !== 'visitor') {
                                void apiDeleteCommons(post.id);
                              } else if (isSupabaseConfigured && isUuid(actor.id)) {
                                void dbDeleteCommonsPost(post.id);
                              }
                            }}
                            aria-label="Delete post"
                            className="rounded-full p-1.5 text-[var(--ink-muted)] hover:text-[var(--semantic-neg)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Visual Payload: MEME */}
                    {post.kind === 'meme' && (
                      <div className="space-y-2">
                        <div
                          onDoubleClick={() => triggerHeartBurst(post.id, true)}
                          className={
                            post.isFullMemeImage
                              ? 'relative w-full select-none overflow-hidden rounded-[14px] border border-[var(--hairline-strong)] bg-[#0f1418] cursor-pointer'
                              : 'relative aspect-[16/10] w-full select-none overflow-hidden rounded-[14px] bg-[#11181c] cursor-pointer'
                          }
                        >
                          <img
                            src={post.image ?? './thumb-evolution.jpg'}
                            alt={post.caption}
                            loading="lazy"
                            className={
                              post.isFullMemeImage
                                ? 'mx-auto block max-h-[560px] w-full object-contain'
                                : 'h-full w-full object-cover opacity-82'
                            }
                          />
                          {!post.isFullMemeImage && post.topText && (
                            <div className="absolute inset-x-3 top-3 rounded-[10px] bg-black/78 px-3 py-1.5 text-center text-xs sm:text-sm font-medium text-white shadow">
                              {post.topText}
                            </div>
                          )}
                          {!post.isFullMemeImage && post.bottomText && (
                            <div className="absolute inset-x-3 bottom-3 rounded-[10px] bg-black/82 px-3 py-2 text-center text-xs sm:text-sm font-medium text-amber-200 shadow">
                              {post.bottomText}
                            </div>
                          )}
                          {heartBurstId === post.id && (
                            <Heart
                              aria-hidden="true"
                              className="heart-burst pointer-events-none absolute left-1/2 top-1/2 h-16 w-16"
                              style={{ fill: '#fb7185', color: '#fb7185' }}
                            />
                          )}
                        </div>
                        {post.sourceCredit && (
                          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[var(--ink-muted)]">
                            <span className="font-code">{post.sourceCredit}</span>
                            {post.sourceUrl && (
                              <a
                                href={post.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[var(--accent-ink)] hover:underline"
                              >
                                <span>{isBn ? 'মূল পোস্ট দেখো' : 'View original'}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Visual Payload: 9:16 REEL */}
                    {post.kind === 'reel' && (
                      <div className="flex justify-center">
                        {post.videoEmbedUrl ? (
                          <div className="relative aspect-[9/16] w-full max-w-[330px] max-h-[520px] overflow-hidden rounded-[18px] border border-[var(--hairline-strong)] bg-[#0c0f12]">
                            <iframe
                              src={post.videoEmbedUrl}
                              title={post.caption}
                              loading="lazy"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="h-full w-full border-0"
                            />
                          </div>
                        ) : post.reelSlides && post.reelSlides.length > 0 ? (
                          (() => {
                            const slide =
                              post.reelSlides[activeSlideIdx] ?? post.reelSlides[0];
                            return (
                              <div
                                onDoubleClick={() => triggerHeartBurst(post.id, true)}
                                className="relative flex aspect-[9/16] w-full max-w-[330px] max-h-[520px] select-none flex-col justify-between overflow-hidden rounded-[18px] border border-[var(--hairline-strong)] bg-[#11181c] text-white cursor-pointer"
                              >
                                <img
                                  src={slide.image}
                                  alt={slide.headline}
                                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0"
                                  style={{
                                    background:
                                      'linear-gradient(180deg, rgba(10,14,18,0.82) 0%, rgba(10,14,18,0.22) 45%, rgba(10,14,18,0.92) 100%)',
                                  }}
                                />
                                <div className="relative z-10 space-y-2 p-3.5">
                                  <div className="flex gap-1">
                                    {post.reelSlides.map((_, sIdx) => (
                                      <button
                                        key={sIdx}
                                        type="button"
                                        aria-label={`Reel slide ${sIdx + 1}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setReelSlideById((p) => ({
                                            ...p,
                                            [post.id]: sIdx,
                                          }));
                                        }}
                                        className="h-1 flex-1 rounded-full"
                                        style={{
                                          backgroundColor:
                                            sIdx <= activeSlideIdx
                                              ? '#2dd4bf'
                                              : 'rgba(255,255,255,0.28)',
                                        }}
                                      />
                                    ))}
                                  </div>
                                  <div className="flex items-center justify-between text-[10px] font-code text-emerald-200">
                                    <span>{slide.badge}</span>
                                    <span>9:16 REEL</span>
                                  </div>
                                </div>

                                <div className="relative z-10 space-y-2 p-4">
                                  <h3 className="font-display text-lg leading-snug text-white">
                                    {slide.headline}
                                  </h3>
                                  <p className="text-xs leading-relaxed text-slate-200">
                                    {slide.subtext}
                                  </p>
                                  {post.reelSlides.length > 1 && (
                                    <div className="flex items-center justify-between pt-1">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setReelSlideById((prev) => ({
                                            ...prev,
                                            [post.id]:
                                              (activeSlideIdx - 1 + post.reelSlides!.length) %
                                              post.reelSlides!.length,
                                          }));
                                        }}
                                        className="flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80"
                                      >
                                        <ChevronLeft className="h-4 w-4" />
                                      </button>
                                      <span className="font-code text-[10px] text-white/80">
                                        {activeSlideIdx + 1}/{post.reelSlides.length}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setReelSlideById((prev) => ({
                                            ...prev,
                                            [post.id]:
                                              (activeSlideIdx + 1) % post.reelSlides!.length,
                                          }));
                                        }}
                                        className="flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/80"
                                      >
                                        <ChevronRight className="h-4 w-4" />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {heartBurstId === post.id && (
                                  <Heart
                                    aria-hidden="true"
                                    className="heart-burst pointer-events-none absolute left-1/2 top-1/2 h-14 w-14"
                                    style={{ fill: '#fb7185', color: '#fb7185' }}
                                  />
                                )}
                              </div>
                            );
                          })()
                        ) : null}
                      </div>
                    )}

                    {/* Caption */}
                    <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-primary)]">
                      {post.caption}
                    </p>

                    {/* Expandable Science Behind This Meme */}
                    {post.scienceBreakdown && (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenScienceFor((p) => ({
                              ...p,
                              [post.id]: !p[post.id],
                            }))
                          }
                          className="btn-transition inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent-ink)]"
                        >
                          <Lightbulb className="h-3.5 w-3.5" />
                          <span>
                            {scienceOpen
                              ? isBn
                                ? 'বিজ্ঞান ব্যাখ্যা লুকাও'
                                : 'Hide Real Science'
                              : isBn
                                ? 'এর পেছনের আসল বিজ্ঞান পড়ুন'
                                : 'Real Science Behind This'}
                          </span>
                        </button>

                        {scienceOpen && (
                          <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5 space-y-2 text-xs">
                            <p className="leading-relaxed text-[var(--ink-secondary)]">
                              {post.scienceBreakdown}
                            </p>
                            {post.chapterId && (
                              <button
                                type="button"
                                onClick={() => onSelectChapter(post.chapterId!)}
                                className="inline-flex items-center gap-1 font-medium text-[var(--accent-ink)] hover:underline"
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                <span>
                                  {isBn
                                    ? 'মূল অধ্যায় ও সিমুলেশনে যাও'
                                    : 'Go deeper in the textbook chapter'}
                                </span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="space-y-2.5 pt-2 border-t border-[var(--hairline)]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => triggerHeartBurst(post.id, false)}
                            aria-pressed={hasLiked}
                            className="btn-transition inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)]"
                            style={
                              hasLiked
                                ? {
                                    color: 'var(--like-color)',
                                    backgroundColor: 'var(--bg-raised)',
                                  }
                                : { color: 'var(--ink-secondary)' }
                            }
                          >
                            <Heart
                              className="h-4 w-4"
                              style={hasLiked ? { fill: 'var(--like-color)' } : undefined}
                            />
                            <span className="font-code tabular-nums">
                              {post.likeSeed + eng.likes}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleBrainReaction(post.id)}
                            aria-pressed={hasBrain}
                            title={isBn ? 'নতুন কিছু শিখলাম' : 'Learned something (Big Brain)'}
                            className="btn-transition inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)]"
                            style={
                              hasBrain
                                ? {
                                    color: 'var(--semantic-warn)',
                                    backgroundColor: 'var(--bg-raised)',
                                  }
                                : { color: 'var(--ink-secondary)' }
                            }
                          >
                            <Lightbulb className="h-4 w-4" />
                            <span className="font-code tabular-nums">
                              {post.brainSeed + (hasBrain ? 1 : 0)}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenCommentsFor((p) => ({
                                ...p,
                                [post.id]: !p[post.id],
                              }))
                            }
                            className="btn-transition inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span className="font-code tabular-nums">
                              {eng.comments.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => sharePostLink(post.id)}
                            className="btn-transition inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            <span>
                              {copiedId === post.id
                                ? isBn
                                  ? 'কপি হয়েছে'
                                  : 'Copied'
                                : isBn
                                  ? 'শেয়ার'
                                  : 'Share'}
                            </span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleStarPost(post.id)}
                          aria-pressed={hasSaved}
                          className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--bg-raised)]"
                          style={
                            hasSaved
                              ? { color: 'var(--accent)' }
                              : { color: 'var(--ink-muted)' }
                          }
                        >
                          <Bookmark
                            className="h-4 w-4"
                            style={hasSaved ? { fill: 'var(--accent)' } : undefined}
                          />
                        </button>
                      </div>

                      {commentsOpen && (
                        <div className="space-y-2 rounded-[12px] bg-[var(--bg-raised)] p-3">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={commentDrafts[post.id] ?? ''}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  submitComment(post.id);
                                }
                              }}
                              placeholder={
                                isBn
                                  ? `${actor.handle ?? actor.name} হিসেবে মন্তব্য করুন...`
                                  : `Reply as ${actor.handle ?? actor.name}...`
                              }
                              className="h-8 flex-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                            />
                            <button
                              type="button"
                              onClick={() => submitComment(post.id)}
                              className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-full"
                              style={{
                                backgroundColor: 'var(--accent)',
                                color: 'var(--on-accent)',
                              }}
                            >
                              <Send className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {eng.comments.length > 0 && (
                            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                              {eng.comments.map((c) => (
                                <div
                                  key={c.id}
                                  className="rounded-[8px] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs"
                                >
                                  <span className="font-medium text-[var(--ink-primary)] mr-1.5">
                                    {c.authorName}
                                  </span>
                                  <span className="text-[var(--ink-secondary)]">
                                    {c.text}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* ============================================================
            RIGHT RAIL: People to Follow + Top Meme Scholars
           ============================================================ */}
        <aside className="rail-scroll order-3 space-y-4 lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1.5 lg:pb-6">
          <div className="feed-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 hairline-b">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{isBn ? 'কমিউনিটি সদস্যরা' : 'People to Follow'}</span>
              </div>
              <span className="font-code text-[10px] text-[var(--ink-muted)]">
                {accounts.length} {isBn ? 'জন' : 'members'}
              </span>
            </div>

            <div className="space-y-2.5">
              {accounts
                .filter((acc) => acc.id !== actor.id)
                .map((acc) => {
                  const following = followingIds.includes(acc.id);
                  return (
                    <div
                      key={acc.id}
                      className="flex items-start justify-between gap-2 rounded-[10px] bg-[var(--bg-raised)] p-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => setAuthorProfileId(acc.id)}
                        className="flex min-w-0 flex-1 items-start gap-2 text-left"
                      >
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white"
                          style={{ backgroundColor: acc.avatarColor ?? '#0f766e' }}
                        >
                          {getInitials(acc.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-[var(--ink-primary)] hover:underline">
                            {acc.name}
                          </div>
                          <div className="truncate font-code text-[10px] text-[var(--accent-ink)]">
                            {acc.handle ?? `@${acc.id}`}
                          </div>
                          {acc.bio && (
                            <p className="mt-0.5 line-clamp-2 text-[10px] text-[var(--ink-muted)]">
                              {acc.bio}
                            </p>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleFollow(acc.id)}
                        className="btn-transition shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium"
                        style={
                          following
                            ? {
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent-ink)',
                              }
                            : {
                                backgroundColor: 'var(--accent)',
                                color: 'var(--on-accent)',
                              }
                        }
                      >
                        {following ? (isBn ? 'অনুসরিত' : 'Following') : isBn ? 'ফলো' : 'Follow'}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="feed-card p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)] pb-2 hairline-b">
              <Award className="h-3.5 w-3.5 text-[var(--semantic-warn)]" />
              <span>{isBn ? 'শীর্ষ মিম চিন্তাবিদ' : 'Top Meme Scholars'}</span>
            </div>
            <div className="space-y-2">
              {leaderboard.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAuthorProfileId(item.id)}
                  className="btn-transition flex w-full items-center justify-between gap-2 rounded-[8px] px-2 py-1.5 text-left hover:bg-[var(--bg-raised)]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="font-code text-[11px] text-[var(--ink-muted)] w-4">
                      #{idx + 1}
                    </span>
                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-medium text-white"
                      style={{ backgroundColor: item.avatarColor }}
                    >
                      {getInitials(item.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-[var(--ink-primary)]">
                        {item.name}
                      </div>
                      <div className="truncate font-code text-[10px] text-[var(--ink-muted)]">
                        {item.handle}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-code text-[11px] font-medium text-[var(--accent-ink)] tabular-nums">
                    {item.score} pts
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
