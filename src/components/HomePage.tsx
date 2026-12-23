import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  Atom,
  Award,
  BookOpen,
  Clock,
  Compass,
  Database,
  Dna,
  ExternalLink,
  FileText,
  Flame,
  FlaskConical,
  GitBranch,
  Globe,
  Heart,
  Layers,
  MessageCircle,
  PenTool,
  PlaySquare,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { getEvolutionProof } from '../content/loader';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useResizablePane } from '../hooks/useResizablePane';
import { BIOINFORMATICS_ARCHIVE, BLOG_POSTS, type BlogPost } from '../data/blogPosts';
import {
  EVOLUTION_GOSSIP_ORDER,
  EVOLUTION_GOSSIP_STORIES,
  type GossipTopicId,
} from '../data/evolutionGossipStories';
import { formatReadingDuration } from '../utils/authStorage';
import type { ChapterData, TrackId, TrackMeta } from '../types/textbook';
import type { ProofSectionTab } from './EvolutionProofView';
import { EvolutionMotionStrip } from './EvolutionMotionStrip';
import { EvolutionStoriesBar } from './EvolutionStoriesBar';
import { HeroLeafCreatures, type LeafPointerState } from './HeroLeafCreatures';
import { ResizeSash } from './ResizeSash';
import { SocialDiscoveryFeed } from './SocialDiscoveryFeed';
import { YouTubeEmbed } from './YouTubeEmbed';

const PrimateTreeLab = lazy(() =>
  import('./labs/evolution/PrimateTreeLab').then((m) => ({ default: m.PrimateTreeLab }))
);
const Neanderthal3DLab = lazy(() =>
  import('./labs/evolution/Neanderthal3DLab').then((m) => ({ default: m.Neanderthal3DLab }))
);
const WrightFisherLab = lazy(() =>
  import('./labs/evolution/WrightFisherLab').then((m) => ({ default: m.WrightFisherLab }))
);
const MiniAlignmentBench = lazy(() =>
  import('./MiniAlignmentBench').then((m) => ({ default: m.MiniAlignmentBench }))
);

interface HomePageProps {
  tracks: TrackMeta[];
  chapters: ChapterData[];
  activeChapter: ChapterData;
  completedChapters: string[];
  onSelectChapter: (chapterId: string) => void;
  onSelectTrack: (trackId: TrackId) => void;
  onOpenBooks?: () => void;
  onOpenRoadmap: () => void;
  onOpenRoadmaps?: (roadmapId?: string) => void;
  onOpenBlog: (postId?: string) => void;
  onOpenProof?: (tab?: ProofSectionTab) => void;
  onOpenEvo101?: (unitId?: string) => void;
  onOpenTreeRoom?: (tab?: 'primer' | 'misinterpretations' | 'field-guide') => void;
  onOpenOneZoom?: () => void;
  onOpenCommons?: () => void;
  onOpenGossip?: (topicId: GossipTopicId) => void;
  onOpenBlogger?: () => void;
}

const VISITOR_SEEN_KEY = 'hle_visitor_seen_v1';

function getBlogCoverImage(post: BlogPost, idx: number): string {
  const customCover = post.coverImage ?? BLOG_POSTS.find((b) => b.id === post.id)?.coverImage;
  if (customCover) return customCover;
  if (post.category === 'bioinformatics') return './thumb-algorithms.jpg';
  if (post.id.includes('ltee') || post.id.includes('experiment')) return './thumb-biology.jpg';
  const pool = [
    './hero-specimen.jpg',
    './thumb-evolution.jpg',
    './thumb-biology.jpg',
    './thumb-algorithms.jpg',
  ];
  return pool[idx % pool.length];
}

function hasVideoOrLab(post: BlogPost): boolean {
  return Boolean(
    post.blocks?.some(
      (b) => b.type === 'video' || /\[lab:[a-z-]+\]/.test(b.contentEn)
    ) ||
    (post.htmlEn && /\[lab:[a-z-]+\]/.test(post.htmlEn))
  );
}

interface TopicCardSpec {
  id: string;
  titleEn: string;
  titleBn: string;
  metaEn: string;
  metaBn: string;
  descriptionEn: string;
  descriptionBn: string;
  image: string;
  imageAlt: string;
  primaryTrack: TrackId;
  primaryLabelEn: string;
  primaryLabelBn: string;
  secondaryChapter?: { id: string; labelEn: string; labelBn: string };
}

const TOPIC_SHOWCASE: TopicCardSpec[] = [
  {
    id: 'biology',
    titleEn: 'Understanding Biology',
    titleBn: 'জীববিজ্ঞানের হাতেখড়ি',
    metaEn: 'Molecular & cell basics · 10 chapters',
    metaBn: 'ডিএনএ ও কোষের মূল কথা · ১০ অধ্যায়',
    descriptionEn:
      'Start with zero biology background: see how cells store digital traits in DNA, fix copying mistakes, flip bacterial logic gates, and budget cellular ATP energy.',
    descriptionBn:
      'জীববিজ্ঞানের কোনো পূর্বজ্ঞান ছাড়াই শুরু করো: দেখো কোষ কীভাবে ডিএনএ-তে কোড জমা রাখে, কপি করার ভুল ঠিক করে, জিনের সুইচ অন-অফ করে আর শক্তির হিসাব সামলায়।',
    image: './thumb-biology.jpg',
    imageAlt:
      'Macro crystal glass double helix beside a green cellular specimen slide on dark stone',
    primaryTrack: 'molbio',
    primaryLabelEn: 'Open Biology Basics',
    primaryLabelBn: 'জীববিজ্ঞান পড়তে শুরু করো',
    secondaryChapter: {
      id: 'cell-ch1',
      labelEn: 'Open Cell Energy',
      labelBn: 'কোষের শক্তির হিসাব',
    },
  },
  {
    id: 'evolution',
    titleEn: 'Understanding Evolution',
    titleBn: 'বিবর্তন কীভাবে কাজ করে',
    metaEn: 'Natural selection, drift & trees · 5 chapters',
    metaBn: 'প্রাকৃতিক নির্বাচন · ৫ অধ্যায়',
    descriptionEn:
      'Watch camouflage shift survival odds instantaneously, test how pure luck shapes tiny populations, and trace shared ancestors backward through time.',
    descriptionBn:
      'দেখো পরিবেশ বদলালেই কীভাবে ছদ্মবেশের হিসাব উল্টে যায়, ছোট দলে স্রেফ ভাগ্যের জোরে কী ঘটে, আর অতীতের পূর্বপুরুষদের গল্প কীভাবে বের করা যায়।',
    image: './thumb-evolution.jpg',
    imageAlt:
      'Veined green botanical leaf carrying camouflaged green beetle, tan beetle, and optical lens',
    primaryTrack: 'evolution',
    primaryLabelEn: 'Open Evolution Guides',
    primaryLabelBn: 'বিবর্তনের অধ্যায়গুলো খোলো',
  },
  {
    id: 'bioinformatics',
    titleEn: 'Bioinformatics Algorithms',
    titleBn: 'বায়োইনফরমেটিক্স অ্যালগরিদম',
    metaEn: 'DNA sequence software · 10 chapters',
    metaBn: 'ডিএনএ ও প্রোটিনের সফটওয়্যার · ১০ অধ্যায়',
    descriptionEn:
      'Apply graph and dynamic-programming algorithms directly to life: sequence alignment matrices, BLAST hashing, genome assembly, and protein folding.',
    descriptionBn:
      'কম্পিউটার সায়েন্সের মজার অ্যালগরিদম সরাসরি প্রাণবিজ্ঞানে লাগাও: সিকোয়েন্স ম্যাচিং, ব্লাস্ট (BLAST) সার্চ, জিনোম জোড়া দেওয়া আর প্রোটিনের ভাঁজ।',
    image: './thumb-algorithms.jpg',
    imageAlt:
      'Brushed dark metal matrix grid refracting emerald and amber prism light beams',
    primaryTrack: 'bioinformatics',
    primaryLabelEn: 'Open DNA Algorithms',
    primaryLabelBn: 'ডিএনএ অ্যালগরিদম খোলো',
  },
];

