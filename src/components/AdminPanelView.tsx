import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Clock,
  Eye,
  FileText,
  Heading2,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  Plus,
  Shield,
  Star,
  ThumbsUp,
  Trash2,
  Type,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { BlogPost } from '../data/blogPosts';
import type { BlogBlock, BlogBlockType, ChapterData } from '../types/textbook';
import {
  formatReadingDuration,
  loadReadingStats,
  loadUserProgress,
} from '../utils/authStorage';

interface AdminPanelViewProps {
  mode: 'admin' | 'blogger';
  chapters: ChapterData[];
  onGoHome: () => void;
  onOpenBlogPost: (postId: string) => void;
}

function makeEmptyBlock(type: BlogBlockType): BlogBlock {
  return {
    id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    contentEn: '',
    contentBn: '',
    url: '',
    captionEn: '',
    captionBn: '',
  };
}

export function AdminPanelView({
  mode,
  chapters,
  onGoHome,
  onOpenBlogPost,
}: AdminPanelViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const {
    actor,
    accounts,
    customPosts,
    allPosts,
    saveCustomPost,
    updatePostStatus,
    deleteCustomPost,
    getEngagement,
  } = useAuth();

  const [tab, setTab] = useState<'editor' | 'analytics'>('editor');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<'evolution' | 'bioinformetrics'>('evolution');
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [excerptEn, setExcerptEn] = useState('');
  const [excerptBn, setExcerptBn] = useState('');
  const [relatedChapterId, setRelatedChapterId] = useState('evo-ch1');
  const [tagsText, setTagsText] = useState('Evolution, Biology');
  const [blocks, setBlocks] = useState<BlogBlock[]>([
    makeEmptyBlock('paragraph'),
  ]);
  const [showPreview, setShowPreview] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const isAuthorized =
    mode === 'admin'
      ? actor.role === 'admin'
      : actor.role === 'blogger' || actor.role === 'admin';

  if (!isAuthorized) {
    return (
      <div className="page-wrap py-12 text-center space-y-4">
        <Shield className="mx-auto h-8 w-8 text-[var(--semantic-warn)]" />
        <h1 className="font-display text-2xl text-[var(--ink-primary)]">
          {mode === 'admin'
            ? isBn
              ? 'অ্যাডমিন অনুমোদন প্রয়োজন'
              : 'Admin Access Required'
            : isBn
              ? 'ব্লগার হিসেবে সাইন ইন করুন'
              : 'Blogger Sign-In Required'}
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          {mode === 'admin'
            ? isBn
              ? 'অ্যাডমিন প্যানেল দেখতে অ্যাডমিন হিসেবে সাইন ইন করুন।'
              : 'Sign in as Admin to approve posts, write blogs, and view reading analytics.'
            : isBn
              ? 'প্রবন্ধ লিখতে ব্লগার বা অ্যাডমিন হিসেবে সাইন ইন করুন।'
              : 'Sign in as a Blogger or Admin to write and submit articles.'}
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="btn-transition rounded-[8px] px-4 py-2 text-xs font-medium"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          {isBn ? 'হোম পেজে যাও' : 'Return Home'}
        </button>
      </div>
    );
  }

  const updateBlock = (id: string, patch: Partial<BlogBlock>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => (prev.length > 1 ? prev.filter((b) => b.id !== id) : prev));
  };

  const handleImageUpload = (blockId: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateBlock(blockId, { url: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingId ?? `post-${Date.now()}`;
    const wordCount = blocks
      .map((b) => `${b.contentEn} ${b.contentBn}`)
      .join(' ')
      .trim()
      .split(/\s+/).length;
    const readMinutes = Math.max(2, Math.round(wordCount / 140));
    const ch = chapters.find((c) => c.id === relatedChapterId) ?? chapters[0];
    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const post: BlogPost = {
      id,
      date: new Date().toISOString().slice(0, 10),
      readMinutes,
      category,
      title: titleEn.trim() || titleBn.trim() || 'Untitled Evolution Note',
      titleBn: titleBn.trim() || titleEn.trim() || 'নতুন বিবর্তন প্রবন্ধ',
      excerpt:
        excerptEn.trim() ||
        blocks.find((b) => b.type === 'paragraph')?.contentEn.slice(0, 140) ||
        'Published via Admin Document Studio.',
      excerptBn:
        excerptBn.trim() ||
        blocks.find((b) => b.type === 'paragraph')?.contentBn.slice(0, 140) ||
        'অ্যাডমিন ডকুমেন্ট স্টুডিও থেকে প্রকাশিত।',
      paragraphs: blocks
        .filter((b) => b.type === 'paragraph' && b.contentEn.trim())
        .map((b) => b.contentEn.trim()),
      paragraphsBn: blocks
        .filter((b) => b.type === 'paragraph' && b.contentBn.trim())
        .map((b) => b.contentBn.trim()),
      blocks,
      authorId: actor.id,
      authorName: actor.name,
      status: actor.role === 'admin' ? 'approved' : 'pending',
      relatedChapterId,
      relatedLabel: `Open ${ch.shortTitle}`,
      relatedLabelBn: `${ch.shortTitle} অধ্যায় খোলো`,
      tags: parsedTags.length > 0 ? parsedTags : ['Evolution'],
      tagsBn: parsedTags.length > 0 ? parsedTags : ['বিবর্তন'],
    };

    saveCustomPost(post);
    setEditingId(post.id);
    setSavedNotice(
      actor.role === 'admin'
        ? isBn
          ? 'প্রবন্ধটি সরাসরি প্রকাশিত হয়েছে!'
          : 'Post published live in both English and Bangla!'
        : isBn
          ? 'প্রবন্ধটি জমা হয়েছে! অ্যাডমিন অনুমোদন করলে প্রকাশিত হবে।'
          : 'Submitted! Your post will publish once approved by Admin.'
    );
    setTimeout(() => setSavedNotice(''), 4000);
  };

  const loadForEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setCategory(post.category);
    setTitleEn(post.title);
    setTitleBn(post.titleBn);
    setExcerptEn(post.excerpt);
    setExcerptBn(post.excerptBn);
    setRelatedChapterId(post.relatedChapterId);
    setTagsText(post.tags.join(', '));
    if (post.blocks && post.blocks.length > 0) {
      setBlocks(post.blocks);
    } else {
      const len = Math.max(post.paragraphs.length, post.paragraphsBn.length);
      const converted: BlogBlock[] = [];
      for (let i = 0; i < len; i++) {
        converted.push({
          id: `conv-${i}`,
          type: 'paragraph',
          contentEn: post.paragraphs[i] ?? '',
          contentBn: post.paragraphsBn[i] ?? '',
        });
      }
      setBlocks(converted.length > 0 ? converted : [makeEmptyBlock('paragraph')]);
    }
    setTab('editor');
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 space-y-6 chapter-enter">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 hairline-b">
        <div>
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{isBn ? 'হোম পেজে ফেরাও' : 'Back to Home'}</span>
          </button>
          <h1 className="mt-1 font-display text-2xl text-[var(--ink-primary)]">
            {mode === 'admin'
              ? isBn
                ? 'অ্যাডমিন প্যানেল: অনুমোদন, ব্লগ এডিটর ও রিডিং ট্র্যাকার'
                : 'Admin Panel: Approvals, Blog Editor & Reading Tracker'
              : isBn
                ? 'ব্লগার পেজ: বাংলা ও ইংরেজি প্রবন্ধ লিখুন'
                : 'Blogger Studio: Write Bilingual Essays (Submit for Approval)'}
          </h1>
        </div>

        {actor.role === 'admin' && (
          <div className="inline-flex rounded-[10px] bg-[var(--bg-raised)] p-1 hairline-all">
            <button
              type="button"
              onClick={() => setTab('editor')}
              className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
              style={
                tab === 'editor'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              <FileText className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{isBn ? 'ব্লগ এডিটর ও অনুমোদন' : 'Editor & Approvals'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('analytics')}
              className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium"
              style={
                tab === 'analytics'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{isBn ? 'পড়ার হিসাব ও ট্র্যাকার' : 'Reading Track Viewer'}</span>
            </button>
          </div>
        )}
      </div>

      {tab === 'editor' ? (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Document Editor Main Column */}
          <form
            onSubmit={handlePublish}
            className="surface-card rounded-[16px] p-5 sm:p-6 space-y-5 lg:col-span-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 hairline-b">
              <span className="text-xs font-medium text-[var(--ink-primary)]">
                {editingId
                  ? isBn
                    ? 'প্রবন্ধ সম্পাদনা করছেন'
                    : 'Editing Blog Document'
                  : isBn
                    ? 'নতুন দ্বিভাষিক প্রবন্ধ (বাংলা + English)'
                    : 'New Bilingual Document (English + Bangla)'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--hairline)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
                >
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{showPreview ? (isBn ? 'এডিট' : 'Edit') : (isBn ? 'প্রিভিউ' : 'Preview')}</span>
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setTitleEn('');
                      setTitleBn('');
                      setExcerptEn('');
                      setExcerptBn('');
                      setBlocks([makeEmptyBlock('paragraph')]);
                    }}
                    className="rounded-[8px] border border-[var(--hairline)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)]"
                  >
                    {isBn ? '+ নতুন' : '+ New'}
                  </button>
                )}
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Title (English)
                </label>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="How Natural Selection Shapes Populations"
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--ink-muted)]">
                  শিরোনাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                  placeholder="প্রাকৃতিক নির্বাচন কীভাবে প্রাণিজগৎ গড়ে"
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Short Summary (English)
                </label>
                <input
                  type="text"
                  value={excerptEn}
                  onChange={(e) => setExcerptEn(e.target.value)}
                  placeholder="One-sentence summary shown on Home & Blog cards..."
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--ink-muted)]">
                  সংক্ষিপ্ত সারাংশ (বাংলা)
                </label>
                <input
                  type="text"
                  value={excerptBn}
                  onChange={(e) => setExcerptBn(e.target.value)}
                  placeholder="হোম ও ব্লগ কার্ডে দেখানোর জন্য এক লাইনের সারসংক্ষেপ..."
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--ink-muted)]">
                  {isBn ? 'বিভাগ ও অধ্যায় লিংক' : 'Category & Linked Lab Chapter'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as 'evolution' | 'bioinformetrics')
                    }
                    className="h-9 rounded-[8px] bg-[var(--bg-raised)] px-2 text-xs text-[var(--ink-primary)] hairline-all"
                  >
                    <option value="evolution">Evolution</option>
                    <option value="bioinformetrics">Bioinformetrics</option>
                  </select>
                  <select
                    value={relatedChapterId}
                    onChange={(e) => setRelatedChapterId(e.target.value)}
                    className="h-9 rounded-[8px] bg-[var(--bg-raised)] px-2 text-xs text-[var(--ink-primary)] hairline-all"
                  >
                    {chapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--ink-muted)]">
                  {isBn ? 'ট্যাগ (কমা দিয়ে)' : 'Tags (comma-separated)'}
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="h-9 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                />
              </div>
            </div>

            {/* Document Block Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] bg-[var(--bg-raised)] p-2 hairline-all">
              <span className="px-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                {isBn ? 'যুক্ত করো:' : 'Insert block:'}
              </span>
              {(
                [
                  { type: 'heading', icon: Heading2, en: 'Heading', bn: 'শিরোনাম' },
                  { type: 'paragraph', icon: Type, en: 'Paragraph', bn: 'অনুচ্ছেদ' },
                  { type: 'image', icon: ImageIcon, en: 'Photo', bn: 'ছবি' },
                  { type: 'video', icon: Video, en: 'Video Link', bn: 'ভিডিও' },
                  { type: 'link', icon: Link2, en: 'Hyperlink', bn: 'ওয়েব লিংক' },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setBlocks((prev) => [...prev, makeEmptyBlock(item.type)])}
                    className="btn-transition inline-flex items-center gap-1 rounded-[7px] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hairline-all hover:bg-[var(--bg-deep)]"
                  >
                    <Plus className="h-3 w-3 text-[var(--accent)]" />
                    <Icon className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
                    <span>{isBn ? item.bn : item.en}</span>
                  </button>
                );
              })}
            </div>

            {/* Blocks Editor or Live Preview */}
            {showPreview ? (
              <div className="rounded-[12px] border border-[var(--hairline)] p-5 space-y-4">
                <h3 className="font-display text-xl text-[var(--ink-primary)]">
                  {isBn ? titleBn || titleEn : titleEn || titleBn}
                </h3>
                {blocks.map((b) => {
                  const text = isBn ? b.contentBn || b.contentEn : b.contentEn || b.contentBn;
                  if (b.type === 'heading') {
                    return (
                      <h4 key={b.id} className="font-display text-lg text-[var(--ink-primary)]">
                        {text}
                      </h4>
                    );
                  }
                  if (b.type === 'image' && b.url) {
                    return (
                      <figure key={b.id} className="space-y-1.5">
                        <img
                          src={b.url}
                          alt={text || 'Blog figure'}
                          className="max-h-72 w-full rounded-[10px] object-cover"
                        />
                        {(b.captionEn || b.captionBn) && (
                          <figcaption className="text-xs text-[var(--ink-muted)]">
                            {isBn ? b.captionBn || b.captionEn : b.captionEn || b.captionBn}
                          </figcaption>
                        )}
                      </figure>
                    );
                  }
                  if (b.type === 'video' && b.url) {
                    return (
                      <div key={b.id} className="rounded-[10px] bg-[var(--bg-raised)] p-3 text-xs">
                        <span className="font-medium text-[var(--accent-ink)]">Video: </span>
                        <a
                          href={b.url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline text-[var(--ink-primary)]"
                        >
                          {text || b.url}
                        </a>
                      </div>
                    );
                  }
                  if (b.type === 'link' && b.url) {
                    return (
                      <div key={b.id}>
                        <a
                          href={b.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] underline"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          {text || b.url}
                        </a>
                      </div>
                    );
                  }
                  return (
                    <p key={b.id} className="prose-reading text-sm text-[var(--ink-secondary)]">
                      {text}
                    </p>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {blocks.map((blk, idx) => (
                  <div
                    key={blk.id}
                    className="rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-[11px] font-code text-[var(--ink-muted)]">
                      <span>
                        #{idx + 1} · {blk.type.toUpperCase()}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeBlock(blk.id)}
                        className="inline-flex items-center gap-1 text-[var(--semantic-neg)] hover:underline"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{isBn ? 'মুছুন' : 'Remove'}</span>
                      </button>
                    </div>

                    {(blk.type === 'image' || blk.type === 'video' || blk.type === 'link') && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="url"
                          value={blk.url ?? ''}
                          onChange={(e) => updateBlock(blk.id, { url: e.target.value })}
                          placeholder={
                            blk.type === 'image'
                              ? 'https://... image URL (or upload below)'
                              : blk.type === 'video'
                                ? 'https://youtube.com/watch?v=... or video URL'
                                : 'https://... target hyperlink URL'
                          }
                          className="h-9 w-full rounded-[8px] bg-[var(--bg-card)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                        />
                        {blk.type === 'image' && (
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageUpload(blk.id, e.target.files?.[0])}
                            className="h-9 w-full rounded-[8px] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--ink-secondary)] hairline-all"
                          />
                        )}
                      </div>
                    )}

                    <div className="grid gap-2 sm:grid-cols-2">
                      <textarea
                        rows={blk.type === 'paragraph' ? 3 : 2}
                        value={blk.contentEn}
                        onChange={(e) => updateBlock(blk.id, { contentEn: e.target.value })}
                        placeholder={
                          blk.type === 'heading'
                            ? 'English section heading...'
                            : blk.type === 'image'
                              ? 'English image alt / caption...'
                              : blk.type === 'link' || blk.type === 'video'
                                ? 'English link/video label...'
                                : 'Write English paragraph...'
                        }
                        className="w-full rounded-[8px] bg-[var(--bg-card)] p-2.5 text-xs text-[var(--ink-primary)] hairline-all"
                      />
                      <textarea
                        rows={blk.type === 'paragraph' ? 3 : 2}
                        value={blk.contentBn}
                        onChange={(e) => updateBlock(blk.id, { contentBn: e.target.value })}
                        placeholder={
                          blk.type === 'heading'
                            ? 'বাংলা শিরোনাম...'
                            : blk.type === 'image'
                              ? 'বাংলা ছবির ক্যাপশন...'
                              : blk.type === 'link' || blk.type === 'video'
                                ? 'বাংলা লিংক বা ভিডিওর নাম...'
                                : 'বাংলায় সহজ করে লিখুন...'
                        }
                        className="w-full rounded-[8px] bg-[var(--bg-card)] p-2.5 text-xs text-[var(--ink-primary)] hairline-all"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {savedNotice ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--semantic-pos)]">
                  <Check className="h-4 w-4" />
                  {savedNotice}
                </span>
              ) : (
                <span className="text-xs text-[var(--ink-muted)]">
                  {isBn
                    ? 'প্রকাশ করলে সাথে সাথে ব্লগ ও হোমপেজে দেখা যাবে।'
                    : 'Publishes immediately to the Evolution Blog and Home Page rail.'}
                </span>
              )}

              <button
                type="submit"
                className="btn-transition inline-flex h-10 items-center gap-1.5 rounded-[8px] px-5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
                }}
              >
                <Check className="h-4 w-4" strokeWidth={1.7} />
                <span>
                  {actor.role === 'admin'
                    ? editingId
                      ? isBn
                        ? 'আপডেট ও প্রকাশ করো'
                        : 'Update & Publish'
                      : isBn
                        ? 'প্রবন্ধ প্রকাশ করো'
                        : 'Publish Post'
                    : isBn
                      ? 'অনুমোদনের জন্য জমা দাও'
                      : 'Submit for Admin Approval'}
                </span>
              </button>
            </div>
          </form>

          {/* Existing Custom Posts & Approval Queue Sidebar */}
          <aside className="surface-card rounded-[16px] p-4 space-y-3 lg:col-span-4">
            <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)] pb-2 hairline-b">
              {actor.role === 'admin'
                ? isBn
                  ? `ব্লগার ও অ্যাডমিন প্রবন্ধ (${customPosts.length})`
                  : `Submissions & Posts (${customPosts.length})`
                : isBn
                  ? 'আমার জমাকৃত প্রবন্ধ'
                  : 'My Submitted Posts'}
            </h3>
            {(() => {
              const list =
                actor.role === 'admin'
                  ? customPosts
                  : customPosts.filter((p) => p.authorId === actor.id || p.authorName === actor.name);
              if (list.length === 0) {
                return (
                  <p className="text-xs text-[var(--ink-muted)]">
                    {isBn
                      ? 'এখনো কোনো প্রবন্ধ নেই। বাম পাশের এডিটর থেকে লিখুন!'
                      : 'No submissions yet. Write an article using the editor.'}
                  </p>
                );
              }
              return (
                <div className="space-y-2.5">
                  {list.map((p) => {
                    const st = p.status ?? 'approved';
                    return (
                      <div
                        key={p.id}
                        className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-code">
                          <span className="truncate text-[var(--ink-muted)]">
                            {p.authorName ?? 'Writer'}
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 font-medium"
                            style={
                              st === 'approved'
                                ? {
                                    backgroundColor: 'var(--accent-soft)',
                                    color: 'var(--accent-ink)',
                                  }
                                : st === 'pending'
                                  ? {
                                      backgroundColor: 'rgba(217, 164, 65, 0.18)',
                                      color: 'var(--semantic-warn)',
                                    }
                                  : {
                                      backgroundColor: 'rgba(185, 28, 28, 0.14)',
                                      color: 'var(--semantic-neg)',
                                    }
                            }
                          >
                            {st === 'approved'
                              ? isBn
                                ? 'প্রকাশিত'
                                : 'Approved'
                              : st === 'pending'
                                ? isBn
                                  ? 'অপেক্ষমাণ'
                                  : 'Pending'
                                : isBn
                                  ? 'বাতিল'
                                  : 'Rejected'}
                          </span>
                        </div>
                        <div className="text-xs font-medium text-[var(--ink-primary)]">
                          {isBn ? p.titleBn : p.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {actor.role === 'admin' && st !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => updatePostStatus(p.id, 'approved')}
                              className="rounded bg-[var(--accent)] px-2 py-0.5 font-medium text-[var(--on-accent)]"
                            >
                              {isBn ? 'অনুমোদন ও প্রকাশ' : 'Approve & Publish'}
                            </button>
                          )}
                          {actor.role === 'admin' && st === 'pending' && (
                            <button
                              type="button"
                              onClick={() => updatePostStatus(p.id, 'rejected')}
                              className="font-medium text-[var(--semantic-neg)] hover:underline"
                            >
                              {isBn ? 'বাতিল' : 'Reject'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => loadForEdit(p)}
                            className="font-medium text-[var(--accent-ink)] hover:underline"
                          >
                            {isBn ? 'এডিট' : 'Edit'}
                          </button>
                          {st === 'approved' && (
                            <button
                              type="button"
                              onClick={() => onOpenBlogPost(p.id)}
                              className="text-[var(--ink-secondary)] hover:underline"
                            >
                              {isBn ? 'দেখো' : 'View'}
                            </button>
                          )}
                          {(actor.role === 'admin' || p.authorId === actor.id) && (
                            <button
                              type="button"
                              onClick={() => deleteCustomPost(p.id)}
                              className="ml-auto text-[var(--semantic-neg)] hover:underline"
                            >
                              {isBn ? 'মুছুন' : 'Delete'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </aside>
        </div>
      ) : (
        /* Tab 2: Reading Track Viewer & Blog Engagement */
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="surface-card rounded-[16px] p-5 space-y-4">
            <h2 className="font-display text-lg text-[var(--ink-primary)]">
              {isBn ? 'শিক্ষার্থীদের পড়ার অগ্রগতি ও সময়' : 'Registered Users Study & Reading Track'}
            </h2>
            <div className="space-y-2.5">
              {accounts.map((acc) => {
                const prog = loadUserProgress(acc.id);
                const rStats = loadReadingStats(acc.id);
                return (
                  <div
                    key={acc.id}
                    className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                        <span>{acc.name}</span>
                        <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-code text-[10px] text-[var(--accent-ink)]">
                          {acc.role}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{acc.email}</div>
                    </div>
                    <div className="text-right font-code text-xs tabular-nums">
                      <div className="text-[var(--ink-primary)]">
                        {prog.completedChapters.length}/{chapters.length}{' '}
                        {isBn ? 'অধ্যায়' : 'ch.'}
                      </div>
                      <div className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                        <Clock className="h-3 w-3" />
                        {formatReadingDuration(rStats.totalSeconds, isBn)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="surface-card rounded-[16px] p-5 space-y-4">
            <h2 className="font-display text-lg text-[var(--ink-primary)]">
              {isBn ? 'ব্লগ স্টার, লাইক ও মন্তব্য' : 'Blog Stars, Likes & Comments'}
            </h2>
            <div className="space-y-2.5">
              {allPosts.map((post) => {
                const eng = getEngagement(post.id);
                return (
                  <div
                    key={post.id}
                    className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenBlogPost(post.id)}
                      className="min-w-0 flex-1 text-left text-xs font-medium text-[var(--ink-primary)] hover:underline truncate"
                    >
                      {isBn ? post.titleBn : post.title}
                    </button>
                    <div className="flex shrink-0 items-center gap-3 font-code text-[11px] text-[var(--ink-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 text-amber-500" /> {eng.stars}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="h-3 w-3 text-[var(--accent)]" /> {eng.likes}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" /> {eng.comments.length}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
