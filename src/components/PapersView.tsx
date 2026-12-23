import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BookOpen,
  Brain,
  Compass,
  ExternalLink,
  Heart,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Star,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  apiAddPaperComment,
  apiClaimPaperAuthorship,
  apiFetchPaperComments,
  apiFetchPaperDetail,
  apiFetchPapers,
  apiImportPaperByDoi,
  apiRefreshPapers,
  apiSharePaperToFeed,
  apiSubmitPaperSummary,
  apiTogglePaperReaction,
  apiToggleSavePaper,
} from '../db/apiClient';
import {
  PAPER_SOURCE_OPTIONS,
  PAPER_TOPIC_OPTIONS,
  type PaperDetail,
  type PaperItem,
} from '../types/paper';
import type { SocialComment, SocialReactionKind } from '../types/social';
import { PaperVisualCard } from './PaperVisualCard';

interface PapersViewProps {
  initialPaperId?: string | null;
  onSelectPaperId?: (paperId: string | null) => void;
  onGoHome: () => void;
  onOpenAuth: () => void;
  onOpenRoadmap: (roadmapId: string) => void;
  onOpenProfile: (handle: string) => void;
  onGoFeed: () => void;
}

export function PapersView({
  initialPaperId = null,
  onSelectPaperId,
  onGoHome,
  onOpenAuth,
  onOpenRoadmap,
  onOpenProfile,
  onGoFeed,
}: PapersViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, dbMode } = useAuth();

  const [selectedId, setSelectedId] = useState<string | null>(initialPaperId);
  const [papers, setPapers] = useState<PaperItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Filters
  const [topic, setTopic] = useState('');
  const [source, setSource] = useState('');
  const [preprintMode, setPreprintMode] = useState<'all' | 'true' | 'false'>('all');
  const [followingOnly, setFollowingOnly] = useState(false);
  const [forMe, setForMe] = useState(false);
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');

  // Dynamic sync state
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [refreshingFeed, setRefreshingFeed] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState('');

  // DOI import
  const [doiInput, setDoiInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState('');

  // Detail state
  const [detail, setDetail] = useState<PaperDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'summaries' | 'discussion'>('overview');
  const [comments, setComments] = useState<SocialComment[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [summaryLang, setSummaryLang] = useState<'en' | 'bn'>(lang);
  const [summaryDraft, setSummaryDraft] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    setSelectedId(initialPaperId);
  }, [initialPaperId]);

  const loadList = async (
    reset = true,
    cursorOverride?: string | null,
    silent = false
  ) => {
    if (!silent) {
      if (reset) setLoading(true);
      else setLoadingMore(true);
    }

    try {
      if (dbMode === 'api') {
        const res = await apiFetchPapers({
          topic: topic || undefined,
          source: source || undefined,
          preprint: preprintMode,
          following: followingOnly,
          forMe: forMe && actor.role !== 'visitor',
          q: appliedQuery || undefined,
          cursor: reset ? null : cursorOverride ?? nextCursor,
          limit: 15,
        });
        if (res) {
          if (silent && reset) {
            setPapers((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              const incomingNew = res.items.filter((p) => !existingIds.has(p.id));
              return incomingNew.length > 0 ? [...incomingNew, ...prev] : prev;
            });
          } else {
            setPapers((prev) => (reset ? res.items : [...prev, ...res.items]));
            setNextCursor(res.nextCursor);
            setHasMore(res.hasMore);
          }
          if (res.lastRefreshedAt) {
            setLastRefreshedAt(res.lastRefreshedAt);
          }
          return;
        }
      }
      if (reset && !silent) {
        setPapers([]);
        setNextCursor(null);
        setHasMore(false);
      }
    } finally {
      if (!silent) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    if (selectedId) return;
    void loadList(true, null);
  }, [selectedId, topic, source, preprintMode, followingOnly, forMe, appliedQuery, dbMode, actor.id]);

  // Silent dynamic auto-refresh every 5 minutes while tab is visible
  useEffect(() => {
    if (selectedId || dbMode !== 'api') return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadList(true, null, true);
      }
    }, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [selectedId, topic, source, preprintMode, followingOnly, forMe, appliedQuery, dbMode, actor.id]);

  const handleManualRefresh = async () => {
    if (refreshingFeed || dbMode !== 'api') return;
    setRefreshingFeed(true);
    setRefreshMsg('');
    try {
      const res = await apiRefreshPapers();
      if (!res.ok) {
        setRefreshMsg(res.error ?? (isBn ? 'এখন রিফ্রেশ করা যায়নি।' : 'Could not refresh right now.'));
        return;
      }
      if (res.refreshedAt) setLastRefreshedAt(res.refreshedAt);
      const created = res.created ?? 0;
      setRefreshMsg(
        created > 0
          ? isBn
            ? `+${created}টি নতুন প্রাসঙ্গিক পেপার যুক্ত হয়েছে`
            : `+${created} new related ${created === 1 ? 'paper' : 'papers'} synced`
          : isBn
            ? 'সব পেপার আপ-টু-ডেট আছে'
            : 'Already up to date'
      );
      await loadList(true, null, true);
    } finally {
      setRefreshingFeed(false);
    }
  };

  const formatSyncTime = (iso: string | null) => {
    if (!iso) return isBn ? 'অটো-সিঙ্ক চালু' : 'Auto-sync active';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return isBn ? 'অটো-সিঙ্ক চালু' : 'Auto-sync active';
    return d.toLocaleTimeString(isBn ? 'bn-BD' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const loadPaperDetail = async (id: string) => {
    setDetailLoading(true);
    setActionMsg('');
    try {
      const [det, cmts] = await Promise.all([
        apiFetchPaperDetail(id),
        apiFetchPaperComments(id),
      ]);
      setDetail(det);
      setComments(cmts);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    void loadPaperDetail(selectedId);
  }, [selectedId, dbMode, actor.id]);

  const openPaper = (id: string | null) => {
    setSelectedId(id);
    setDetailTab('overview');
    setActionMsg('');
    onSelectPaperId?.(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportDoi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doiInput.trim()) return;
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    setImporting(true);
    setImportMsg('');
    try {
      const res = await apiImportPaperByDoi(doiInput.trim());
      if (!res.ok || !res.paper) {
        setImportMsg(res.error ?? (isBn ? 'DOI আমদানি করা যায়নি।' : 'Could not import DOI.'));
        return;
      }
      setDoiInput('');
      setPapers((prev) => [res.paper!, ...prev.filter((p) => p.id !== res.paper!.id)]);
      openPaper(res.paper.id);
    } finally {
      setImporting(false);
    }
  };

  const handleToggleSave = async (paperId: string) => {
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const res = await apiToggleSavePaper(paperId);
    if (!res.ok) return;
    setPapers((prev) =>
      prev.map((p) => (p.id === paperId ? { ...p, isSaved: res.saved } : p))
    );
    if (detail && detail.id === paperId) {
      setDetail({ ...detail, isSaved: res.saved });
    }
  };

  const handleReaction = async (paperId: string, kind: SocialReactionKind) => {
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const res = await apiTogglePaperReaction(paperId, kind);
    if (!res.ok) return;
    if (detail && detail.id === paperId) {
      const current = detail.myReactions ?? [];
      const nextMy = res.active
        ? Array.from(new Set([...current, kind]))
        : current.filter((r) => r !== kind);
      setDetail({
        ...detail,
        myReactions: nextMy,
        counts: res.counts ?? detail.counts,
      });
    }
  };

  const handleShare = async () => {
    if (!detail) return;
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const res = await apiSharePaperToFeed(
      detail.id,
      isBn
        ? `এই গবেষণাপত্রটি দেখুন: ${detail.title}`
        : `Check out this paper: ${detail.title}`
    );
    if (res.ok) {
      setActionMsg(
        isBn
          ? 'কমিউনিটি ফিডে শেয়ার করা হয়েছে!'
          : 'Shared to the Community Feed!'
      );
    } else {
      setActionMsg(res.error ?? 'Could not share paper.');
    }
  };

  const handleClaimAuthorship = async () => {
    if (!detail) return;
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const res = await apiClaimPaperAuthorship(detail.id);
    if (res.ok) {
      setActionMsg(
        isBn
          ? 'ORCID মিলিয়ে আপনার লেখকত্ব যাচাই করা হয়েছে!'
          : 'Authorship verified via ORCID! Your comments will now carry the Author Response badge.'
      );
      await loadPaperDetail(detail.id);
    } else {
      setActionMsg(
        res.error ??
          (isBn
            ? 'আপনার প্রোফাইলের ORCID-এর সাথে এই পেপারের কোনো লেখকের মিল পাওয়া যায়নি।'
            : 'No matching ORCID found between your profile and this paper.')
      );
    }
  };

  const handleSubmitSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !summaryDraft.trim()) return;
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const res = await apiSubmitPaperSummary(detail.id, summaryLang, summaryDraft.trim());
    if (res.ok && res.summary) {
      setDetail({
        ...detail,
        summaries: [res.summary, ...detail.summaries],
      });
      setSummaryDraft('');
      setActionMsg(
        res.summary.status === 'approved'
          ? isBn
            ? 'সহজ সারসংক্ষেপ প্রকাশিত হয়েছে।'
            : 'Plain-language summary published.'
          : isBn
            ? 'সারসংক্ষেপ জমা হয়েছে এবং পর্যালোচনার অপেক্ষায় আছে।'
            : 'Summary submitted for reviewer approval.'
      );
    } else {
      setActionMsg(res.error ?? 'Could not submit summary.');
    }
  };

  const handleAddComment = async () => {
    if (!detail || !commentDraft.trim()) return;
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const res = await apiAddPaperComment(detail.id, commentDraft.trim(), replyParentId);
    if (res.ok) {
      const refreshed = await apiFetchPaperComments(detail.id);
      setComments(refreshed);
      setCommentDraft('');
      setReplyParentId(null);
      setDetail({ ...detail, commentsCount: detail.commentsCount + 1 });
    }
  };

  const renderComment = (cmt: SocialComment, depth: number) => {
    const clamped = Math.min(4, depth);
    return (
      <div key={cmt.id} className="space-y-2" style={{ marginLeft: clamped > 0 ? 18 : 0 }}>
        <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => cmt.author.handle && onOpenProfile(cmt.author.handle)}
                className="font-medium text-[var(--ink-primary)] hover:underline"
              >
                {cmt.author.displayName}
              </button>
              {cmt.isAuthorResponse && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-ink)]">
                  <BadgeCheck className="h-3 w-3 text-[var(--accent)]" strokeWidth={2} />
                  <span>{isBn ? 'লেখকের উত্তর' : 'Author Response'}</span>
                </span>
              )}
              <span className="text-[var(--ink-muted)]">{cmt.createdAt.slice(0, 10)}</span>
            </div>
            {clamped < 4 && actor.role !== 'visitor' && (
              <button
                type="button"
                onClick={() => setReplyParentId(cmt.id)}
                className="font-medium text-[var(--accent-ink)] hover:underline"
              >
                {isBn ? 'উত্তর' : 'Reply'}
              </button>
            )}
          </div>
          <p className="whitespace-pre-wrap break-words text-xs sm:text-[13px] text-[var(--ink-secondary)]">
            {cmt.body}
          </p>
        </div>
        {Array.isArray(cmt.replies) &&
          cmt.replies.map((r) => renderComment(r, clamped + 1))}
      </div>
    );
  };

  // Detail View (/papers/:id)
  if (selectedId) {
    return (
      <div className="mx-auto w-full max-w-[920px] px-2.5 py-4 sm:px-6 sm:py-7 space-y-5">
        <button
          type="button"
          onClick={() => openPaper(null)}
          className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>{isBn ? 'সব গবেষণাপত্রে ফিরুন' : 'Back to Papers'}</span>
        </button>

        {detailLoading ? (
          <div className="surface-card rounded-[16px] p-10 text-center text-xs text-[var(--ink-muted)]">
            {isBn ? 'গবেষণাপত্র লোড হচ্ছে...' : 'Loading paper...'}
          </div>
        ) : !detail ? (
          <div className="surface-card rounded-[16px] p-10 text-center text-xs text-[var(--ink-muted)]">
            {isBn ? 'গবেষণাপত্রটি পাওয়া যায়নি।' : 'Paper not found.'}
          </div>
        ) : (
          <>
            <article className="surface-card rounded-[18px] p-5 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="rounded-full px-2.5 py-0.5 font-medium"
                  style={
                    detail.isPreprint
                      ? { backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }
                      : { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
                  }
                >
                  {detail.isPreprint
                    ? isBn
                      ? 'প্রি-প্রিন্ট'
                      : 'Preprint'
                    : isBn
                      ? 'পিয়ার-রিভিউড'
                      : 'Peer-reviewed'}
                </span>
                {detail.isNature && (
                  <span className="rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-2.5 py-0.5 font-medium text-[var(--ink-primary)]">
                    Nature Portfolio
                  </span>
                )}
                {detail.journal && (
                  <span className="font-medium text-[var(--ink-secondary)]">{detail.journal}</span>
                )}
                {detail.publishedAt && (
                  <span className="text-[var(--ink-muted)]">{detail.publishedAt.slice(0, 10)}</span>
                )}
                {detail.citationCount !== null && (
                  <span className="font-code text-[11px] text-[var(--ink-muted)] tabular-nums">
                    {detail.citationCount} {isBn ? 'সাইটেশন' : 'citations'}
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl leading-snug text-[var(--ink-primary)]">
                {detail.title}
              </h1>

              {/* Authors with Google Scholar + ORCID badges */}
              {detail.authors.length > 0 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[var(--ink-secondary)]">
                  {detail.authors.map((a, idx) => {
                    const authorScholarUrl =
                      a.scholarUrl ||
                      `https://scholar.google.com/scholar?q=${encodeURIComponent(`author:"${a.name}"`)}`;
                    return (
                      <span key={`${a.name}-${idx}`} className="inline-flex items-center gap-1">
                        <a
                          href={authorScholarUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={isBn ? `${a.name} — Google Scholar-এ খুঁজুন` : `Search ${a.name} on Google Scholar`}
                          className="hover:text-[var(--accent-ink)] hover:underline"
                        >
                          {a.name}
                        </a>
                        {a.orcid && (
                          <a
                            href={`https://orcid.org/${a.orcid.replace(/^https?:\/\/orcid\.org\//, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            title={`ORCID: ${a.orcid}`}
                            className="inline-flex items-center rounded bg-[var(--accent-soft)] px-1 text-[10px] font-code text-[var(--accent-ink)]"
                          >
                            iD
                          </a>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Topics */}
              {detail.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {detail.topics.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-ink)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              {/* Action Bar */}
              <div className="flex flex-wrap items-center gap-2 border-t border-b border-[var(--hairline)] py-3 text-xs">
                <button
                  type="button"
                  onClick={() => void handleToggleSave(detail.id)}
                  className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-3 font-medium"
                  style={
                    detail.isSaved
                      ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--on-accent)' }
                      : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--hairline)', color: 'var(--ink-primary)' }
                  }
                >
                  <Bookmark className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>{detail.isSaved ? (isBn ? 'সংরক্ষিত' : 'Saved') : isBn ? 'সংরক্ষণ' : 'Save'}</span>
                </button>

                {(
                  [
                    { kind: 'like' as const, icon: Heart, count: detail.counts?.like ?? 0 },
                    { kind: 'star' as const, icon: Star, count: detail.counts?.star ?? 0 },
                    { kind: 'brain' as const, icon: Brain, count: detail.counts?.brain ?? 0 },
                  ] as const
                ).map((r) => {
                  const Icon = r.icon;
                  const active = (detail.myReactions ?? []).includes(r.kind);
                  return (
                    <button
                      key={r.kind}
                      type="button"
                      onClick={() => void handleReaction(detail.id, r.kind)}
                      className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border px-2.5 font-medium"
                      style={
                        active
                          ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent-ink)' }
                          : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--hairline)', color: 'var(--ink-secondary)' }
                      }
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="font-code text-[11px] tabular-nums">{r.count}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
                >
                  <Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{isBn ? 'ফিডে শেয়ার' : 'Share to Feed'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleClaimAuthorship()}
                  className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]"
                >
                  <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{isBn ? 'লেখকত্ব দাবি (ORCID)' : 'Claim Authorship'}</span>
                </button>

                <a
                  href={
                    detail.scholarUrl ||
                    `https://scholar.google.com/scholar?q=${encodeURIComponent(detail.doi || detail.title)}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                  <span>{isBn ? 'Google Scholar' : 'Google Scholar'}</span>
                  <ExternalLink className="h-3 w-3 opacity-70" strokeWidth={1.75} />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    const year = detail.publishedAt ? detail.publishedAt.slice(0, 4) : '';
                    const firstAuthor = (detail.authors[0]?.name || 'paper').split(/\s+/).slice(-1)[0].replace(/[^A-Za-z0-9]/g, '').toLowerCase();
                    const key = `${firstAuthor}${year || 'ref'}`;
                    const authorStr = detail.authors.map((a) => a.name).join(' and ');
                    const bib = `@article{${key},\n  title={${detail.title}},\n  author={${authorStr}},\n  journal={${detail.journal || 'Preprint'}},\n  year={${year}},\n  doi={${detail.doi || ''}},\n  url={${detail.url}}\n}`;
                    void navigator.clipboard?.writeText(bib);
                    setActionMsg(
                      isBn
                        ? 'BibTeX সাইটেশন কপি করা হয়েছে!'
                        : 'Copied BibTeX citation to clipboard!'
                    );
                  }}
                  className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
                >
                  <span>{isBn ? 'BibTeX কপি' : 'Copy BibTeX'}</span>
                </button>

                <a
                  href={detail.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-transition ml-auto inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 font-medium"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  <span>{detail.doi ? `DOI` : isBn ? 'মূল পেপার পড়ুন' : 'Open Publisher Page'}</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
                </a>
              </div>

              {actionMsg && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--accent-ink)]">
                  <span>{actionMsg}</span>
                  <button type="button" onClick={onGoFeed} className="font-medium underline">
                    {isBn ? 'ফিডে দেখুন' : 'Open Feed'}
                  </button>
                </div>
              )}

              {/* Detail Sub-tabs */}
              <div className="flex gap-1.5 text-xs">
                {(
                  [
                    { id: 'overview' as const, en: 'Abstract & Prerequisites', bn: 'সারসংক্ষেপ ও পূর্বজ্ঞান' },
                    { id: 'summaries' as const, en: `Plain Summaries (${detail.summaries.length})`, bn: `সহজ ব্যাখ্যা (${detail.summaries.length})` },
                    { id: 'discussion' as const, en: `Discussion (${detail.commentsCount})`, bn: `আলোচনা (${detail.commentsCount})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDetailTab(t.id)}
                    className="btn-transition rounded-[8px] px-3 py-1.5 font-medium"
                    style={
                      detailTab === t.id
                        ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                        : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
                    }
                  >
                    {isBn ? t.bn : t.en}
                  </button>
                ))}
              </div>

              {detailTab === 'overview' && (
                <div className="space-y-4">
                  <PaperVisualCard paper={detail} variant="detail" lang={lang} />

                  <div className="space-y-1.5">
                    <h2 className="font-display text-lg text-[var(--ink-primary)]">
                      {isBn ? 'মূল অ্যাবস্ট্রাক্ট' : 'Abstract'}
                    </h2>
                    {detail.abstract ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {detail.abstract}
                      </p>
                    ) : (
                      <p className="text-xs text-[var(--ink-muted)]">
                        {isBn
                          ? 'প্রকাশকের লাইসেন্স সীমার কারণে এই পেপারের অ্যাবস্ট্রাক্ট এখানে দেখানো যাচ্ছে না। উপরের লিংক থেকে মূল প্রকাশকের পাতায় পড়ুন।'
                          : 'Abstract is not redistributed due to publisher licensing. Open the publisher page link above to read the original paper.'}
                      </p>
                    )}
                    {detail.abstractLicense && (
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {isBn ? 'লাইসেন্স: ' : 'License: '}
                        <span className="font-code">{detail.abstractLicense}</span>
                      </div>
                    )}
                  </div>

                  {/* Prerequisites linking to Phase 2 Roadmap nodes */}
                  {detail.prerequisiteNodes.length > 0 && (
                    <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)]">
                        <Compass className="h-4 w-4" strokeWidth={1.8} />
                        <span>
                          {isBn
                            ? 'এই পেপারটি বুঝতে প্রয়োজনীয় পূর্বপাঠ'
                            : 'Prerequisites to understand this paper'}
                        </span>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {detail.prerequisiteNodes.map((node) => (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => onOpenRoadmap(node.roadmapId)}
                            className="btn-transition flex items-center justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
                          >
                            <span className="truncate">{isBn ? node.titleBn : node.titleEn}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'summaries' && (
                <div className="space-y-4">
                  <form onSubmit={handleSubmitSummary} className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--ink-primary)]">
                        {isBn ? 'সহজ ভাষায় সারসংক্ষেপ লিখুন' : 'Contribute a Plain-Language Summary'}
                      </span>
                      <select
                        value={summaryLang}
                        onChange={(e) => setSummaryLang(e.target.value === 'bn' ? 'bn' : 'en')}
                        className="h-7 rounded-[6px] bg-[var(--bg-card)] px-2 text-xs hairline-all"
                      >
                        <option value="en">English</option>
                        <option value="bn">বাংলা</option>
                      </select>
                    </div>
                    <textarea
                      rows={3}
                      value={summaryDraft}
                      onChange={(e) => setSummaryDraft(e.target.value)}
                      placeholder={
                        isBn
                          ? 'এই গবেষণার মূল আবিষ্কারটি সাধারণ শিক্ষার্থীদের জন্য সহজ ভাষায় লিখুন...'
                          : 'Explain the key finding of this paper clearly for learners...'
                      }
                      className="w-full rounded-[8px] bg-[var(--bg-card)] px-3 py-2 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="btn-transition h-8 rounded-[8px] px-4 text-xs font-medium"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                      >
                        {isBn ? 'সারসংক্ষেপ জমা দিন' : 'Submit Summary'}
                      </button>
                    </div>
                  </form>

                  {detail.summaries.length === 0 ? (
                    <p className="text-xs text-[var(--ink-muted)]">
                      {isBn
                        ? 'এখনও কোনো সহজ ব্যাখ্যা যুক্ত হয়নি।'
                        : 'No plain-language summaries yet.'}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {detail.summaries.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                            <span className="font-medium text-[var(--ink-primary)]">
                              {s.authorName} {s.authorHandle ? `(@${s.authorHandle})` : ''}
                            </span>
                            <span className="rounded-full bg-[var(--bg-card)] px-2 py-0.5 font-code border border-[var(--hairline)]">
                              {s.lang} · {s.status}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap text-sm text-[var(--ink-secondary)]">
                            {s.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'discussion' && (
                <div className="space-y-3">
                  {replyParentId && (
                    <div className="flex items-center justify-between rounded-[8px] bg-[var(--accent-soft)] px-3 py-1.5 text-xs text-[var(--accent-ink)]">
                      <span>{isBn ? 'একটি মন্তব্যের উত্তর দিচ্ছেন' : 'Replying to comment'}</span>
                      <button
                        type="button"
                        onClick={() => setReplyParentId(null)}
                        className="font-medium underline"
                      >
                        {isBn ? 'বাতিল' : 'Cancel'}
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleAddComment();
                        }
                      }}
                      placeholder={isBn ? 'আলোচনায় যোগ দিন...' : 'Add a question or note about this paper...'}
                      className="h-9 flex-1 rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddComment()}
                      className="btn-transition h-9 rounded-[8px] px-4 text-xs font-medium"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                    >
                      {isBn ? 'মন্তব্য' : 'Post'}
                    </button>
                  </div>
                  {comments.length === 0 ? (
                    <p className="text-xs text-[var(--ink-muted)]">
                      {isBn ? 'এখনও কোনো আলোচনা হয়নি।' : 'No comments yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2">{comments.map((c) => renderComment(c, c.depth))}</div>
                  )}
                </div>
              )}
            </article>
          </>
        )}
      </div>
    );
  }

  // Feed View (/papers)
  return (
    <div className="mx-auto w-full max-w-[1040px] px-2.5 py-4 sm:px-6 sm:py-7 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 hairline-b">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? 'হোম পেজে ফিরুন' : 'Back to Home'}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn ? 'গবেষণাপত্র নেটওয়ার্ক' : 'Research Papers'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'বিবর্তন ও বায়োইনফরমেটিক্সের নতুন প্রি-প্রিন্ট ও পিয়ার-রিভিউড পেপার খুঁজুন, সহজ ব্যাখ্যা পড়ুন এবং সংরক্ষণ করুন।'
              : 'Explore open-access evolution and bioinformatics papers with roadmap prerequisites, plain summaries, and threaded discussions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={`https://www.nature.com/search?q=${encodeURIComponent(
              query.trim() || appliedQuery || topic.replace(/-/g, ' ') || 'evolutionary biology bioinformatics'
            )}&order=date_desc`}
            target="_blank"
            rel="noreferrer"
            className="btn-transition inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
          >
            <Compass className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.8} />
            <span>{isBn ? 'Nature-এ খুঁজুন' : 'Search on Nature'}</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-70" strokeWidth={1.7} />
          </a>

          <a
            href={`https://scholar.google.com/scholar?q=${encodeURIComponent(
              query.trim() || appliedQuery || topic.replace(/-/g, ' ') || 'evolutionary biology bioinformatics'
            )}`}
            target="_blank"
            rel="noreferrer"
            className="btn-transition inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.8} />
            <span>{isBn ? 'Google Scholar-এ খুঁজুন' : 'Search on Google Scholar'}</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-70" strokeWidth={1.7} />
          </a>
        </div>
      </div>

      {/* Live Sync Status Strip */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[var(--ink-secondary)]">
          <span className="font-medium text-[var(--ink-primary)]">
            {isBn
              ? 'বিবর্তন ও বায়োইনফরমেটিক্স সম্পর্কিত পেপার · অটো-রিফ্রেশ'
              : 'Evolution & Bioinformatics only · Auto-refresh'}
          </span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span className="font-code text-[11px] text-[var(--ink-muted)] tabular-nums">
            {isBn
              ? `শেষ সিঙ্ক: ${formatSyncTime(lastRefreshedAt)}`
              : `Last synced: ${formatSyncTime(lastRefreshedAt)}`}
          </span>
          {refreshMsg && (
            <span className="font-medium text-[var(--accent-ink)]">
              {refreshMsg}
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={refreshingFeed}
          onClick={() => void handleManualRefresh()}
          className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-[var(--accent)] ${refreshingFeed ? 'animate-spin' : ''}`}
            strokeWidth={1.8}
          />
          <span>
            {refreshingFeed
              ? isBn
                ? 'সিঙ্ক হচ্ছে...'
                : 'Syncing...'
              : isBn
                ? 'এখনই রিফ্রেশ করুন'
                : 'Refresh now'}
          </span>
        </button>
      </div>

      {/* Import by DOI Bar */}
      <form
        onSubmit={handleImportDoi}
        className="surface-card flex flex-wrap items-center gap-2.5 rounded-[14px] p-3.5"
      >
        <Plus className="h-4 w-4 text-[var(--accent)] shrink-0" strokeWidth={1.8} />
        <input
          type="text"
          value={doiInput}
          onChange={(e) => setDoiInput(e.target.value)}
          placeholder={
            isBn
              ? 'DOI দিয়ে পেপার আমদানি করুন (যেমন: 10.1038/nature07058)...'
              : 'Import any paper by DOI (e.g., 10.1038/nature07058)...'
          }
          className="h-9 min-w-[200px] flex-1 rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
        />
        <button
          type="submit"
          disabled={importing}
          className="btn-transition h-9 rounded-[8px] px-4 text-xs font-medium disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          {importing ? (isBn ? 'আমদানি হচ্ছে...' : 'Importing...') : isBn ? 'DOI আমদানি' : 'Import by DOI'}
        </button>
        <p className="w-full text-[11px] text-[var(--ink-muted)]">
          {isBn
            ? 'Google Scholar-এ কোনো পেপার পেলে তার DOI কপি করে এখানে পেস্ট করুন (OpenAlex ও Crossref থেকে স্বয়ংক্রিয়ভাবে মেটাডেটা আনা হবে)।'
            : 'Tip: Found a paper on Google Scholar? Copy its DOI and paste it here to import verified metadata via Crossref and OpenAlex.'}
        </p>
        {importMsg && (
          <p className="w-full text-xs text-[var(--semantic-neg)]">{importMsg}</p>
        )}
      </form>

      {/* Filters */}
      <div className="surface-card rounded-[14px] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setAppliedQuery(query.trim());
              }}
              placeholder={isBn ? 'শিরোনাম বা বিষয় খুঁজুন...' : 'Search titles, journals, abstracts...'}
              className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] pl-9 pr-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
            />
          </div>
          <button
            type="button"
            onClick={() => setAppliedQuery(query.trim())}
            className="btn-transition h-9 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-3.5 text-xs font-medium text-[var(--ink-primary)]"
          >
            {isBn ? 'খুঁজুন' : 'Search'}
          </button>

          <select
            aria-label={isBn ? 'সূত্র নির্বাচন' : 'Filter by source'}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="h-9 rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
          >
            {PAPER_SOURCE_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {isBn ? opt.bn : opt.en}
              </option>
            ))}
          </select>

          <select
            value={preprintMode}
            onChange={(e) => setPreprintMode(e.target.value as 'all' | 'true' | 'false')}
            className="h-9 rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
          >
            <option value="all">{isBn ? 'সব ধরন' : 'All types'}</option>
            <option value="false">{isBn ? 'পিয়ার-রিভিউড' : 'Peer-reviewed'}</option>
            <option value="true">{isBn ? 'প্রি-প্রিন্ট' : 'Preprints'}</option>
          </select>

          {actor.role !== 'visitor' && (
            <>
              <button
                type="button"
                onClick={() => setForMe((v) => !v)}
                className="btn-transition h-9 rounded-[8px] border px-3 text-xs font-medium"
                style={
                  forMe
                    ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent-ink)' }
                    : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--hairline)', color: 'var(--ink-secondary)' }
                }
              >
                {isBn ? 'আমার আগ্রহ অনুযায়ী' : 'For my interests'}
              </button>
              <button
                type="button"
                onClick={() => setFollowingOnly((v) => !v)}
                className="btn-transition h-9 rounded-[8px] border px-3 text-xs font-medium"
                style={
                  followingOnly
                    ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent-ink)' }
                    : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--hairline)', color: 'var(--ink-secondary)' }
                }
              >
                {isBn ? 'অনুসরণকৃত লেখক' : 'From people I follow'}
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTopic('')}
            className="btn-transition rounded-full border px-3 py-1 text-[11px] font-medium"
            style={
              !topic
                ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--on-accent)' }
                : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--hairline)', color: 'var(--ink-secondary)' }
            }
          >
            {isBn ? 'সব বিষয়' : 'All topics'}
          </button>
          {PAPER_TOPIC_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTopic(opt.value)}
              className="btn-transition rounded-full border px-3 py-1 text-[11px] font-medium"
              style={
                topic === opt.value
                  ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--hairline)', color: 'var(--ink-secondary)' }
              }
            >
              {isBn ? opt.bn : opt.en}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="surface-card rounded-[16px] p-10 text-center text-xs text-[var(--ink-muted)]">
          {isBn ? 'গবেষণাপত্র লোড হচ্ছে...' : 'Loading research papers...'}
        </div>
      ) : papers.length === 0 ? (
        <div className="surface-card rounded-[16px] p-10 text-center space-y-2">
          <BookOpen className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'কোনো গবেষণাপত্র পাওয়া যায়নি' : 'No matching papers found'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'ফিল্টার বদলে দেখুন অথবা উপরের DOI বক্স দিয়ে নতুন পেপার আমদানি করুন।'
              : 'Try clearing your filters or importing a paper by DOI above.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {papers.map((paper) => (
            <article
              key={paper.id}
              className="surface-card flex flex-col gap-3.5 rounded-[16px] p-4 sm:flex-row sm:items-start sm:p-5"
            >
              <button
                type="button"
                onClick={() => openPaper(paper.id)}
                className="block w-full shrink-0 text-left sm:w-auto"
                aria-label={paper.title}
              >
                <PaperVisualCard paper={paper} variant="compact" lang={lang} />
              </button>

              <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full px-2 py-0.5 font-medium"
                    style={
                      paper.isPreprint
                        ? { backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }
                        : { backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }
                    }
                  >
                    {paper.isPreprint ? (isBn ? 'প্রি-প্রিন্ট' : 'Preprint') : isBn ? 'পিয়ার-রিভিউড' : 'Peer-reviewed'}
                  </span>
                  {paper.isNature && (
                    <span className="rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-2 py-0.5 font-medium text-[var(--ink-primary)]">
                      Nature
                    </span>
                  )}
                  {paper.journal && <span className="text-[var(--ink-secondary)]">{paper.journal}</span>}
                  {paper.publishedAt && (
                    <span className="text-[var(--ink-muted)]">{paper.publishedAt.slice(0, 10)}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleSave(paper.id)}
                  className="btn-transition inline-flex items-center gap-1 rounded-[8px] px-2 py-1 font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)]"
                >
                  <Bookmark className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>{paper.isSaved ? (isBn ? 'সংরক্ষিত' : 'Saved') : isBn ? 'সংরক্ষণ' : 'Save'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => openPaper(paper.id)}
                className="block text-left font-display text-lg sm:text-xl text-[var(--ink-primary)] hover:text-[var(--accent-ink)]"
              >
                {paper.title}
              </button>

              {paper.authors.length > 0 && (
                <p className="text-xs text-[var(--ink-muted)] line-clamp-1">
                  {paper.authors.map((a) => a.name).join(', ')}
                </p>
              )}

              {paper.abstract && (
                <p className="line-clamp-2 text-xs sm:text-sm text-[var(--ink-secondary)]">
                  {paper.abstract}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {paper.topics.slice(0, 4).map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-[var(--bg-raised)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-ink)] border border-[var(--hairline)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" /> {paper.counts?.comments ?? 0}
                  </span>
                  <a
                    href={
                      paper.scholarUrl ||
                      `https://scholar.google.com/scholar?q=${encodeURIComponent(paper.doi || paper.title)}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)] hover:underline"
                  >
                    <span>Scholar</span>
                    <ExternalLink className="h-3 w-3 opacity-70" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openPaper(paper.id)}
                    className="inline-flex items-center gap-1 font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>{isBn ? 'বিস্তারিত দেখুন' : 'Open paper'}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
              </div>
            </article>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadList(false, nextCursor)}
                className="btn-transition h-10 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-6 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
              >
                {loadingMore ? (isBn ? 'লোড হচ্ছে...' : 'Loading...') : isBn ? 'আরও পেপার দেখুন' : 'Load more papers'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
