import { type ReactNode, useEffect, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  Heart,
  MessageCircle,
  Send,
  Share2,
  Star,
} from 'lucide-react';
import {
  getMemeCommonsSeed,
  getSocialFeedData,
  type CommonsPost,
  type FeedPollItem,
  type VisualFeedPost,
} from '../content/loader';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { BLOG_POSTS, type BlogPost } from '../data/blogPosts';
import { apiFetchPollVotes, apiSavePollVote } from '../db/apiClient';
import { dbFetchPollVotes, dbSavePollVote, isUuid } from '../db/repository';
import { isSupabaseConfigured } from '../db/supabaseClient';
import { copyToClipboard } from '../utils/citations';

const POLL_VOTES_KEY = 'hle_poll_votes_v1';

export type FeedTab = 'for-you' | 'polls' | 'visuals' | 'essays' | 'saved';

interface SocialDiscoveryFeedProps {
  posts: BlogPost[];
  onNavigateTarget: (target: string) => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenBlog: (postId?: string) => void;
  onOpenCommons?: () => void;
  onPollVotesChange?: (count: number) => void;
  primateTreeSlot: ReactNode;
  oneZoomSlot: ReactNode;
}

function getEssayThumbnail(post: BlogPost, idx: number): string {
  const customCover = post.coverImage ?? BLOG_POSTS.find((b) => b.id === post.id)?.coverImage;
  if (customCover) return customCover;
  if (post.category === 'bioinformetrics') return './thumb-bioinformetrics.jpg';
  const pool = [
    './hero-specimen.jpg',
    './thumb-evolution.jpg',
    './thumb-biology.jpg',
    './thumb-algorithms.jpg',
  ];
  return pool[idx % pool.length];
}

