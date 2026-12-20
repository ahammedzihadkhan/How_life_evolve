import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  apiCreateBlogDraft,
  apiFetchMyBlogs,
  apiSubmitBlogForReview,
  apiUpdateBlogDraft,
} from '../db/apiClient';
import {
  BLOG_STATUS_META,
  type BlogItemV2,
  type BlogStatusV2,
} from '../types/blog';
import { sanitizeEditorialHtml } from '../utils/sanitizeHtml';

interface AuthorBlogDashboardProps {
  onGoHome: () => void;
  onOpenAuth: () => void;
  onOpenBlogPost: (slug: string) => void;
}

const CATEGORIES = [
  { value: 'evolution', en: 'Evolution', bn: 'বিবর্তন' },
  { value: 'bioinformatics', en: 'Bioinformatics', bn: 'বায়োইনফরমেটিক্স' },
];

const SERIES_OPTIONS = [
  { value: '', en: 'No Series', bn: 'কোনো সিরিজ নয়' },
  { value: 'myth-vs-science', en: 'Myth vs Science', bn: 'মিথ বনাম বিজ্ঞান' },
  { value: 'evolution-in-real-life', en: 'Evolution in Real Life', bn: 'বাস্তব জীবনে বিবর্তন' },
  { value: 'cs-meets-biology', en: 'CS Meets Biology', bn: 'সিএস ও জীববিজ্ঞান' },
  { value: 'paper-breakdowns', en: 'Paper Breakdowns', bn: 'গবেষণাপত্র বিশ্লেষণ' },
];

function plainTextToSafeHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/<(p|h2|h3|h4|ul|ol|blockquote|pre)\b/i.test(trimmed)) {
    return trimmed;
  }
  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
    .join('\n');
}

