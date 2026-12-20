import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Brain,
  Flag,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  Send,
  ShieldAlert,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  apiAddPostComment,
  apiCreatePost,
  apiCreateReport,
  apiDeleteComment,
  apiDeletePost,
  apiFetchPostComments,
  apiFetchPostsFeed,
  apiToggleFollowHandle,
  apiTogglePostReaction,
  apiUploadPostImage,
  apiUploadPostReel,
} from '../db/apiClient';
import {
  TOPIC_TAG_OPTIONS,
  normalizePostBodyLength,
  type SocialComment,
  type SocialFeedTab,
  type SocialPost,
  type SocialPostKind,
  type SocialReactionKind,
} from '../types/social';
import type { ProofSectionTab } from './EvolutionProofView';
import { YouTubeEmbed, parseYouTubeUrl } from './YouTubeEmbed';

interface SocialFeedViewProps {
  onGoHome: () => void;
  onOpenProfile: (handle: string) => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenProof: (tab?: ProofSectionTab) => void;
  onOpenAuth: () => void;
  onOpenPaper?: (paperId: string) => void;
}

const MAX_BODY_CHARS = 1000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REEL_BYTES = 50 * 1024 * 1024;
const MAX_REEL_SECONDS = 60;
const ALLOWED_REEL_TYPES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[parts.length - 1][0]}`;
}

export function SocialFeedView({
  onGoHome,
  onOpenProfile,
  onSelectChapter,
  onOpenProof,
  onOpenAuth,
  onOpenPaper,
}: SocialFeedViewProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { actor, dbMode } = useAuth();

  const [activeTab, setActiveTab] = useState<SocialFeedTab>('latest');
  const [selectedTopic, setSelectedTopic] = useState<string>('drift');

  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Composer state
  const [composerKind, setComposerKind] = useState<SocialPostKind>('thought');
  const [composerBody, setComposerBody] = useState('');
  const [composerTags, setComposerTags] = useState<string[]>(['drift']);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [uploadedMediaKey, setUploadedMediaKey] = useState<string | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [posting, setPosting] = useState(false);
  const [composerError, setComposerError] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);
  const reelInputRef = useRef<HTMLInputElement>(null);
  const [uploadingReel, setUploadingReel] = useState(false);

  // Comments state keyed by postId
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, SocialComment[]>>({});
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const [replyTarget, setReplyTarget] = useState<{ postId: string; parentId: string; handle: string } | null>(null);

  // Report modal state
  const [reportTarget, setReportTarget] = useState<{ postId?: string; commentId?: string } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportFeedback, setReportFeedback] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const loadFeed = async (reset = true, cursorOverride?: string | null) => {
    if (reset) setLoading(true);
    else setLoadingMore(true);

    try {
      if (dbMode === 'api') {
        const res = await apiFetchPostsFeed({
          tab: activeTab,
          topic: activeTab === 'topic' ? selectedTopic : undefined,
          cursor: reset ? null : cursorOverride ?? nextCursor,
          limit: 15,
        });
        if (res) {
          setPosts((prev) => (reset ? res.items : [...prev, ...res.items]));
          setNextCursor(res.nextCursor);
          setHasMore(res.hasMore);
          return;
        }
      }
      if (reset) {
        setPosts([]);
        setNextCursor(null);
        setHasMore(false);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadFeed(true, null);
  }, [activeTab, selectedTopic, dbMode, actor.id]);

  const toggleComposerTag = (tag: string) => {
    setComposerTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 5)
    );
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setComposerError('');
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setComposerError(
        isBn
          ? 'শুধু JPEG, PNG, WebP অথবা GIF ছবি আপলোড করা যাবে।'
          : 'Only JPEG, PNG, WebP, or GIF images are allowed.'
      );
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setComposerError(
        isBn
          ? 'ছবির আকার সর্বোচ্চ ৫ মেগাবাইট হতে পারবে।'
          : 'Image must be 5 MB or smaller.'
      );
      return;
    }

    setUploadingImage(true);
    try {
      const res = await apiUploadPostImage(file);
      if (!res.ok || !res.mediaKey) {
        setComposerError(
          res.error ?? (isBn ? 'ছবি আপলোড করা যায়নি।' : 'Could not upload image.')
        );
        return;
      }
      setUploadedMediaKey(res.mediaKey);
      setUploadedPreviewUrl(res.url ?? null);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleReelPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setComposerError('');
    if (!ALLOWED_REEL_TYPES.has(file.type)) {
      setComposerError(
        isBn ? 'শুধু MP4 অথবা WebM ভিডিও আপলোড করা যাবে।' : 'Only MP4 or WebM videos are allowed.'
      );
      return;
    }
    if (file.size > MAX_REEL_BYTES) {
      setComposerError(
        isBn ? 'ভিডিওর আকার সর্বোচ্চ ৫০ মেগাবাইট হতে পারবে।' : 'Reel must be 50 MB or smaller.'
      );
      return;
    }

    // Client-side duration hint (server enforces the real limit)
    const objectUrl = URL.createObjectURL(file);
    const duration = await new Promise<number>((resolve) => {
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.onloadedmetadata = () => resolve(probe.duration);
      probe.onerror = () => resolve(0);
      probe.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);
    if (duration > MAX_REEL_SECONDS + 0.5) {
      setComposerError(
        isBn ? 'রিলের দৈর্ঘ্য সর্বোচ্চ ৬০ সেকেন্ড হতে পারবে।' : 'Reels must be 60 seconds or shorter.'
      );
      return;
    }

    setUploadingReel(true);
    try {
      const res = await apiUploadPostReel(file);
      if (!res.ok || !res.mediaKey) {
        setComposerError(
          res.error ?? (isBn ? 'ভিডিও আপলোড করা যায়নি।' : 'Could not upload reel.')
        );
        return;
      }
      setUploadedMediaKey(res.mediaKey);
      setUploadedPreviewUrl(res.url ?? null);
    } finally {
      setUploadingReel(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    setComposerError('');

    const cleanBody = composerBody.trim();
    if (!cleanBody && composerKind === 'thought') {
      setComposerError(isBn ? 'পোস্টের লেখা লিখুন।' : 'Please write something first.');
      return;
    }
    if (composerKind === 'meme' && !uploadedMediaKey) {
      setComposerError(
        isBn ? 'মিম পোস্ট করতে একটি ছবি আপলোড করুন।' : 'Upload an image for your meme post.'
      );
      return;
    }
    if (composerKind === 'reel' && !uploadedMediaKey) {
      setComposerError(
        isBn ? 'রিল পোস্ট করতে একটি ভিডিও আপলোড করুন।' : 'Upload a video for your reel post.'
      );
      return;
    }
    if (composerKind === 'video_link' && !parseYouTubeUrl(youtubeUrl)) {
      setComposerError(
        isBn
          ? 'একটি বৈধ YouTube লিংক দিন (youtube.com বা youtu.be)।'
          : 'Enter a valid YouTube link (youtube.com or youtu.be).'
      );
      return;
    }

    setPosting(true);
    try {
      const res = await apiCreatePost({
        kind: composerKind,
        body: cleanBody,
        mediaKey: composerKind === 'meme' || composerKind === 'reel' ? uploadedMediaKey : null,
        youtubeUrl: composerKind === 'video_link' ? youtubeUrl.trim() : null,
        topicTags: composerTags,
      });
      if (!res.ok || !res.post) {
        setComposerError(
          res.error ??
            (isBn
              ? 'পোস্ট করা যায়নি। একটু পরে আবার চেষ্টা করুন।'
              : 'Could not publish post. Please try again.')
        );
        return;
      }
      setPosts((prev) => [res.post!, ...prev]);
      setComposerBody('');
      setYoutubeUrl('');
      setUploadedMediaKey(null);
      setUploadedPreviewUrl(null);
      setComposerKind('thought');
    } finally {
      setPosting(false);
    }
  };

  const handleToggleReaction = async (postId: string, kind: SocialReactionKind) => {
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const res = await apiTogglePostReaction(postId, kind);
    if (!res.ok) return;
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const already = post.myReactions.includes(kind);
        const nextActive = res.active ?? !already;
        const nextMy = nextActive
          ? Array.from(new Set([...post.myReactions, kind]))
          : post.myReactions.filter((r) => r !== kind);
        return {
          ...post,
          myReactions: nextMy,
          counts: res.counts ?? {
            ...post.counts,
            [kind]: Math.max(0, post.counts[kind] + (nextActive ? 1 : -1)),
          },
        };
      })
    );
  };

  const handleToggleFollow = async (targetHandle: string) => {
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const res = await apiToggleFollowHandle(targetHandle);
    if (!res.ok) return;
    setPosts((prev) =>
      prev.map((post) =>
        post.author.handle === targetHandle
          ? {
              ...post,
              author: {
                ...post.author,
                isFollowing: res.following ?? !post.author.isFollowing,
              },
            }
          : post
      )
    );
  };

  const handleDeletePost = async (postId: string) => {
    const res = await apiDeletePost(postId);
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  };

  const handleOpenComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    const list = await apiFetchPostComments(postId);
    setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
  };

  const handleSubmitComment = async (postId: string) => {
    if (actor.role === 'visitor') {
      onOpenAuth();
      return;
    }
    const text = (commentDraft[postId] ?? '').trim();
    if (!text) return;
    const parentId =
      replyTarget && replyTarget.postId === postId ? replyTarget.parentId : null;
    const res = await apiAddPostComment(postId, text, parentId);
    if (!res.ok || !res.comment) return;

    const refreshed = await apiFetchPostComments(postId);
    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: refreshed.length > 0 ? refreshed : [...(prev[postId] ?? []), res.comment!],
    }));
    setCommentDraft((prev) => ({ ...prev, [postId]: '' }));
    setReplyTarget(null);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, counts: { ...p.counts, comments: p.counts.comments + 1 } }
          : p
      )
    );
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    const res = await apiDeleteComment(commentId);
    if (!res.ok) return;
    const refreshed = await apiFetchPostComments(postId);
    setCommentsByPost((prev) => ({ ...prev, [postId]: refreshed }));
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, counts: { ...p.counts, comments: Math.max(0, p.counts.comments - 1) } }
          : p
      )
    );
  };

  const handleOpenRelatedLesson = (post: SocialPost) => {
    const hook = post.relatedLesson;
    if (!hook) return;
    if (hook.kind === 'myth') onOpenProof('myths');
    else if (hook.kind === 'evidence') onOpenProof('evidence');
    else onSelectChapter(hook.ref);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !reportReason.trim()) return;
    setReportSubmitting(true);
    try {
      const res = await apiCreateReport({
        postId: reportTarget.postId,
        commentId: reportTarget.commentId,
        reason: reportReason.trim(),
      });
      if (res.ok) {
        setReportFeedback(
          res.autoHidden
            ? isBn
              ? 'রিপোর্ট গ্রহণ করা হয়েছে। অতিরিক্ত রিপোর্টের কারণে পোস্টটি পর্যালোচনার জন্য লুকানো হয়েছে।'
              : 'Report received. The post has been hidden pending moderator review.'
            : isBn
              ? 'রিপোর্ট জমা হয়েছে। ধন্যবাদ!'
              : 'Report submitted for moderator review.'
        );
        setReportReason('');
      } else {
        setReportFeedback(
          res.error ?? (isBn ? 'রিপোর্ট জমা দেওয়া যায়নি।' : 'Could not submit report.')
        );
      }
    } finally {
      setReportSubmitting(false);
    }
  };

  const renderCommentNode = (postId: string, cmt: SocialComment, depth: number) => {
    const clampedDepth = Math.min(4, depth);
    const isCommentOwner = actor.role !== 'visitor' && (actor.id === cmt.author.id || actor.role === 'admin');
    return (
      <div
        key={cmt.id}
        className="space-y-2"
        style={{ marginLeft: clampedDepth > 0 ? 18 : 0 }}
      >
        <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 py-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => cmt.author.handle && onOpenProfile(cmt.author.handle)}
                className="font-medium text-[var(--ink-primary)] hover:underline"
              >
                {cmt.author.displayName}
              </button>
              {cmt.author.handle && (
                <span className="font-code text-[var(--ink-muted)]">@{cmt.author.handle}</span>
              )}
              <span className="text-[var(--ink-muted)]">{cmt.createdAt.slice(0, 10)}</span>
            </div>
            <div className="flex items-center gap-2">
              {clampedDepth < 4 && actor.role !== 'visitor' && (
                <button
                  type="button"
                  onClick={() =>
                    setReplyTarget({
                      postId,
                      parentId: cmt.id,
                      handle: cmt.author.handle || cmt.author.displayName,
                    })
                  }
                  className="font-medium text-[var(--accent-ink)] hover:underline"
                >
                  {isBn ? 'উত্তর' : 'Reply'}
                </button>
              )}
              {isCommentOwner && (
                <button
                  type="button"
                  onClick={() => handleDeleteComment(postId, cmt.id)}
                  aria-label={isBn ? 'মন্তব্য মুছুন' : 'Delete comment'}
                  className="text-[var(--ink-muted)] hover:text-[var(--semantic-neg)]"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.7} />
                </button>
              )}
            </div>
          </div>
          {/* Always render user comment body strictly as plain text */}
          <p className="whitespace-pre-wrap break-words text-xs sm:text-[13px] text-[var(--ink-secondary)]">
            {cmt.body}
          </p>
        </div>

        {Array.isArray(cmt.replies) &&
          cmt.replies.map((reply) => renderCommentNode(postId, reply, clampedDepth + 1))}
      </div>
    );
  };

  const tabs: Array<{ id: SocialFeedTab; en: string; bn: string }> = [
    { id: 'for-you', en: 'For you', bn: 'আপনার জন্য' },
    { id: 'following', en: 'Following', bn: 'অনুসরণ' },
    { id: 'latest', en: 'Latest', bn: 'সর্বশেষ' },
    { id: 'topic', en: 'Topic', bn: 'বিষয়' },
  ];

  return (
    <div className="mx-auto w-full max-w-[780px] px-2.5 py-4 sm:px-6 sm:py-7 space-y-5">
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
            {isBn ? 'কমিউনিটি ফিড' : 'Community Feed'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'বিজ্ঞান ভাবনা, মিম, ও যাচাইকৃত YouTube ভিডিও শেয়ার করুন। প্রতিটি ট্যাগে রয়েছে সম্পর্কিত পাঠের লিংক।'
              : 'Share thoughts, science memes, and verified YouTube videos linked straight back to chapters and myths.'}
          </p>
        </div>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleCreatePost}
        className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3.5"
      >
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleImagePick}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            {(
              [
                { id: 'thought' as const, en: 'Thought', bn: 'ভাবনা', icon: MessageSquare },
                { id: 'meme' as const, en: 'Meme', bn: 'মিম', icon: ImageIcon },
                { id: 'reel' as const, en: 'Reel (9:16 video)', bn: 'রিল (৯:১৬ ভিডিও)', icon: Video },
                { id: 'video_link' as const, en: 'YouTube Link', bn: 'YouTube লিংক', icon: Video },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = composerKind === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setComposerKind(opt.id);
                    setComposerError('');
                    setUploadedMediaKey(null);
                    setUploadedPreviewUrl(null);
                  }}
                  className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 font-medium"
                  style={
                    active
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
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span>{isBn ? opt.bn : opt.en}</span>
                </button>
              );
            })}
          </div>
          <span className="font-code text-[11px] text-[var(--ink-muted)] tabular-nums">
            {composerBody.length}/{MAX_BODY_CHARS}
          </span>
        </div>

        <textarea
          rows={3}
          maxLength={MAX_BODY_CHARS}
          value={composerBody}
          onChange={(e) => setComposerBody(normalizePostBodyLength(e.target.value))}
          placeholder={
            isBn
              ? 'বিবর্তন, জিনোমিক্স বা বায়োইনফরমেটিক্স নিয়ে কী ভাবছেন?'
              : 'Share a biology insight, question, meme caption, or study note...'
          }
          className="w-full rounded-[10px] bg-[var(--bg-raised)] px-3 py-2.5 text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
        />

        {composerKind === 'meme' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => imageInputRef.current?.click()}
                className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                <span>
                  {uploadingImage
                    ? isBn
                      ? 'আপলোড হচ্ছে...'
                      : 'Uploading...'
                    : uploadedMediaKey
                      ? isBn
                        ? 'অন্য ছবি বাছুন'
                        : 'Replace Image'
                      : isBn
                        ? 'ছবি আপলোড (সর্বোচ্চ ৫ MB)'
                        : 'Upload Image (max 5 MB)'}
                </span>
              </button>
              <span className="text-[11px] text-[var(--ink-muted)]">
                JPEG, PNG, WebP, GIF
              </span>
            </div>
            {uploadedPreviewUrl && (
              <div className="relative inline-block">
                <img
                  src={uploadedPreviewUrl}
                  alt={isBn ? 'আপলোড করা ছবি' : 'Uploaded meme preview'}
                  className="max-h-56 rounded-[10px] border border-[var(--hairline)] object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setUploadedMediaKey(null);
                    setUploadedPreviewUrl(null);
                  }}
                  aria-label={isBn ? 'ছবি সরান' : 'Remove image'}
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {composerKind === 'reel' && (
          <div className="space-y-2">
            <input
              ref={reelInputRef}
              type="file"
              accept="video/mp4,video/webm"
              className="hidden"
              onChange={handleReelPick}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploadingReel}
                onClick={() => reelInputRef.current?.click()}
                className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)]"
              >
                <Video className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.7} />
                <span>
                  {uploadingReel
                    ? isBn
                      ? 'আপলোড হচ্ছে...'
                      : 'Uploading...'
                    : uploadedMediaKey
                      ? isBn
                        ? 'অন্য ভিডিও বাছুন'
                        : 'Replace Video'
                      : isBn
                        ? 'ভিডিও আপলোড (৫০ MB, ৬০ সে.)'
                        : 'Upload Video (50 MB, 60 s)'}
                </span>
              </button>
              <span className="text-[11px] text-[var(--ink-muted)]">MP4, WebM</span>
            </div>
            {uploadedPreviewUrl && (
              <video
                src={uploadedPreviewUrl}
                controls
                playsInline
                preload="metadata"
                className="mx-auto aspect-[9/16] max-h-[420px] rounded-[10px] border border-[var(--hairline)] bg-black"
              />
            )}
          </div>
        )}

        {composerKind === 'video_link' && (
          <div className="space-y-1.5">
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
              className="h-10 w-full rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all focus:border-[var(--accent)]"
            />
            {youtubeUrl.trim() && !parseYouTubeUrl(youtubeUrl) && (
              <p className="text-[11px] text-[var(--semantic-neg)]">
                {isBn
                  ? 'কেবল যাচাইকৃত youtube.com বা youtu.be লিংক গ্রহণ করা হয়।'
                  : 'Only verified youtube.com or youtu.be links are accepted.'}
              </p>
            )}
          </div>
        )}

        {/* Topic Tag Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {TOPIC_TAG_OPTIONS.map((opt) => {
            const selected = composerTags.includes(opt.tag);
            return (
              <button
                key={opt.tag}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleComposerTag(opt.tag)}
                className="btn-transition rounded-full border px-2.5 py-1 text-[11px] font-medium"
                style={
                  selected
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
                {isBn ? opt.labelBn : opt.labelEn}
              </button>
            );
          })}
        </div>

        {composerError && (
          <p className="text-xs text-[var(--semantic-neg)]">{composerError}</p>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3">
          <span className="text-[11px] text-[var(--ink-muted)]">
            {actor.role === 'visitor'
              ? isBn
                ? 'পোস্ট করতে সাইন ইন করুন।'
                : 'Sign in required to publish.'
              : isBn
                ? `${actor.name} হিসেবে পোস্ট হবে`
                : `Posting as ${actor.name}`}
          </span>
          <button
            type="submit"
            disabled={posting || uploadingImage}
            className="btn-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] px-4 text-xs font-medium disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>
              {posting
                ? isBn
                  ? 'প্রকাশ হচ্ছে...'
                  : 'Posting...'
                : actor.role === 'visitor'
                  ? isBn
                    ? 'সাইন ইন'
                    : 'Sign In'
                  : isBn
                    ? 'পোস্ট করুন'
                    : 'Publish'}
            </span>
          </button>
        </div>
      </form>

      {/* Feed Tabs */}
      <div className="space-y-3">
        <div className="flex overflow-x-auto gap-1.5 border-b border-[var(--hairline)] pb-2">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="btn-transition shrink-0 rounded-[8px] px-3.5 py-1.5 text-xs sm:text-sm font-medium"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }
                    : { backgroundColor: 'var(--bg-raised)', color: 'var(--ink-secondary)' }
                }
              >
                {isBn ? tab.bn : tab.en}
              </button>
            );
          })}
        </div>

        {activeTab === 'topic' && (
          <div className="flex flex-wrap gap-1.5">
            {TOPIC_TAG_OPTIONS.map((opt) => (
              <button
                key={opt.tag}
                type="button"
                onClick={() => setSelectedTopic(opt.tag)}
                className="btn-transition rounded-full border px-3 py-1 text-xs font-medium"
                style={
                  selectedTopic === opt.tag
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }
                    : {
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-secondary)',
                      }
                }
              >
                {isBn ? opt.labelBn : opt.labelEn}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Feed Stream */}
      {loading ? (
        <div className="surface-card rounded-[16px] p-10 text-center text-xs text-[var(--ink-muted)]">
          {isBn ? 'ফিড লোড হচ্ছে...' : 'Loading feed...'}
        </div>
      ) : posts.length === 0 ? (
        <div className="surface-card rounded-[16px] p-10 text-center space-y-2">
          <MessageSquare className="mx-auto h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
          <h2 className="font-display text-lg text-[var(--ink-primary)]">
            {isBn ? 'এখনও কোনো পোস্ট নেই' : 'No posts here yet'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {isBn
              ? 'প্রথম ভাবনা, মিম বা YouTube ভিডিওটি শেয়ার করে আলোচনা শুরু করুন!'
              : 'Be the first to share a biology thought, meme, or video in this feed.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const isOwner = actor.role !== 'visitor' && (actor.id === post.author.id || actor.role === 'admin');
            const isCommentsOpen = openCommentsPostId === post.id;
            const postComments = commentsByPost[post.id] ?? [];
            return (
              <article
                key={post.id}
                className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3.5"
              >
                {/* Author Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => post.author.handle && onOpenProfile(post.author.handle)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: post.author.avatarColor || '#0f766e' }}
                    >
                      {post.author.avatarUrl ? (
                        <img
                          src={post.author.avatarUrl}
                          alt={post.author.displayName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{getInitials(post.author.displayName)}</span>
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => post.author.handle && onOpenProfile(post.author.handle)}
                          className="text-sm font-medium text-[var(--ink-primary)] hover:underline truncate"
                        >
                          {post.author.displayName}
                        </button>
                        {post.author.isVerifiedResearcher && (
                          <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2} />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                        {post.author.handle && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile(post.author.handle)}
                            className="font-code text-[var(--accent-ink)] hover:underline"
                          >
                            @{post.author.handle}
                          </button>
                        )}
                        <span>{post.createdAt.slice(0, 10)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {!isOwner && actor.role !== 'visitor' && post.author.handle && (
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(post.author.handle)}
                        className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] border px-2.5 text-[11px] font-medium"
                        style={
                          post.author.isFollowing
                            ? {
                                backgroundColor: 'var(--bg-raised)',
                                borderColor: 'var(--hairline-strong)',
                                color: 'var(--ink-primary)',
                              }
                            : {
                                backgroundColor: 'var(--accent-soft)',
                                borderColor: 'var(--accent)',
                                color: 'var(--accent-ink)',
                              }
                        }
                      >
                        {post.author.isFollowing ? (
                          <>
                            <UserCheck className="h-3 w-3" strokeWidth={1.8} />
                            <span>{isBn ? 'অনুসরণ' : 'Following'}</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3 w-3" strokeWidth={1.8} />
                            <span>{isBn ? 'ফলো' : 'Follow'}</span>
                          </>
                        )}
                      </button>
                    )}
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        aria-label={isBn ? 'পোস্ট মুছুন' : 'Delete post'}
                        className="btn-transition flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--semantic-neg)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Plain-text Body (NEVER dangerouslySetInnerHTML) */}
                {post.body && (
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--ink-primary)]">
                    {post.body}
                  </p>
                )}

                {/* Uploaded Reel (9:16 video) */}
                {post.kind === 'reel' && post.mediaUrl && (
                  <video
                    src={post.mediaUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="mx-auto aspect-[9/16] max-h-[520px] w-full max-w-[330px] rounded-[12px] border border-[var(--hairline)] bg-black object-contain"
                  />
                )}

                {/* Meme Image */}
                {post.kind !== 'reel' && post.mediaUrl && (
                  <img
                    src={post.mediaUrl}
                    alt={isBn ? 'পোস্টের ছবি' : 'Post media'}
                    loading="lazy"
                    className="max-h-[480px] w-full rounded-[12px] border border-[var(--hairline)] object-contain bg-[var(--bg-raised)]"
                  />
                )}

                {/* Safe Click-to-Load YouTube Embed */}
                {post.youtubeId && (
                  <YouTubeEmbed
                    videoId={post.youtubeId}
                    title={post.body.slice(0, 80) || (isBn ? 'বিজ্ঞান ভিডিও' : 'Science Video')}
                  />
                )}

                {/* Embedded Research Paper Share Card */}
                {post.kind === 'paper_share' && post.paperId && (
                  <button
                    type="button"
                    onClick={() => onOpenPaper?.(post.paperId!)}
                    className="btn-transition flex w-full items-center justify-between gap-3 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-3.5 py-3 text-left hover:border-[var(--accent)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent)]">
                        <BookOpen className="h-4 w-4" strokeWidth={1.7} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-medium text-[var(--accent-ink)]">
                          {isBn ? 'শেয়ারকৃত গবেষণাপত্র' : 'Shared Research Paper'}
                        </div>
                        <div className="truncate text-xs sm:text-sm font-medium text-[var(--ink-primary)]">
                          {post.body.slice(0, 90) || (isBn ? 'গবেষণাপত্রটি পড়ুন' : 'Open paper details')}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />
                  </button>
                )}

                {/* Topic Tag Chips */}
                {post.topicTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {post.topicTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setSelectedTopic(tag.replace(/^#+/, ''));
                          setActiveTab('topic');
                        }}
                        className="rounded-full bg-[var(--bg-raised)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-ink)] border border-[var(--hairline)] hover:border-[var(--accent)]"
                      >
                        #{tag.replace(/^#+/, '')}
                      </button>
                    ))}
                  </div>
                )}

                {/* Admin Fact-Check Note Callout */}
                {post.factCheckNote && (
                  <div
                    className="rounded-[12px] border px-3.5 py-2.5 text-xs space-y-1"
                    style={{
                      backgroundColor: 'var(--accent-amber-soft)',
                      borderColor: 'rgba(217, 119, 6, 0.35)',
                      color: 'var(--accent-amber)',
                    }}
                  >
                    <div className="flex items-center gap-1.5 font-medium">
                      <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.9} />
                      <span>{isBn ? 'তথ্য-যাচাই নোট (Fact-Check Note)' : 'Fact-Check Note'}</span>
                    </div>
                    <p className="text-[var(--ink-primary)]">{post.factCheckNote}</p>
                    <button
                      type="button"
                      onClick={() => onOpenProof('myths')}
                      className="inline-flex items-center gap-1 font-medium underline"
                    >
                      <span>{isBn ? 'মিথ বাস্টারে প্রমাণ দেখুন' : 'Read evidence in Myth Busters'}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {/* Learning Hook: Related Lesson Card */}
                {post.relatedLesson && (
                  <button
                    type="button"
                    onClick={() => handleOpenRelatedLesson(post)}
                    className="btn-transition flex w-full items-center justify-between gap-3 rounded-[12px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5 text-left hover:border-[var(--accent)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent)]">
                        <BookOpen className="h-4 w-4" strokeWidth={1.7} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-medium text-[var(--accent-ink)]">
                          {isBn ? 'সম্পর্কিত পাঠ' : 'Related lesson'}
                        </div>
                        <div className="truncate text-xs sm:text-sm font-medium text-[var(--ink-primary)]">
                          {isBn ? post.relatedLesson.labelBn : post.relatedLesson.labelEn}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.8} />
                  </button>
                )}

                {/* Actions: Reactions, Comments, Report */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { kind: 'like' as const, icon: Heart, labelEn: 'Like', labelBn: 'পছন্দ' },
                        { kind: 'star' as const, icon: Star, labelEn: 'Save', labelBn: 'সংরক্ষণ' },
                        { kind: 'brain' as const, icon: Brain, labelEn: 'Insightful', labelBn: 'চিন্তাশীল' },
                      ] as const
                    ).map((r) => {
                      const Icon = r.icon;
                      const active = post.myReactions.includes(r.kind);
                      return (
                        <button
                          key={r.kind}
                          type="button"
                          onClick={() => handleToggleReaction(post.id, r.kind)}
                          aria-pressed={active}
                          aria-label={isBn ? r.labelBn : r.labelEn}
                          className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 font-medium"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--accent-soft)',
                                  color: 'var(--accent-ink)',
                                }
                              : { color: 'var(--ink-secondary)' }
                          }
                        >
                          <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span className="font-code text-[11px] tabular-nums">
                            {post.counts[r.kind]}
                          </span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => handleOpenComments(post.id)}
                      className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="font-code text-[11px] tabular-nums">
                        {post.counts.comments}
                      </span>
                    </button>
                  </div>

                  {actor.role !== 'visitor' && !isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setReportTarget({ postId: post.id });
                        setReportReason('');
                        setReportFeedback('');
                      }}
                      className="btn-transition inline-flex h-8 items-center gap-1 rounded-[8px] px-2 text-[11px] text-[var(--ink-muted)] hover:text-[var(--semantic-neg)]"
                    >
                      <Flag className="h-3 w-3" strokeWidth={1.7} />
                      <span>{isBn ? 'রিপোর্ট' : 'Report'}</span>
                    </button>
                  )}
                </div>

                {/* Threaded Comments Section */}
                {isCommentsOpen && (
                  <div className="space-y-3 border-t border-[var(--hairline)] pt-3">
                    {replyTarget && replyTarget.postId === post.id && (
                      <div className="flex items-center justify-between rounded-[8px] bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] text-[var(--accent-ink)]">
                        <span>
                          {isBn
                            ? `@${replyTarget.handle}-এর মন্তব্যের উত্তর দিচ্ছেন`
                            : `Replying to @${replyTarget.handle}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyTarget(null)}
                          className="font-medium underline"
                        >
                          {isBn ? 'বাতিল' : 'Cancel'}
                        </button>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={2000}
                        value={commentDraft[post.id] ?? ''}
                        onChange={(e) =>
                          setCommentDraft((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleSubmitComment(post.id);
                          }
                        }}
                        placeholder={
                          isBn ? 'একটি মন্তব্য লিখুন...' : 'Write a thoughtful comment...'
                        }
                        className="h-9 flex-1 rounded-[8px] bg-[var(--bg-raised)] px-3 text-xs text-[var(--ink-primary)] hairline-all"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSubmitComment(post.id)}
                        className="btn-transition h-9 rounded-[8px] px-3.5 text-xs font-medium"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                      >
                        {isBn ? 'পাঠান' : 'Reply'}
                      </button>
                    </div>

                    {postComments.length === 0 ? (
                      <p className="text-xs text-[var(--ink-muted)]">
                        {isBn ? 'এখনও কোনো মন্তব্য নেই।' : 'No comments yet.'}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {postComments.map((cmt) => renderCommentNode(post.id, cmt, cmt.depth))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadFeed(false, nextCursor)}
                className="btn-transition h-10 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--bg-card)] px-6 text-xs sm:text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] disabled:opacity-60"
              >
                {loadingMore
                  ? isBn
                    ? 'লোড হচ্ছে...'
                    : 'Loading more...'
                  : isBn
                    ? 'আরও পোস্ট দেখুন'
                    : 'Load more posts'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isBn ? 'পোস্ট রিপোর্ট করুন' : 'Report content'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setReportTarget(null)}
        >
          <div
            className="surface-card w-full max-w-md rounded-[16px] p-5 space-y-4"
            style={{ boxShadow: 'var(--shadow-popover)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
              <h2 className="font-display text-lg text-[var(--ink-primary)]">
                {isBn ? 'পোস্ট রিপোর্ট করুন' : 'Report Post'}
              </h2>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                aria-label={isBn ? 'বন্ধ করো' : 'Close'}
                className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-raised)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {reportFeedback ? (
              <div className="space-y-3">
                <p className="text-sm text-[var(--ink-primary)]">{reportFeedback}</p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setReportTarget(null)}
                    className="btn-transition h-9 rounded-[8px] px-4 text-xs font-medium"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    {isBn ? 'ঠিক আছে' : 'Done'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-3">
                <textarea
                  rows={3}
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder={
                    isBn
                      ? 'সমস্যার কারণ লিখুন (যেমন: ভুল তথ্য, স্প্যাম, বা অপ্রাসঙ্গিক বিষয়)...'
                      : 'Describe the issue (e.g., scientific misinformation, spam, harassment)...'
                  }
                  className="w-full rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-xs sm:text-sm text-[var(--ink-primary)] hairline-all"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportTarget(null)}
                    className="h-9 rounded-[8px] border border-[var(--hairline)] px-4 text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    {isBn ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="h-9 rounded-[8px] px-4 text-xs font-medium disabled:opacity-60"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
                  >
                    {reportSubmitting
                      ? isBn
                        ? 'জমা হচ্ছে...'
                        : 'Submitting...'
                      : isBn
                        ? 'রিপোর্ট পাঠান'
                        : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
