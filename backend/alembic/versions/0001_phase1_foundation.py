"""Phase 1 Architecture v2 foundation schema, triggers, and RLS.

Revision ID: 0001_phase1_foundation
Revises:
Create Date: 2026-12-20
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0001_phase1_foundation"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ------------------------------------------------------------------
    # 1. PostgreSQL Extensions
    # ------------------------------------------------------------------
    op.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto;")
    op.execute("CREATE EXTENSION IF NOT EXISTS citext;")
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm;")

    # ------------------------------------------------------------------
    # 2. Local-safe Supabase auth.users / auth.uid() stub
    #    Only created when schema `auth` does not already exist so this
    #    migration runs cleanly on both Supabase and vanilla Postgres 16.
    # ------------------------------------------------------------------
    op.execute(
        """
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.schemata WHERE schema_name = 'auth'
          ) THEN
            CREATE SCHEMA auth;

            CREATE TABLE auth.users (
              id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
              email              text UNIQUE,
              raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb,
              raw_app_meta_data  jsonb NOT NULL DEFAULT '{}'::jsonb,
              created_at         timestamptz NOT NULL DEFAULT now(),
              updated_at         timestamptz NOT NULL DEFAULT now()
            );

            CREATE OR REPLACE FUNCTION auth.uid()
            RETURNS uuid
            LANGUAGE sql
            STABLE
            AS $fn$
              SELECT NULLIF(
                COALESCE(
                  NULLIF(current_setting('request.jwt.claim.sub', true), ''),
                  NULLIF((NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'), '')
                ),
                ''
              )::uuid;
            $fn$;
          END IF;
        END
        $$;
        """
    )

    # ------------------------------------------------------------------
    # 3. Domain Enums
    # ------------------------------------------------------------------
    op.execute(
        """
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = 'user_role'
          ) THEN
            CREATE TYPE public.user_role AS ENUM ('member', 'reviewer', 'admin');
          END IF;

          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = 'profession_kind'
          ) THEN
            CREATE TYPE public.profession_kind AS ENUM (
              'school_student',
              'undergrad',
              'grad_student',
              'teacher',
              'researcher',
              'bioinformatician',
              'clinician',
              'developer',
              'curious_learner',
              'other'
            );
          END IF;

          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = 'learner_level'
          ) THEN
            CREATE TYPE public.learner_level AS ENUM ('beginner', 'intermediate', 'advanced');
          END IF;

          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = 'blog_status'
          ) THEN
            CREATE TYPE public.blog_status AS ENUM (
              'draft',
              'pending',
              'approved',
              'revision_requested',
              'rejected'
            );
          END IF;
        END
        $$;
        """
    )

    # ------------------------------------------------------------------
    # 4. Phase 1 Tables
    # ------------------------------------------------------------------
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.profiles (
          id                      uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
          handle                  citext UNIQUE,
          display_name            text NOT NULL DEFAULT '',
          bio                     text NOT NULL DEFAULT '',
          avatar_url              text,
          cover_url               text,
          avatar_color            text NOT NULL DEFAULT '#0f766e',
          role                    public.user_role NOT NULL DEFAULT 'member',
          is_verified_researcher  boolean NOT NULL DEFAULT false,
          profession_kind         public.profession_kind,
          profession_title        text,
          institution             text,
          field                   text,
          orcid                   text,
          scholar_url             text,
          website                 text,
          learner_level           public.learner_level,
          interests               text[] NOT NULL DEFAULT '{}'::text[],
          preferred_lang          text NOT NULL DEFAULT 'en',
          preferences             jsonb NOT NULL DEFAULT '{}'::jsonb,
          onboarding_completed_at timestamptz,
          created_at              timestamptz NOT NULL DEFAULT now(),
          updated_at              timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT ck_profiles_bio_len CHECK (char_length(bio) <= 500),
          CONSTRAINT ck_profiles_preferred_lang CHECK (preferred_lang IN ('en', 'bn')),
          CONSTRAINT ck_profiles_handle_format CHECK (
            handle IS NULL OR handle::text ~ '^[a-zA-Z0-9_.-]{3,40}$'
          )
        );

        CREATE INDEX IF NOT EXISTS idx_profiles_role
          ON public.profiles (role);
        CREATE INDEX IF NOT EXISTS idx_profiles_interests
          ON public.profiles USING gin (interests);
        CREATE INDEX IF NOT EXISTS idx_profiles_handle_trgm
          ON public.profiles USING gin ((handle::text) gin_trgm_ops);
        CREATE INDEX IF NOT EXISTS idx_profiles_display_name_trgm
          ON public.profiles USING gin (display_name gin_trgm_ops);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.user_progress (
          id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          user_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          chapter_id      text NOT NULL,
          is_completed    boolean NOT NULL DEFAULT false,
          is_bookmarked   boolean NOT NULL DEFAULT false,
          reading_seconds integer NOT NULL DEFAULT 0,
          completed_at    timestamptz,
          last_read_at    timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT uq_user_progress_user_chapter UNIQUE (user_id, chapter_id),
          CONSTRAINT ck_user_progress_reading_seconds CHECK (reading_seconds >= 0)
        );

        CREATE INDEX IF NOT EXISTS idx_user_progress_user_last_read
          ON public.user_progress (user_id, last_read_at DESC);
        CREATE INDEX IF NOT EXISTS idx_user_progress_chapter
          ON public.user_progress (chapter_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.quiz_attempts (
          id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          chapter_id       text NOT NULL,
          score            smallint NOT NULL,
          total            smallint NOT NULL,
          selected_answers jsonb NOT NULL DEFAULT '{}'::jsonb,
          created_at       timestamptz NOT NULL DEFAULT now(),
          updated_at       timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT uq_quiz_attempts_user_chapter UNIQUE (user_id, chapter_id),
          CONSTRAINT ck_quiz_attempts_score_nonneg CHECK (score >= 0),
          CONSTRAINT ck_quiz_attempts_score_le_total CHECK (total > 0 AND score <= total)
        );

        CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user
          ON public.quiz_attempts (user_id, updated_at DESC);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.chapter_overrides (
          id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          chapter_id        text NOT NULL,
          lang              text NOT NULL DEFAULT 'en',
          title             text,
          short_title       text,
          subtitle          text,
          level             public.learner_level,
          estimated_minutes integer,
          payload           jsonb NOT NULL DEFAULT '{}'::jsonb,
          updated_by        uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
          created_at        timestamptz NOT NULL DEFAULT now(),
          updated_at        timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT uq_chapter_overrides_chapter_lang UNIQUE (chapter_id, lang),
          CONSTRAINT ck_chapter_overrides_lang CHECK (lang IN ('en', 'bn')),
          CONSTRAINT ck_chapter_overrides_minutes CHECK (
            estimated_minutes IS NULL OR estimated_minutes > 0
          )
        );

        CREATE INDEX IF NOT EXISTS idx_chapter_overrides_chapter
          ON public.chapter_overrides (chapter_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.moderation_logs (
          id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          actor_id    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
          target_type text NOT NULL,
          target_id   text NOT NULL,
          action      text NOT NULL,
          note        text,
          metadata    jsonb NOT NULL DEFAULT '{}'::jsonb,
          created_at  timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT ck_moderation_logs_target_type CHECK (
            target_type IN ('blog', 'post', 'comment', 'profile', 'chapter', 'paper', 'other')
          )
        );

        CREATE INDEX IF NOT EXISTS idx_moderation_logs_recent
          ON public.moderation_logs (created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_moderation_logs_target
          ON public.moderation_logs (target_type, target_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.blog_posts (
          id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          slug               citext NOT NULL UNIQUE,
          author_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
          category           text NOT NULL,
          series             text,
          status             public.blog_status NOT NULL DEFAULT 'draft',
          review_note        text,
          reviewed_by        uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
          reviewed_at        timestamptz,
          read_minutes       smallint NOT NULL DEFAULT 4,
          title_en           text NOT NULL,
          title_bn           text NOT NULL DEFAULT '',
          excerpt_en         text NOT NULL DEFAULT '',
          excerpt_bn         text NOT NULL DEFAULT '',
          html_en            text,
          html_bn            text,
          cover_url          text,
          blocks             jsonb NOT NULL DEFAULT '[]'::jsonb,
          references_list    jsonb NOT NULL DEFAULT '[]'::jsonb,
          related_chapter_id text,
          tags_en            text[] NOT NULL DEFAULT '{}'::text[],
          tags_bn            text[] NOT NULL DEFAULT '{}'::text[],
          search_vector      tsvector GENERATED ALWAYS AS (
            setweight(to_tsvector('english', coalesce(title_en, '')), 'A') ||
            setweight(to_tsvector('english', coalesce(excerpt_en, '')), 'B') ||
            setweight(to_tsvector('simple', coalesce(title_bn, '') || ' ' || coalesce(excerpt_bn, '')), 'C')
          ) STORED,
          published_at       timestamptz,
          created_at         timestamptz NOT NULL DEFAULT now(),
          updated_at         timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT ck_blog_posts_category CHECK (
            category IN ('evolution', 'bioinformatics', 'bioinformetrics')
          ),
          CONSTRAINT ck_blog_posts_series CHECK (
            series IS NULL OR series IN (
              'myth-vs-science',
              'evolution-in-real-life',
              'cs-meets-biology',
              'paper-breakdowns'
            )
          ),
          CONSTRAINT ck_blog_posts_read_minutes CHECK (read_minutes > 0)
        );

        CREATE INDEX IF NOT EXISTS idx_blog_posts_status_pub
          ON public.blog_posts (status, published_at DESC);
        CREATE INDEX IF NOT EXISTS idx_blog_posts_author
          ON public.blog_posts (author_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_blog_posts_tags_en
          ON public.blog_posts USING gin (tags_en);
        CREATE INDEX IF NOT EXISTS idx_blog_posts_search_vector
          ON public.blog_posts USING gin (search_vector);
        """
    )

    # ------------------------------------------------------------------
    # 5. Triggers: updated_at + auth.users -> public.profiles
    # ------------------------------------------------------------------
    op.execute(
        """
        CREATE OR REPLACE FUNCTION public.set_updated_at()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $$
        BEGIN
          NEW.updated_at = now();
          RETURN NEW;
        END;
        $$;

        DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
        CREATE TRIGGER trg_profiles_updated_at
          BEFORE UPDATE ON public.profiles
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

        DROP TRIGGER IF EXISTS trg_quiz_attempts_updated_at ON public.quiz_attempts;
        CREATE TRIGGER trg_quiz_attempts_updated_at
          BEFORE UPDATE ON public.quiz_attempts
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

        DROP TRIGGER IF EXISTS trg_chapter_overrides_updated_at ON public.chapter_overrides;
        CREATE TRIGGER trg_chapter_overrides_updated_at
          BEFORE UPDATE ON public.chapter_overrides
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

        DROP TRIGGER IF EXISTS trg_blog_posts_updated_at ON public.blog_posts;
        CREATE TRIGGER trg_blog_posts_updated_at
          BEFORE UPDATE ON public.blog_posts
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
        """
    )

    op.execute(
        """
        CREATE OR REPLACE FUNCTION public.handle_new_user()
        RETURNS trigger
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = public
        AS $$
        DECLARE
          raw_name   text;
          raw_avatar text;
          raw_handle text;
          clean_handle text;
          raw_color  text;
        BEGIN
          raw_name := COALESCE(
            NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
            NULLIF(trim(NEW.raw_user_meta_data ->> 'name'), ''),
            NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
            split_part(COALESCE(NEW.email, 'learner'), '@', 1)
          );
          raw_avatar := COALESCE(
            NULLIF(trim(NEW.raw_user_meta_data ->> 'avatar_url'), ''),
            NULLIF(trim(NEW.raw_user_meta_data ->> 'picture'), '')
          );
          raw_color := COALESCE(
            NULLIF(trim(NEW.raw_user_meta_data ->> 'avatar_color'), ''),
            '#0f766e'
          );
          raw_handle := ltrim(COALESCE(trim(NEW.raw_user_meta_data ->> 'handle'), ''), '@');
          IF raw_handle ~ '^[a-zA-Z0-9_.-]{3,40}$' THEN
            clean_handle := lower(raw_handle);
          ELSE
            -- Leave NULL so the frontend routes first-time users to /onboarding.
            clean_handle := NULL;
          END IF;

          INSERT INTO public.profiles (
            id, handle, display_name, avatar_url, avatar_color, role, is_verified_researcher
          )
          VALUES (
            NEW.id, clean_handle, raw_name, raw_avatar, raw_color, 'member', false
          )
          ON CONFLICT (id) DO NOTHING;

          RETURN NEW;
        END;
        $$;

        DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
        CREATE TRIGGER on_auth_user_created
          AFTER INSERT ON auth.users
          FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
        """
    )

    # ------------------------------------------------------------------
    # 6. Row Level Security (RLS) on all 6 Phase 1 tables
    # ------------------------------------------------------------------
    op.execute(
        """
        ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.user_progress     ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.quiz_attempts     ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.chapter_overrides ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.moderation_logs   ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.blog_posts        ENABLE ROW LEVEL SECURITY;

        -- profiles: public read; owner update without role or verification escalation; admin update
        DROP POLICY IF EXISTS profiles_public_read ON public.profiles;
        CREATE POLICY profiles_public_read ON public.profiles
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS profiles_owner_update ON public.profiles;
        CREATE POLICY profiles_owner_update ON public.profiles
          FOR UPDATE
          USING ((SELECT auth.uid()) = id)
          WITH CHECK (
            (SELECT auth.uid()) = id
            AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
            AND is_verified_researcher = (
              SELECT p.is_verified_researcher FROM public.profiles p WHERE p.id = (SELECT auth.uid())
            )
          );

        DROP POLICY IF EXISTS profiles_admin_update ON public.profiles;
        CREATE POLICY profiles_admin_update ON public.profiles
          FOR UPDATE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          )
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- user_progress: owner only
        DROP POLICY IF EXISTS user_progress_owner_all ON public.user_progress;
        CREATE POLICY user_progress_owner_all ON public.user_progress
          FOR ALL
          USING ((SELECT auth.uid()) = user_id)
          WITH CHECK ((SELECT auth.uid()) = user_id);

        -- quiz_attempts: owner only
        DROP POLICY IF EXISTS quiz_attempts_owner_all ON public.quiz_attempts;
        CREATE POLICY quiz_attempts_owner_all ON public.quiz_attempts
          FOR ALL
          USING ((SELECT auth.uid()) = user_id)
          WITH CHECK ((SELECT auth.uid()) = user_id);

        -- chapter_overrides: admin only
        DROP POLICY IF EXISTS chapter_overrides_admin_only ON public.chapter_overrides;
        CREATE POLICY chapter_overrides_admin_only ON public.chapter_overrides
          FOR ALL
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          )
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- moderation_logs: admin only
        DROP POLICY IF EXISTS moderation_logs_admin_only ON public.moderation_logs;
        CREATE POLICY moderation_logs_admin_only ON public.moderation_logs
          FOR ALL
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          )
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- blog_posts: approved-or-own-or-reviewer/admin read
        DROP POLICY IF EXISTS blog_posts_read_approved_or_own ON public.blog_posts;
        CREATE POLICY blog_posts_read_approved_or_own ON public.blog_posts
          FOR SELECT
          USING (
            status = 'approved'
            OR (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        -- blog_posts: author creates draft or pending only (cannot self-approve)
        DROP POLICY IF EXISTS blog_posts_author_insert ON public.blog_posts;
        CREATE POLICY blog_posts_author_insert ON public.blog_posts
          FOR INSERT
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            AND status IN ('draft', 'pending')
          );

        -- blog_posts: author edits draft or revision_requested only (cannot approve/reject)
        DROP POLICY IF EXISTS blog_posts_author_edit_draft_or_revision ON public.blog_posts;
        CREATE POLICY blog_posts_author_edit_draft_or_revision ON public.blog_posts
          FOR UPDATE
          USING (
            (SELECT auth.uid()) = author_id
            AND status IN ('draft', 'revision_requested')
          )
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            AND status IN ('draft', 'pending', 'revision_requested')
          );

        -- blog_posts: reviewer or admin approves / requests revision / rejects
        DROP POLICY IF EXISTS blog_posts_reviewer_admin_update ON public.blog_posts;
        CREATE POLICY blog_posts_reviewer_admin_update ON public.blog_posts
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

        -- blog_posts: author deletes own draft or admin deletes any
        DROP POLICY IF EXISTS blog_posts_author_or_admin_delete ON public.blog_posts;
        CREATE POLICY blog_posts_author_or_admin_delete ON public.blog_posts
          FOR DELETE
          USING (
            ((SELECT auth.uid()) = author_id AND status = 'draft')
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;")
    op.execute("DROP FUNCTION IF EXISTS public.handle_new_user();")

    op.execute("DROP TABLE IF EXISTS public.blog_posts;")
    op.execute("DROP TABLE IF EXISTS public.moderation_logs;")
    op.execute("DROP TABLE IF EXISTS public.chapter_overrides;")
    op.execute("DROP TABLE IF EXISTS public.quiz_attempts;")
    op.execute("DROP TABLE IF EXISTS public.user_progress;")
    op.execute("DROP TABLE IF EXISTS public.profiles;")

    op.execute("DROP FUNCTION IF EXISTS public.set_updated_at();")

    op.execute("DROP TYPE IF EXISTS public.blog_status;")
    op.execute("DROP TYPE IF EXISTS public.learner_level;")
    op.execute("DROP TYPE IF EXISTS public.profession_kind;")
    op.execute("DROP TYPE IF EXISTS public.user_role;")