export function AuthorBlogDashboard({
  onGoHome,
  onOpenAuth,
  onOpenBlogPost,
}: AuthorBlogDashboardProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, dbMode } = useAuth();

  const [myBlogs, setMyBlogs] = useState<BlogItemV2[]>([]);
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingStatus, setEditingStatus] = useState<BlogStatusV2 | null>(null);
  const [editingReviewNote, setEditingReviewNote] = useState<string | null>(null);

  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [excerptEn, setExcerptEn] = useState('');
  const [excerptBn, setExcerptBn] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyBn, setBodyBn] = useState('');
  const [category, setCategory] = useState('evolution');
  const [series, setSeries] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [refs, setRefs] = useState<Array<{ text: string; url: string }>>([]);
  const [newRefText, setNewRefText] = useState('');
  const [newRefUrl, setNewRefUrl] = useState('');

  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadMine = async () => {
    if (actor.role === 'visitor' || dbMode !== 'api') {
      setMyBlogs([]);
      return;
    }
    setLoading(true);
    try {
      const list = await apiFetchMyBlogs();
      setMyBlogs(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMine();
  }, [actor.id, actor.role, dbMode]);

  const resetEditor = () => {
    setEditingId(null);
    setEditingStatus(null);
    setEditingReviewNote(null);
    setTitleEn('');
    setTitleBn('');
    setExcerptEn('');
    setExcerptBn('');
    setBodyEn('');
    setBodyBn('');
    setCategory('evolution');
    setSeries('');
    setTagsRaw('');
    setRefs([]);
    setNewRefText('');
    setNewRefUrl('');
    setShowPreview(false);
    setErrorMsg('');
    setFeedback('');
  };

  const loadIntoEditor = (blog: BlogItemV2) => {
    setEditingId(blog.id);
    setEditingStatus(blog.status);
    setEditingReviewNote(blog.reviewNote ?? null);
    setTitleEn(blog.titleEn ?? '');
    setTitleBn(blog.titleBn ?? '');
    setExcerptEn(blog.excerptEn ?? '');
    setExcerptBn(blog.excerptBn ?? '');
    setBodyEn(blog.htmlEn ?? '');
    setBodyBn(blog.htmlBn ?? '');
    setCategory(blog.category || 'evolution');
    setSeries(blog.series ?? '');
    setTagsRaw(blog.tagsEn.join(', '));
    setRefs(blog.referencesList.map((r) => ({ text: r.text, url: r.url ?? '' })));
    setErrorMsg('');
    setFeedback('');
    setShowPreview(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddReference = () => {
    if (!newRefText.trim()) return;
    setRefs((prev) => [...prev, { text: newRefText.trim(), url: newRefUrl.trim() }]);
    setNewRefText('');
    setNewRefUrl('');
  };

  const buildPayload = () => {
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    return {
      titleEn: titleEn.trim(),
      titleBn: titleBn.trim(),
      excerptEn: excerptEn.trim(),
      excerptBn: excerptBn.trim(),
      htmlEn: plainTextToSafeHtml(bodyEn),
      htmlBn: plainTextToSafeHtml(bodyBn),
      category,
      series: series || null,
      tagsEn: tags,
      tagsBn: tags,
      referencesList: refs.map((r) => ({
        text: r.text,
        ...(r.url ? { url: r.url } : {}),
      })),
    };
  };

  const handleSaveDraft = async (): Promise<BlogItemV2 | null> => {
    setErrorMsg('');
    setFeedback('');
    if (!titleEn.trim() && !titleBn.trim()) {
      setErrorMsg(
        isBn
          ? 'অন্তত ইংরেজি অথবা বাংলা শিরোনাম লিখুন।'
          : 'Please provide a title in English or Bangla.'
      );
      return null;
    }
    if (!bodyEn.trim() && !bodyBn.trim()) {
      setErrorMsg(
        isBn
          ? 'অন্তত একটি ভাষায় প্রবন্ধের মূল লেখা দিন।'
          : 'Please write article content in at least one language.'
      );
      return null;
    }
    if (dbMode !== 'api') {
      setErrorMsg(
        isBn
          ? 'ড্রাফট সংরক্ষণের জন্য ব্যাকএন্ড API সংযুক্ত থাকা প্রয়োজন।'
          : 'Backend API connection is required to save and submit blog drafts.'
      );
      return null;
    }

    setSaving(true);
    try {
      const payload = buildPayload();
      const res = editingId
        ? await apiUpdateBlogDraft(editingId, payload)
        : await apiCreateBlogDraft(payload);

      if (!res.ok || !res.blog) {
        setErrorMsg(res.error ?? (isBn ? 'খসড়া সংরক্ষণ করা যায়নি।' : 'Could not save draft.'));
        return null;
      }

      setEditingId(res.blog.id);
      setEditingStatus(res.blog.status);
      setFeedback(
        editingStatus === 'approved'
          ? isBn
            ? 'প্রকাশিত প্রবন্ধ পরিবর্তনের ফলে এটি পুনরায় পর্যালোচনার জন্য pending অবস্থায় গেছে।'
            : 'Edits saved. Because this post was published, it has returned to Pending Review.'
          : isBn
            ? 'খসড়া সংরক্ষিত হয়েছে!'
            : 'Draft saved.'
      );
      await loadMine();
      return res.blog;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForReview = async (targetId?: string) => {
    setErrorMsg('');
    setFeedback('');
    let blogId = targetId ?? editingId;
    if (!blogId) {
      const saved = await handleSaveDraft();
      if (!saved) return;
      blogId = saved.id;
    }

    setSubmittingId(blogId);
    try {
      const res = await apiSubmitBlogForReview(blogId);
      if (!res.ok || !res.blog) {
        setErrorMsg(
          res.error ?? (isBn ? 'পর্যালোচনার জন্য পাঠানো যায়নি।' : 'Could not submit for review.')
        );
        return;
      }
      setEditingStatus(res.blog.status);
      setFeedback(
        isBn
          ? 'আপনার প্রবন্ধটি পর্যালোচনার জন্য জমা দেওয়া হয়েছে!'
          : 'Submitted for editorial review! You will be notified when reviewed.'
      );
      await loadMine();
    } finally {
      setSubmittingId(null);
    }
  };

  if (actor.role === 'visitor') {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-12">
        <div className="surface-card rounded-[16px] p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            <FileText className="h-6 w-6" strokeWidth={1.7} />
          </div>
          <h1 className="font-display text-2xl text-[var(--ink-primary)]">
            {isBn ? 'ব্লগ লিখতে সাইন ইন করুন' : 'Sign in to write a blog'}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'যেকোনো নিবন্ধিত সদস্য বিজ্ঞান প্রবন্ধ লিখে পর্যালোচনার জন্য জমা দিতে পারেন।'
              : 'Every signed-in member can draft bilingual science essays and submit them for editorial review.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-transition h-10 rounded-[10px] px-5 text-sm font-medium"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              {isBn ? 'সাইন ইন করুন' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="btn-transition h-10 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-4 text-sm font-medium text-[var(--ink-primary)]"
            >
              {isBn ? 'হোম পেজে ফিরুন' : 'Back to Home'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1040px] px-2.5 py-4 sm:px-6 sm:py-7 space-y-6">
      {/* Header */}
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
            {isBn ? 'ব্লগ লেখক ড্যাশবোর্ড' : 'Write a Blog'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'ইংরেজি, বাংলা, অথবা উভয় ভাষায় খসড়া তৈরি করুন এবং পর্যালোচনার জন্য জমা দিন।'
              : 'Draft an essay in English, Bangla, or both, add references, and submit for editorial review.'}
          </p>
        </div>

        <button
          type="button"
          onClick={resetEditor}
          className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>{isBn ? 'নতুন খসড়া' : 'New Draft'}</span>
        </button>
      </div>

      {/* Reviewer note banner if editing a revision_requested draft */}
      {editingReviewNote && (
        <div
          className="rounded-[12px] border px-4 py-3 text-xs space-y-1"
          style={{
            backgroundColor: 'var(--accent-amber-soft)',
            borderColor: 'rgba(217, 119, 6, 0.35)',
            color: 'var(--accent-amber)',
          }}
        >
          <div className="flex items-center gap-1.5 font-medium">
            <ShieldAlert className="h-4 w-4" strokeWidth={1.9} />
            <span>{isBn ? 'সম্পাদকের মন্তব্য:' : 'Reviewer Note:'}</span>
          </div>
          <p className="text-[var(--ink-primary)]">{editingReviewNote}</p>
        </div>
      )}

      {/* Composer Card */}
      <section className="surface-card rounded-[16px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg text-[var(--ink-primary)]">
              {editingId
                ? isBn
                  ? 'প্রবন্ধ সম্পাদনা'
                  : 'Edit Article'
                : isBn
                  ? 'নতুন খসড়া তৈরি'
                  : 'New Draft'}
            </h2>
            {editingStatus && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: BLOG_STATUS_META[editingStatus].bgVar,
                  color: BLOG_STATUS_META[editingStatus].colorVar,
                }}
              >
                {isBn
                  ? BLOG_STATUS_META[editingStatus].bn
                  : BLOG_STATUS_META[editingStatus].en}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)]"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>
              {showPreview
                ? isBn
                  ? 'সম্পাদক দেখুন'
                  : 'Back to Editor'
                : isBn
                  ? 'প্রিভিউ দেখুন'
                  : 'Safe Preview'}
            </span>
          </button>
        </div>

        {showPreview ? (
          <div className="space-y-4 py-2">
            <h3 className="font-display text-2xl text-[var(--ink-primary)]">
              {isBn ? titleBn || titleEn : titleEn || titleBn}
            </h3>
            {(isBn ? excerptBn || excerptEn : excerptEn || excerptBn) && (
              <p className="text-sm text-[var(--ink-secondary)]">
                {isBn ? excerptBn || excerptEn : excerptEn || excerptBn}
              </p>
            )}
            <div
              className="gdocs-prose text-[15px] text-[var(--ink-secondary)] border-t border-[var(--hairline)] pt-4"
              dangerouslySetInnerHTML={{
                __html: sanitizeEditorialHtml(
                  plainTextToSafeHtml(isBn ? bodyBn || bodyEn : bodyEn || bodyBn)
                ),
              }}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'শিরোনাম (English)' : 'Title (English)'}
                </label>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="How genetic drift reshapes island populations"
                  className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'শিরোনাম (বাংলা)' : 'Title (Bangla)'}
                </label>
                <input
                  type="text"
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                  placeholder="দ্বীপের জনসংখ্যায় জেনেটিক ড্রিফট কীভাবে কাজ করে"
                  className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-sm text-[var(--ink-primary)] hairline-all"
                />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'সংক্ষিপ্ত সারমর্ম (English)' : 'Excerpt (English)'}
                </label>
                <input
                  type="text"
                  value={excerptEn}
                  onChange={(e) => setExcerptEn(e.target.value)}
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'সংক্ষিপ্ত সারমর্ম (বাংলা)' : 'Excerpt (Bangla)'}
                </label>
                <input
                  type="text"
                  value={excerptBn}
                  onChange={(e) => setExcerptBn(e.target.value)}
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
                />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'বিভাগ' : 'Category'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {isBn ? c.bn : c.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'সিরিজ (ঐচ্ছিক)' : 'Series (optional)'}
                </label>
                <select
                  value={series}
                  onChange={(e) => setSeries(e.target.value)}
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
                >
                  {SERIES_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {isBn ? s.bn : s.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'ট্যাগ (কমা দিয়ে)' : 'Tags (comma-separated)'}
                </label>
                <input
                  type="text"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="drift, evolution, genetics"
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
                />
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'মূল লেখা (English HTML বা সাধারণ লেখা)' : 'Content (English)'}
                </label>
                <textarea
                  rows={8}
                  value={bodyEn}
                  onChange={(e) => setBodyEn(e.target.value)}
                  placeholder="Write paragraphs or simple editorial HTML (<p>, <h2>, <strong>, <a>)..."
                  className="w-full rounded-[10px] bg-[var(--bg-raised)] px-3 py-2.5 text-sm text-[var(--ink-primary)] hairline-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'মূল লেখা (বাংলা HTML বা সাধারণ লেখা)' : 'Content (Bangla)'}
                </label>
                <textarea
                  rows={8}
                  value={bodyBn}
                  onChange={(e) => setBodyBn(e.target.value)}
                  placeholder="সহজ বাংলায় অনুচ্ছেদ আকারে বা সাধারণ HTML দিয়ে লিখুন..."
                  className="w-full rounded-[10px] bg-[var(--bg-raised)] px-3 py-2.5 text-sm text-[var(--ink-primary)] hairline-all"
                />
              </div>
            </div>

            {/* References Builder */}
            <div className="space-y-2 border-t border-[var(--hairline)] pt-3">
              <div className="text-xs font-medium text-[var(--ink-secondary)]">
                {isBn ? 'তথ্যসূত্র (References)' : 'References'}
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_220px_auto]">
                <input
                  type="text"
                  value={newRefText}
                  onChange={(e) => setNewRefText(e.target.value)}
                  placeholder={isBn ? 'লেখক, সাল ও শিরোনাম...' : 'Citation text (e.g., Author, Year, Title)'}
                  className="h-9 rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                />
                <input
                  type="url"
                  value={newRefUrl}
                  onChange={(e) => setNewRefUrl(e.target.value)}
                  placeholder="https://doi.org/..."
                  className="h-9 rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                />
                <button
                  type="button"
                  onClick={handleAddReference}
                  className="btn-transition h-9 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
                >
                  {isBn ? '+ যুক্ত করুন' : '+ Add'}
                </button>
              </div>
              {refs.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {refs.map((r, i) => (
                    <li
                      key={`${r.text}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-[8px] bg-[var(--bg-raised)] px-3 py-1.5 text-xs"
                    >
                      <span className="truncate text-[var(--ink-secondary)]">
                        [{i + 1}] {r.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRefs((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Remove reference"
                        className="text-[var(--ink-muted)] hover:text-[var(--semantic-neg)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {errorMsg && <p className="text-xs text-[var(--semantic-neg)]">{errorMsg}</p>}
        {feedback && (
          <p className="flex items-center gap-1.5 text-xs text-[var(--semantic-pos)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{feedback}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--hairline)] pt-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveDraft()}
            className="btn-transition h-9 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-4 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] disabled:opacity-60"
          >
            {saving
              ? isBn
                ? 'সংরক্ষণ হচ্ছে...'
                : 'Saving...'
              : isBn
                ? 'খসড়া সংরক্ষণ করুন'
                : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={saving || submittingId !== null || editingStatus === 'pending'}
            onClick={() => void handleSubmitForReview()}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] px-4 text-xs font-medium disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>
              {submittingId
                ? isBn
                  ? 'পাঠানো হচ্ছে...'
                  : 'Submitting...'
                : isBn
                  ? 'পর্যালোচনার জন্য জমা দিন'
                  : 'Submit for Review'}
            </span>
          </button>
        </div>
      </section>

      {/* Author's Blogs List */}
      <section className="surface-card rounded-[16px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3">
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'আমার প্রবন্ধসমূহ' : 'My Submissions & Drafts'}
          </h2>
          <button
            type="button"
            onClick={() => void loadMine()}
            aria-label={isBn ? 'রিফ্রেশ' : 'Refresh submissions'}
            className="btn-transition flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--ink-secondary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-[var(--ink-muted)]">
            {isBn ? 'তালিকা লোড হচ্ছে...' : 'Loading your articles...'}
          </div>
        ) : myBlogs.length === 0 ? (
          <div className="py-6 text-center text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'এখনও কোনো খসড়া বা জমা দেওয়া প্রবন্ধ নেই।'
              : 'You have not saved any blog drafts yet.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {myBlogs.map((blog) => {
              const meta = BLOG_STATUS_META[blog.status] ?? BLOG_STATUS_META.draft;
              const title = isBn
                ? blog.titleBn || blog.titleEn
                : blog.titleEn || blog.titleBn;
              const canEdit =
                blog.status === 'draft' ||
                blog.status === 'revision_requested' ||
                blog.status === 'approved';
              const canSubmit =
                blog.status === 'draft' || blog.status === 'revision_requested';
              return (
                <div
                  key={blog.id}
                  className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
                          style={{ backgroundColor: meta.bgVar, color: meta.colorVar }}
                        >
                          {isBn ? meta.bn : meta.en}
                        </span>
                        <span className="font-code text-[11px] text-[var(--ink-muted)]">
                          {blog.wordCount} {isBn ? 'শব্দ' : 'words'}
                        </span>
                      </div>
                      <h3 className="font-display text-base sm:text-lg text-[var(--ink-primary)]">
                        {title || (isBn ? '(শিরোনামহীন খসড়া)' : '(Untitled draft)')}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {blog.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => onOpenBlogPost(blog.slug)}
                          className="btn-transition h-8 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--accent-ink)]"
                        >
                          {isBn ? 'পড়ুন' : 'View'}
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => loadIntoEditor(blog)}
                          className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--ink-primary)]"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>{isBn ? 'সম্পাদনা' : 'Edit'}</span>
                        </button>
                      )}
                      {canSubmit && (
                        <button
                          type="button"
                          disabled={submittingId === blog.id}
                          onClick={() => void handleSubmitForReview(blog.id)}
                          className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] px-3 text-xs font-medium disabled:opacity-60"
                          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                        >
                          <Send className="h-3 w-3" />
                          <span>
                            {blog.status === 'revision_requested'
                              ? isBn
                                ? 'পুনরায় জমা'
                                : 'Resubmit'
                              : isBn
                                ? 'জমা দিন'
                                : 'Submit'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {blog.reviewNote && (
                    <p className="rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--accent-amber)]">
                      {isBn ? 'সম্পাদকের নোট: ' : 'Reviewer note: '}
                      <span className="text-[var(--ink-primary)]">{blog.reviewNote}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
