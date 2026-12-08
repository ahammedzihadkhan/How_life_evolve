-- ============================================================================
-- How Life Evolves: Initial PostgreSQL Schema, Indexes & Row Level Security
-- Target: Supabase / PostgreSQL 15+
-- ============================================================================

-- ============================================================
-- 1. USERS, PROFILES & PREFERENCES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  handle       text NOT NULL,
  display_name text NOT NULL,
  bio          text NOT NULL DEFAULT '',
  avatar_url   text,
  avatar_color text NOT NULL DEFAULT '#0f766e',
  role         text NOT NULL DEFAULT 'member'
               CHECK (role IN ('member', 'blogger', 'admin')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_handle_lower
  ON public.profiles (lower(handle));

CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id           uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme             text NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  language          text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'bn')),
  font_size         smallint NOT NULL DEFAULT 15 CHECK (font_size BETWEEN 12 AND 22),
  graphics_scale    numeric(3,2) NOT NULL DEFAULT 0.85 CHECK (graphics_scale BETWEEN 0.65 AND 1.20),
  depth_mode        text NOT NULL DEFAULT 'student'
                    CHECK (depth_mode IN ('beginner', 'student', 'researcher')),
  active_track      text NOT NULL DEFAULT 'molbio'
                    CHECK (active_track IN ('molbio', 'evolution', 'cellbio', 'bioinformatics', 'bioinformetrics')),
  active_chapter_id text NOT NULL DEFAULT 'molbio-ch1',
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. LEARNING PROGRESS, BOOKMARKS, READING TIME & QUIZZES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.chapter_progress (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chapter_id      text NOT NULL,
  is_completed    boolean NOT NULL DEFAULT false,
  is_bookmarked   boolean NOT NULL DEFAULT false,
  reading_seconds integer NOT NULL DEFAULT 0 CHECK (reading_seconds >= 0),
  completed_at    timestamptz,
  last_read_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, chapter_id)
);

CREATE INDEX IF NOT EXISTS idx_chapter_progress_user
  ON public.chapter_progress (user_id, last_read_at DESC);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chapter_id       text NOT NULL,
  score            smallint NOT NULL CHECK (score >= 0),
  total            smallint NOT NULL CHECK (total > 0 AND score <= total),
  selected_answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, chapter_id)
);