export function SocialDiscoveryFeed({
  posts,
  onNavigateTarget,
  onSelectChapter,
  onOpenBlog,
  onOpenCommons,
  onPollVotesChange,
  primateTreeSlot,
  oneZoomSlot,
}: SocialDiscoveryFeedProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const {
    actor,
    dbMode,
    toggleLikePost,
    toggleStarPost,
    addCommentToPost,
    getEngagement,
  } = useAuth();

  const { polls, visualCards } = getSocialFeedData(lang);
  const featuredMemes = getMemeCommonsSeed(lang).filter((p) => p.isFullMemeImage);

  const [feedTab, setFeedTab] = useState<FeedTab>('for-you');
  const [votedPolls, setVotedPolls] = useState<Record<string, string>>({});
  const [slideIdxByCard, setSlideIdxByCard] = useState<Record<string, number>>({});
  const [openCommentsFor, setOpenCommentsFor] = useState<Record<string, boolean>>({});
  const [commentDraftById, setCommentDraftById] = useState<Record<string, string>>({});
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(POLL_VOTES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setVotedPolls(parsed);
          onPollVotesChange?.(Object.keys(parsed).length);
        }
      }
    } catch {
      // Ignore storage read issues
    }
    if (dbMode === 'api' && actor.role !== 'visitor') {
      apiFetchPollVotes().then((remote) => {
        if (Object.keys(remote).length > 0) {
          setVotedPolls((prev) => {
            const merged = { ...prev, ...remote };
            onPollVotesChange?.(Object.keys(merged).length);
            return merged;
          });
        }
      });
    } else if (isSupabaseConfigured && isUuid(actor.id)) {
      dbFetchPollVotes(actor.id).then((remote) => {
        if (Object.keys(remote).length > 0) {
          setVotedPolls((prev) => {
            const merged = { ...prev, ...remote };
            onPollVotesChange?.(Object.keys(merged).length);
            return merged;
          });
        }
      });
    }
  }, [onPollVotesChange, actor.id, actor.role, dbMode]);

  const voteOnPoll = (pollId: string, optionId: string) => {
    setVotedPolls((prev) => {
      const next = { ...prev, [pollId]: optionId };
      try {
        window.localStorage.setItem(POLL_VOTES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write issues
      }
      if (dbMode === 'api' && actor.role !== 'visitor') {
        void apiSavePollVote(pollId, optionId);
      } else if (isSupabaseConfigured && isUuid(actor.id)) {
        void dbSavePollVote(actor.id, pollId, optionId);
      }
      onPollVotesChange?.(Object.keys(next).length);
      return next;
    });
  };

  const triggerHeartBurst = (postId: string, onlyIfNotLiked = false) => {
    const eng = getEngagement(postId);
    const alreadyLiked = eng.likedByUserIds.includes(actor.id);
    if (!onlyIfNotLiked || !alreadyLiked) {
      toggleLikePost(postId);
    }
    setHeartBurstId(postId);
    setTimeout(() => {
      setHeartBurstId((cur) => (cur === postId ? null : cur));
    }, 700);
  };

  const shareItem = async (id: string, hashPath = '#/') => {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}${hashPath}`
        : hashPath;
    if (await copyToClipboard(url)) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    }
  };

  const submitComment = (postId: string) => {
    const txt = (commentDraftById[postId] ?? '').trim();
    if (!txt) return;
    addCommentToPost(postId, txt);
    setCommentDraftById((prev) => ({ ...prev, [postId]: '' }));
    setOpenCommentsFor((prev) => ({ ...prev, [postId]: true }));
  };

  const renderSocialActionBar = (
    itemId: string,
    seedLikes: number,
    ctaLabel: string,
    onCta: () => void,
    shareHash = '#/'
  ) => {
    const eng = getEngagement(itemId);
    const hasLiked = eng.likedByUserIds.includes(actor.id);
    const hasSaved = eng.starredByUserIds.includes(actor.id);
    const totalLikes = seedLikes + eng.likes;
    const isCommentsOpen = Boolean(openCommentsFor[itemId]);

    return (
      <div className="space-y-3 pt-2 border-t border-[var(--hairline)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => triggerHeartBurst(itemId, false)}
              aria-pressed={hasLiked}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium hover:bg-[var(--bg-raised)]"
              style={
                hasLiked
                  ? { color: 'var(--like-color)', backgroundColor: 'var(--bg-raised)' }
                  : { color: 'var(--ink-secondary)' }
              }
            >
              <Heart
                className="h-4 w-4"
                strokeWidth={1.8}
                style={hasLiked ? { fill: 'var(--like-color)' } : undefined}
              />
              <span className="font-code tabular-nums">{totalLikes}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setOpenCommentsFor((prev) => ({ ...prev, [itemId]: !prev[itemId] }))
              }
              aria-expanded={isCommentsOpen}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
              <span className="font-code tabular-nums">{eng.comments.length}</span>
            </button>

            <button
              type="button"
              onClick={() => shareItem(itemId, shareHash)}
              className="btn-transition inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
            >
              <Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>
                {copiedId === itemId
                  ? isBn
                    ? 'কপি হয়েছে'
                    : 'Copied'
                  : isBn
                    ? 'শেয়ার'
                    : 'Share'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleStarPost(itemId)}
              aria-pressed={hasSaved}
              aria-label={isBn ? 'সংরক্ষণ করো' : 'Save post'}
              className="btn-transition inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--bg-raised)]"
              style={
                hasSaved
                  ? { color: 'var(--accent)' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              <Bookmark
                className="h-4 w-4"
                strokeWidth={1.8}
                style={hasSaved ? { fill: 'var(--accent)' } : undefined}
              />
            </button>

            <button
              type="button"
              onClick={onCta}
              className="btn-transition inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--on-accent)',
              }}
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {isCommentsOpen && (
          <div className="space-y-2 rounded-[12px] bg-[var(--bg-raised)] p-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={commentDraftById[itemId] ?? ''}
                onChange={(e) =>
                  setCommentDraftById((prev) => ({ ...prev, [itemId]: e.target.value }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submitComment(itemId);
                  }
                }}
                placeholder={
                  isBn
                    ? `${actor.name} হিসেবে মন্তব্য লেখো...`
                    : `Comment as ${actor.name}...`
                }
                className="h-8 flex-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-card)] px-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => submitComment(itemId)}
                aria-label={isBn ? 'মন্তব্য পাঠাও' : 'Send comment'}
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
                {eng.comments.map((cmt) => (
                  <div
                    key={cmt.id}
                    className="rounded-[8px] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-medium text-[var(--ink-primary)] mr-1.5">
                      {cmt.authorName}
                    </span>
                    <span className="text-[var(--ink-secondary)]">{cmt.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPollCard = (poll: FeedPollItem) => {
    const selectedOptionId = votedPolls[poll.id];
    const hasVoted = Boolean(selectedOptionId);
    const totalVotes =
      poll.options.reduce((sum, o) => sum + o.seedVotes, 0) + (hasVoted ? 1 : 0);

    return (
      <article key={poll.id} className="feed-card p-3.5 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src={poll.avatarImage}
              alt=""
              className="h-9 w-9 rounded-full object-cover border border-[var(--hairline-strong)]"
            />
            <div>
              <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-primary)]">
                <span>{poll.handle}</span>
                <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              </div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                {poll.timeAgo} · {totalVotes} {isBn ? 'ভোট' : 'votes'}
              </div>
            </div>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)]">
            +20 XP
          </span>
        </div>

        <h3 className="font-display text-base sm:text-[17px] leading-snug text-[var(--ink-primary)]">
          {poll.question}
        </h3>

        <div className="space-y-2">
          {poll.options.map((opt) => {
            const votes = opt.seedVotes + (selectedOptionId === opt.id ? 1 : 0);
            const pct = Math.round((votes / Math.max(1, totalVotes)) * 100);
            const isChosen = selectedOptionId === opt.id;
            const showResult = hasVoted;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => voteOnPoll(poll.id, opt.id)}
                className="btn-transition relative w-full overflow-hidden rounded-[10px] border p-3 text-left"
                style={{
                  borderColor:
                    showResult && opt.isCorrect
                      ? 'var(--semantic-pos)'
                      : isChosen
                        ? 'var(--semantic-neg)'
                        : 'var(--hairline-strong)',
                  backgroundColor: 'var(--bg-raised)',
                }}
              >
                {showResult && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: opt.isCorrect
                        ? 'rgba(16, 185, 129, 0.16)'
                        : 'rgba(148, 163, 184, 0.16)',
                      transition: 'width 320ms var(--ease-ui)',
                    }}
                  />
                )}
                <div className="relative z-10 flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-[var(--ink-primary)]">
                    {opt.label}
                  </span>
                  {showResult && (
                    <span className="shrink-0 inline-flex items-center gap-1 font-code font-medium tabular-nums text-[var(--ink-primary)]">
                      {opt.isCorrect && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--semantic-pos)]" />
                      )}
                      {pct}%
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {hasVoted && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[var(--accent-soft)] p-3 text-xs">
            <p className="min-w-0 flex-1 leading-relaxed text-[var(--ink-primary)]">
              {poll.revealFact}
            </p>
            <button
              type="button"
              onClick={() => onNavigateTarget(poll.actionTarget)}
              className="btn-transition shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--on-accent)',
              }}
            >
              <span>{poll.actionLabel}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </article>
    );
  };

  const renderVisualCarouselCard = (card: VisualFeedPost) => {
    const activeSlide = slideIdxByCard[card.id] ?? 0;
    const slide = card.slides[activeSlide] ?? card.slides[0];

    return (
      <article key={card.id} className="feed-card p-3.5 sm:p-5 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 overflow-hidden rounded-full border border-[var(--hairline-strong)] bg-[var(--inv-bg)]">
              <img
                src={card.slides[0]?.image ?? './hero-specimen.jpg'}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-primary)]">
                <span>{card.handle}</span>
                <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              </div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                {card.verifiedLabel} · {card.timeAgo}
              </div>
            </div>
          </div>
        </div>

        {/* Instagram-Style Double-Tap Carousel Stage */}
        <div
          onDoubleClick={() => triggerHeartBurst(card.id, true)}
          className="relative aspect-[16/9] w-full select-none overflow-hidden rounded-[14px] bg-[#11181c] text-white cursor-pointer"
        >
          <img
            src={slide.image}
            alt={slide.headline}
            className="h-full w-full object-cover opacity-70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(12,15,18,0.22) 0%, rgba(12,15,18,0.88) 100%)',
            }}
          />

          <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-0.5 font-code text-[10px] text-emerald-200 backdrop-blur-sm">
            {slide.tag}
          </span>

          <div className="absolute inset-x-4 bottom-4 space-y-1">
            <h3 className="font-display text-lg sm:text-xl leading-snug text-white">
              {slide.headline}
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-200 line-clamp-2">
              {slide.caption}
            </p>
          </div>

          {/* Double-Tap Heart Pop */}
          {heartBurstId === card.id && (
            <Heart
              aria-hidden="true"
              className="heart-burst pointer-events-none absolute left-1/2 top-1/2 h-16 w-16"
              style={{ fill: '#fb7185', color: '#fb7185' }}
            />
          )}

          {card.slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label={isBn ? 'আগের স্লাইড' : 'Previous slide'}
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIdxByCard((prev) => ({
                    ...prev,
                    [card.id]:
                      (activeSlide - 1 + card.slides.length) % card.slides.length,
                  }));
                }}
                className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={isBn ? 'পরের স্লাইড' : 'Next slide'}
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIdxByCard((prev) => ({
                    ...prev,
                    [card.id]: (activeSlide + 1) % card.slides.length,
                  }));
                }}
                className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {/* Dot Indicators & Hint */}
        <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
          <span>
            {isBn
              ? 'ছবিতে ডাবল-ট্যাপ করে লাইক দাও'
              : 'Double-tap image to like · Swipe slides'}
          </span>
          <div className="flex gap-1.5">
            {card.slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() =>
                  setSlideIdxByCard((prev) => ({ ...prev, [card.id]: idx }))
                }
                className="h-1.5 rounded-full"
                style={{
                  width: idx === activeSlide ? '16px' : '6px',
                  backgroundColor:
                    idx === activeSlide ? 'var(--accent)' : 'var(--hairline-strong)',
                  transition: 'width 180ms var(--ease-ui)',
                }}
              />
            ))}
          </div>
        </div>

        {renderSocialActionBar(
          card.id,
          card.likeSeed,
          isBn ? 'অধ্যায় খোলো' : 'Open Chapter',
          () => onSelectChapter(card.chapterId),
          `#/chapter/${card.chapterId}`
        )}
      </article>
    );
  };

  const renderEssayCard = (post: BlogPost, idx: number) => {
    const thumb = getEssayThumbnail(post, idx);
    const seedLikes = 84 + idx * 29;
    return (
      <article key={post.id} className="feed-card overflow-hidden p-3.5 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src={thumb}
              alt=""
              className="h-9 w-9 rounded-full object-cover border border-[var(--hairline-strong)]"
            />
            <div>
              <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-primary)]">
                <span>{post.authorName}</span>
                <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              </div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                {post.category === 'evolution'
                  ? isBn
                    ? 'বিবর্তন'
                    : 'Evolution'
                  : isBn
                    ? 'বায়োইনফরমেট্রিক্স'
                    : 'Bioinformetrics'}{' '}
                · {post.date} · {post.readMinutes} {isBn ? 'মিনিট' : 'min read'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {idx === 0 && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-code text-[10px] font-medium text-[var(--accent-ink)]">
                {isBn ? 'নতুন' : 'New'}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-code text-[11px] text-[var(--ink-muted)]">
              <Star className="h-3 w-3 text-[var(--semantic-warn)]" />
              {getEngagement(post.id).stars}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenBlog(post.id)}
          className="group block w-full text-left space-y-2.5"
        >
          <div className="relative h-44 w-full overflow-hidden rounded-[12px] bg-[#11181c]">
            <img
              src={thumb}
              alt={isBn ? post.titleBn : post.title}
              className="m-zoom-img h-full w-full object-cover opacity-85"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(12,15,18,0.08) 25%, rgba(12,15,18,0.82) 100%)',
              }}
            />
            <div className="absolute inset-x-3.5 bottom-3 font-display text-base sm:text-lg leading-snug text-white">
              {isBn ? post.titleBn : post.title}
            </div>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)] line-clamp-2">
            {isBn ? post.excerptBn : post.excerpt}
          </p>
        </button>

        {renderSocialActionBar(
          post.id,
          seedLikes,
          isBn ? 'পুরো প্রবন্ধ পড়ো' : 'Read Full Essay',
          () => onOpenBlog(post.id),
          `#/blog/${post.id}`
        )}
      </article>
    );
  };

  const renderMemeHighlightCard = (meme: CommonsPost) => (
    <article key={meme.id} className="feed-card p-3.5 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--accent-soft)] text-[var(--accent-ink)]">
            <Flame className="h-4 w-4" strokeWidth={1.7} />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
              <span>{meme.authorName}</span>
              <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="font-code text-[10px] text-[var(--ink-muted)]">
                @{meme.authorHandle}
              </span>
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">
              {meme.tag} · {meme.createdAt}
            </div>
          </div>
        </div>

        {onOpenCommons && (
          <button
            type="button"
            onClick={onOpenCommons}
            className="btn-transition inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-ink)] hover:opacity-90"
          >
            <span>{isBn ? 'সব মিম ও রিলস' : 'All Memes & Reels'}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>

      <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-primary)]">
        {meme.caption}
      </p>

      <div
        onDoubleClick={() => triggerHeartBurst(meme.id, true)}
        className="relative w-full select-none overflow-hidden rounded-[12px] border border-[var(--hairline-strong)] bg-[#0f1418] cursor-pointer"
      >
        <img
          src={meme.image ?? './memes/gene-joke.png'}
          alt={meme.caption}
          loading="lazy"
          className="mx-auto block max-h-[500px] w-full object-contain"
        />
        {heartBurstId === meme.id && (
          <Heart
            aria-hidden="true"
            className="heart-burst pointer-events-none absolute left-1/2 top-1/2 h-14 w-14"
            style={{ fill: '#fb7185', color: '#fb7185' }}
          />
        )}
      </div>

      {meme.scienceBreakdown && (
        <div className="rounded-[10px] bg-[var(--bg-subtle)] px-3 py-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
          <span className="font-semibold text-[var(--accent-ink)] mr-1">
            {isBn ? 'আসল বিজ্ঞান:' : 'Real Science:'}
          </span>
          {meme.scienceBreakdown}
        </div>
      )}

      {meme.sourceCredit && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
          <span className="font-code">{meme.sourceCredit}</span>
          {meme.sourceUrl && (
            <a
              href={meme.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-ink)] hover:underline"
            >
              <span>{isBn ? 'মূল সূত্র' : 'Source thread'}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {renderSocialActionBar(
        meme.id,
        meme.likeSeed,
        meme.chapterId
          ? isBn
            ? 'অধ্যায়ে পড়ো'
            : 'Read Chapter'
          : isBn
            ? 'কমনসে দেখো'
            : 'Open EvoCommons',
        () => {
          if (meme.chapterId) {
            onSelectChapter(meme.chapterId);
          } else {
            onOpenCommons?.();
          }
        },
        '#/commons'
      )}
    </article>
  );

  const savedVisualCards = visualCards.filter((c) =>
    getEngagement(c.id).starredByUserIds.includes(actor.id)
  );
  const savedEssayCards = posts.filter((p) =>
    getEngagement(p.id).starredByUserIds.includes(actor.id)
  );

  const tabs: Array<{ id: FeedTab; en: string; bn: string }> = [
    { id: 'for-you', en: 'For You', bn: 'আপনার ফিড' },
    { id: 'polls', en: 'Myth Polls', bn: 'মতামত কুইজ' },
    { id: 'visuals', en: 'Visual Cards', bn: 'ভিজ্যুয়াল' },
    { id: 'essays', en: 'Evo News', bn: 'প্রবন্ধ' },
    { id: 'saved', en: 'Saved', bn: 'সংরক্ষিত' },
  ];

  return (
    <section
      aria-label={isBn ? 'ডিসকভারি ফিড' : 'Social Science Discovery Feed'}
      className="space-y-4"
    >
      {/* Feed Filter Bar (Single-row smooth touch scroll on mobile, wraps cleanly on sm+) */}
      <div className="feed-card flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-3.5">
        <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto sm:w-auto sm:flex-wrap">
          {tabs.map((item) => {
            const active = feedTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFeedTab(item.id)}
                aria-pressed={active}
                className="btn-transition shrink-0 rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-medium"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent)',
                        color: 'var(--on-accent)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        color: 'var(--ink-secondary)',
                      }
                }
              >
                {isBn ? item.bn : item.en}
              </button>
            );
          })}
        </div>

        <span className="font-code text-[11px] text-[var(--ink-muted)] hidden sm:inline">
          {isBn ? 'লাইভ কমিউনিটি ও পরীক্ষা ফিড' : 'Interactive Discovery Stream'}
        </span>
      </div>

      {/* FOR YOU: Rich Mixed Social Stream (Polls + Latest Essays + Downloaded Memes + Interactive Primate Tree + Visual Carousels + OneZoom) */}
      {feedTab === 'for-you' && (
        <div className="space-y-5">
          {polls[0] && renderPollCard(polls[0])}
          {posts[0] && renderEssayCard(posts[0], 0)}
          {featuredMemes[0] && renderMemeHighlightCard(featuredMemes[0])}
          {primateTreeSlot}
          {visualCards[0] && renderVisualCarouselCard(visualCards[0])}
          {polls[1] && renderPollCard(polls[1])}
          {posts[1] && renderEssayCard(posts[1], 1)}
          {featuredMemes[1] && renderMemeHighlightCard(featuredMemes[1])}
          {oneZoomSlot}
          {polls[2] && renderPollCard(polls[2])}
          {visualCards[1] && renderVisualCarouselCard(visualCards[1])}
          {posts[2] && renderEssayCard(posts[2], 2)}
        </div>
      )}

      {feedTab === 'polls' && (
        <div className="space-y-4">{polls.map((poll) => renderPollCard(poll))}</div>
      )}

      {feedTab === 'visuals' && (
        <div className="space-y-5">
          {visualCards.map((card) => renderVisualCarouselCard(card))}
          {primateTreeSlot}
          {oneZoomSlot}
        </div>
      )}

      {feedTab === 'essays' && (
        <div className="space-y-4">
          {posts.map((post, i) => renderEssayCard(post, i))}
        </div>
      )}

      {feedTab === 'saved' && (
        <div className="space-y-4">
          {savedVisualCards.length === 0 && savedEssayCards.length === 0 ? (
            <div className="feed-card p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {isBn
                  ? 'এখনও কোনো কার্ড সংরক্ষণ করা হয়নি'
                  : 'No saved posts yet'}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                {isBn
                  ? 'যেকোনো পোস্টের বুকমার্ক আইকনে চাপ দিয়ে এখানে জমা রাখুন।'
                  : 'Tap the Bookmark icon on any visual story card or essay to collect it here.'}
              </p>
            </div>
          ) : (
            <>
              {savedVisualCards.map((card) => renderVisualCarouselCard(card))}
              {savedEssayCards.map((post, i) => renderEssayCard(post, i))}
            </>
          )}
        </div>
      )}
    </section>
  );
}
