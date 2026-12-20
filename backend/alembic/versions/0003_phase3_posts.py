"""Phase 3 Architecture v2 posts, reactions, comments, follows, polls, stories, reports, and notifications.

Revision ID: 0003_phase3_posts
Revises: 0002_phase2_roadmaps
Create Date: 2026-12-20
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0003_phase3_posts"
down_revision: Union[str, Sequence[str], None] = "0002_phase2_roadmaps"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ------------------------------------------------------------------
    # 1. Phase 3 Enums
    # ------------------------------------------------------------------
    op.execute(
        """
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = 'post_kind'
          ) THEN
            CREATE TYPE public.post_kind AS ENUM (
              'meme',
              'thought',
              'reel',
              'video_link',
              'paper_share'
            );
          END IF;

          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = 'reaction_kind'
          ) THEN
            CREATE TYPE public.reaction_kind AS ENUM ('like', 'star', 'brain');
          END IF;
        END
        $$;
        """
    )

    # ------------------------------------------------------------------
    # 2. Phase 3 Tables (9 tables)
    #    Note: blog_posts.id in 0001_phase1_foundation is bigint, so
    #    blog_post_id foreign keys use bigint to match cleanly.
    # ------------------------------------------------------------------
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.posts (
          id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          author_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          kind               public.post_kind NOT NULL,
          body               text NOT NULL DEFAULT '',
          media_key          text,
          youtube_id         text,
          paper_id           uuid,
          topic_tags         text[] NOT NULL DEFAULT '{}'::text[],
          fact_check_note    text,
          fact_check_myth_id text,
          status             text NOT NULL DEFAULT 'visible',
          created_at         timestamptz NOT NULL DEFAULT now(),
          deleted_at         timestamptz,
          CONSTRAINT ck_posts_body_len CHECK (char_length(body) <= 1000),
          CONSTRAINT ck_posts_youtube_id CHECK (
            youtube_id IS NULL OR youtube_id ~ '^[A-Za-z0-9_-]{11}$'
          ),
          CONSTRAINT ck_posts_status CHECK (status IN ('visible', 'hidden', 'removed')),
          CONSTRAINT ck_posts_video_link_requires_yt CHECK (
            kind <> 'video_link' OR youtube_id IS NOT NULL
          ),
          CONSTRAINT ck_posts_paper_share_requires_paper CHECK (
            kind <> 'paper_share' OR paper_id IS NOT NULL
          )
        );

        CREATE INDEX IF NOT EXISTS idx_posts_feed_active
          ON public.posts (created_at DESC, id DESC)
          WHERE deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_posts_author_created
          ON public.posts (author_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_posts_topic_tags
          ON public.posts USING gin (topic_tags);
        CREATE INDEX IF NOT EXISTS idx_posts_status
          ON public.posts (status);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.post_reactions (
          user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          post_id    uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
          kind       public.reaction_kind NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, post_id, kind)
        );

        CREATE INDEX IF NOT EXISTS idx_post_reactions_post_kind
          ON public.post_reactions (post_id, kind);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.blog_reactions (
          user_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          blog_post_id bigint NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
          kind         public.reaction_kind NOT NULL,
          created_at   timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, blog_post_id, kind)
        );

        CREATE INDEX IF NOT EXISTS idx_blog_reactions_blog_kind
          ON public.blog_reactions (blog_post_id, kind);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.comments (
          id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          author_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          post_id            uuid REFERENCES public.posts(id) ON DELETE CASCADE,
          blog_post_id       bigint REFERENCES public.blog_posts(id) ON DELETE CASCADE,
          paper_id           uuid,
          parent_id          uuid REFERENCES public.comments(id) ON DELETE CASCADE,
          body               text NOT NULL,
          is_author_response boolean NOT NULL DEFAULT false,
          created_at         timestamptz NOT NULL DEFAULT now(),
          deleted_at         timestamptz,
          CONSTRAINT ck_comments_body_len CHECK (
            length(btrim(body)) > 0 AND char_length(body) <= 2000
          ),
          CONSTRAINT ck_comments_single_target CHECK (
            num_nonnulls(post_id, blog_post_id, paper_id) = 1
          )
        );

        CREATE INDEX IF NOT EXISTS idx_comments_post
          ON public.comments (post_id, created_at ASC)
          WHERE post_id IS NOT NULL AND deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_comments_blog
          ON public.comments (blog_post_id, created_at ASC)
          WHERE blog_post_id IS NOT NULL AND deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_comments_paper
          ON public.comments (paper_id, created_at ASC)
          WHERE paper_id IS NOT NULL AND deleted_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_comments_parent
          ON public.comments (parent_id)
          WHERE parent_id IS NOT NULL;
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.follows (
          follower_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          created_at   timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (follower_id, following_id),
          CONSTRAINT ck_follows_no_self CHECK (follower_id <> following_id)
        );

        CREATE INDEX IF NOT EXISTS idx_follows_following
          ON public.follows (following_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.poll_votes (
          user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          poll_id    text NOT NULL,
          option_id  text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, poll_id)
        );

        CREATE INDEX IF NOT EXISTS idx_poll_votes_poll_option
          ON public.poll_votes (poll_id, option_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.story_views (
          user_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          story_id  text NOT NULL,
          viewed_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, story_id)
        );
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.reports (
          id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          reporter_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          post_id      uuid REFERENCES public.posts(id) ON DELETE CASCADE,
          comment_id   uuid REFERENCES public.comments(id) ON DELETE CASCADE,
          blog_post_id bigint REFERENCES public.blog_posts(id) ON DELETE CASCADE,
          reason       text NOT NULL,
          status       text NOT NULL DEFAULT 'open',
          created_at   timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT ck_reports_status CHECK (status IN ('open', 'actioned', 'dismissed'))
        );

        CREATE INDEX IF NOT EXISTS idx_reports_status_created
          ON public.reports (status, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_reports_post
          ON public.reports (post_id)
          WHERE post_id IS NOT NULL;
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.notifications (
          id         bigserial PRIMARY KEY,
          user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          type       text NOT NULL,
          payload    jsonb NOT NULL DEFAULT '{}'::jsonb,
          read_at    timestamptz,
          created_at timestamptz NOT NULL DEFAULT now()
        );

        CREATE INDEX IF NOT EXISTS idx_notifications_user_created
          ON public.notifications (user_id, created_at DESC);
        """
    )

    # ------------------------------------------------------------------
    # 3. Row Level Security (RLS) on all 9 Phase 3 tables
    # ------------------------------------------------------------------
    op.execute(
        """
        ALTER TABLE public.posts          ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.post_reactions ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.blog_reactions ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.comments       ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.follows        ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.poll_votes     ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.story_views    ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.reports        ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.notifications  ENABLE ROW LEVEL SECURITY;

        -- posts
        DROP POLICY IF EXISTS posts_read_visible_or_own ON public.posts;
        CREATE POLICY posts_read_visible_or_own ON public.posts
          FOR SELECT
          USING (
            (deleted_at IS NULL AND status = 'visible')
            OR (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        DROP POLICY IF EXISTS posts_author_insert ON public.posts;
        CREATE POLICY posts_author_insert ON public.posts
          FOR INSERT
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            AND status = 'visible'
          );

        DROP POLICY IF EXISTS posts_author_update ON public.posts;
        CREATE POLICY posts_author_update ON public.posts
          FOR UPDATE
          USING ((SELECT auth.uid()) = author_id)
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            AND status = 'visible'
          );

        DROP POLICY IF EXISTS posts_moderator_update ON public.posts;
        CREATE POLICY posts_moderator_update ON public.posts
          FOR UPDATE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          )
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        DROP POLICY IF EXISTS posts_owner_or_admin_delete ON public.posts;
        CREATE POLICY posts_owner_or_admin_delete ON public.posts
          FOR DELETE
          USING (
            (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- post_reactions
        DROP POLICY IF EXISTS post_reactions_public_read ON public.post_reactions;
        CREATE POLICY post_reactions_public_read ON public.post_reactions
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS post_reactions_owner_insert ON public.post_reactions;
        CREATE POLICY post_reactions_owner_insert ON public.post_reactions
          FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);

        DROP POLICY IF EXISTS post_reactions_owner_delete ON public.post_reactions;
        CREATE POLICY post_reactions_owner_delete ON public.post_reactions
          FOR DELETE USING ((SELECT auth.uid()) = user_id);

        -- blog_reactions
        DROP POLICY IF EXISTS blog_reactions_public_read ON public.blog_reactions;
        CREATE POLICY blog_reactions_public_read ON public.blog_reactions
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS blog_reactions_owner_insert ON public.blog_reactions;
        CREATE POLICY blog_reactions_owner_insert ON public.blog_reactions
          FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);

        DROP POLICY IF EXISTS blog_reactions_owner_delete ON public.blog_reactions;
        CREATE POLICY blog_reactions_owner_delete ON public.blog_reactions
          FOR DELETE USING ((SELECT auth.uid()) = user_id);

        -- comments
        DROP POLICY IF EXISTS comments_public_read ON public.comments;
        CREATE POLICY comments_public_read ON public.comments
          FOR SELECT
          USING (
            deleted_at IS NULL
            OR (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        DROP POLICY IF EXISTS comments_owner_insert ON public.comments;
        CREATE POLICY comments_owner_insert ON public.comments
          FOR INSERT WITH CHECK ((SELECT auth.uid()) = author_id);

        DROP POLICY IF EXISTS comments_owner_or_mod_update ON public.comments;
        CREATE POLICY comments_owner_or_mod_update ON public.comments
          FOR UPDATE
          USING (
            (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          )
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        DROP POLICY IF EXISTS comments_owner_or_admin_delete ON public.comments;
        CREATE POLICY comments_owner_or_admin_delete ON public.comments
          FOR DELETE
          USING (
            (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- follows
        DROP POLICY IF EXISTS follows_public_read ON public.follows;
        CREATE POLICY follows_public_read ON public.follows
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS follows_owner_insert ON public.follows;
        CREATE POLICY follows_owner_insert ON public.follows
          FOR INSERT WITH CHECK ((SELECT auth.uid()) = follower_id);

        DROP POLICY IF EXISTS follows_owner_delete ON public.follows;
        CREATE POLICY follows_owner_delete ON public.follows
          FOR DELETE USING ((SELECT auth.uid()) = follower_id);

        -- poll_votes
        DROP POLICY IF EXISTS poll_votes_public_read ON public.poll_votes;
        CREATE POLICY poll_votes_public_read ON public.poll_votes
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS poll_votes_owner_all ON public.poll_votes;
        CREATE POLICY poll_votes_owner_all ON public.poll_votes
          FOR ALL
          USING ((SELECT auth.uid()) = user_id)
          WITH CHECK ((SELECT auth.uid()) = user_id);

        -- story_views
        DROP POLICY IF EXISTS story_views_owner_all ON public.story_views;
        CREATE POLICY story_views_owner_all ON public.story_views
          FOR ALL
          USING ((SELECT auth.uid()) = user_id)
          WITH CHECK ((SELECT auth.uid()) = user_id);

        -- reports: reporter creates/views own; reviewer/admin views/updates/deletes all
        DROP POLICY IF EXISTS reports_reporter_insert ON public.reports;
        CREATE POLICY reports_reporter_insert ON public.reports
          FOR INSERT WITH CHECK ((SELECT auth.uid()) = reporter_id);

        DROP POLICY IF EXISTS reports_read_own_or_mod ON public.reports;
        CREATE POLICY reports_read_own_or_mod ON public.reports
          FOR SELECT
          USING (
            (SELECT auth.uid()) = reporter_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        DROP POLICY IF EXISTS reports_mod_update ON public.reports;
        CREATE POLICY reports_mod_update ON public.reports
          FOR UPDATE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          )
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        DROP POLICY IF EXISTS reports_mod_delete ON public.reports;
        CREATE POLICY reports_mod_delete ON public.reports
          FOR DELETE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        -- notifications: owner reads/updates/deletes own; owner or mod inserts
        DROP POLICY IF EXISTS notifications_owner_select ON public.notifications;
        CREATE POLICY notifications_owner_select ON public.notifications
          FOR SELECT USING ((SELECT auth.uid()) = user_id);

        DROP POLICY IF EXISTS notifications_owner_update ON public.notifications;
        CREATE POLICY notifications_owner_update ON public.notifications
          FOR UPDATE
          USING ((SELECT auth.uid()) = user_id)
          WITH CHECK ((SELECT auth.uid()) = user_id);

        DROP POLICY IF EXISTS notifications_owner_delete ON public.notifications;
        CREATE POLICY notifications_owner_delete ON public.notifications
          FOR DELETE USING ((SELECT auth.uid()) = user_id);

        DROP POLICY IF EXISTS notifications_owner_or_mod_insert ON public.notifications;
        CREATE POLICY notifications_owner_or_mod_insert ON public.notifications
          FOR INSERT
          WITH CHECK (
            (SELECT auth.uid()) = user_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS public.notifications;")
    op.execute("DROP TABLE IF EXISTS public.reports;")
    op.execute("DROP TABLE IF EXISTS public.story_views;")
    op.execute("DROP TABLE IF EXISTS public.poll_votes;")
    op.execute("DROP TABLE IF EXISTS public.follows;")
    op.execute("DROP TABLE IF EXISTS public.comments;")
    op.execute("DROP TABLE IF EXISTS public.blog_reactions;")
    op.execute("DROP TABLE IF EXISTS public.post_reactions;")
    op.execute("DROP TABLE IF EXISTS public.posts;")

    op.execute("DROP TYPE IF EXISTS public.reaction_kind;")
    op.execute("DROP TYPE IF EXISTS public.post_kind;")
