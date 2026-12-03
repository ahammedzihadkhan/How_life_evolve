import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Clock, Database, FileText, Tag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { BIOINFORMETRICS_ARCHIVE, BLOG_POSTS } from '../data/blogPosts';

interface BlogArchiveViewProps {
  initialPostId?: string | null;
  onSelectChapter: (chapterId: string) => void;
  onGoHome: () => void;
}

export function BlogArchiveView({
  initialPostId,
  onSelectChapter,
  onGoHome,
}: BlogArchiveViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [filter, setFilter] = useState<'all' | 'evolution' | 'bioinformetrics'>('all');
  const [selectedId, setSelectedId] = useState<string>(
    initialPostId ?? BLOG_POSTS[0].id
  );

  const visiblePosts =
    filter === 'all'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === filter);

  const activePost =
    BLOG_POSTS.find((p) => p.id === selectedId) ?? visiblePosts[0] ?? BLOG_POSTS[0];

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8 space-y-10 chapter-enter">
      {/* Header & Category Filter */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 hairline-b">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? 'হোম ও লাইভ সিমুলেশনে ফেরাও' : 'Back to Home & Live Simulation'}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn
              ? 'বিবর্তন ব্লগ ও বায়োইনফরমেট্রিক্স স্টুডেন্ট আর্কাইভ'
              : 'Evolution Blog & Bioinformetrics Student Archive'}
          </h1>
          <p className="prose-reading max-w-[66ch] text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'সবার জন্য সহজ বাংলায় বিবর্তনের গল্প, প্রবন্ধ এবং বায়োইনফরমেট্রিক্স শিক্ষার্থীদের জন্য প্রয়োজনীয় সূত্র ও অধ্যায়ের সংগ্রহ।'
              : 'Open-access essays on how evolution works for everyone, paired with a structured study archive for bioinformetrics students.'}
          </p>
        </div>

        <div className="inline-flex rounded-[10px] bg-[var(--bg-raised)] p-1 hairline-all">
          {(
            [
              { id: 'all', en: 'All', bn: 'সবগুলো' },
              { id: 'evolution', en: 'Evolution Blog', bn: 'বিবর্তন ব্লগ' },
              { id: 'bioinformetrics', en: 'Bioinformetrics', bn: 'বায়োইনফরমেট্রিক্স' },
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

      {/* Rearranged Editorial Magazine Layout: Featured Essay Full Width Above Story Cards */}
      <article className="surface-card rounded-[16px] p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
          <span className="rounded-[6px] bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent-ink)]">
            {activePost.category === 'evolution'
              ? isBn
                ? 'বিবর্তন ব্লগ'
                : 'Evolution Blog'
              : isBn
                ? 'বায়োইনফরমেট্রিক্স আর্কাইভ'
                : 'Bioinformetrics Archive'}
          </span>
          <span className="inline-flex items-center gap-1 font-code">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
            {activePost.readMinutes} {isBn ? 'মিনিট পড়া' : 'min read'}
          </span>
          <span className="font-code">{activePost.date}</span>
        </div>

        <h2 className="font-display max-w-[34ch] text-2xl sm:text-3xl leading-snug text-[var(--ink-primary)]">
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

        <div className="space-y-4 pt-4 border-t border-[var(--hairline)] max-w-[68ch]">
          {(isBn ? activePost.paragraphsBn : activePost.paragraphs).map((para, i) => (
            <p
              key={i}
              className="prose-reading text-[15px] leading-relaxed text-[var(--ink-secondary)]"
            >
              {para}
            </p>
          ))}
        </div>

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
      </article>

      {/* Story Selector Strip (Horizontal Cards Below Featured Essay) */}
      <section data-cinematic="" className="space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
          <FileText className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
          <span>{isBn ? 'সব প্রবন্ধ পড়ো' : 'All Essays'}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visiblePosts.map((post) => {
            const active = post.id === activePost.id;
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => {
                  setSelectedId(post.id);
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
                          ? 'বায়োইনফরমেট্রিক্স'
                          : 'Bioinformetrics'}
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
              </button>
            );
          })}
        </div>
      </section>

      {/* Bioinformetrics Student Archive Section */}
      <section data-cinematic="" className="space-y-4 pt-4 border-t border-[var(--hairline)]">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.7} />
          <h2 className="font-display text-xl text-[var(--ink-primary)]">
            {isBn
              ? 'বায়োইনফরমেট্রিক্স স্টুডেন্ট আর্কাইভ (মূল সূত্র ও ল্যাব)'
              : 'Bioinformetrics Student Archive (Core Laws, Metrics & Labs)'}
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BIOINFORMETRICS_ARCHIVE.map((item) => (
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
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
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
