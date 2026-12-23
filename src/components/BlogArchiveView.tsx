import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Copy,
  Database,
  FileText,
  Flame,
  Link2,
  MessageSquare,
  RefreshCw,
  Send,
  Star,
  Tag,
  ThumbsUp,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { BIOINFORMATICS_ARCHIVE, BLOG_POSTS, type BlogSeries } from '../data/blogPosts';
import {
  EVOLUTION_GOSSIP_ORDER,
  EVOLUTION_GOSSIP_STORIES,
  type GossipTopicId,
} from '../data/evolutionGossipStories';
import { formatReadingDuration } from '../utils/authStorage';
import { copyToClipboard, formatBlogApa, formatBlogBibtex } from '../utils/citations';
import { getShareableUrl } from '../utils/router';
import { sanitizeEditorialHtml } from '../utils/sanitizeHtml';
import { CollapsibleDropdown } from './CollapsibleDropdown';
import { VoiceReaderBar } from './VoiceReaderBar';
import { YouTubeEmbed, parseYouTubeUrl } from './YouTubeEmbed';
import { AntibioticResistanceLab } from './labs/evolution/AntibioticResistanceLab';
import { DnaTypoTreeLab } from './labs/evolution/DnaTypoTreeLab';
import { GeneticDriftStorySim } from './labs/evolution/GeneticDriftStorySim';
import { LteeSimulationLab } from './labs/evolution/LteeSimulationLab';
import { Neanderthal3DLab } from './labs/evolution/Neanderthal3DLab';
import { PrimateTreeLab } from './labs/evolution/PrimateTreeLab';
import { WrightFisherLab } from './labs/evolution/WrightFisherLab';

interface BlogArchiveViewProps {
  initialPostId?: string | null;
  onSelectPost?: (postId: string | null) => void;
  onOpenGossip?: (topicId: GossipTopicId) => void;
  onSelectChapter: (chapterId: string) => void;
  onGoHome: () => void;
  onOpenAdmin?: () => void;
  onOpenWriteBlog?: () => void;
}

const SERIES_META: Record<BlogSeries, { en: string; bn: string }> = {
  'myth-vs-science': { en: 'Myth vs Science', bn: 'মিথ বনাম বিজ্ঞান' },
  'evolution-in-real-life': { en: 'Evolution in Real Life', bn: 'বাস্তব জীবনে বিবর্তন' },
  'cs-meets-biology': { en: 'CS Meets Biology', bn: 'সিএস ও জীববিজ্ঞান' },
  'paper-breakdowns': { en: 'Paper Breakdowns', bn: 'গবেষণাপত্র বিশ্লেষণ' },
};

function renderEmbeddedLabWidget(labKey: string) {
  let widget: React.ReactNode = null;
  if (labKey === 'wright-fisher') widget = <WrightFisherLab />;
  else if (labKey === 'antibiotic-resistance') widget = <AntibioticResistanceLab />;
  else if (labKey === 'dna-typos') widget = <DnaTypoTreeLab />;
  else if (labKey === 'primate-tree') widget = <PrimateTreeLab />;
  else if (labKey === 'neanderthal-3d') widget = <Neanderthal3DLab />;
  else if (labKey === 'ltee') widget = <LteeSimulationLab />;
  else if (labKey === 'drift-bottleneck') widget = <GeneticDriftStorySim />;
  if (!widget) return null;
  return (
    <div className="my-4 rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] p-4">
      {widget}
    </div>
  );
}

