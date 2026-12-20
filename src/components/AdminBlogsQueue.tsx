import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Check,
  Edit3,
  Globe,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  apiDecideAdminBlog,
  apiFetchAdminBlogsQueue,
} from '../db/apiClient';
import {
  BLOG_STATUS_META,
  type BlogItemV2,
  type BlogStatusV2,
} from '../types/blog';
import { getProfessionLabel } from '../types/profile';
import { sanitizeEditorialHtml } from '../utils/sanitizeHtml';

export function AdminBlogsQueue() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { dbMode } = useAuth();

  const [statusFilter, setStatusFilter] = useState<BlogStatusV2>('pending');
  const [blogs, setBlogs] = useState<BlogItemV2[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const loadQueue = async () => {
    setLoading(true);
    try {
      if (dbMode === 'api') {
        const list = await apiFetchAdminBlogsQueue(statusFilter);
        setBlogs(list);
      } else {
        setBlogs([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQueue();
  }, [dbMode, statusFilter]);

  const handleDecision = async (
    blog: BlogItemV2,
    action: 'approve' | 'request_revision' | 'reject'
  ) => {
    setBusyId(blog.id);
    setFeedback('');
    try {
      const note = (notes[blog.id] ?? '').trim() || undefined;
      const res = await apiDecideAdminBlog(blog.id, action, note);
      if (!res.ok) {
        setFeedback(res.error ?? 'Could not apply decision.');
        return;
      }
      setFeedback(
        action === 'approve'
          ? isBn
            ? 'প্রবন্ধটি অনুমোদিত ও প্রকাশিত হয়েছে।'
            : 'Article approved and published.'
          : action === 'request_revision'
            ? isBn
              ? 'সংশোধনের অনুরোধ লেখকের কাছে পাঠানো হয়েছে।'
              : 'Revision requested and author notified.'
            : isBn
              ? 'প্রবন্ধটি প্রত্যাখ্যান করা হয়েছে।'
              : 'Article rejected and author notified.'
      );
      await loadQueue();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="surface-card rounded-[16px] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'ব্লগ অনুমোদন সারি (পুরোনো আগে)' : 'Blog Approval Queue (Oldest First)'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'লেখকের পরিচয়, শব্দ সংখ্যা, তথ্যসূত্র ও উভয় ভাষার সম্পূর্ণতা দেখে সিদ্ধান্ত নিন।'
              : 'Review submissions with author credentials, word count, references, bilingual completeness, and flagged keywords.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['pending', 'revision_requested', 'approved', 'rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className="btn-transition rounded-[8px] px-2.5 py-1 font-medium"
              style={
                statusFilter === st
                  ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                  : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
              }
            >
              {isBn ? BLOG_STATUS_META[st].bn : BLOG_STATUS_META[st].en}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void loadQueue()}
            aria-label={isBn ? 'রিফ্রেশ' : 'Refresh blog queue'}
            className="btn-transition flex h-7 w-7 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--ink-secondary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-[8px] bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--accent-ink)]">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="py-6 text-center text-xs text-[var(--ink-muted)]">
          {isBn ? 'সারি লোড হচ্ছে...' : 'Loading queue...'}
        </div>
      ) : blogs.length === 0 ? (
        <div className="py-6 text-center text-xs text-[var(--ink-muted)]">
          {isBn
            ? 'এই অবস্থায় কোনো ব্লগ নেই।'
            : 'No blog submissions in this status.'}
        </div>
      ) : (
        <div className="space-y-3.5">
          {blogs.map((blog) => {
            const title = isBn
              ? blog.titleBn || blog.titleEn
              : blog.titleEn || blog.titleBn;
            const expanded = expandedId === blog.id;
            const profLabel =
              blog.authorProfessionTitle ||
              getProfessionLabel(blog.authorProfessionKind, isBn);
            return (
              <div
                key={blog.id}
                className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-display text-base sm:text-lg text-[var(--ink-primary)]">
                      {title || '(Untitled)'}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)]">
                      <span className="font-medium text-[var(--ink-secondary)]">
                        {blog.authorName}
                        {blog.authorHandle ? ` (@${blog.authorHandle})` : ''}
                      </span>
                      {profLabel && (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3 w-3 text-[var(--accent)]" />
                          <span>
                            {profLabel}
                            {blog.authorInstitution ? ` · ${blog.authorInstitution}` : ''}
                          </span>
                        </span>
                      )}
                      <span className="font-code text-[11px]">
                        {(blog.submittedAt ?? blog.createdAt).slice(0, 10)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : blog.id)}
                    className="btn-transition rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)]"
                  >
                    {expanded
                      ? isBn
                        ? 'প্রিভিউ লুকান'
                        : 'Hide Preview'
                      : isBn
                        ? 'প্রিভিউ দেখুন'
                        : 'Preview Article'}
                  </button>
                </div>

                {/* Editorial Signals Badges */}
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 font-code text-[var(--ink-secondary)] border border-[var(--hairline)]">
                    {blog.wordCount} {isBn ? 'শব্দ' : 'words'}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium"
                    style={{
                      backgroundColor: blog.hasReferences
                        ? 'var(--accent-soft)'
                        : 'var(--bg-card)',
                      color: blog.hasReferences
                        ? 'var(--accent-ink)'
                        : 'var(--ink-muted)',
                    }}
                  >
                    <BookOpen className="h-3 w-3" />
                    <span>
                      {blog.hasReferences
                        ? isBn
                          ? 'তথ্যসূত্র আছে'
                          : 'Has References'
                        : isBn
                          ? 'তথ্যসূত্র নেই'
                          : 'No References'}
                    </span>
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium"
                    style={{
                      backgroundColor: blog.isBilingual
                        ? 'var(--accent-soft)'
                        : 'var(--bg-card)',
                      color: blog.isBilingual
                        ? 'var(--accent-ink)'
                        : 'var(--ink-muted)',
                    }}
                  >
                    <Globe className="h-3 w-3" />
                    <span>
                      {blog.isBilingual
                        ? isBn
                          ? 'দ্বিভাষিক (EN+বাংলা)'
                          : 'Bilingual (EN+BN)'
                        : isBn
                          ? 'একভাষিক'
                          : 'Single Language'}
                    </span>
                  </span>
                  {blog.flaggedKeywords.length > 0 && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium"
                      style={{
                        backgroundColor: 'var(--accent-amber-soft)',
                        color: 'var(--accent-amber)',
                      }}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      <span>
                        {isBn ? 'চিহ্নিত:' : 'Flagged:'} {blog.flaggedKeywords.join(', ')}
                      </span>
                    </span>
                  )}
                </div>

                {/* Sanitized Preview */}
                {expanded && (
                  <div
                    className="gdocs-prose max-h-80 overflow-y-auto rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] p-4 text-sm text-[var(--ink-secondary)]"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeEditorialHtml(
                        isBn
                          ? blog.htmlBn || blog.htmlEn || blog.excerptBn || blog.excerptEn
                          : blog.htmlEn || blog.htmlBn || blog.excerptEn || blog.excerptBn
                      ),
                    }}
                  />
                )}

                {/* Decision Controls for Pending items */}
                {blog.status === 'pending' && (
                  <div className="space-y-2 border-t border-[var(--hairline)] pt-2.5">
                    <textarea
                      rows={2}
                      value={notes[blog.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [blog.id]: e.target.value }))
                      }
                      placeholder={
                        isBn
                          ? 'পর্যালোচনা নোট (সংশোধন বা প্রত্যাখ্যানের ক্ষেত্রে লেখকের জন্য)...'
                          : 'Reviewer note (shared with the author on revision request or rejection)...'
                      }
                      className="w-full rounded-[8px] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--ink-primary)] hairline-all"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === blog.id}
                        onClick={() => handleDecision(blog, 'approve')}
                        className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3.5 text-xs font-medium disabled:opacity-50"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>{isBn ? 'অনুমোদন করুন' : 'Approve'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === blog.id}
                        onClick={() => handleDecision(blog, 'request_revision')}
                        className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--accent-amber)] hover:border-[var(--accent-amber)] disabled:opacity-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" strokeWidth={1.8} />
                        <span>{isBn ? 'সংশোধন চান' : 'Request Revision'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === blog.id}
                        onClick={() => handleDecision(blog, 'reject')}
                        className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--semantic-neg)] hover:border-[var(--semantic-neg)] disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                        <span>{isBn ? 'প্রত্যাখ্যান' : 'Reject'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