export function HomePage({
  tracks,
  chapters,
  activeChapter,
  completedChapters,
  onSelectChapter,
  onSelectTrack,
  onOpenBooks,
  onOpenRoadmap,
  onOpenRoadmaps,
  onOpenBlog,
  onOpenProof,
  onOpenEvo101,
  onOpenTreeRoom,
  onOpenOneZoom,
  onOpenCommons,
  onOpenGossip,
  onOpenBlogger,
}: HomePageProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { myths: topMyths } = getEvolutionProof(lang);
  const {
    actor,
    allPosts,
    isRefreshingPosts,
    lastRefreshedAt,
    refreshPosts,
    readingStats,
    getEngagement,
  } = useAuth();
  const [leafPointer, setLeafPointer] = useState<LeafPointerState | null>(null);
  const [viewedStoriesCount, setViewedStoriesCount] = useState(0);
  const [votedPollsCount, setVotedPollsCount] = useState(0);
  const [isReturningReader, setIsReturningReader] = useState(false);
  const [homeFocus, setHomeFocus] = useState<'auto' | 'selection' | 'articles'>('auto');
  const [heroPillar, setHeroPillar] = useState<'evolution' | 'bioinformatics'>('evolution');
  const [articleCategory, setArticleCategory] = useState<'all' | 'evolution' | 'bioinformatics' | 'gossip'>('all');
  const [freshSeed, setFreshSeed] = useState(0);

  const refreshedClock = lastRefreshedAt
    ? new Date(lastRefreshedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  const {
    size: homeLeftWidth,
    isDragging: isResizingLeftRail,
    sashProps: leftRailSashProps,
  } = useResizablePane({
    storageKey: 'hle_pane_home_left',
    defaultSize: 245,
    min: 185,
    max: 380,
    orientation: 'vertical',
  });

  const {
    size: homeRightWidth,
    isDragging: isResizingRightRail,
    sashProps: rightRailSashProps,
  } = useResizablePane({
    storageKey: 'hle_pane_home_right',
    defaultSize: 265,
    min: 200,
    max: 400,
    orientation: 'vertical',
    invert: true,
  });

  useEffect(() => {
    let timer: number | undefined;
    try {
      const previouslyVisited = window.localStorage.getItem(VISITOR_SEEN_KEY) === '1';
      setIsReturningReader(
        previouslyVisited || actor.role !== 'visitor' || completedChapters.length > 0
      );
      if (!previouslyVisited) {
        timer = window.setTimeout(() => {
          try {
            window.localStorage.setItem(VISITOR_SEEN_KEY, '1');
          } catch {
            // Ignore storage write failure
          }
        }, 12000);
      }
    } catch {
      setIsReturningReader(actor.role !== 'visitor' || completedChapters.length > 0);
    }
    return () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [actor.role, completedChapters.length]);

  const showArticlesFirst =
    homeFocus === 'articles' || (homeFocus === 'auto' && isReturningReader);

  const sortedHomePosts = [...allPosts].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );
  const filteredHomePosts =
    articleCategory === 'all' || articleCategory === 'gossip'
      ? sortedHomePosts
      : sortedHomePosts.filter((p) => p.category === articleCategory);
  const leadArticle = filteredHomePosts[0] ?? sortedHomePosts[0];
  const secondaryArticles = filteredHomePosts.slice(1, 5);
  const rotatedGossipOrder = [
    ...EVOLUTION_GOSSIP_ORDER.slice(freshSeed % EVOLUTION_GOSSIP_ORDER.length),
    ...EVOLUTION_GOSSIP_ORDER.slice(0, freshSeed % EVOLUTION_GOSSIP_ORDER.length),
  ];

  const handleRefreshHomeFeed = async () => {
    setFreshSeed((s) => (s + 1) % EVOLUTION_GOSSIP_ORDER.length);
    await refreshPosts();
  };

  const discoveryXp =
    completedChapters.length * 40 +
    viewedStoriesCount * 15 +
    votedPollsCount * 20 +
    Math.floor(readingStats.totalSeconds / 60) * 5;
  const levelInfo =
    discoveryXp >= 500
      ? { level: 4, titleEn: 'Evolution Scholar', titleBn: 'বিবর্তন গবেষক', nextXp: 1000 }
      : discoveryXp >= 220
        ? { level: 3, titleEn: 'Genome Detective', titleBn: 'জিনোম গোয়েন্দা', nextXp: 500 }
        : discoveryXp >= 80
          ? { level: 2, titleEn: 'Field Naturalist', titleBn: 'ফিল্ড ন্যাচারালিস্ট', nextXp: 220 }
          : { level: 1, titleEn: 'Curious Explorer', titleBn: 'কৌতূহলী অভিযাত্রী', nextXp: 80 };
  const xpPct = Math.min(100, Math.round((discoveryXp / levelInfo.nextXp) * 100));

  const handleStoryNavTarget = (target: string) => {
    if (target === 'home') {
      document
        .getElementById('natural-selection-live')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (target === 'primate') {
      document
        .getElementById('evolutionary-tree-live')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (target === 'onezoom') {
      if (onOpenOneZoom) {
        onOpenOneZoom();
      } else {
        onOpenBooks?.();
      }
    } else if (target === 'ltee') {
      onOpenProof?.('experiments');
    } else if (target === 'myths') {
      onOpenProof?.('myths');
    } else if (target === 'evo101') {
      onOpenEvo101?.('intro');
    } else if (target === 'treeroom') {
      onOpenTreeRoom?.('primer');
    }
  };

  const updateLeafPointer = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const xPx = clientX - rect.left;
    const yPx = clientY - rect.top;
    setLeafPointer({
      xPx,
      yPx,
      width: rect.width,
      height: rect.height,
      xPct: (xPx / Math.max(1, rect.width)) * 100,
      yPct: (yPx / Math.max(1, rect.height)) * 100,
    });
  };

  const evolutionModules = [
    {
      id: 'evo-ch1',
      titleEn: '01 · Natural Selection',
      titleBn: '০১ · প্রাকৃতিক নির্বাচন',
      noteEn: 'Predation & camouflage',
      noteBn: 'শিকার ও ছদ্মবেশ',
    },
    {
      id: 'evo-ch2',
      titleEn: '02 · Fitness & Adaptation',
      titleBn: '০২ · ফিটনেস ও অভিযোজন',
      noteEn: 'Selection coefficients',
      noteBn: 'নির্বাচন সহগ (s)',
    },
    {
      id: 'evo-ch3',
      titleEn: '03 · Genetic Drift',
      titleBn: '০৩ · জেনেটিক ড্রিফট',
      noteEn: 'Chance in small pools',
      noteBn: 'ভাগ্যের খেলা (N·s)',
    },
    {
      id: 'evo-ch4',
      titleEn: '04 · Phylogenetic Trees',
      titleBn: '০৪ · বিবর্তন বৃক্ষ',
      noteEn: 'Shared ancestry',
      noteBn: 'সাধারণ পূর্বপুরুষ',
    },
    {
      id: 'evo-ch5',
      titleEn: '05 · Speciation & Duplication',
      titleBn: '০৫ · নতুন প্রজাতি সৃষ্টি',
      noteEn: 'Gene neofunctionalization',
      noteBn: 'জিনের নতুন কাজ',
    },
  ];

  const evoTrackChapters = chapters.filter((c) => c.trackId === 'evolution');
  const evoDoneCount = evoTrackChapters.filter((c) => completedChapters.includes(c.id)).length;
  const evoPct =
    evoTrackChapters.length > 0 ? Math.round((evoDoneCount / evoTrackChapters.length) * 100) : 0;

  const bioinfoChapters = chapters.filter((c) => c.trackId === 'bioinformatics');
  const bioinfoDoneCount = bioinfoChapters.filter((c) => completedChapters.includes(c.id)).length;
  const bioinfoPct =
    bioinfoChapters.length > 0 ? Math.round((bioinfoDoneCount / bioinfoChapters.length) * 100) : 0;

  const naturalSelectionSection = (
    <section
      aria-label={isBn ? 'বিবর্তন ও বায়োইনফরমেটিক্স প্রচ্ছদ' : 'Evolution & Bioinformatics Flagship Stage'}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
        e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
      }}
      className="surface-specimen relative isolate overflow-hidden rounded-[16px] p-3 sm:rounded-[20px] sm:p-5 lg:p-6 flex flex-col gap-3.5 sm:gap-5"
    >
      <div
        aria-hidden="true"
        data-hero-backdrop="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <picture>
          <img
            src={heroPillar === 'bioinformatics' ? './thumb-algorithms.jpg' : './thumb-evolution.jpg'}
            alt=""
            aria-hidden="true"
            className="hero-plate-settle hero-parallax-plate pointer-events-none absolute -inset-y-8 inset-x-0 h-[calc(100%+4rem)] w-full object-cover object-center opacity-24 select-none"
          />
        </picture>
        <div
          data-hero-scrim="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              heroPillar === 'bioinformatics'
                ? 'radial-gradient(560px circle at var(--mx, 28%) var(--my, 22%), rgba(245, 158, 11, 0.14), transparent 65%), linear-gradient(180deg, rgba(20, 22, 26, 0.88) 0%, rgba(18, 20, 24, 0.96) 100%)'
                : 'radial-gradient(560px circle at var(--mx, 28%) var(--my, 22%), rgba(84, 185, 134, 0.14), transparent 65%), linear-gradient(180deg, rgba(24, 29, 23, 0.88) 0%, rgba(24, 29, 23, 0.96) 100%)',
          }}
        />
      </div>

      {/* Dual-Focus Tactile Bench Switcher */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 pb-3">
        <div
          role="tablist"
          aria-label={isBn ? 'মূল গবেষণা বেঞ্চ নির্বাচন' : 'Select primary discovery bench'}
          className="inline-flex rounded-[10px] bg-black/35 p-1 border border-white/15"
        >
          <button
            type="button"
            role="tab"
            aria-selected={heroPillar === 'evolution'}
            onClick={() => setHeroPillar('evolution')}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
            style={
              heroPillar === 'evolution'
                ? { backgroundColor: '#2dd4bf', color: '#042f2e' }
                : { color: '#cfd6ce' }
            }
          >
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{isBn ? 'বিবর্তন বেঞ্চ' : 'Evolution Bench'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={heroPillar === 'bioinformatics'}
            onClick={() => setHeroPillar('bioinformatics')}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
            style={
              heroPillar === 'bioinformatics'
                ? { backgroundColor: '#f59e0b', color: '#1c1917' }
                : { color: '#cfd6ce' }
            }
          >
            <Dna className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{isBn ? 'বায়োইনফরমেটিক্স বেঞ্চ' : 'Bioinformatics Bench'}</span>
          </button>
        </div>

        <div className="font-code text-[11px] text-[#a6cfb5]">
          {isBn
            ? `${tracks.length}টি বই · ${chapters.length} অধ্যায়`
            : `${tracks.length} books · ${chapters.length} chapters`}
        </div>
      </div>

      {heroPillar === 'evolution' ? (
        <>
          {/* Top Full-Span Cover Intro Canopy with Camouflaged Leaf Creatures */}
          <div
            onMouseMove={(e) => updateLeafPointer(e.clientX, e.clientY, e.currentTarget)}
            onMouseLeave={() => setLeafPointer(null)}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) updateLeafPointer(t.clientX, t.clientY, e.currentTarget);
            }}
            className="relative -mx-2 rounded-[14px] px-2 pt-1 pb-1 sm:-mx-3 sm:px-3"
          >
            <HeroLeafCreatures pointer={leafPointer} />

            <div className="hero-parallax-copy relative z-10 flex flex-col gap-4">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-[11px] font-code text-[#9fd1b3]">
                  <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[#54b986]" />
                  <span>
                    {isBn
                      ? 'বিবর্তন ও জীববিজ্ঞান হাব · ডিএনএ থেকে প্রজাতি'
                      : 'Evolution & Biology Hub · DNA to Speciation'}
                  </span>
                </div>
                <h1 className="font-display text-xl leading-[1.2] tracking-[-0.02em] text-[#f8f5ef] sm:text-2xl lg:text-3xl">
                  <span className="block overflow-hidden pb-1">
                    <span className="hero-line-reveal">
                      {isBn ? 'প্রাকৃতিক নির্বাচন,' : 'Natural Selection,'}
                    </span>
                  </span>
                  <span className="block overflow-hidden pb-1">
                    <span className="hero-line-reveal-delay">
                      {isBn ? 'পরিবেশই ঠিক করে কে টিকবে' : 'Filtered by the Environment'}
                    </span>
                  </span>
                </h1>

                <p className="prose-reading max-w-[68ch] text-sm leading-relaxed text-[#cfd6ce] sm:text-base">
                  {isBn ? (
                    <>
                      বিবর্তনের আগে থেকে কোনো প্ল্যান থাকে না, যে পরিবেশে যেটা মানিয়ে যায়, সেটাই
                      বেঁচে থাকে। নিচের{' '}
                      <strong className="font-medium text-[#f8f5ef]">সবুজ পাতা</strong>,{' '}
                      <strong className="font-medium text-[#f8f5ef]">শুকনো বালু</strong>,{' '}
                      <strong className="font-medium text-[#f8f5ef]">আগ্নেয়গিরির পাথর</strong> আর{' '}
                      <strong className="font-medium text-[#f8f5ef]">শরতের পাতা</strong> বদলে নিজের
                      চোখেই দেখো কীভাবে শুরুর বিরল পোকাটিই শেষমেশ টিকে থাকে।
                    </>
                  ) : (
                    <>
                      Evolution has no blueprint, different habitats favor different survivors. Switch
                      between <strong className="font-medium text-[#f8f5ef]">Green Leaf</strong>,{' '}
                      <strong className="font-medium text-[#f8f5ef]">Dry Sand</strong>,{' '}
                      <strong className="font-medium text-[#f8f5ef]">Volcanic Rock</strong>, and{' '}
                      <strong className="font-medium text-[#f8f5ef]">Autumn Canopy</strong> below to
                      watch who blends in and who gets spotted.
                    </>
                  )}
                </p>
              </div>

              <div className="flex w-full flex-col items-start gap-2.5">
                <div className="font-code text-xs tabular-nums text-[#a6cfb5]">
                  {isBn
                    ? `${tracks.length}টি বই · ${chapters.length}টি লাইভ ল্যাব · ${completedChapters.length}/${chapters.length} সম্পন্ন`
                    : `${tracks.length} books · ${chapters.length} live simulations · ${completedChapters.length}/${chapters.length} done`}
                </div>

                <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectChapter('evo-ch1')}
                    className="btn-transition inline-flex h-11 items-center justify-center gap-2 rounded-[10px] px-5 text-[13px] font-medium"
                    style={{
                      backgroundColor: 'var(--inv-accent)',
                      color: 'var(--inv-on-accent)',
                    }}
                  >
                    <PlaySquare className="h-4 w-4" strokeWidth={1.75} />
                    <span>{isBn ? 'অধ্যায় ১ + ভিডিও দেখো' : 'Open Ch. 01 + Video'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectChapter(activeChapter.id)}
                    className="btn-transition inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] px-4 text-[13px] font-medium text-[#efe9e0] hover:bg-white/10"
                    style={{ border: '1px solid rgba(239, 233, 224, 0.24)' }}
                  >
                    <span>
                      {isBn
                        ? `আগের পড়া · ${activeChapter.shortTitle}`
                        : `Resume ${activeChapter.shortTitle}`}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>

                  <button
                    type="button"
                    onClick={() => (onOpenRoadmaps ? onOpenRoadmaps() : onOpenRoadmap())}
                    className="btn-transition inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium text-[#cfd6ce] hover:text-[#f8f5ef]"
                  >
                    <Compass className="h-4 w-4" strokeWidth={1.6} />
                    <span>{isBn ? 'শেখার রোডম্যাপ' : 'Learning Roadmaps'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live 60fps Evolution & Biology Graphic Motion Strip */}
          <EvolutionMotionStrip />

          {/* Full-Width Playable 4-Environment Natural Selection Simulator */}
          <div
            id="natural-selection-live"
            className="relative z-10 w-full rounded-[14px] bg-[var(--bg-card)] p-2.5 sm:p-5 text-[var(--ink-primary)]"
            style={{
              border: '1px solid var(--hairline-strong)',
              boxShadow: 'inset 0 1px 0 var(--specular)',
            }}
          >
            <Suspense fallback={<div className="min-h-[320px]" />}>
              <WrightFisherLab />
            </Suspense>
          </div>
        </>
      ) : (
        <>
          <div className="hero-parallax-copy relative z-10 flex flex-col gap-4">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-code text-[#fcd34d]">
                <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[#f59e0b]" />
                <span>
                  {isBn
                    ? 'বায়োইনফরমেটিক্স হাব · অ্যালগরিদমে বিবর্তন পাঠ'
                    : 'Computational Genomics Hub · Algorithms Inside Genomes'}
                </span>
              </div>
              <h1 className="font-display text-xl leading-[1.2] tracking-[-0.02em] text-[#f8f5ef] sm:text-2xl lg:text-3xl">
                <span className="block">
                  {isBn ? 'বায়োইনফরমেটিক্স অ্যালগরিদম,' : 'Bioinformatics Algorithms,'}
                </span>
                <span className="block text-[#fde68a]">
                  {isBn ? 'কোডে লেখা বিবর্তনের ইতিহাস' : 'Reading Evolution in Code'}
                </span>
              </h1>
              <p className="prose-reading max-w-[68ch] text-sm leading-relaxed text-[#cfd6ce] sm:text-base">
                {isBn
                  ? 'ডায়নামিক প্রোগ্রামিং অ্যালাইনমেন্ট, BLAST k-mer ইনডেক্স, প্রোফাইল HMM, বারোজ-হুইলার ট্রান্সফর্ম এবং নেইবার-জয়েনিং দিয়ে নিজের হাতেই ডিএনএ থেকে বিবর্তন বিশ্লেষণ করো।'
                  : 'Compare species at the base level using Needleman-Wunsch dynamic programming, BLAST seeds, Profile HMMs, De Bruijn assembly, BWT/FM-Index, and Neighbor-Joining phylogeny.'}
              </p>
            </div>

            <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onSelectChapter('bioinfo-ch4')}
                className="btn-transition inline-flex h-11 items-center justify-center gap-2 rounded-[10px] px-5 text-[13px] font-medium"
                style={{
                  backgroundColor: '#f59e0b',
                  color: '#1c1917',
                }}
              >
                <Dna className="h-4 w-4" strokeWidth={1.75} />
                <span>{isBn ? 'অ্যালাইনমেন্ট ল্যাব খোলো' : 'Open Alignment Lab'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTrack('bioinformatics')}
                className="btn-transition inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] px-4 text-[13px] font-medium text-[#efe9e0] hover:bg-white/10"
                style={{ border: '1px solid rgba(239, 233, 224, 0.24)' }}
              >
                <span>{isBn ? '১০টি অধ্যায় দেখুন' : 'Explore 10 Chapters'}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          </div>

          <Suspense fallback={<div className="min-h-[320px]" />}>
            <MiniAlignmentBench onOpenChapter={onSelectChapter} />
          </Suspense>
        </>
      )}

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#cfd6ce]">
        <span className="font-code text-[11px] text-[#9fd1b3]">
          {isBn ? 'আরও লাইভ পরীক্ষা' : 'Flagship proof labs'}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              document
                .getElementById('neanderthal-3d-lab')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--inv-hairline)] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-[#efe9e0] hover:bg-white/[0.1] hover:border-[#54b986]/50"
          >
            <Compass className="h-3 w-3 text-[#6ed49f]" strokeWidth={1.7} />
            <span>{isBn ? '৩ডি নিয়ান্ডারথাল কঙ্কাল' : '3D Neanderthal Skeleton'}</span>
            <ArrowRight className="h-2.5 w-2.5 opacity-60" />
          </button>
          <button
            type="button"
            onClick={() => {
              document
                .getElementById('featured-documentary')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--inv-hairline)] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-[#efe9e0] hover:bg-white/[0.1] hover:border-[#54b986]/50"
          >
            <PlaySquare className="h-3 w-3 text-[#6ed49f]" strokeWidth={1.7} />
            <span>{isBn ? '৪কে প্রামাণ্যচিত্র' : '4K Documentary'}</span>
            <ArrowRight className="h-2.5 w-2.5 opacity-60" />
          </button>
          <button
            type="button"
            onClick={() => {
              document
                .getElementById('evolutionary-tree-live')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--inv-hairline)] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-[#efe9e0] hover:bg-white/[0.1] hover:border-[#54b986]/50"
          >
            <GitBranch className="h-3 w-3 text-[#6ed49f]" strokeWidth={1.7} />
            <span>{isBn ? 'প্রাইমেট বৃক্ষ (৪০ Ma)' : 'Primate Ancestry Tree'}</span>
            <ArrowRight className="h-2.5 w-2.5 opacity-60" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenOneZoom) {
                onOpenOneZoom();
              } else {
                onOpenBooks?.();
              }
            }}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--inv-hairline)] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-[#efe9e0] hover:bg-white/[0.1] hover:border-[#54b986]/50"
          >
            <Globe className="h-3 w-3 text-[#6ed49f]" strokeWidth={1.7} />
            <span>{isBn ? 'OneZoom প্রাণবৃক্ষ' : 'OneZoom Life Tree'}</span>
            <ArrowRight className="h-2.5 w-2.5 opacity-60" />
          </button>
          {onOpenProof && (
            <>
              <button
                type="button"
                onClick={() => onOpenProof('experiments')}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--inv-hairline)] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-[#efe9e0] hover:bg-white/[0.1] hover:border-[#54b986]/50"
              >
                <FlaskConical className="h-3 w-3 text-[#6ed49f]" strokeWidth={1.7} />
                <span>{isBn ? '৭৫,০০০ প্রজন্মের LTEE' : '75,000-Gen LTEE'}</span>
                <ArrowRight className="h-2.5 w-2.5 opacity-60" />
              </button>
              <button
                type="button"
                onClick={() => onOpenProof('experiments')}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--inv-hairline)] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-[#efe9e0] hover:bg-white/[0.1] hover:border-[#54b986]/50"
              >
                <Dna className="h-3 w-3 text-[#6ed49f]" strokeWidth={1.7} />
                <span>{isBn ? 'অ্যান্টিবায়োটিক ও ডিএনএ ল্যাব' : 'Antibiotic & DNA Labs'}</span>
                <ArrowRight className="h-2.5 w-2.5 opacity-60" />
              </button>
              <button
                type="button"
                onClick={() => onOpenProof('myths')}
                className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[#f59e0b]/45 bg-[#f59e0b]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#fde68a] hover:bg-[#f59e0b]/25"
              >
                <ShieldAlert className="h-3 w-3 text-[#fbbf24]" strokeWidth={1.8} />
                <span>{isBn ? '১০টি মিথ খণ্ডন' : '10 Myth Busters'}</span>
                <ArrowRight className="h-2.5 w-2.5 opacity-75" />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );

  const latestArticlesSection = leadArticle ? (
    <section
      id="latest-blog-articles"
      aria-label={isBn ? 'নতুন ব্লগ ও প্রবন্ধ' : 'Latest Blog Posts and Articles'}
      className="feed-card p-3 sm:p-5 space-y-3.5 sm:space-y-4 scroll-mt-[76px]"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 hairline-b">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.8} />
          <h2 className="font-display text-lg sm:text-xl text-[var(--ink-primary)]">
            {isBn ? 'সর্বশেষ আপডেট, প্রবন্ধ ও গসিপ' : 'Latest Updates, Articles & Gossip'}
          </h2>
          <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-code text-[11px] font-medium text-[var(--accent-ink)] tabular-nums">
            {sortedHomePosts.length + EVOLUTION_GOSSIP_ORDER.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRefreshHomeFeed()}
            disabled={isRefreshingPosts}
            className="btn-transition inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3 w-3 ${isRefreshingPosts ? 'animate-spin text-[var(--accent)]' : ''}`}
              strokeWidth={1.7}
            />
            <span>{isRefreshingPosts ? (isBn ? 'রিফ্রেশ...' : 'Refreshing...') : isBn ? 'রিফ্রেশ' : 'Refresh'}</span>
            {refreshedClock && (
              <span className="font-code text-[10px] text-[var(--ink-muted)]">
                · {refreshedClock}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setHomeFocus(showArticlesFirst ? 'selection' : 'articles')
            }
            className="btn-transition inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
          >
            <span>
              {showArticlesFirst
                ? isBn
                  ? 'প্রাকৃতিক নির্বাচন আগে দেখো'
                  : 'Natural Selection First'
                : isBn
                  ? 'নতুন আপডেট আগে দেখো'
                  : 'Latest First'}
            </span>
          </button>

          {(actor.role === 'blogger' || actor.role === 'admin') && onOpenBlogger && (
            <button
              type="button"
              onClick={onOpenBlogger}
              className="btn-transition inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]"
            >
              <PenTool className="h-3 w-3" strokeWidth={1.7} />
              <span>{isBn ? 'লিখুন' : 'Write'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenBlog()}
            className="btn-transition inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
          >
            <span>{isBn ? 'সবগুলো পড়ো' : 'View all'}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {(
          [
            { id: 'all', en: 'All New First', bn: 'সব নতুন আগে' },
            { id: 'gossip', en: 'Gossip Stories (6)', bn: 'বিবর্তন গসিপ (৬)' },
            { id: 'evolution', en: 'Evolution', bn: 'বিবর্তন' },
            { id: 'bioinformatics', en: 'Bioinformatics', bn: 'বায়োইনফরমেটিক্স' },
          ] as const
        ).map((cat) => {
          const active = articleCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setArticleCategory(cat.id)}
              aria-pressed={active}
              className="btn-transition shrink-0 rounded-full px-3 py-1 text-xs font-medium"
              style={
                active
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
              }
            >
              {isBn ? cat.bn : cat.en}
            </button>
          );
        })}
      </div>

      {/* Latest Interactive Additions (Always Fresh at Top) */}
      {(articleCategory === 'all' || articleCategory === 'evolution') && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectChapter('futuyma-ch1')}
            className="btn-transition card-interactive flex flex-col justify-between gap-2 rounded-[11px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 text-left"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-code">
              <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-ink)]">
                {isBn ? 'নতুন ল্যাব · অধ্যায় ১.১' : 'New Interactive · Ch 1.1'}
              </span>
              <span className="text-[var(--ink-muted)]">Figure 1.3</span>
            </div>
            <div className="text-sm font-medium text-[var(--ink-primary)]">
              {isBn
                ? 'SARS-CoV-2 বংশবৃক্ষ ও ওয়েভ অ্যানিমেশন'
                : 'SARS-CoV-2 Family Tree & Natural Selection Waves'}
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              {isBn
                ? 'আসল ডায়াগ্রামে ধাপে ধাপে দেখুন আলফা, ডেল্টা ও ওমিক্রন কীভাবে জায়গা বদলাল।'
                : 'Click 1 to 5 or scrub the timeline to watch Alpha, Delta, and Omicron branch and sweep.'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectChapter('futuyma-ch1')}
            className="btn-transition card-interactive flex flex-col justify-between gap-2 rounded-[11px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 text-left"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-code">
              <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-ink)]">
                {isBn ? 'নতুন সিমুলেশন · অধ্যায় ১.৫' : 'New Sim · Ch 1.5'}
              </span>
              <span className="text-[var(--ink-muted)]">Figure 1.7</span>
            </div>
            <div className="text-sm font-medium text-[var(--ink-primary)]">
              {isBn
                ? 'গ্যালাপাগোস দ্বীপপুঞ্জ ও মকিংবার্ড বিবর্তন'
                : 'Galapagos Islands Mockingbird Simulation'}
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              {isBn
                ? 'আলাদা দ্বীপে বিচ্ছিন্ন হওয়ার পর পাখিগুলো কীভাবে ভিন্ন প্রজাতিতে পরিণত হলো।'
                : 'Explore island-by-island divergence after colonization from mainland South America.'}
            </p>
          </button>
        </div>
      )}

      {/* Evolution Gossip Stories (6 Clickable Cards Directly Accessible on Home) */}
      {(articleCategory === 'all' || articleCategory === 'gossip') && (
        <div className="space-y-2.5 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
              <Flame className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
              <span>
                {isBn
                  ? 'বিবর্তন গসিপ স্টোরিজ (৬টি গল্প)'
                  : 'Evolution Gossip Stories (6 Stories)'}
              </span>
            </div>
            <span className="font-code text-[10.5px] text-[var(--ink-muted)]">
              {isBn ? 'সহজ ও মজার ভঙ্গিতে বিবর্তন' : 'Inside stories behind natural selection'}
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {rotatedGossipOrder.map((id) => {
              const story = EVOLUTION_GOSSIP_STORIES[id];
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => onOpenGossip?.(story.id)}
                  className="btn-transition card-interactive flex flex-col justify-between gap-1.5 rounded-[9px] border border-[var(--hairline)] bg-[var(--bg-card)] p-2.5 text-left"
                >
                  <div className="flex items-center justify-between gap-1.5 text-[10.5px] font-code">
                    <span className="truncate text-[var(--accent-ink)]">
                      {isBn ? story.shortLabelBn : story.shortLabelEn}
                    </span>
                    <span className="shrink-0 text-[var(--ink-muted)]">
                      {story.readMinutes}m
                    </span>
                  </div>
                  <div className="line-clamp-2 text-xs font-medium leading-snug text-[var(--ink-primary)]">
                    {isBn ? story.titleBn : story.titleEn}
                  </div>
                  <div className="line-clamp-1 text-[11px] text-[var(--ink-muted)]">
                    {isBn ? story.hookBn : story.hookEn}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Featured Newest Article Lead Card */}
      {articleCategory !== 'gossip' && (() => {
        const leadEng = getEngagement(leadArticle.id);
        const leadTags = isBn ? leadArticle.tagsBn : leadArticle.tags;
        return (
          <article className="group grid grid-cols-1 overflow-hidden rounded-[14px] border border-[var(--hairline)] bg-[var(--bg-raised)] md:grid-cols-12">
            <button
              type="button"
              onClick={() => onOpenBlog(leadArticle.id)}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#11181c] text-left md:col-span-5 md:aspect-auto md:min-h-[200px]"
            >
              <img
                src={getBlogCoverImage(leadArticle, 0)}
                alt={isBn ? leadArticle.titleBn : leadArticle.title}
                className="m-zoom-img h-full w-full object-cover opacity-85"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(17,24,28,0.12) 0%, rgba(17,24,28,0.72) 100%)',
                }}
              />
              <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 font-code text-[10px] font-medium text-[var(--on-accent)]">
                  {isBn ? 'নতুন' : 'Latest'}
                </span>
                {hasVideoOrLab(leadArticle) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 font-code text-[10px] text-white">
                    <PlaySquare className="h-3 w-3" />
                    <span>{isBn ? 'ভিডিও ও ল্যাব' : 'Video & Lab'}</span>
                  </span>
                )}
              </div>
            </button>

            <div className="flex flex-col justify-between gap-3 p-3.5 sm:p-5 md:col-span-7">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-code text-[var(--ink-muted)]">
                  <span className="text-[var(--accent-ink)]">
                    {leadArticle.category === 'evolution'
                      ? isBn
                        ? 'বিবর্তন'
                        : 'Evolution'
                      : isBn
                        ? 'বায়োইনফরমেটিক্স'
                        : 'Bioinformatics'}{' '}
                    · {leadArticle.date} · {leadArticle.readMinutes}{' '}
                    {isBn ? 'মিনিট' : 'min'}
                  </span>
                  {leadArticle.authorName && (
                    <span className="truncate">{leadArticle.authorName}</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenBlog(leadArticle.id)}
                  className="text-left"
                >
                  <h3 className="font-display text-lg sm:text-xl leading-snug text-[var(--ink-primary)] hover:text-[var(--accent-ink)]">
                    {isBn ? leadArticle.titleBn : leadArticle.title}
                  </h3>
                </button>

                <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)] line-clamp-3">
                  {isBn ? leadArticle.excerptBn : leadArticle.excerpt}
                </p>

                {leadTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {leadTags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[var(--hairline)] bg-[var(--bg-card)] px-2 py-0.5 font-code text-[10px] text-[var(--ink-muted)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2.5">
                <div className="flex items-center gap-3 font-code text-[11px] text-[var(--ink-muted)] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-[var(--semantic-warn)]" strokeWidth={1.7} />
                    {leadEng.stars}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5 text-[var(--like-color)]" strokeWidth={1.7} />
                    {leadEng.likes}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.7} />
                    {leadEng.comments.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenBlog(leadArticle.id)}
                  className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[9px] px-3.5 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }}
                >
                  <span>{isBn ? 'পুরো প্রবন্ধ পড়ো' : 'Read Full Article'}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                </button>
              </div>
            </div>
          </article>
        );
      })()}

      {/* Recent Articles 2-Column Grid */}
      {articleCategory !== 'gossip' && secondaryArticles.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {secondaryArticles.map((post) => {
            const pEng = getEngagement(post.id);
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenBlog(post.id)}
                className="btn-transition flex flex-col justify-between gap-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5 text-left hover:border-[var(--accent)]"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 font-code text-[10px] text-[var(--ink-muted)]">
                    <span className="text-[var(--accent-ink)]">
                      {post.category === 'evolution'
                        ? isBn
                          ? 'বিবর্তন'
                          : 'Evolution'
                        : isBn
                          ? 'বায়োইনফরমেটিক্স'
                          : 'Bioinformatics'}
                    </span>
                    <span>
                      {post.date} · {post.readMinutes}m
                    </span>
                  </div>

                  <div className="line-clamp-2 text-xs sm:text-[13px] font-medium leading-snug text-[var(--ink-primary)]">
                    {isBn ? post.titleBn : post.title}
                  </div>

                  <p className="line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                    {isBn ? post.excerptBn : post.excerpt}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--hairline)] pt-2 font-code text-[10px] text-[var(--ink-muted)] tabular-nums">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-0.5">
                      <Star className="h-3 w-3" strokeWidth={1.7} />
                      {pEng.stars}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <Heart className="h-3 w-3" strokeWidth={1.7} />
                      {pEng.likes}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <MessageCircle className="h-3 w-3" strokeWidth={1.7} />
                      {pEng.comments.length}
                    </span>
                  </div>
                  <span className="text-[var(--accent-ink)]">
                    {isBn ? 'পড়ো' : 'Read'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Quick Anchor Bar for Returning Readers */}
      {showArticlesFirst && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-2 text-xs">
          <span className="text-[var(--ink-secondary)]">
            {isBn
              ? 'নতুন বা সরাসরি প্রাকৃতিক নির্বাচন সিমুলেটর চালাতে চাইলে নিচে নামুন:'
              : 'Interactive Natural Selection simulator & live cover sit right below:'}
          </span>
          <button
            type="button"
            onClick={() => {
              document
                .getElementById('natural-selection-live')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="btn-transition inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--accent-ink)] hover:underline"
          >
            <span>{isBn ? 'প্রাকৃতিক নির্বাচন দেখুন' : 'Jump to Natural Selection'}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      )}
    </section>
  ) : null;

  return (
    <div className="mx-auto w-full max-w-none px-2 py-3 sm:px-3 sm:py-5 lg:px-3.5 chapter-enter">
      <div
        className="home-resizable-grid grid grid-cols-1 gap-3 sm:gap-4 lg:gap-1 lg:items-start"
        style={
          {
            '--home-left-w': `${homeLeftWidth}px`,
            '--home-right-w': `${homeRightWidth}px`,
          } as CSSProperties
        }
      >
        {/* ============================================================
            LEFT RAIL, Streak XP + Learn Evolution + Bioinformatics Student Archive
           ============================================================ */}
        <aside className="rail-scroll order-2 min-w-0 space-y-4 lg:order-1 lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1.5 lg:pb-6">
          {/* Daily Discovery XP & Level Progress Card */}
          <div className="feed-card p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <Award className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.8} />
                <span>
                  {isBn ? `লেভেল ${levelInfo.level}` : `Level ${levelInfo.level}`} ·{' '}
                  {isBn ? levelInfo.titleBn : levelInfo.titleEn}
                </span>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)] tabular-nums">
                <Flame className="h-3 w-3 text-[var(--like-color)]" />
                {discoveryXp} XP
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(8, xpPct)}%`,
                  backgroundColor: 'var(--accent)',
                  transition: 'width 260ms var(--ease-ui)',
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-code text-[var(--ink-muted)] tabular-nums">
              <span>
                {viewedStoriesCount}/7 {isBn ? 'স্টোরি' : 'stories'}
              </span>
              <span>
                {votedPollsCount}/4 {isBn ? 'কুইজ' : 'polls'}
              </span>
              <span>
                {completedChapters.length}/{chapters.length} {isBn ? 'অধ্যায়' : 'ch.'}
              </span>
            </div>
          </div>

          <div className="feed-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 hairline-b">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <Dna className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                <span>{isBn ? 'বিবর্তন পাঠশালা' : 'Learn Evolution'}</span>
              </div>
              <span className="inline-flex items-center gap-1 font-code text-[10px] text-[var(--accent-ink)] tabular-nums">
                <Clock className="h-3 w-3" />
                {formatReadingDuration(readingStats.totalSeconds, isBn)}
              </span>
            </div>

            <div className="rounded-[8px] bg-[var(--bg-raised)] px-2.5 py-2 space-y-1.5">
              <div className="text-[11px] flex items-center justify-between gap-2">
                <span className="truncate font-medium text-[var(--ink-primary)]">
                  {actor.name} ({actor.role})
                </span>
                <span className="font-code text-[10px] tabular-nums text-[var(--ink-muted)]">
                  {completedChapters.length}/{chapters.length}
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--hairline-strong)]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${chapters.length ? Math.round((completedChapters.length / chapters.length) * 100) : 0}%`,
                    backgroundColor: 'var(--accent)',
                    transition: 'width 240ms var(--ease-ui)',
                  }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              {evolutionModules.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onSelectChapter(mod.id)}
                  className="btn-transition flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left hover:bg-[var(--bg-raised)]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-[var(--ink-primary)]">
                      {isBn ? mod.titleBn : mod.titleEn}
                    </div>
                    <div className="truncate text-[11px] text-[var(--ink-muted)]">
                      {isBn ? mod.noteBn : mod.noteEn}
                    </div>
                  </div>
                  <ArrowRight className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.6} />
                </button>
              ))}
            </div>
          </div>

          <div className="feed-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 hairline-b">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <Database className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                <span>{isBn ? 'বায়োইনফরমেটিক্স আর্কাইভ' : 'Bioinformatics Archive'}</span>
              </div>
              <span className="font-code text-[10px] text-[var(--ink-muted)]">
                {isBn ? '১০ অধ্যায়' : '10 Ch'}
              </span>
            </div>

            <div className="space-y-2">
              {BIOINFORMATICS_ARCHIVE.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectChapter(item.chapterId)}
                  className="btn-transition block w-full rounded-[8px] bg-[var(--bg-raised)] px-2.5 py-2 text-left hover:bg-[var(--bg-deep)]"
                >
                  <div className="font-code text-[10px] text-[var(--accent-ink)]">
                    {item.formulaOrMetric}
                  </div>
                  <div className="mt-0.5 truncate text-xs font-medium text-[var(--ink-primary)]">
                    {isBn ? item.topicBn : item.topic}
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onOpenBlog()}
              className="btn-transition flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--hairline)] py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
            >
              <span>{isBn ? 'সব আর্কাইভ দেখো' : 'Open Student Archive'}</span>
              <ArrowRight className="h-3 w-3" strokeWidth={1.7} />
            </button>
          </div>
        </aside>

        <ResizeSash
          orientation="vertical"
          isDragging={isResizingLeftRail}
          label={isBn ? 'বাম সাইডবার চওড়া করো' : 'Resize left rail'}
          className="hidden lg:flex lg:order-2 lg:sticky lg:top-[76px] lg:h-[calc(100vh-88px)]"
          {...leftRailSashProps}
        />

        {/* ============================================================
            CENTER MAIN STAGE, Compact Width Preserved by Default
           ============================================================ */}
        <div className="order-1 mx-auto w-full min-w-0 space-y-6 lg:order-3">
          {/* Instagram-Style Top Evolution Stories Rail */}
          <EvolutionStoriesBar
            onNavigateTarget={handleStoryNavTarget}
            onViewedCountChange={setViewedStoriesCount}
          />

          {/* ============================================================
          DYNAMIC HOMEPAGE TOP ORDER:
          New visitors ALWAYS see Natural Selection first;
          Returning / signed-in readers see Latest Articles promoted first
          with Natural Selection preserved directly below.
         ============================================================ */}
          {showArticlesFirst ? (
            <>
              {latestArticlesSection}
              {naturalSelectionSection}
            </>
          ) : (
            <>
              {naturalSelectionSection}
              {latestArticlesSection}
            </>
          )}

          {/* ============================================================
              MYTH BUSTERS SPOTLIGHT STRIP
             ============================================================ */}
          <section
            aria-label={isBn ? 'বিবর্তন মিথ বাস্টার' : 'Evolution Myth Busters'}
            className="rounded-[16px] border border-[var(--accent-amber)]/40 bg-[var(--bg-card)] p-4 sm:p-5 space-y-3.5"
            style={{ boxShadow: 'var(--shadow-sm)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-[var(--hairline)]">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-0.5 font-code text-[11px] font-medium"
                    style={{
                      backgroundColor: 'var(--accent-amber-soft)',
                      color: 'var(--accent-amber)',
                    }}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>{isBn ? 'মিথ বাস্টার · ১০টি ভুল ধারণার জবাব' : 'Myth Busters · 10 Myths Debunked'}</span>
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl text-[var(--ink-primary)]">
                  {isBn
                    ? 'বিবর্তন সম্পর্কে সবচেয়ে প্রচলিত ভুল ধারণাগুলো ভেঙে দিন'
                    : 'Common Evolution Myths Answered with Real Evidence'}
                </h2>
              </div>

              {onOpenProof && (
                <button
                  type="button"
                  onClick={() => onOpenProof('myths')}
                  className="btn-transition inline-flex items-center gap-1.5 rounded-[9px] px-3.5 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                  }}
                >
                  <span>{isBn ? 'সব ১০টি মিথ পড়ুন' : 'Open All 10 Myths'}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {topMyths.slice(0, 3).map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenProof?.('myths')}
                  className="btn-transition card-interactive flex flex-col justify-between gap-2 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 text-left hover:border-[var(--accent-amber)]"
                >
                  <div className="space-y-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-code text-[10px] font-medium"
                      style={{
                        backgroundColor: 'var(--accent-amber-soft)',
                        color: 'var(--accent-amber)',
                      }}
                    >
                      {isBn ? `ভুল ধারণা #${idx + 1}` : `Myth #${idx + 1}`}
                    </span>
                    <div className="font-display text-xs sm:text-[13px] font-medium leading-snug text-[var(--ink-primary)]">
                      &ldquo;{item.myth}&rdquo;
                    </div>
                  </div>
                  <p className="line-clamp-2 text-[11px] leading-relaxed text-[var(--accent-ink)]">
                    <strong className="font-semibold">
                      {isBn ? 'বাস্তবতা: ' : 'Reality: '}
                    </strong>
                    {item.shortAnswer}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* ============================================================
              TWO FLAGSHIP PILLARS STRIP (Equal Focus: Evolution & Bioinformatics)
             ============================================================ */}
          <section
            aria-label={isBn ? 'দুটি মূল জ্ঞানধারা' : 'Two Flagship Pillars'}
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
          >
            {/* Pillar 1: Evolution & Living Populations */}
            <div className="feed-card flex flex-col justify-between gap-4 p-4 sm:p-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-code font-medium text-[var(--accent-ink)]">
                    <GitBranch className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>{isBn ? 'স্তম্ভ ১ · বিবর্তন বিজ্ঞান' : 'Pillar I · Evolution'}</span>
                  </span>
                  <span className="font-code text-xs tabular-nums text-[var(--ink-muted)]">
                    {evoDoneCount}/{evoTrackChapters.length} {isBn ? 'সম্পন্ন' : 'done'}
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl text-[var(--ink-primary)]">
                  {isBn
                    ? 'বিবর্তন ও জীবন্ত পপুলেশন'
                    : 'Evolution & Living Populations'}
                </h2>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {isBn
                    ? 'প্রাকৃতিক নির্বাচন, জেনেটিক ড্রিফট, কোয়ালেসেন্ট বংশবৃক্ষ, ৪ কোটি বছরের প্রাইমেট ইতিহাস ও LTEE পরীক্ষা।'
                    : 'Selection vs drift, Wright-Fisher dynamics, backward coalescent trees, 40 Ma primate phylogeny, and Lenski LTEE proof.'}
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${evoPct}%`,
                      backgroundColor: 'var(--accent)',
                    }}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'evo-ch1', en: 'Natural Selection', bn: 'প্রাকৃতিক নির্বাচন' },
                    { id: 'evo-ch3', en: 'Genetic Drift', bn: 'জেনেটিক ড্রিফট' },
                    { id: 'evo-ch4', en: 'Coalescent & Chr 2', bn: 'কোয়ালেসেন্ট বৃক্ষ' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectChapter(item.id)}
                      className="btn-transition rounded-[7px] bg-[var(--bg-raised)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hairline-all"
                    >
                      {isBn ? item.bn : item.en}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--hairline)]">
                  {onOpenEvo101 && (
                    <button
                      type="button"
                      onClick={() => onOpenEvo101('intro')}
                      className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)]"
                    >
                      {isBn ? 'বিবর্তন ১০১ হাব' : 'Evolution 101 Hub'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectTrack('evolution')}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--on-accent)',
                    }}
                  >
                    <span>{isBn ? 'বিবর্তন অধ্যায় দেখো' : 'Explore Evolution'}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>

            {/* Pillar 2: Bioinformatics & Genome Algorithms */}
            <div className="feed-card flex flex-col justify-between gap-4 p-4 sm:p-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[11px] font-code font-medium"
                    style={{
                      backgroundColor: 'var(--accent-amber-soft)',
                      color: 'var(--accent-amber)',
                    }}
                  >
                    <Dna className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>{isBn ? 'স্তম্ভ ২ · বায়োইনফরমেটিক্স' : 'Pillar II · Bioinformatics'}</span>
                  </span>
                  <span className="font-code text-xs tabular-nums text-[var(--ink-muted)]">
                    {bioinfoDoneCount}/{bioinfoChapters.length} {isBn ? 'সম্পন্ন' : 'done'}
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl text-[var(--ink-primary)]">
                  {isBn
                    ? 'বায়োইনফরমেটিক্স ও জিনোম অ্যালগরিদম'
                    : 'Bioinformatics & Genome Algorithms'}
                </h2>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {isBn
                    ? 'সিকোয়েন্স অ্যালাইনমেন্ট (NW/SW), BLAST সিড, প্রোফাইল HMM, দে ব্রুইন অ্যাসেম্বলি, BWT ও ফাইলোজেনেটিক বৃক্ষ।'
                    : 'Needleman-Wunsch DP, Smith-Waterman BLOSUM62, BLAST k-mers, Profile HMMs, De Bruijn graphs, and Neighbor-Joining trees.'}
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${bioinfoPct}%`,
                      backgroundColor: 'var(--accent-amber)',
                    }}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'bioinfo-ch4', en: 'Needleman-Wunsch', bn: 'NW অ্যালাইনমেন্ট' },
                    { id: 'bioinfo-ch6', en: 'Profile HMM', bn: 'প্রোফাইল HMM' },
                    { id: 'bioinfo-ch9', en: 'Neighbor-Joining', bn: 'ফাইলোজেনি বৃক্ষ' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectChapter(item.id)}
                      className="btn-transition rounded-[7px] bg-[var(--bg-raised)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hairline-all"
                    >
                      {isBn ? item.bn : item.en}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--hairline)]">
                  <button
                    type="button"
                    onClick={() => setHeroPillar('bioinformatics')}
                    className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-amber)]"
                  >
                    {isBn ? 'উপরে লাইভ অ্যালাইনার চালাও' : 'Try Hero DNA Aligner'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTrack('bioinformatics')}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--accent-amber)',
                      color: '#fffdf9',
                    }}
                  >
                    <span>{isBn ? 'অ্যালগরিদম খোলো' : 'Explore Bioinformatics'}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================
              SOCIAL DISCOVERY FEED (Polls + Interactive Primate Tree + Visual Carousels + Essays)
             ============================================================ */}
          <SocialDiscoveryFeed
            posts={allPosts}
            onNavigateTarget={handleStoryNavTarget}
            onSelectChapter={onSelectChapter}
            onOpenBlog={onOpenBlog}
            onOpenCommons={onOpenCommons}
            onPollVotesChange={setVotedPollsCount}
            primateTreeSlot={
              <section
                id="evolutionary-tree-live"
                data-cinematic=""
                aria-label={
                  isBn ? 'প্রাইমেট বিবর্তন বৃক্ষ সিমুলেশন' : 'Interactive Primate Evolutionary Tree'
                }
                className="feed-card p-3 sm:p-4 space-y-2.5 scroll-mt-[76px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 hairline-b">
                  <div className="inline-flex items-center gap-2 text-[11px] font-code text-[var(--accent-ink)]">
                    <span
                      aria-hidden="true"
                      className="h-3 w-[2px] rounded-full bg-[var(--accent)]"
                    />
                    <GitBranch className="h-3.5 w-3.5" strokeWidth={1.7} />
                    <span>
                      {isBn
                        ? '@PrimateGenomics · ৪০ মিলিয়ন বছরের সাধারণ পূর্বপুরুষ বৃক্ষ'
                        : '@PrimateGenomics · 40 Ma Common Ancestry Tree'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {onOpenTreeRoom && (
                      <button
                        type="button"
                        onClick={() => onOpenTreeRoom('misinterpretations')}
                        className="btn-transition inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      >
                        <span>{isBn ? 'ট্রি রুম গাইড' : 'Open Tree Room'}</span>
                      </button>
                    )}
                    {onOpenProof && (
                      <button
                        type="button"
                        onClick={() => onOpenProof('experiments')}
                        className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                      >
                        <span>{isBn ? 'সব ৪টি প্রমাণ ল্যাব' : 'All 4 Proof Labs'}</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </button>
                    )}
                  </div>
                </div>

                <Suspense fallback={<div className="min-h-[320px]" />}>
                  <PrimateTreeLab />
                </Suspense>
              </section>
            }
          />

          {/* ============================================================
              3D HOMO NEANDERTHALENSIS VS HOMO SAPIENS SKELETON LAB
             ============================================================ */}
          <section
            id="neanderthal-3d-lab"
            data-cinematic=""
            aria-label={
              isBn
                ? '৩ডি হোমো নিয়ান্ডারথালেনসিস বনাম হোমো স্যাপিয়েন্স কঙ্কাল'
                : '3D Homo neanderthalensis vs Homo sapiens Skeleton Lab'
            }
            className="feed-card p-3 sm:p-5 space-y-3 scroll-mt-[76px]"
          >
            <Suspense fallback={<div className="min-h-[320px]" />}>
              <Neanderthal3DLab />
            </Suspense>
          </section>

          {/* ============================================================
              FEATURED DOCUMENTARY VIDEO: DAVID ATTENBOROUGH (4K)
             ============================================================ */}
          <section
            id="featured-documentary"
            data-cinematic=""
            aria-label={isBn ? 'নির্বাচিত বিবর্তন প্রামাণ্যচিত্র' : 'Featured Evolution Documentary'}
            className="feed-card p-3 sm:p-5 space-y-3.5 sm:space-y-4 scroll-mt-[76px]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 hairline-b">
              <div className="inline-flex items-center gap-2 text-[11px] font-code text-[var(--accent-ink)]">
                <span aria-hidden="true" className="h-3 w-[2px] rounded-full bg-[var(--accent)]" />
                <PlaySquare className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>
                  {isBn
                    ? 'নির্বাচিত প্রামাণ্যচিত্র · Our World · 4K'
                    : 'Featured Documentary · Our World · 4K'}
                </span>
              </div>
              <a
                href="https://www.youtube.com/watch?v=kIP8r7kUc5c"
                target="_blank"
                rel="noreferrer"
                className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
              >
                <span>{isBn ? 'YouTube-এ দেখো' : 'Watch on YouTube'}</span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
              </a>
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-lg sm:text-xl text-[var(--ink-primary)]">
                {isBn
                  ? 'ডেভিড অ্যাটেনবরোর সাথে প্রাণের বিবর্তন (4K প্রামাণ্যচিত্র)'
                  : 'The Evolution of Life with David Attenborough (4K Documentary)'}
              </h2>
              <p className="prose-reading max-w-[68ch] text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
                {isBn
                  ? 'সমুদ্রের আদিম এককোষী প্রাণ থেকে স্থলভাগের বন, ডাইনোসর, স্তন্যপায়ী ও আধুনিক জীববৈচিত্র্য পর্যন্ত প্রাণের ৪ বিলিয়ন বছরের ধারাবাহিক যাত্রা।'
                  : 'Follow nearly four billion years of evolutionary transitions, from oceanic microbial mats and early arthropods to terrestrial vertebrates and living biodiversity.'}
              </p>
            </div>

            <YouTubeEmbed
              videoId="kIP8r7kUc5c"
              title="The Evolution of Life with David Attenborough (4K Documentary)"
            />
          </section>

          {/* ============================================================
              ZERO-BIOLOGY & EVOLUTION PROOF DOORWAYS (Below Natural Selection)
             ============================================================ */}
          {onOpenProof && (
            <section
              aria-label={isBn ? 'বিবর্তন শেখার সহজ পথ' : 'Start learning evolution without biology jargon'}
              className="grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-3"
            >
              {[
                {
                  index: '01',
                  tab: 'stage0' as ProofSectionTab,
                  icon: Layers,
                  tagEn: 'Zero Bio Needed · 5 Min',
                  tagBn: 'পূর্বজ্ঞান ছাড়াই · ৫ মিনিট',
                  titleEn: 'Biology Basics in 5 Everyday Ideas',
                  titleBn: 'জীববিজ্ঞানের ৫টি মূল কথা সহজ উদাহরণে',
                  descEn: 'Cells as bricks, DNA as a recipe book, and copy typos before diving deeper.',
                  descBn: 'ইট, রান্নার বই ও টাইপিং ভুলের উপমা দিয়ে বিবর্তন বোঝার প্রথম ধাপ।',
                },
                {
                  index: '02',
                  tab: 'myths' as ProofSectionTab,
                  icon: ShieldCheck,
                  tagEn: 'Evidence-First · Citations',
                  tagBn: 'গবেষণাপত্র-সহ প্রমাণ',
                  titleEn: 'Why Evolution Is True & 10 Myths Debunked',
                  titleBn: 'কেন বিবর্তন সত্য ও ১০টি ভুল ধারণার জবাব',
                  descEn: 'Clear answers on monkeys, fossils, the eye, and peer-reviewed proof.',
                  descBn: 'বানর, জীবাশ্ম ও চোখ নিয়ে প্রচলিত ভুল ধারণার স্পষ্ট বৈজ্ঞানিক উত্তর।',
                },
                {
                  index: '03',
                  tab: 'experiments' as ProofSectionTab,
                  icon: FlaskConical,
                  tagEn: 'Live Interactive Proof',
                  tagBn: 'হাতেকলমে লাইভ পরীক্ষা',
                  titleEn: 'Primate Tree, Antibiotic & DNA Labs',
                  titleBn: 'প্রাইমেট বৃক্ষ, সুপারবাগ ও ডিএনএ ল্যাব',
                  descEn: 'See why chimps still exist (common ancestor tree), test superbugs, and inspect DNA scars.',
                  descBn: 'দেখো মানুষ শিম্পাঞ্জি থেকে নয় বরং অভিন্ন পূর্বপুরুষ থেকে কীভাবে এসেছে, ও লাইভ পরীক্ষা।',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.tab}
                    type="button"
                    onClick={() => onOpenProof(card.tab)}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
                      const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
                      e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
                      e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
                    }}
                    className="surface-card card-interactive specimen-spotlight group flex flex-col justify-between gap-3 rounded-[14px] p-3.5 sm:p-5 text-left"
                  >
                    <div className="relative z-10 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-code text-[var(--accent-ink)]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-[var(--ink-muted)]">{card.index}</span>
                          <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
                          <span>{isBn ? card.tagBn : card.tagEn}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </div>
                      <h3 className="font-display text-base leading-snug text-[var(--ink-primary)]">
                        {isBn ? card.titleBn : card.titleEn}
                      </h3>
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {isBn ? card.descBn : card.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </section>
          )}

          {/* ============================================================
          CURRENTLY READING, Only Show the Book You Are Reading
         ============================================================ */}
          {(() => {
            const currentTrack =
              tracks.find((t) => t.id === activeChapter.trackId) ?? tracks[0];
            const currentTopic =
              TOPIC_SHOWCASE.find(
                (item) =>
                  item.primaryTrack === currentTrack.id ||
                  (currentTrack.id === 'cellbio' && item.primaryTrack === 'molbio')
              ) ?? TOPIC_SHOWCASE[0];
            const trackChapters = chapters.filter((c) => c.trackId === currentTrack.id);
            const trackDone = trackChapters.filter((c) =>
              completedChapters.includes(c.id)
            ).length;
            const trackPct =
              trackChapters.length > 0
                ? Math.round((trackDone / trackChapters.length) * 100)
                : 0;

            return (
              <section
                data-cinematic=""
                aria-label={isBn ? 'এখন পড়ছ' : 'Currently reading'}
                className="space-y-4 pb-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 hairline-b">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.7} />
                    <h2 className="font-display text-xl text-[var(--ink-primary)] sm:text-2xl">
                      {isBn ? 'এখন যে বইটি পড়ছ' : 'Currently Reading'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenRoadmap}
                    className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>
                      {isBn
                        ? `অন্য বই / সব ${chapters.length}টি অধ্যায়`
                        : `Switch book / All ${chapters.length} chapters`}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                </div>

                <article className="group surface-card-lifted grid grid-cols-1 overflow-hidden rounded-[16px] md:grid-cols-12">
                  <button
                    type="button"
                    onClick={() => onSelectChapter(activeChapter.id)}
                    aria-label={
                      isBn
                        ? `${currentTrack.title} খোলো`
                        : `Continue ${currentTrack.englishTitle}`
                    }
                    className="relative aspect-[16/9] w-full overflow-hidden bg-[#181d17] text-left md:col-span-5 md:aspect-auto md:min-h-[210px]"
                  >
                    <img
                      src={currentTopic.image}
                      alt={currentTopic.imageAlt}
                      className="m-zoom-img h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(24,29,23,0) 45%, rgba(24,29,23,0.72) 100%)',
                      }}
                    />
                    <span className="pointer-events-none absolute bottom-3 left-3 rounded-[6px] border border-white/15 bg-black/45 px-2 py-0.5 font-code text-[10px] text-[#efe9e0]">
                      {currentTrack.volumeLabel}
                    </span>
                  </button>

                  <div className="flex flex-col justify-between gap-4 p-3.5 sm:p-6 md:col-span-7">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-code text-[var(--ink-muted)]">
                        <span className="text-[var(--accent-ink)]">
                          {currentTrack.volumeLabel} · {currentTrack.englishTitle}
                        </span>
                        <span>
                          {trackDone}/{trackChapters.length}{' '}
                          {isBn ? 'অধ্যায় সম্পন্ন' : 'done'} ({trackPct}%)
                        </span>
                      </div>

                      <h3 className="font-display text-xl text-[var(--ink-primary)] sm:text-2xl">
                        {currentTrack.title}
                      </h3>

                      <p className="prose-reading text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {currentTrack.description}
                      </p>

                      <div className="pt-1">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${trackPct}%`,
                              backgroundColor: 'var(--accent)',
                              transition: 'width 240ms var(--ease-ui)',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 hairline-t">
                      <div className="min-w-0 text-xs text-[var(--ink-muted)]">
                        <span className="font-medium text-[var(--ink-primary)]">
                          {isBn ? 'চলমান অধ্যায়:' : 'Current chapter:'}
                        </span>{' '}
                        <span className="truncate">{activeChapter.shortTitle}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectChapter(activeChapter.id)}
                        className="btn-transition inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--on-accent)',
                        }}
                      >
                        <span>{isBn ? 'পড়া চালিয়ে যাও' : 'Continue Reading'}</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </article>

                {/* All Books Shelf */}
                <div id="books-shelf" className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-muted)]">
                    <span>
                      {isBn
                        ? `রিসোর্স ও ${tracks.length}টি বই`
                        : `Resources (${tracks.length} Books)`}
                    </span>
                    {onOpenBooks && (
                      <button
                        type="button"
                        onClick={onOpenBooks}
                        className="btn-transition inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
                      >
                        <span>{isBn ? 'রিসোর্স পাতা খুলুন' : 'Open Resources'}</span>
                        <ArrowRight className="h-3 w-3" strokeWidth={1.7} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-2">
                    {tracks.map((track) => {
                      const isCurrent = track.id === activeChapter.trackId;
                      const list = chapters.filter((c) => c.trackId === track.id);
                      const done = list.filter((c) => completedChapters.includes(c.id)).length;
                      const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
                      const Icon =
                        track.id === 'bioinformatics'
                          ? Dna
                          : track.id === 'molbio'
                            ? FlaskConical
                            : track.id === 'evolution'
                              ? GitBranch
                              : track.id === 'futuyma'
                                ? BookOpen
                                : Atom;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => onSelectTrack(track.id)}
                          className="btn-transition flex items-center gap-2.5 rounded-[10px] border p-3 text-left"
                          style={
                            isCurrent
                              ? {
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--hairline-strong)',
                                boxShadow: 'var(--shadow-sm)',
                              }
                              : {
                                backgroundColor: 'var(--bg-raised)',
                                borderColor: 'var(--hairline)',
                              }
                          }
                        >
                          <Icon
                            className="h-4 w-4 shrink-0"
                            strokeWidth={1.65}
                            style={{ color: isCurrent ? 'var(--accent)' : 'var(--ink-muted)' }}
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-1 text-xs">
                              <span className="truncate font-code text-[11px] text-[var(--ink-muted)]">
                                {track.badge}
                              </span>
                              <span className="shrink-0 font-code text-[11px] text-[var(--ink-muted)] tabular-nums">
                                {done}/{list.length}
                              </span>
                            </div>
                            <div className="truncate text-xs font-medium text-[var(--ink-primary)]">
                              {isBn ? track.title : track.englishTitle}
                            </div>
                            <div className="h-[2px] w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: isCurrent ? 'var(--accent)' : 'var(--ink-muted)',
                                }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })()}
        </div>

        <ResizeSash
          orientation="vertical"
          isDragging={isResizingRightRail}
          label={isBn ? 'ডান সাইডবার চওড়া করো' : 'Resize right rail'}
          className="hidden lg:flex lg:order-4 lg:sticky lg:top-[76px] lg:h-[calc(100vh-88px)]"
          {...rightRailSashProps}
        />

        {/* ============================================================
            RIGHT RAIL, Evolution Blog & Public Teaching Mission
           ============================================================ */}
        <aside className="rail-scroll order-3 min-w-0 space-y-4 lg:order-5 lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1.5 lg:pb-6">
          <div className="feed-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 hairline-b">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <FileText className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                <span>{isBn ? 'বিবর্তন ব্লগ' : 'Evolution Blog'}</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenBlog()}
                className="text-[11px] font-medium text-[var(--accent-ink)] hover:underline"
              >
                {isBn ? 'সব প্রবন্ধ' : 'View all'}
              </button>
            </div>

            <div className="space-y-2.5">
              {allPosts.slice(0, 5).map((post) => {
                const pEng = getEngagement(post.id);
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onOpenBlog(post.id)}
                    className="btn-transition block w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 text-left hover:border-[var(--accent)]"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-code text-[var(--ink-muted)]">
                      <span className="text-[var(--accent-ink)]">
                        {post.category === 'evolution'
                          ? isBn
                            ? 'বিবর্তন'
                            : 'Evolution'
                          : isBn
                            ? 'বায়োইনফরমেটিক্স'
                            : 'Bioinformatics'}
                      </span>
                      <span className="inline-flex items-center gap-2 tabular-nums">
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="h-2.5 w-2.5" strokeWidth={1.7} />
                          {pEng.stars}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Heart className="h-2.5 w-2.5" strokeWidth={1.7} />
                          {pEng.likes}
                        </span>
                        <span>{post.readMinutes}m</span>
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium leading-snug text-[var(--ink-primary)]">
                      {isBn ? post.titleBn : post.title}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      {isBn ? post.excerptBn : post.excerpt}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="surface-card rounded-[14px] p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
              <span>{isBn ? 'উন্মুক্ত বিজ্ঞান মঞ্চ' : 'Open Teaching Hub'}</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              {isBn
                ? 'সবার জন্য বিবর্তনের সহজ পাঠ, লাইভ সিমুলেশন, ব্লগ এবং বায়োইনফরমেটিক্স শিক্ষার্থীদের পূর্ণাঙ্গ আর্কাইভ।'
                : 'A public hub for teaching evolution interactively, publishing essays, and archiving bioinformatics algorithms for students.'}
            </p>
            <button
              type="button"
              onClick={() => onOpenBlog()}
              className="btn-transition inline-flex w-full items-center justify-center gap-1.5 rounded-[8px] py-2 text-xs font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--on-accent)',
              }}
            >
              <span>{isBn ? 'ব্লগ ও আর্কাইভ পড়ো' : 'Read Blog & Archive'}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          </div>
        </aside >
      </div >
    </div >
  );
}