export function BlogArchiveView({
  initialPostId,
  onSelectPost,
  onOpenGossip,
  onSelectChapter,
  onGoHome,
  onOpenAdmin,
  onOpenWriteBlog,
}: BlogArchiveViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const {
    actor,
    allPosts,
    isRefreshingPosts,
    lastRefreshedAt,
    refreshPosts,
    readingStats,
    getEngagement,
    toggleLikePost,
    toggleStarPost,
    addCommentToPost,
  } = useAuth();

  const [filter, setFilter] = useState<'all' | 'evolution' | 'bioinformatics' | 'gossip'>('all');
  const [seriesFilter, setSeriesFilter] = useState<'all' | BlogSeries>('all');
  const [authorFilter, setAuthorFilter] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(initialPostId ?? null);
  const [commentText, setCommentText] = useState('');
  const [copiedCite, setCopiedCite] = useState<'apa' | 'bib' | 'link' | null>(null);
  const [refsOpen, setRefsOpen] = useState(false);

  const refreshedClock = lastRefreshedAt
    ? new Date(lastRefreshedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  useEffect(() => {
    setRefsOpen(false);
  }, [selectedId]);

  useEffect(() => {
    setSelectedId(initialPostId ?? null);
  }, [initialPostId]);

  const visiblePosts = allPosts
    .filter((p) => {
      if (filter === 'gossip') return false;
      if (filter !== 'all' && p.category !== filter) return false;
      if (seriesFilter !== 'all' && p.series !== seriesFilter) return false;
      if (authorFilter && (p.authorName ?? 'Editorial Team') !== authorFilter) return false;
      return true;
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const activePost = selectedId
    ? allPosts.find((p) => p.id === selectedId) ?? null
    : null;

  const eng = activePost ? getEngagement(activePost.id) : null;
  const isLiked = eng ? eng.likedByUserIds.includes(actor.id) : false;
  const isStarred = eng ? eng.starredByUserIds.includes(actor.id) : false;
  const timeSpentOnPost = activePost ? readingStats.byItemSeconds[activePost.id] ?? 0 : 0;

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !commentText.trim()) return;
    addCommentToPost(activePost.id, commentText);
    setCommentText('');
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] px-2.5 py-4 sm:px-6 sm:py-8 space-y-6 sm:space-y-10 chapter-enter">
      {/* Header & Category Filter */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 hairline-b">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{isBn ? 'হোম ও লাইভ সিমুলেশনে ফেরাও' : 'Back to Home & Live Simulation'}</span>
            </button>

            {onOpenWriteBlog && (
              <button
                type="button"
                onClick={onOpenWriteBlog}
                className="btn-transition rounded-[6px] px-2.5 py-0.5 text-xs font-medium hover:opacity-90"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
              >
                {isBn ? '+ ব্লগ লিখুন' : '+ Write a Blog'}
              </button>
            )}

            {actor.role === 'admin' && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="btn-transition rounded-[6px] bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
              >
                {isBn ? '+ নতুন প্রবন্ধ লিখুন (Admin)' : '+ Write New Post (Admin)'}
              </button>
            )}

            <button
              type="button"
              onClick={() => void refreshPosts()}
              disabled={isRefreshingPosts}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${isRefreshingPosts ? 'animate-spin text-[var(--accent)]' : ''}`}
                strokeWidth={1.75}
              />
              <span>{isRefreshingPosts ? (isBn ? 'রিফ্রেশ হচ্ছে...' : 'Refreshing...') : isBn ? 'রিফ্রেশ' : 'Refresh'}</span>
              {refreshedClock && (
                <span className="font-code text-[10px] text-[var(--ink-muted)]">
                  · {refreshedClock}
                </span>
              )}
            </button>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn
              ? 'বিবর্তন ব্লগ ও বায়োইনফরমেটিক্স স্টুডেন্ট আর্কাইভ'
              : 'Evolution Blog & Bioinformatics Student Archive'}
          </h1>
          <p className="prose-reading text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'সবার জন্য সহজ বাংলায় বিবর্তনের গল্প, প্রবন্ধ এবং বায়োইনফরমেটিক্স শিক্ষার্থীদের জন্য প্রয়োজনীয় অ্যালগরিদম ও অধ্যায়ের সংগ্রহ।'
              : 'Open-access essays on how evolution works for everyone, paired with a structured study archive for bioinformatics students.'}
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-1 rounded-[10px] bg-[var(--bg-raised)] p-1 hairline-all sm:inline-flex sm:w-auto">
          {(
            [
              { id: 'all', en: 'All', bn: 'সবগুলো' },
              { id: 'evolution', en: 'Evolution Blog', bn: 'বিবর্তন ব্লগ' },
              { id: 'bioinformatics', en: 'Bioinformatics', bn: 'বায়োইনফরমেটিক্স' },
              { id: 'gossip', en: 'Gossip Stories (6)', bn: 'বিবর্তন গসিপ (৬)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className="btn-transition rounded-[8px] px-3 py-1.5 text-xs font-medium"
              style={
                filter === tab.id
                  ? {
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--ink-primary)',
                  }
                  : { color: 'var(--ink-muted)' }
              }
            >
              {isBn ? tab.bn : tab.en}
            </button>
          ))}
        </div>
      </div>

      {/* Published Blog & News Directory (Default when no specific post is selected) */}
      {!activePost && (
        <section className="space-y-8">
          {(filter === 'all' || filter === 'gossip') && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                  <Flame className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
                  <span>
                    {isBn
                      ? 'বিবর্তন গসিপ স্টোরিজ (৬টি বিশেষ গল্প)'
                      : 'Evolution Gossip Stories (6)'}
                  </span>
                </div>
                <span className="font-code text-[11px] text-[var(--ink-muted)]">
                  {isBn ? 'হোম সিমুলেশন থেকে নেওয়া গল্প' : 'From the Natural Selection Simulation'}
                </span>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {EVOLUTION_GOSSIP_ORDER.map((id) => {
                  const story = EVOLUTION_GOSSIP_STORIES[id];
                  return (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => onOpenGossip?.(story.id)}
                      className="btn-transition card-interactive surface-card flex flex-col justify-between gap-3 rounded-[14px] p-4 text-left"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-code">
                          <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-ink)]">
                            {isBn ? story.badgeBn : story.badgeEn}
                          </span>
                          <span className="text-[var(--ink-muted)]">
                            {story.readMinutes} {isBn ? 'মি.' : 'min'}
                          </span>
                        </div>
                        <h3 className="font-display text-base leading-snug text-[var(--ink-primary)]">
                          {isBn ? story.titleBn : story.titleEn}
                        </h3>
                        <p className="prose-reading line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {isBn ? story.hookBn : story.hookEn}
                        </p>
                      </div>
                      <div className="flex items-center justify-between border-t border-[var(--hairline)] pt-2 font-code text-[11px] text-[var(--accent-ink)]">
                        <span>{isBn ? story.shortLabelBn : story.shortLabelEn}</span>
                        <span>{isBn ? 'গল্প পড়ো →' : 'Read Gossip →'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filter !== 'gossip' && (
          <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <FileText className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.7} />
              <span>
                {isBn
                  ? `সর্বশেষ প্রকাশিত ব্লগ ও বিজ্ঞান সংবাদ (${visiblePosts.length})`
                  : `Latest Published Blogs & News (${visiblePosts.length})`}
              </span>
              {authorFilter && (
                <button
                  type="button"
                  onClick={() => setAuthorFilter(null)}
                  className="ml-2 inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] text-[var(--accent-ink)]"
                >
                  <span>{authorFilter}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'all', en: 'All Series', bn: 'সব সিরিজ' },
                  { id: 'myth-vs-science', en: 'Myth vs Science', bn: 'মিথ বনাম বিজ্ঞান' },
                  { id: 'evolution-in-real-life', en: 'Real Life', bn: 'বাস্তব বিবর্তন' },
                  { id: 'cs-meets-biology', en: 'CS Meets Bio', bn: 'সিএস ও বায়ো' },
                  { id: 'paper-breakdowns', en: 'Papers', bn: 'গবেষণাপত্র' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSeriesFilter(s.id)}
                  className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                  style={
                    seriesFilter === s.id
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
                  {isBn ? s.bn : s.en}
                </button>
              ))}
            </div>
          </div>

          {visiblePosts.length === 0 ? (
            <div className="surface-card rounded-[14px] p-8 text-center text-sm text-[var(--ink-muted)]">
              {isBn
                ? 'এই ফিল্টারে কোনো প্রকাশিত প্রবন্ধ পাওয়া যায়নি।'
                : 'No published essays match the selected filters.'}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visiblePosts.map((post) => {
                const pEng = getEngagement(post.id);
                const thumb =
                  post.coverImage ?? BLOG_POSTS.find((b) => b.id === post.id)?.coverImage;
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(post.id);
                      onSelectPost?.(post.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-transition card-interactive surface-card flex flex-col overflow-hidden rounded-[14px] text-left"
                  >
                    {thumb && (
                      <div className="aspect-[16/9] w-full overflow-hidden border-b border-[var(--hairline)] bg-[var(--bg-deep)]">
                        <img
                          src={thumb}
                          alt={isBn ? post.titleBn : post.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-code text-[var(--ink-muted)]">
                          <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-ink)]">
                            {post.category === 'evolution'
                              ? isBn
                                ? 'বিবর্তন'
                                : 'Evolution'
                              : isBn
                                ? 'বায়োইনফরমেটিক্স'
                                : 'Bioinformatics'}
                          </span>
                          <span>
                            {post.date} · {post.readMinutes} {isBn ? 'মি.' : 'min'}
                          </span>
                        </div>
                        <h2 className="font-display text-base sm:text-lg leading-snug text-[var(--ink-primary)]">
                          {isBn ? post.titleBn : post.title}
                        </h2>
                        <p className="prose-reading line-clamp-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {isBn ? post.excerptBn : post.excerpt}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2.5 font-code text-[10.5px] text-[var(--ink-muted)]">
                        <span className="truncate">{post.authorName ?? 'Editorial Team'}</span>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span>★ {pEng.stars}</span>
                          <span>♥ {pEng.likes}</span>
                          <span>💬 {pEng.comments.length}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          </div>
          )}
        </section>
      )}

      {/* Selected Article Reader View */}
      {activePost && eng && (
        <>
      <article className="surface-card rounded-[16px] p-3.5 sm:p-8 lg:p-10 space-y-4 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                onSelectPost?.(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="btn-transition inline-flex items-center gap-1 rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
              <span>{isBn ? 'সব ব্লগ ও সংবাদ' : 'All Blogs & News'}</span>
            </button>
            <span className="rounded-[6px] bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent-ink)]">
              {activePost.category === 'evolution'
                ? isBn
                  ? 'বিবর্তন ব্লগ'
                  : 'Evolution Blog'
                : isBn
                  ? 'বায়োইনফরমেটিক্স আর্কাইভ'
                  : 'Bioinformatics Archive'}
            </span>
            <span className="inline-flex items-center gap-1 font-code">
              <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
              {activePost.readMinutes} {isBn ? 'মিনিট পড়া' : 'min read'}
              {timeSpentOnPost > 0 && (
                <span className="text-[var(--accent-ink)]">
                  · {isBn ? 'পড়েছেন' : 'spent'} {formatReadingDuration(timeSpentOnPost, isBn)}
                </span>
              )}
            </span>
            <span className="font-code">{activePost.date}</span>
            {activePost.series && (
              <button
                type="button"
                onClick={() => setSeriesFilter(activePost.series!)}
                className="rounded-[6px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2 py-0.5 font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)]"
              >
                {isBn ? SERIES_META[activePost.series].bn : SERIES_META[activePost.series].en}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setAuthorFilter(activePost.authorName ?? 'Editorial Team')
              }
              className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--bg-raised)] px-2 py-0.5 text-[var(--ink-secondary)] hover:text-[var(--accent-ink)]"
              title={isBn ? 'এই লেখকের সব প্রবন্ধ দেখো' : 'Filter essays by this author'}
            >
              <User className="h-3 w-3" />
              <span>{activePost.authorName ?? 'Editorial Team'}</span>
            </button>
          </div>

          {/* Listen Mode + Cite + Star & Like Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <VoiceReaderBar
              sourceId={`blog-${activePost.id}`}
              defaultVoiceLang={isBn ? 'bn' : 'en'}
              getTextBn={() => {
                const body = activePost.htmlBn
                  ? activePost.htmlBn
                  : activePost.paragraphsBn.join('। ');
                return `${activePost.titleBn}। ${body}`;
              }}
              getTextEn={() => {
                const body = activePost.htmlEn
                  ? activePost.htmlEn
                  : activePost.paragraphs.join('. ');
                return `${activePost.title}. ${body}`;
              }}
            />
            <button
              type="button"
              onClick={() => toggleStarPost(activePost.id)}
              aria-pressed={isStarred}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-xs font-medium"
              style={
                isStarred
                  ? {
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent)',
                    color: 'var(--accent-ink)',
                  }
                  : {
                    backgroundColor: 'var(--bg-raised)',
                    borderColor: 'var(--hairline)',
                    color: 'var(--ink-secondary)',
                  }
              }
            >
              <Star
                className="h-3.5 w-3.5"
                fill={isStarred ? 'currentColor' : 'none'}
                strokeWidth={1.7}
              />
              <span>{isBn ? 'স্টার' : 'Star'}</span>
              <span className="font-code tabular-nums">{eng.stars}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (await copyToClipboard(formatBlogApa(activePost))) {
                  setCopiedCite('apa');
                  setTimeout(() => setCopiedCite(null), 2000);
                }
              }}
              className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title="Copy APA citation"
            >
              <Copy className="h-3 w-3" />
              <span>{copiedCite === 'apa' ? (isBn ? 'কপি হয়েছে' : 'APA Copied') : 'APA'}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (await copyToClipboard(formatBlogBibtex(activePost))) {
                  setCopiedCite('bib');
                  setTimeout(() => setCopiedCite(null), 2000);
                }
              }}
              className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title="Copy BibTeX"
            >
              <Copy className="h-3 w-3" />
              <span>{copiedCite === 'bib' ? (isBn ? 'কপি হয়েছে' : 'BibTeX Copied') : 'BibTeX'}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (await copyToClipboard(getShareableUrl({ viewMode: 'blog', blogId: activePost.id }))) {
                  setCopiedCite('link');
                  setTimeout(() => setCopiedCite(null), 2000);
                }
              }}
              className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title="Copy share link"
            >
              <Link2 className="h-3 w-3" />
              <span>{copiedCite === 'link' ? (isBn ? 'কপি হয়েছে' : 'Link Copied') : isBn ? 'লিঙ্ক' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleLikePost(activePost.id)}
              aria-pressed={isLiked}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-xs font-medium"
              style={
                isLiked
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
              <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{isBn ? 'লাইক' : 'Like'}</span>
              <span className="font-code tabular-nums">{eng.likes}</span>
            </button>
          </div>
        </div>

        <h2 className="font-display w-full text-xl sm:text-3xl leading-snug text-[var(--ink-primary)]">
          {isBn ? activePost.titleBn : activePost.title}
        </h2>

        <div className="flex flex-wrap gap-1.5">
          {(isBn ? activePost.tagsBn : activePost.tags).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--bg-raised)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
            >
              <Tag className="h-3 w-3 text-[var(--accent)]" strokeWidth={1.6} />
              {tag}
            </span>
          ))}
        </div>

        {/* Editorial Blog Cover Page */}
        {(() => {
          const fallbackPost = BLOG_POSTS.find((b) => b.id === activePost.id);
          const activeCoverImage = activePost.coverImage ?? fallbackPost?.coverImage;
          const activeCoverCaption = isBn
            ? activePost.coverCaptionBn ?? fallbackPost?.coverCaptionBn
            : activePost.coverCaptionEn ?? fallbackPost?.coverCaptionEn;
          if (!activeCoverImage) return null;
          return (
            <figure className="overflow-hidden rounded-[14px] border border-[var(--hairline-strong)] bg-[#0c0f12]">
              <img
                src={activeCoverImage}
                alt={isBn ? activePost.titleBn : activePost.title}
                className="aspect-[16/9] max-h-[420px] w-full object-cover"
              />
              {activeCoverCaption && (
                <figcaption className="border-t border-[var(--inv-hairline)] px-4 py-2 text-xs text-[#cbd5e1]">
                  {activeCoverCaption}
                </figcaption>
              )}
            </figure>
          );
        })()}

        {activePost.credit && (
          <p className="rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-4 py-3 text-[13px] text-[var(--ink-secondary)]">
            {isBn ? 'মূল লেখা: ' : 'Republished from '}
            <a href={activePost.credit.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--accent-ink)] underline">
              {activePost.credit.source}: "{activePost.title}"
            </a>
            {isBn ? '। লেখক: ' : ' by '}
            {activePost.credit.author}
            {isBn ? '। লাইসেন্স: ' : ', under '}
            <a href={activePost.credit.licenseUrl} target="_blank" rel="noreferrer" className="text-[var(--accent-ink)] underline">
              {activePost.credit.license}
            </a>
            {isBn
              ? '। বাংলা লেখাটা আমাদের করা সহজ ও একটু সংক্ষিপ্ত রূপ, eLife এটা যাচাই করেনি।'
              : '. The text is unchanged apart from lost italics. The Bangla version is our own shortened translation.'}
          </p>
        )}

        {/* Rich Google Docs HTML (with inline [lab:...]), Blocks, or Standard Paragraphs */}
        <div
          className="w-full space-y-4 pt-4 border-t border-[var(--hairline)]"
          onClick={(e) => {
            const target = e.target as HTMLElement | null;
            const anchor = target?.closest?.('a[href^="#ref-"]');
            if (anchor) {
              setRefsOpen(true);
            }
          }}
        >
          {(isBn ? activePost.htmlBn || activePost.htmlEn : activePost.htmlEn || activePost.htmlBn) ? (
            <div className="space-y-4">
              {((isBn ? activePost.htmlBn || activePost.htmlEn : activePost.htmlEn || activePost.htmlBn) ?? '')
                .split(/(\[lab:(?:wright-fisher|antibiotic-resistance|dna-typos|primate-tree|neanderthal-3d|ltee|drift-bottleneck)\])/g)
                .map((segment, segIdx) => {
                  const labMatch = segment.match(/^\[lab:([a-z-]+)\]$/);
                  if (labMatch) {
                    return <div key={segIdx}>{renderEmbeddedLabWidget(labMatch[1])}</div>;
                  }
                  if (!segment.trim()) return null;
                  return (
                    <div
                      key={segIdx}
                      className="gdocs-prose text-[15px] text-[var(--ink-secondary)]"
                      dangerouslySetInnerHTML={{ __html: sanitizeEditorialHtml(segment) }}
                    />
                  );
                })}
            </div>
          ) : activePost.blocks && activePost.blocks.length > 0 ? (
            activePost.blocks.map((blk) => {
              const txt = isBn
                ? blk.contentBn || blk.contentEn
                : blk.contentEn || blk.contentBn;
              if (blk.type === 'heading') {
                return (
                  <h3 key={blk.id} className="font-display text-xl text-[var(--ink-primary)] pt-2">
                    {txt}
                  </h3>
                );
              }
              if (blk.type === 'image' && blk.url) {
                return (
                  <figure key={blk.id} className="space-y-1.5">
                    <img
                      src={blk.url}
                      alt={txt || 'Article illustration'}
                      className="max-h-96 w-full rounded-[12px] object-cover border border-[var(--hairline)]"
                    />
                    {txt && (
                      <figcaption className="text-xs text-[var(--ink-muted)]">{txt}</figcaption>
                    )}
                  </figure>
                );
              }
              if (blk.type === 'video' && blk.url) {
                const parsedVideo = parseYouTubeUrl(blk.url);
                return parsedVideo ? (
                  <div key={blk.id} className="space-y-1.5">
                    <YouTubeEmbed
                      url={blk.url}
                      title={txt || 'Embedded video'}
                      aspect="auto"
                    />
                    {txt && <p className="text-xs text-[var(--ink-muted)]">{txt}</p>}
                  </div>
                ) : (
                  <a
                    key={blk.id}
                    href={blk.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-xs font-medium text-[var(--accent-ink)] underline"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    {txt || blk.url}
                  </a>
                );
              }
              if (blk.type === 'link' && blk.url) {
                return (
                  <div key={blk.id}>
                    <a
                      href={blk.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-ink)] underline"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      {txt || blk.url}
                    </a>
                  </div>
                );
              }
              const labBlockMatch = txt.trim().match(/^\[lab:([a-z-]+)\]$/);
              if (labBlockMatch) {
                return <div key={blk.id}>{renderEmbeddedLabWidget(labBlockMatch[1])}</div>;
              }
              return (
                <p
                  key={blk.id}
                  className="prose-reading text-[15px] leading-relaxed text-[var(--ink-secondary)]"
                >
                  {txt}
                </p>
              );
            })
          ) : (isBn ? activePost.paragraphsBn : activePost.paragraphs).map((para, i) => {
            const labMatch = para.trim().match(/^\[lab:([a-z-]+)\]$/);
            if (labMatch) {
              return <div key={i}>{renderEmbeddedLabWidget(labMatch[1])}</div>;
            }
            return (
              <p
                key={i}
                className="prose-reading text-[15px] leading-relaxed text-[var(--ink-secondary)]"
              >
                {para}
              </p>
            );
          })}
        </div>

        {/* Numbered & Hyperlinked References (Kept in original English / citation language) */}
        {activePost.references && activePost.references.length > 0 && (
          <section
            aria-label="References"
            className="w-full pt-4 border-t border-[var(--hairline)]"
          >
            <CollapsibleDropdown
              compact
              open={refsOpen}
              onOpenChange={setRefsOpen}
              icon={<BookOpen className="h-3.5 w-3.5" strokeWidth={1.7} />}
              label={isBn ? 'References · তথ্যসূত্র' : 'References'}
              countLabel={String(activePost.references.length)}
            >
              <ol className="space-y-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {activePost.references.map((refItem, idx) => {
                  const trimmed = refItem.trim();
                  const explicitUrl = activePost.referenceUrls?.[idx]?.trim();
                  const url = explicitUrl || (/^https?:\/\//i.test(trimmed) ? trimmed : '');
                  return (
                    <li
                      key={idx}
                      id={`ref-${idx + 1}`}
                      className="flex items-start gap-2 break-words"
                    >
                      <span className="font-code font-medium text-[var(--accent-ink)] shrink-0">
                        [{idx + 1}]
                      </span>
                      <span className="min-w-0 flex-1">
                        {url ? (
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--accent-ink)] underline hover:opacity-80"
                          >
                            {trimmed}
                          </a>
                        ) : (
                          trimmed
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </CollapsibleDropdown>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--hairline)]">
          <span className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'এই প্রবন্ধের ধারণাটি সরাসরি লাইভ ল্যাবে পরীক্ষা করে দেখো:'
              : 'Test this concept hands-on inside the interactive chapter lab:'}
          </span>
          <button
            type="button"
            onClick={() => onSelectChapter(activePost.relatedChapterId)}
            className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[8px] px-4 text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--on-accent)',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? activePost.relatedLabelBn : activePost.relatedLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>

        {/* Comments Section */}
        <div className="pt-5 border-t border-[var(--hairline)] space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
            <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
            <span>
              {isBn
                ? `মন্তব্য (${eng.comments.length})`
                : `Discussion & Comments (${eng.comments.length})`}
            </span>
          </div>

          <form onSubmit={handleCommentSubmit} className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={
                isBn
                  ? `${actor.name} হিসেবে একটি মন্তব্য লিখুন...`
                  : `Add a comment as ${actor.name}...`
              }
              className="h-9 flex-1 rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
            />
            <button
              type="submit"
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3.5 text-xs font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{isBn ? 'পাঠাও' : 'Post'}</span>
            </button>
          </form>

          {eng.comments.length > 0 && (
            <div className="space-y-2">
              {eng.comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-[10px] bg-[var(--bg-raised)] px-3.5 py-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[var(--ink-primary)]">
                      {c.authorName}{' '}
                      <span className="font-code text-[10px] text-[var(--accent-ink)]">
                        ({c.authorRole})
                      </span>
                    </span>
                    <span className="font-code text-[var(--ink-muted)]">{c.createdAt}</span>
                  </div>
                  <p className="text-[var(--ink-secondary)] leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </article>

      {/* More Published Essays Selector Strip when reading a post */}
      <section data-cinematic="" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
            <FileText className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
            <span>{isBn ? 'আরও প্রকাশিত প্রবন্ধ' : 'More Published Essays'}</span>
            {authorFilter && (
              <button
                type="button"
                onClick={() => setAuthorFilter(null)}
                className="ml-2 inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] text-[var(--accent-ink)]"
              >
                <span>{authorFilter}</span>
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'all', en: 'All Series', bn: 'সব সিরিজ' },
                { id: 'myth-vs-science', en: 'Myth vs Science', bn: 'মিথ বনাম বিজ্ঞান' },
                { id: 'evolution-in-real-life', en: 'Real Life', bn: 'বাস্তব বিবর্তন' },
                { id: 'cs-meets-biology', en: 'CS Meets Bio', bn: 'সিএস ও বায়ো' },
                { id: 'paper-breakdowns', en: 'Papers', bn: 'গবেষণাপত্র' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSeriesFilter(s.id)}
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                style={
                  seriesFilter === s.id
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
                {isBn ? s.bn : s.en}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visiblePosts.map((post) => {
            const active = post.id === activePost.id;
            const pEng = getEngagement(post.id);
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => {
                  setSelectedId(post.id);
                  onSelectPost?.(post.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="btn-transition card-interactive flex flex-col justify-between gap-2 rounded-[12px] border p-4 text-left"
                style={
                  active
                    ? {
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--hairline-strong)',
                      boxShadow: '0 8px 20px -10px rgba(0, 0, 0, 0.22)',
                    }
                    : {
                      backgroundColor: 'var(--bg-raised)',
                      borderColor: 'var(--hairline)',
                    }
                }
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-code text-[var(--ink-muted)]">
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
                      {post.readMinutes} {isBn ? 'মি.' : 'min'}
                    </span>
                  </div>
                  <div className="text-sm font-medium leading-snug text-[var(--ink-primary)]">
                    {isBn ? post.titleBn : post.title}
                  </div>
                  <p className="line-clamp-2 text-xs text-[var(--ink-secondary)]">
                    {isBn ? post.excerptBn : post.excerpt}
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-[var(--hairline)] font-code text-[10px] text-[var(--ink-muted)]">
                  <span>★ {pEng.stars}</span>
                  <span>♥ {pEng.likes}</span>
                  <span>💬 {pEng.comments.length}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
        </>
      )}

      {/* Bioinformatics Student Archive Section */}
      <section data-cinematic="" className="space-y-4 pt-4 border-t border-[var(--hairline)]">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.7} />
          <h2 className="font-display text-xl text-[var(--ink-primary)]">
            {isBn
              ? 'বায়োইনফরমেটিক্স স্টুডেন্ট আর্কাইভ (মূল অ্যালগরিদম ও ল্যাব)'
              : 'Bioinformatics Student Archive (Core Algorithms & Labs)'}
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BIOINFORMATICS_ARCHIVE.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectChapter(item.chapterId)}
              className="btn-transition card-interactive surface-card flex flex-col justify-between gap-3 rounded-[12px] p-4 text-left"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-code text-[11px] rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-ink)]">
                    {item.formulaOrMetric}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" strokeWidth={1.6} />
                </div>
                <div className="text-sm font-medium text-[var(--ink-primary)]">
                  {isBn ? item.topicBn : item.topic}
                </div>
                <p className="prose-reading text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {isBn ? item.summaryBn : item.summary}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