-- ============================================================
-- 3. BILINGUAL BLOG & EDITORIAL PUBLISHING WORKFLOW
-- ============================================================
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug               text NOT NULL UNIQUE,
  author_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  category           text NOT NULL CHECK (category IN ('evolution', 'bioinformetrics')),
  series             text CHECK (series IN (
                       'myth-vs-science',
                       'evolution-in-real-life',
                       'cs-meets-biology',
                       'paper-breakdowns'
                     )),
  status             text NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('approved', 'pending', 'revision_requested', 'rejected')),
  review_note        text,
  read_minutes       smallint NOT NULL DEFAULT 4 CHECK (read_minutes > 0),
  title_en           text NOT NULL,
  title_bn           text NOT NULL,
  excerpt_en         text NOT NULL,
  excerpt_bn         text NOT NULL,
  html_en            text,
  html_bn            text,
  blocks             jsonb NOT NULL DEFAULT '[]'::jsonb,
  references_list    jsonb NOT NULL DEFAULT '[]'::jsonb,
  related_chapter_id text NOT NULL,
  tags_en            text[] NOT NULL DEFAULT '{}',
  tags_bn            text[] NOT NULL DEFAULT '{}',
  published_at       timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_status_pub
  ON public.blog_posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_author
  ON public.blog_posts (author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_tags_en
  ON public.blog_posts USING gin (tags_en);

-- ============================================================
-- 4. EVOCOMMONS SOCIAL FEED (MEMES, 9:16 REELS & THOUGHTS)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.commons_posts (
  id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id            uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind                 text NOT NULL CHECK (kind IN ('meme', 'reel', 'thought')),
  tag                  text NOT NULL,
  media_url            text,
  is_full_meme_image   boolean NOT NULL DEFAULT false,
  source_credit        text,
  source_url           text,
  video_embed_url      text,
  top_text             text,
  bottom_text          text,
  caption_en           text NOT NULL,
  caption_bn           text,
  science_breakdown_en text,
  science_breakdown_bn text,
  reel_slides          jsonb,
  chapter_id           text,
  like_count           integer NOT NULL DEFAULT 0 CHECK (like_count >= 0),
  brain_count          integer NOT NULL DEFAULT 0 CHECK (brain_count >= 0),
  comment_count        integer NOT NULL DEFAULT 0 CHECK (comment_count >= 0),
  created_at           timestamptz NOT NULL DEFAULT now(),
  deleted_at           timestamptz
);

CREATE INDEX IF NOT EXISTS idx_commons_active_feed
  ON public.commons_posts (created_at DESC, id DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_commons_kind_feed
  ON public.commons_posts (kind, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_commons_author
  ON public.commons_posts (author_id, created_at DESC)
  WHERE deleted_at IS NULL;

-- ============================================================
-- 5. REACTIONS, COMMENTS, FOLLOWS, POLLS, STORIES & MODERATION
-- ============================================================
CREATE TABLE IF NOT EXISTS public.post_reactions (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type   text NOT NULL CHECK (target_type IN ('blog', 'commons', 'visual')),
  target_id     text NOT NULL,
  reaction_type text NOT NULL CHECK (reaction_type IN ('like', 'star', 'brain')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_type, target_id, reaction_type)
);

CREATE INDEX IF NOT EXISTS idx_reactions_target
  ON public.post_reactions (target_type, target_id, reaction_type);

CREATE TABLE IF NOT EXISTS public.comments (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('blog', 'commons', 'visual')),
  target_id   text NOT NULL,
  parent_id   bigint REFERENCES public.comments(id) ON DELETE CASCADE,
  body        text NOT NULL CHECK (length(trim(body)) > 0 AND length(body) <= 2000),
  created_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);

CREATE INDEX IF NOT EXISTS idx_comments_target
  ON public.comments (target_type, target_id, created_at ASC)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.follows (
  follower_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_following
  ON public.follows (following_id);

CREATE TABLE IF NOT EXISTS public.poll_votes (
  user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  poll_id    text NOT NULL,
  option_id  text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, poll_id)
);

CREATE INDEX IF NOT EXISTS idx_poll_votes_poll_option
  ON public.poll_votes (poll_id, option_id);

CREATE TABLE IF NOT EXISTS public.story_views (
  user_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  story_id  text NOT NULL,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, story_id)
);

CREATE TABLE IF NOT EXISTS public.moderation_logs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  target_type text NOT NULL CHECK (target_type IN ('blog', 'commons', 'comment', 'profile')),
  target_id   text NOT NULL,
  action      text NOT NULL,
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_logs_recent
  ON public.moderation_logs (created_at DESC);

-- ============================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================
ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapter_progress  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commons_posts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reactions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_views       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_logs   ENABLE ROW LEVEL SECURITY;

-- Profiles: public read, self update (cannot self-promote role)
CREATE POLICY "profiles_public_read" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "profiles_self_insert" ON public.profiles
  FOR INSERT WITH CHECK (
    (SELECT auth.uid()) = id
    AND role IN ('member', 'blogger')
  );

CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING ((SELECT auth.uid()) = id)
  WITH CHECK (
    (SELECT auth.uid()) = id
    AND role = (SELECT role FROM public.profiles WHERE id = (SELECT auth.uid()))
  );

-- Private user state (preferences, progress, quizzes, stories)
CREATE POLICY "prefs_owner_all" ON public.user_preferences
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "progress_owner_all" ON public.chapter_progress
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "quiz_owner_all" ON public.quiz_attempts
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "story_views_owner_all" ON public.story_views
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "poll_votes_public_read" ON public.poll_votes
  FOR SELECT USING (true);
CREATE POLICY "poll_votes_owner_write" ON public.poll_votes
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- EvoCommons posts: everyone reads active posts; authenticated members insert; owner/admin updates or soft-deletes
CREATE POLICY "commons_public_read" ON public.commons_posts
  FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "commons_member_insert" ON public.commons_posts
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = author_id);

CREATE POLICY "commons_owner_or_admin_update" ON public.commons_posts
  FOR UPDATE USING (
    (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

-- Blog posts: public sees approved; authors see own drafts; admins review all
CREATE POLICY "blogs_read_approved_or_own" ON public.blog_posts
  FOR SELECT USING (
    status = 'approved'
    OR (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

CREATE POLICY "blogs_blogger_insert" ON public.blog_posts
  FOR INSERT WITH CHECK (
    (SELECT auth.uid()) = author_id
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid()) AND p.role IN ('blogger', 'admin')
    )
  );

CREATE POLICY "blogs_owner_or_admin_update" ON public.blog_posts
  FOR UPDATE USING (
    (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

CREATE POLICY "blogs_owner_or_admin_delete" ON public.blog_posts
  FOR DELETE USING (
    (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

-- Reactions, Comments, Follows
CREATE POLICY "reactions_public_read" ON public.post_reactions
  FOR SELECT USING (true);
CREATE POLICY "reactions_owner_write" ON public.post_reactions
  FOR ALL USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "comments_public_read" ON public.comments
  FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY "comments_owner_insert" ON public.comments
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = author_id);
CREATE POLICY "comments_owner_or_admin_update" ON public.comments
  FOR UPDATE USING (
    (SELECT auth.uid()) = author_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );

CREATE POLICY "follows_public_read" ON public.follows
  FOR SELECT USING (true);
CREATE POLICY "follows_owner_write" ON public.follows
  FOR ALL USING ((SELECT auth.uid()) = follower_id)
  WITH CHECK ((SELECT auth.uid()) = follower_id);

-- Moderation Logs: admin only
CREATE POLICY "moderation_admin_only" ON public.moderation_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin')
  );
