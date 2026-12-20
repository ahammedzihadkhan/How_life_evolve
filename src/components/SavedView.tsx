import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { apiFetchSavedPapers, apiToggleSavePaper } from '../db/apiClient';
import type { PaperItem } from '../types/paper';

interface SavedViewProps {
  onGoHome: () => void;
  onOpenPapers: () => void;
  onOpenPaper: (paperId: string) => void;
  onOpenAuth: () => void;
}

export function SavedView({
  onGoHome,
  onOpenPapers,
  onOpenPaper,
  onOpenAuth,
}: SavedViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, dbMode } = useAuth();

  const [items, setItems] = useState<PaperItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (actor.role === 'visitor' || dbMode !== 'api') {
        if (!cancelled) {
          setItems([]);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      try {
        const list = await apiFetchSavedPapers();
        if (!cancelled) setItems(list);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [actor.id, actor.role, dbMode]);

  const handleUnsave = async (paperId: string) => {
    const res = await apiToggleSavePaper(paperId);
    if (res.ok && !res.saved) {
      setItems((prev) => prev.filter((p) => p.id !== paperId));
    }
  };

  return (
    <div className="mx-auto w-full max-w-[880px] px-2.5 py-4 sm:px-6 sm:py-7 space-y-5">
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
            {isBn ? 'সংরক্ষিত পড়ার তালিকা' : 'Saved Reading List'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'পরবর্তীতে পড়ার জন্য সংরক্ষিত গবেষণাপত্রসমূহ।'
              : 'Your saved research papers for focused reading and review.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPapers}
          className="btn-transition h-9 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
        >
          {isBn ? 'গবেষণাপত্র দেখুন' : 'Browse Papers'}
        </button>
      </div>

      {actor.role === 'visitor' ? (
        <div className="surface-card rounded-[16px] p-8 text-center space-y-3">
          <Bookmark className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'সংরক্ষিত তালিকা দেখতে সাইন ইন করুন' : 'Sign in to view your saved list'}
          </h2>
          <button
            type="button"
            onClick={onOpenAuth}
            className="btn-transition h-9 rounded-[10px] px-4 text-xs font-medium"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            {isBn ? 'সাইন ইন' : 'Sign In'}
          </button>
        </div>
      ) : loading ? (
        <div className="surface-card rounded-[16px] p-8 text-center text-xs text-[var(--ink-muted)]">
          {isBn ? 'তালিকা লোড হচ্ছে...' : 'Loading saved papers...'}
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card rounded-[16px] p-8 text-center space-y-2">
          <Bookmark className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'এখনও কোনো পেপার সংরক্ষিত নেই' : 'No saved papers yet'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'গবেষণাপত্র পাতায় যেকোনো পেপার সংরক্ষণ করলে এখানে দেখা যাবে।'
              : 'Bookmark papers from the Papers feed to collect them here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((paper) => (
            <article key={paper.id} className="surface-card rounded-[14px] p-4 sm:p-5 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenPaper(paper.id)}
                  className="min-w-0 flex-1 text-left font-display text-lg text-[var(--ink-primary)] hover:text-[var(--accent-ink)]"
                >
                  {paper.title}
                </button>
                <button
                  type="button"
                  onClick={() => void handleUnsave(paper.id)}
                  className="btn-transition inline-flex h-8 shrink-0 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--semantic-neg)]"
                >
                  <BookmarkX className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span>{isBn ? 'সরান' : 'Unsave'}</span>
                </button>
              </div>
              <p className="text-xs text-[var(--ink-muted)]">
                {[paper.journal, paper.publishedAt?.slice(0, 10)].filter(Boolean).join(' · ')}
              </p>
              <button
                type="button"
                onClick={() => onOpenPaper(paper.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
              >
                <span>{isBn ? 'পেপার খুলুন' : 'Open paper'}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
