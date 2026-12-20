import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  BarChart3,
  Bold,
  BookOpen,
  Check,
  Clock,
  Eraser,
  FileText,
  FlaskConical,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  MessageSquare,
  Palette,
  Plus,
  Redo2,
  Shield,
  Star,
  Strikethrough,
  ThumbsUp,
  Trash2,
  Underline,
  Undo2,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { BlogPost, BlogSeries } from '../data/blogPosts';
import type { ChapterData } from '../types/textbook';
import {
  formatReadingDuration,
  loadReadingStats,
  loadUserProgress,
} from '../utils/authStorage';
import { parseYouTubeUrl } from './YouTubeEmbed';
import { AdminBlogsQueue } from './AdminBlogsQueue';
import { AdminReportsQueue } from './AdminReportsQueue';

interface AdminPanelViewProps {
  mode: 'admin' | 'blogger';
  chapters: ChapterData[];
  initialSection?: 'blogs' | 'reports' | 'users';
  onGoHome: () => void;
  onOpenBlogPost: (postId: string) => void;
}

function toYouTubeEmbedUrl(url: string): string | null {
  return parseYouTubeUrl(url)?.embedUrl ?? null;
}

function stripTagsToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function lookupReferenceCitation(
  rawUrl: string,
  rawText: string
): Promise<{ citation: string; url: string } | null> {
  const combined = `${rawUrl} ${rawText}`.trim();
  const doiMatch = combined.match(/10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i);
  try {
    const endpoint = doiMatch
      ? `https://api.crossref.org/works/${encodeURIComponent(doiMatch[0])}`
      : `https://api.crossref.org/works?query=${encodeURIComponent(rawText.trim() || rawUrl.trim())}&rows=1`;
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      message?: {
        items?: Array<Record<string, unknown>>;
        DOI?: string;
        title?: string[];
        'container-title'?: string[];
        volume?: string;
        issue?: string;
        page?: string;
        author?: Array<{ family?: string; given?: string }>;
        'published-print'?: { 'date-parts'?: number[][] };
        'published-online'?: { 'date-parts'?: number[][] };
      };
    };
    const msg = doiMatch
      ? json.message
      : (json.message?.items?.[0] as typeof json.message | undefined);
    if (!msg?.title?.[0]) return null;
    const firstAuthors = (msg.author ?? [])
      .slice(0, 4)
      .map((a) => `${a.family ?? ''}${a.given ? `, ${a.given[0]}.` : ''}`.trim())
      .filter(Boolean);
    const authorStr =
      firstAuthors.length > 0
        ? (msg.author?.length ?? 0) > 4
          ? `${firstAuthors[0]} et al.`
          : firstAuthors.join(', ')
        : 'Author Unknown';
    const yr =
      msg['published-print']?.['date-parts']?.[0]?.[0] ??
      msg['published-online']?.['date-parts']?.[0]?.[0] ??
      'n.d.';
    const journal = msg['container-title']?.[0] ? ` ${msg['container-title'][0]}.` : '';
    const vol = msg.volume ? ` ${msg.volume}${msg.issue ? `(${msg.issue})` : ''}` : '';
    const pp = msg.page ? `, ${msg.page}.` : '';
    const doiUrl = msg.DOI ? `https://doi.org/${msg.DOI}` : rawUrl.trim();
    return {
      citation: `${authorStr} (${yr}). ${msg.title[0]}.${journal}${vol}${pp}`.replace(/\s+/g, ' ').trim(),
      url: doiUrl,
    };
  } catch {
    return null;
  }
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
    dbMode,
    customPosts,
    allPosts,
    saveCustomPost,
    updatePostStatus,
    deleteCustomPost,
    updateChapterContent,
    getEngagement,
  } = useAuth();

  const [tab, setTab] = useState<'editor' | 'chapters' | 'analytics'>('editor');
  const [cmsChapterId, setCmsChapterId] = useState<string>(chapters[0]?.id ?? 'molbio-ch1');
  const [cmsTitle, setCmsTitle] = useState('');
  const [cmsShortTitle, setCmsShortTitle] = useState('');
  const [cmsSubtitle, setCmsSubtitle] = useState('');
  const [cmsMinutes, setCmsMinutes] = useState(12);
  const [cmsLevel, setCmsLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [cmsAnalogyTitle, setCmsAnalogyTitle] = useState('');
  const [cmsAnalogyStory, setCmsAnalogyStory] = useState('');
  const [cmsAnalogyTakeaway, setCmsAnalogyTakeaway] = useState('');
  const [cmsSummary, setCmsSummary] = useState('');
  const [cmsNotice, setCmsNotice] = useState('');
  const [cmsSaving, setCmsSaving] = useState(false);

  useEffect(() => {
    const ch = chapters.find((c) => c.id === cmsChapterId) ?? chapters[0];
    if (!ch) return;
    setCmsTitle(ch.title);
    setCmsShortTitle(ch.shortTitle);
    setCmsSubtitle(ch.subtitle);
    setCmsMinutes(ch.estimatedMinutes);
    setCmsLevel(ch.level);
    setCmsAnalogyTitle(ch.analogy.title);
    setCmsAnalogyStory(ch.analogy.story);
    setCmsAnalogyTakeaway(ch.analogy.keyTakeaway);
    setCmsSummary(ch.coreConcept.summary);
  }, [cmsChapterId, chapters, lang]);
  const [docLang, setDocLang] = useState<'en' | 'bn'>(isBn ? 'bn' : 'en');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<'evolution' | 'bioinformatics'>('evolution');
  const [series, setSeries] = useState<BlogSeries>('myth-vs-science');
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [excerptEn, setExcerptEn] = useState('');
  const [excerptBn, setExcerptBn] = useState('');
  const [htmlEn, setHtmlEn] = useState('<p></p>');
  const [htmlBn, setHtmlBn] = useState('<p></p>');
  const [relatedChapterId, setRelatedChapterId] = useState('evo-ch1');
  const [tagsText, setTagsText] = useState('Evolution, Biology');
  const [referenceRows, setReferenceRows] = useState<Array<{ text: string; url: string }>>([
    { text: '', url: '' },
  ]);
  const [savedNotice, setSavedNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');
  const [autoFillingIdx, setAutoFillingIdx] = useState<number | null>(null);
  const [revisionTargetId, setRevisionTargetId] = useState<string | null>(null);
  const [revisionNoteInput, setRevisionNoteInput] = useState('');

  // Inline Google Docs insert popovers
  const [insertMode, setInsertMode] = useState<'none' | 'link' | 'image' | 'video' | 'lab'>('none');
  const [insertUrl, setInsertUrl] = useState('');
  const [insertLabel, setInsertLabel] = useState('');

  const editorRef = useRef<HTMLDivElement>(null);

  // Sync contentEditable DOM when switching between English & Bangla sheets or loading a post
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const targetHtml = docLang === 'bn' ? htmlBn : htmlEn;
    if (el.innerHTML !== targetHtml) {
      el.innerHTML = targetHtml || '<p></p>';
    }
  }, [docLang, editingId]);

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

  const syncEditorToState = () => {
    const html = editorRef.current?.innerHTML ?? '<p></p>';
    if (docLang === 'bn') setHtmlBn(html);
    else setHtmlEn(html);
  };

  const execFormat = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    syncEditorToState();
  };

  const insertHtmlAtCursor = (snippet: string) => {
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, snippet);
    syncEditorToState();
  };

  const handleInsertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const url = insertUrl.trim();
    if (!url) return;
    if (insertMode === 'link') {
      const label = insertLabel.trim() || url;
      insertHtmlAtCursor(
        `<a href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noreferrer">${label}</a>&nbsp;`
      );
    } else if (insertMode === 'image') {
      const cap = insertLabel.trim();
      insertHtmlAtCursor(
        `<figure><img src="${url.replace(/"/g, '&quot;')}" alt="${cap.replace(/"/g, '&quot;') || 'Article photo'}" />${cap ? `<figcaption>${cap}</figcaption>` : ''
        }</figure><p><br></p>`
      );
    } else if (insertMode === 'video') {
      const embed = toYouTubeEmbedUrl(url);
      const label = insertLabel.trim();
      if (embed) {
        insertHtmlAtCursor(
          `<figure><iframe src="${embed}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" frameborder="0" allowfullscreen="true"></iframe>${label ? `<figcaption>${label}</figcaption>` : ''
          }</figure><p><br></p>`
        );
      } else {
        insertHtmlAtCursor(
          `<p><strong>Video:</strong> <a href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noreferrer">${label || url}</a></p>`
        );
      }
    }
    setInsertUrl('');
    setInsertLabel('');
    setInsertMode('none');
  };

  const handleImageFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const cap = insertLabel.trim();
        insertHtmlAtCursor(
          `<figure><img src="${reader.result}" alt="${cap || file.name}" />${cap ? `<figcaption>${cap}</figcaption>` : ''
          }</figure><p><br></p>`
        );
        setInsertUrl('');
        setInsertLabel('');
        setInsertMode('none');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = () => {
    syncEditorToState();
    const currentHtml = editorRef.current?.innerHTML ?? '';
    const finalHtmlEn = docLang === 'en' ? currentHtml : htmlEn;
    const finalHtmlBn = docLang === 'bn' ? currentHtml : htmlBn;

    const plainEn = stripTagsToText(finalHtmlEn);
    const plainBn = stripTagsToText(finalHtmlBn);
    const wordCount = Math.max(
      1,
      (plainEn + ' ' + plainBn).trim().split(/\s+/).filter(Boolean).length
    );
    const readMinutes = Math.max(2, Math.round(wordCount / 150));
    const ch = chapters.find((c) => c.id === relatedChapterId) ?? chapters[0];
    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const validRefs = referenceRows
      .map((r) => ({ text: r.text.trim(), url: r.url.trim() }))
      .filter((r) => r.text.length > 0);

    if (validRefs.length === 0) {
      setErrorNotice(
        isBn
          ? 'প্রকাশের আগে কমপক্ষে একটি তথ্যসূত্র (References) যোগ করুন (ইংরেজি/মূল ভাষায়, বাংলা অনুবাদ লাগবে না)।'
          : 'At least one Reference is required before publishing (keep in English/original form, no Bangla translation needed).'
      );
      setTimeout(() => setErrorNotice(''), 5000);
      return;
    }
    setErrorNotice('');
    const parsedRefs = validRefs.map((r) => r.text);
    const parsedRefUrls = validRefs.map((r) => r.url);

    const id = editingId ?? `post-${Date.now()}`;
    const post: BlogPost = {
      id,
      date: new Date().toISOString().slice(0, 10),
      readMinutes,
      category,
      series,
      title: titleEn.trim() || titleBn.trim() || 'Untitled Evolution Document',
      titleBn: titleBn.trim() || titleEn.trim() || 'নতুন বিবর্তন প্রবন্ধ',
      excerpt:
        excerptEn.trim() ||
        plainEn.slice(0, 150) ||
        'Written in the Document Studio.',
      excerptBn:
        excerptBn.trim() ||
        plainBn.slice(0, 150) ||
        'ডকুমেন্ট স্টুডিওতে লেখা প্রবন্ধ।',
      paragraphs: plainEn ? [plainEn] : [],
      paragraphsBn: plainBn ? [plainBn] : [],
      htmlEn: finalHtmlEn,
      htmlBn: finalHtmlBn,
      authorId: actor.id,
      authorName: actor.name,
      status: actor.role === 'admin' ? 'approved' : 'pending',
      references: parsedRefs,
      referenceUrls: parsedRefUrls,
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
          ? 'প্রবন্ধটি প্রকাশিত হয়েছে!'
          : 'Published live to Evolution Blog!'
        : isBn
          ? 'প্রবন্ধটি অ্যাডমিনের অনুমোদনের জন্য পাঠানো হয়েছে!'
          : 'Submitted for Admin approval!'
    );
    setTimeout(() => setSavedNotice(''), 4000);
  };

  const loadForEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setCategory(post.category);
    setSeries(post.series ?? 'myth-vs-science');
    setTitleEn(post.title);
    setTitleBn(post.titleBn);
    setExcerptEn(post.excerpt);
    setExcerptBn(post.excerptBn);
    setRelatedChapterId(post.relatedChapterId);
    setTagsText(post.tags.join(', '));
    setReferenceRows(
      post.references && post.references.length > 0
        ? post.references.map((txt, idx) => ({
          text: txt,
          url: post.referenceUrls?.[idx] ?? '',
        }))
        : [{ text: '', url: '' }]
    );
    setErrorNotice('');
    const nextEn =
      post.htmlEn ??
      (post.paragraphs.length > 0
        ? post.paragraphs.map((p) => `<p>${p}</p>`).join('')
        : '<p></p>');
    const nextBn =
      post.htmlBn ??
      (post.paragraphsBn.length > 0
        ? post.paragraphsBn.map((p) => `<p>${p}</p>`).join('')
        : '<p></p>');
    setHtmlEn(nextEn);
    setHtmlBn(nextBn);
    if (editorRef.current) {
      editorRef.current.innerHTML = docLang === 'bn' ? nextBn : nextEn;
    }
    setTab('editor');
  };

  const resetBlankDoc = () => {
    setEditingId(null);
    setTitleEn('');
    setTitleBn('');
    setExcerptEn('');
    setExcerptBn('');
    setReferenceRows([{ text: '', url: '' }]);
    setErrorNotice('');
    setHtmlEn('<p></p>');
    setHtmlBn('<p></p>');
    if (editorRef.current) {
      editorRef.current.innerHTML = '<p></p>';
    }
  };

  const activePlain = stripTagsToText(docLang === 'bn' ? htmlBn : htmlEn);
  const activeWords = activePlain ? activePlain.split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-6 space-y-4">
      {/* Top Google Docs-Style Header Bar */}
      <div className="surface-card rounded-[14px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
            title={isBn ? 'হোম পেজ' : 'Back to Home'}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
          </button>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent)] text-[var(--on-accent)]">
            <FileText className="h-4 w-4" strokeWidth={1.7} />
          </div>

          <div className="min-w-0">
            <input
              type="text"
              value={docLang === 'bn' ? titleBn : titleEn}
              onChange={(e) =>
                docLang === 'bn' ? setTitleBn(e.target.value) : setTitleEn(e.target.value)
              }
              placeholder={
                docLang === 'bn'
                  ? 'শিরোনামহীন প্রবন্ধ (বাংলা)...'
                  : 'Untitled Evolution Document...'
              }
              className="w-full max-w-[360px] bg-transparent text-sm font-medium text-[var(--ink-primary)] outline-none border-b border-transparent focus:border-[var(--accent)]"
            />
            <div className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
              <span>
                {mode === 'admin'
                  ? isBn
                    ? 'অ্যাডমিন ডকুমেন্ট এডিটর'
                    : 'Admin Document Studio'
                  : isBn
                    ? 'ব্লগার ডকুমেন্ট এডিটর'
                    : 'Blogger Document Studio'}
              </span>
              {savedNotice && (
                <span className="font-medium text-[var(--semantic-pos)]">· {savedNotice}</span>
              )}
              {errorNotice && (
                <span className="font-medium text-[var(--semantic-neg)]">· {errorNotice}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* English / Bangla Document Sheet Switcher */}
          <div className="inline-flex rounded-[8px] bg-[var(--bg-raised)] p-0.5 hairline-all text-xs">
            <button
              type="button"
              onClick={() => {
                syncEditorToState();
                setDocLang('en');
              }}
              className="rounded-[6px] px-2.5 py-1 font-medium"
              style={
                docLang === 'en'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              English Sheet
            </button>
            <button
              type="button"
              onClick={() => {
                syncEditorToState();
                setDocLang('bn');
              }}
              className="rounded-[6px] px-2.5 py-1 font-medium"
              style={
                docLang === 'bn'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--ink-primary)' }
                  : { color: 'var(--ink-muted)' }
              }
            >
              বাংলা সংস্করণ
            </button>
          </div>

          {actor.role === 'admin' && (
            <>
              <button
                type="button"
                onClick={() => setTab((t) => (t === 'chapters' ? 'editor' : 'chapters'))}
                className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 text-xs font-medium"
                style={
                  tab === 'chapters'
                    ? {
                        backgroundColor: 'var(--accent)',
                        color: 'var(--on-accent)',
                      }
                    : {
                        backgroundColor: 'var(--bg-raised)',
                        color: 'var(--ink-primary)',
                      }
                }
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{isBn ? 'অধ্যায় CMS' : 'Chapters CMS'}</span>
              </button>

              <button
                type="button"
                onClick={() => setTab((t) => (t === 'analytics' ? 'editor' : 'analytics'))}
                className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-primary)]"
              >
                <BarChart3 className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {tab === 'analytics'
                    ? isBn
                      ? 'এডিটর'
                      : 'Back to Doc'
                    : isBn
                      ? 'রিডিং ট্র্যাকার'
                      : 'Reading Tracker'}
                </span>
              </button>
            </>
          )}

          {editingId && (
            <button
              type="button"
              onClick={resetBlankDoc}
              className="btn-transition h-9 rounded-[8px] border border-[var(--hairline)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
            >
              {isBn ? '+ নতুন ডক' : '+ New Doc'}
            </button>
          )}

          <button
            type="button"
            onClick={handlePublish}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>
              {actor.role === 'admin'
                ? editingId
                  ? isBn
                    ? 'আপডেট ও প্রকাশ'
                    : 'Update & Publish'
                  : isBn
                    ? 'প্রকাশ করো'
                    : 'Publish'
                : isBn
                  ? 'অনুমোদনে পাঠাও'
                  : 'Submit for Approval'}
            </span>
          </button>
        </div>
      </div>

      {tab === 'chapters' ? (
        <div className="surface-card rounded-[16px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
            <div>
              <h2 className="font-display text-lg text-[var(--ink-primary)]">
                {isBn
                  ? `ডাইনামিক অধ্যায় CMS (${isBn ? 'বাংলা' : 'English'} সংস্করণ)`
                  : `Dynamic Chapters CMS (${lang.toUpperCase()})`}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {dbMode === 'api'
                  ? isBn
                    ? 'সব পরিবর্তন সরাসরি SQLite ডেটাবেজে সংরক্ষিত হবে।'
                    : 'Changes save directly into the SQLite database and update all textbook views live.'
                  : isBn
                    ? 'সেভ করতে ডাইনামিক সার্ভার (`npm run server`) চালু রাখুন।'
                    : 'Start the API server (`npm run server`) to save live database edits.'}
              </p>
            </div>
            <select
              aria-label="Select chapter to edit"
              value={cmsChapterId}
              onChange={(e) => {
                setCmsChapterId(e.target.value);
                setCmsNotice('');
              }}
              className="h-9 max-w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)]"
            >
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.trackId.toUpperCase()} · {String(ch.number).padStart(2, '0')} · {ch.shortTitle}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[var(--ink-secondary)]">Title</span>
              <input
                type="text"
                value={cmsTitle}
                onChange={(e) => setCmsTitle(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[var(--ink-secondary)]">Short Sidebar Title</span>
              <input
                type="text"
                value={cmsShortTitle}
                onChange={(e) => setCmsShortTitle(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)]"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[var(--ink-secondary)]">Difficulty Level</span>
              <select
                value={cmsLevel}
                onChange={(e) =>
                  setCmsLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')
                }
                className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)]"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-[var(--ink-secondary)]">Estimated Minutes</span>
              <input
                type="number"
                min={1}
                max={120}
                value={cmsMinutes}
                onChange={(e) => setCmsMinutes(Number(e.target.value) || 10)}
                className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)]"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Subtitle</span>
            <textarea
              rows={2}
              value={cmsSubtitle}
              onChange={(e) => setCmsSubtitle(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-2.5 text-xs text-[var(--ink-primary)]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Analogy Title</span>
            <input
              type="text"
              value={cmsAnalogyTitle}
              onChange={(e) => setCmsAnalogyTitle(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Analogy Story</span>
            <textarea
              rows={3}
              value={cmsAnalogyStory}
              onChange={(e) => setCmsAnalogyStory(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-2.5 text-xs text-[var(--ink-primary)]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Key Takeaway</span>
            <input
              type="text"
              value={cmsAnalogyTakeaway}
              onChange={(e) => setCmsAnalogyTakeaway(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">Core Concept Summary</span>
            <textarea
              rows={3}
              value={cmsSummary}
              onChange={(e) => setCmsSummary(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-2.5 text-xs text-[var(--ink-primary)]"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-[var(--accent-ink)]">{cmsNotice}</span>
            <button
              type="button"
              disabled={cmsSaving || !updateChapterContent}
              onClick={async () => {
                if (!updateChapterContent) return;
                setCmsSaving(true);
                setCmsNotice('');
                const res = await updateChapterContent(cmsChapterId, lang, {
                  title: cmsTitle,
                  shortTitle: cmsShortTitle,
                  subtitle: cmsSubtitle,
                  estimatedMinutes: cmsMinutes,
                  level: cmsLevel,
                  analogyTitle: cmsAnalogyTitle,
                  analogyStory: cmsAnalogyStory,
                  analogyKeyTakeaway: cmsAnalogyTakeaway,
                  coreSummary: cmsSummary,
                });
                setCmsSaving(false);
                setCmsNotice(
                  res.ok
                    ? isBn
                      ? 'ডেটাবেজে সফলভাবে সংরক্ষিত হয়েছে।'
                      : 'Saved directly to SQLite database.'
                    : res.error ?? 'Save failed.'
                );
              }}
              className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{cmsSaving ? 'Saving...' : isBn ? 'ডেটাবেজে সেভ করো' : 'Save Chapter to DB'}</span>
            </button>
          </div>
        </div>
      ) : tab === 'editor' ? (
        <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
          {/* Google Docs Main Workspace */}
          <div className="space-y-3 lg:col-span-9">
            {/* Sticky Google Docs Pill Formatting Toolbar */}
            <div className="sticky top-[68px] z-20 rounded-full surface-card px-3 py-1.5 flex flex-wrap items-center gap-1 shadow-[0_6px_20px_-8px_rgba(0,0,0,0.18)]">
              <button
                type="button"
                onClick={() => execFormat('undo')}
                title="Undo"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('redo')}
                title="Redo"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>

              <span className="mx-1 h-4 w-px bg-[var(--hairline-strong)]" />

              {/* Paragraph / Heading Style Dropdown */}
              <select
                aria-label="Text style"
                defaultValue="P"
                onChange={(e) => execFormat('formatBlock', e.target.value)}
                className="h-7 rounded-[6px] bg-transparent px-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)] outline-none"
              >
                <option value="P">Normal text</option>
                <option value="H1">Heading 1</option>
                <option value="H2">Heading 2</option>
                <option value="H3">Heading 3</option>
                <option value="BLOCKQUOTE">Quote</option>
              </select>

              <span className="mx-1 h-4 w-px bg-[var(--hairline-strong)]" />

              <button
                type="button"
                onClick={() => execFormat('bold')}
                title="Bold"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <Bold className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => execFormat('italic')}
                title="Italic"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <Italic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('underline')}
                title="Underline"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <Underline className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('strikeThrough')}
                title="Strikethrough"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <Strikethrough className="h-3.5 w-3.5" />
              </button>

              <label
                title="Text color"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <Palette className="h-3.5 w-3.5" />
                <input
                  type="color"
                  className="sr-only"
                  onChange={(e) => execFormat('foreColor', e.target.value)}
                />
              </label>

              <label
                title="Highlight color"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <Highlighter className="h-3.5 w-3.5" />
                <input
                  type="color"
                  defaultValue="#fef08a"
                  className="sr-only"
                  onChange={(e) => execFormat('hiliteColor', e.target.value)}
                />
              </label>

              <span className="mx-1 h-4 w-px bg-[var(--hairline-strong)]" />

              <button
                type="button"
                onClick={() => execFormat('insertUnorderedList')}
                title="Bulleted list"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('insertOrderedList')}
                title="Numbered list"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <ListOrdered className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => execFormat('justifyLeft')}
                title="Align left"
                className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('justifyCenter')}
                title="Align center"
                className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => execFormat('justifyRight')}
                title="Align right"
                className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <AlignRight className="h-3.5 w-3.5" />
              </button>

              <span className="mx-1 h-4 w-px bg-[var(--hairline-strong)]" />

              {/* Insert Hyperlink / Photo / Video */}
              <button
                type="button"
                onClick={() => setInsertMode((m) => (m === 'link' ? 'none' : 'link'))}
                title="Insert hyperlink"
                className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <Link2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="hidden md:inline">{isBn ? 'লিংক' : 'Link'}</span>
              </button>

              <button
                type="button"
                onClick={() => setInsertMode((m) => (m === 'image' ? 'none' : 'image'))}
                title="Insert photo"
                className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="hidden md:inline">{isBn ? 'ছবি' : 'Photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => setInsertMode((m) => (m === 'video' ? 'none' : 'video'))}
                title="Insert video link or YouTube embed"
                className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <Video className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="hidden md:inline">{isBn ? 'ভিডিও' : 'Video'}</span>
              </button>

              <button
                type="button"
                onClick={() => setInsertMode((m) => (m === 'lab' ? 'none' : 'lab'))}
                title="Insert live interactive simulator inside article"
                className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]"
              >
                <FlaskConical className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="hidden md:inline">{isBn ? 'লাইভ ল্যাব' : 'Insert Lab'}</span>
              </button>

              <button
                type="button"
                onClick={() => execFormat('removeFormat')}
                title="Clear formatting"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-raised)]"
              >
                <Eraser className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Inline Insert Popover Bar (Link / Photo / Video / Interactive Lab) */}
            {insertMode === 'lab' && (
              <div className="surface-card rounded-[12px] p-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-[var(--ink-secondary)]">
                  {isBn ? 'প্রবন্ধে লাইভ ল্যাব যুক্ত করুন:' : 'Embed live simulator at cursor:'}
                </span>
                {[
                  { key: 'primate-tree', label: 'Primate Common Ancestor Tree' },
                  { key: 'ltee', label: 'Lenski LTEE (75,000 Gen)' },
                  { key: 'wright-fisher', label: 'Natural Selection & Drift' },
                  { key: 'antibiotic-resistance', label: 'Antibiotic Resistance' },
                  { key: 'dna-typos', label: 'DNA Typo Tree' },
                ].map((lab) => (
                  <button
                    key={lab.key}
                    type="button"
                    onClick={() => {
                      insertHtmlAtCursor(`<p>[lab:${lab.key}]</p><p><br></p>`);
                      setInsertMode('none');
                    }}
                    className="btn-transition rounded-[7px] bg-[var(--accent-soft)] px-2.5 py-1 font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-raised)]"
                  >
                    + {lab.label}
                  </button>
                ))}
              </div>
            )}
            {insertMode !== 'none' && insertMode !== 'lab' && (
              <form
                onSubmit={handleInsertSubmit}
                className="surface-card rounded-[12px] p-3 flex flex-wrap items-center gap-2"
              >
                <input
                  type="url"
                  value={insertUrl}
                  onChange={(e) => setInsertUrl(e.target.value)}
                  placeholder={
                    insertMode === 'image'
                      ? 'https://... image URL'
                      : insertMode === 'video'
                        ? 'https://youtube.com/watch?v=... or video URL'
                        : 'https://... hyperlink URL'
                  }
                  className="h-8 min-w-[200px] flex-1 rounded-[7px] bg-[var(--bg-raised)] px-2.5 text-xs text-[var(--ink-primary)] hairline-all"
                />
                <input
                  type="text"
                  value={insertLabel}
                  onChange={(e) => setInsertLabel(e.target.value)}
                  placeholder={
                    insertMode === 'image'
                      ? isBn
                        ? 'ছবির ক্যাপশন...'
                        : 'Photo caption (optional)...'
                      : isBn
                        ? 'লিংকের লেখা...'
                        : 'Link label / caption...'
                  }
                  className="h-8 min-w-[160px] flex-1 rounded-[7px] bg-[var(--bg-raised)] px-2.5 text-xs text-[var(--ink-primary)] hairline-all"
                />
                {insertMode === 'image' && (
                  <label className="cursor-pointer rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-deep)]">
                    {isBn ? 'ফাইল আপলোড' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => handleImageFileUpload(e.target.files?.[0])}
                    />
                  </label>
                )}
                <button
                  type="submit"
                  className="h-8 rounded-[7px] px-3 text-xs font-medium"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                >
                  {isBn ? 'বসাও' : 'Insert'}
                </button>
              </form>
            )}

            {/* Centered Google Docs Desk + A4 Paper Sheet */}
            <div className="rounded-[16px] bg-[var(--bg-deep)] p-4 sm:p-8 border border-[var(--hairline)]">
              <div className="mx-auto max-w-[816px] rounded-[8px] bg-[var(--bg-card)] px-6 py-8 sm:px-14 sm:py-12 shadow-[0_2px_12px_rgba(0,0,0,0.08)] border border-[var(--hairline)] space-y-5">
                {/* Document Metadata Pills on Paper Top */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)] pb-3 border-b border-[var(--hairline)]">
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as 'evolution' | 'bioinformatics')
                    }
                    className="rounded bg-[var(--bg-raised)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)] hairline-all"
                  >
                    <option value="evolution">Evolution Blog</option>
                    <option value="bioinformatics">Bioinformatics Archive</option>
                  </select>
                  <select
                    value={series}
                    onChange={(e) => setSeries(e.target.value as BlogSeries)}
                    className="rounded bg-[var(--bg-raised)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)] hairline-all"
                  >
                    <option value="myth-vs-science">Myth vs Science</option>
                    <option value="evolution-in-real-life">Evolution in Real Life</option>
                    <option value="cs-meets-biology">CS Meets Biology</option>
                    <option value="paper-breakdowns">Paper Breakdowns</option>
                  </select>
                  <select
                    value={relatedChapterId}
                    onChange={(e) => setRelatedChapterId(e.target.value)}
                    className="rounded bg-[var(--bg-raised)] px-2 py-1 text-xs text-[var(--ink-primary)] hairline-all"
                  >
                    {chapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.shortTitle}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="Tags..."
                    className="flex-1 min-w-[120px] rounded bg-[var(--bg-raised)] px-2 py-1 text-xs text-[var(--ink-primary)] hairline-all"
                  />
                </div>

                {/* Paper Headline */}
                <input
                  type="text"
                  value={docLang === 'bn' ? titleBn : titleEn}
                  onChange={(e) =>
                    docLang === 'bn' ? setTitleBn(e.target.value) : setTitleEn(e.target.value)
                  }
                  placeholder={
                    docLang === 'bn'
                      ? 'এখানে প্রবন্ধের শিরোনাম লিখুন...'
                      : 'Document Title...'
                  }
                  className="w-full bg-transparent font-display text-2xl sm:text-3xl text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)]"
                />

                {/* Paper Subtitle / Lead Excerpt */}
                <input
                  type="text"
                  value={docLang === 'bn' ? excerptBn : excerptEn}
                  onChange={(e) =>
                    docLang === 'bn'
                      ? setExcerptBn(e.target.value)
                      : setExcerptEn(e.target.value)
                  }
                  placeholder={
                    docLang === 'bn'
                      ? 'এক লাইনের সংক্ষিপ্ত পরিচিতি (ঐচ্ছিক)...'
                      : 'One-sentence summary / lead subtitle (optional)...'
                  }
                  className="w-full bg-transparent text-sm text-[var(--ink-secondary)] outline-none border-b border-[var(--hairline)] pb-3 placeholder:text-[var(--ink-muted)]"
                />

                {/* Live Google Docs WYSIWYG ContentEditable Canvas */}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={syncEditorToState}
                  aria-label="Document body editor"
                  className="gdocs-prose min-h-[420px] text-[15px] text-[var(--ink-primary)] outline-none"
                />

                {/* Required Numbered References Section with Hyperlink Option (English / Original only) */}
                <div className="pt-4 border-t border-[var(--hairline)] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--ink-primary)]">
                      References <span className="text-[var(--semantic-neg)]">*</span>
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      {isBn
                        ? 'আবশ্যক · ইংরেজি/মূল ভাষায় লিখুন (বাংলা অনুবাদের প্রয়োজন নেই)'
                        : 'Required · Keep citations in original English (no Bangla translation needed)'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {referenceRows.map((row, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] p-2"
                      >
                        <span className="font-code text-xs font-medium text-[var(--accent-ink)] shrink-0 px-1.5">
                          [{idx + 1}]
                        </span>
                        <input
                          type="text"
                          value={row.text}
                          onChange={(e) => {
                            const val = e.target.value;
                            setReferenceRows((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, text: val } : item))
                            );
                            if (errorNotice) setErrorNotice('');
                          }}
                          placeholder="Darwin, C. (1859). On the Origin of Species. John Murray."
                          className="min-w-0 flex-1 rounded-[6px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)] placeholder:text-[var(--ink-muted)]"
                        />
                        <div className="flex items-center gap-1.5 sm:w-56">
                          <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                          <input
                            type="url"
                            value={row.url}
                            onChange={(e) => {
                              const val = e.target.value;
                              setReferenceRows((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, url: val } : item))
                              );
                            }}
                            placeholder="https://doi.org/... (optional link)"
                            className="min-w-0 flex-1 rounded-[6px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent)] placeholder:text-[var(--ink-muted)]"
                          />
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={autoFillingIdx === idx || (!row.url.trim() && !row.text.trim())}
                            onClick={async () => {
                              setAutoFillingIdx(idx);
                              const found = await lookupReferenceCitation(row.url, row.text);
                              setAutoFillingIdx(null);
                              if (found) {
                                setReferenceRows((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? { text: found.citation, url: found.url || item.url }
                                      : item
                                  )
                                );
                                setErrorNotice('');
                              } else {
                                setErrorNotice(
                                  isBn
                                    ? 'DOI বা শিরোনাম থেকে তথ্যসূত্র পাওয়া যায়নি; হাতে লিখে যোগ করুন।'
                                    : 'Could not auto-fill from that DOI or title; enter citation text manually.'
                                );
                                setTimeout(() => setErrorNotice(''), 4000);
                              }
                            }}
                            title="Paste a DOI or paper title and auto-fill English citation via Crossref"
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)] disabled:opacity-40"
                          >
                            <BookOpen className="h-3 w-3 text-[var(--accent)]" />
                            <span>{autoFillingIdx === idx ? '...' : 'Auto-Fill'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              insertHtmlAtCursor(
                                `<a href="#ref-${idx + 1}">[${idx + 1}]</a>&nbsp;`
                              )
                            }
                            title={
                              isBn
                                ? `লেখার ভেতরে [${idx + 1}] সাইটেশন যোগ করুন`
                                : `Insert clickable [${idx + 1}] citation at cursor`
                            }
                            className="rounded-[6px] bg-[var(--accent-soft)] px-2 py-1 font-code text-[11px] font-medium text-[var(--accent-ink)] hover:bg-[var(--bg-card)]"
                          >
                            Cite [{idx + 1}]
                          </button>
                          {referenceRows.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setReferenceRows((prev) => prev.filter((_, i) => i !== idx))
                              }
                              title={isBn ? 'মুছুন' : 'Remove reference'}
                              className="rounded-[6px] p-1 text-[var(--ink-muted)] hover:text-[var(--semantic-neg)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setReferenceRows((prev) => [...prev, { text: '', url: '' }])}
                    className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--accent-soft)]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {isBn ? 'আরও রেফারেন্স যোগ করুন' : 'Add Reference'}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-[var(--hairline)] font-code text-[11px] text-[var(--ink-muted)]">
                  <span>
                    {docLang === 'bn' ? 'বাংলা সংস্করণ' : 'English Edition'} · {activeWords}{' '}
                    {isBn ? 'শব্দ' : 'words'}
                  </span>
                  <span>
                    ~{Math.max(1, Math.round(activeWords / 150))}{' '}
                    {isBn ? 'মিনিট পড়া' : 'min read'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Rail: Submissions & Admin Approval Queue */}
          <aside className="surface-card rounded-[16px] p-4 space-y-3 lg:col-span-3">
            <h3 className="text-xs font-medium text-[var(--ink-muted)] pb-2 hairline-b">
              {actor.role === 'admin'
                ? isBn
                  ? `ব্লগার অনুমোদন (${customPosts.length})`
                  : `Approvals & Posts (${customPosts.length})`
                : isBn
                  ? 'আমার প্রবন্ধসমূহ'
                  : 'My Submissions'}
            </h3>
            {(() => {
              const list =
                actor.role === 'admin'
                  ? customPosts
                  : customPosts.filter(
                    (p) => p.authorId === actor.id || p.authorName === actor.name
                  );
              if (list.length === 0) {
                return (
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    {isBn
                      ? 'ডকুমেন্ট শিটে বাংলা ও ইংরেজিতে লিখে প্রকাশ/জমা দিন।'
                      : 'Write in English and Bangla on the paper sheet, then publish or submit.'}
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
                                : st === 'pending' || st === 'revision_requested'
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
                              : st === 'revision_requested'
                                ? isBn
                                  ? 'সংশোধন প্রয়োজন'
                                  : 'Revision Requested'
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
                        {p.reviewNote && (
                          <div className="rounded-[6px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[11px] text-[var(--semantic-warn)]">
                            <strong>{isBn ? 'অ্যাডমিন নোট: ' : 'Admin Note: '}</strong>
                            {p.reviewNote}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {actor.role === 'admin' && st !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => updatePostStatus(p.id, 'approved', '')}
                              className="rounded bg-[var(--accent)] px-2 py-0.5 font-medium text-[var(--on-accent)]"
                            >
                              {isBn ? 'অনুমোদন' : 'Approve'}
                            </button>
                          )}
                          {actor.role === 'admin' && st === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setRevisionTargetId((cur) => (cur === p.id ? null : p.id));
                                  setRevisionNoteInput(p.reviewNote ?? '');
                                }}
                                className="font-medium text-[var(--semantic-warn)] hover:underline"
                              >
                                {isBn ? 'সংশোধন চান' : 'Request Revision'}
                              </button>
                              <button
                                type="button"
                                onClick={() => updatePostStatus(p.id, 'rejected')}
                                className="font-medium text-[var(--semantic-neg)] hover:underline"
                              >
                                {isBn ? 'বাতিল' : 'Reject'}
                              </button>
                            </>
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
                        {actor.role === 'admin' && revisionTargetId === p.id && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!revisionNoteInput.trim()) return;
                              updatePostStatus(p.id, 'revision_requested', revisionNoteInput.trim());
                              setRevisionTargetId(null);
                              setRevisionNoteInput('');
                            }}
                            className="flex gap-1.5 pt-1"
                          >
                            <input
                              type="text"
                              value={revisionNoteInput}
                              onChange={(e) => setRevisionNoteInput(e.target.value)}
                              placeholder={
                                isBn ? 'সংশোধন নোট লিখুন...' : 'Feedback note for author...'
                              }
                              className="min-w-0 flex-1 rounded border border-[var(--hairline)] bg-[var(--bg-card)] px-2 py-1 text-[11px] text-[var(--ink-primary)]"
                            />
                            <button
                              type="submit"
                              className="rounded bg-[var(--accent)] px-2 py-1 text-[11px] font-medium text-[var(--on-accent)]"
                            >
                              Send
                            </button>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </aside>
        </div>
      ) : (
        /* Tab 2: Reading Track Viewer & Engagement */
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

      {mode === 'admin' && (actor.role === 'admin' || (actor.role as string) === 'reviewer') && (
        <div className="space-y-5">
          <AdminBlogsQueue />
          <AdminReportsQueue />
        </div>
      )}
    </div>
  );
}
