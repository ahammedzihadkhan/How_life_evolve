import type { BlogBlock, DepthMode, Language, TrackId } from '../types/textbook';
import type { BlogSeries } from '../data/blogPosts';
import type { CommonsPostKind, CommonsReelSlide } from '../content/loader';

export type ProfileRole = 'member' | 'blogger' | 'admin';
export type ReactionTargetType = 'blog' | 'commons' | 'visual';
export type ReactionKind = 'like' | 'star' | 'brain';

export interface ProfileRow {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  avatar_color: string;
  role: ProfileRole;
  created_at: string;
  updated_at: string;
}

export interface UserPreferencesRow {
  user_id: string;
  theme: 'light' | 'dark';
  language: Language;
  font_size: number;
  graphics_scale: number;
  depth_mode: DepthMode;
  active_track: TrackId;
  active_chapter_id: string;
  updated_at: string;
}

export interface ChapterProgressRow {
  id: number;
  user_id: string;
  chapter_id: string;
  is_completed: boolean;
  is_bookmarked: boolean;
  reading_seconds: number;
  completed_at: string | null;
  last_read_at: string;
}

export interface QuizAttemptRow {
  id: number;
  user_id: string;
  chapter_id: string;
  score: number;
  total: number;
  selected_answers: Record<string, number>;
  updated_at: string;
}

export interface BlogPostRow {
  id: number;
  slug: string;
  author_id: string;
  category: 'evolution' | 'bioinformetrics';
  series: BlogSeries | null;
  status: 'approved' | 'pending' | 'revision_requested' | 'rejected';
  review_note: string | null;
  read_minutes: number;
  title_en: string;
  title_bn: string;
  excerpt_en: string;
  excerpt_bn: string;
  html_en: string | null;
  html_bn: string | null;
  blocks: BlogBlock[];
  references_list: Array<{ text: string; url?: string }>;
  related_chapter_id: string;
  tags_en: string[];
  tags_bn: string[];
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CommonsPostRow {
  id: number;
  author_id: string;
  kind: CommonsPostKind;
  tag: string;
  media_url: string | null;
  is_full_meme_image: boolean;
  source_credit: string | null;
  source_url: string | null;
  video_embed_url: string | null;
  top_text: string | null;
  bottom_text: string | null;
  caption_en: string;
  caption_bn: string | null;
  science_breakdown_en: string | null;
  science_breakdown_bn: string | null;
  reel_slides: CommonsReelSlide[] | null;
  chapter_id: string | null;
  like_count: number;
  brain_count: number;
  comment_count: number;
  created_at: string;
  deleted_at: string | null;
}

export interface PostReactionRow {
  id: number;
  user_id: string;
  target_type: ReactionTargetType;
  target_id: string;
  reaction_type: ReactionKind;
  created_at: string;
}

export interface CommentRow {
  id: number;
  author_id: string;
  target_type: ReactionTargetType;
  target_id: string;
  parent_id: number | null;
  body: string;
  created_at: string;
  deleted_at: string | null;
}

export interface FollowRow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface PollVoteRow {
  user_id: string;
  poll_id: string;
  option_id: string;
  created_at: string;
}

export interface StoryViewRow {
  user_id: string;
  story_id: string;
  viewed_at: string;
}

export interface ModerationLogRow {
  id: number;
  actor_id: string;
  target_type: 'blog' | 'commons' | 'comment' | 'profile';
  target_id: string;
  action: string;
  note: string | null;
  created_at: string;
}
