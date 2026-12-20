"""Phase 4 Architecture v2 blog triage metadata, hardened RLS, and reviewer moderation logs.

Revision ID: 0004_phase4_blogs
Revises: 0003_phase3_posts
Create Date: 2026-12-20
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0004_phase4_blogs"
down_revision: Union[str, Sequence[str], None] = "0003_phase3_posts"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ------------------------------------------------------------------
    # 1. Editorial triage columns on public.blog_posts
    # ------------------------------------------------------------------
    op.execute(
        """
        ALTER TABLE public.blog_posts
          ADD COLUMN IF NOT EXISTS word_count integer NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS has_references boolean NOT NULL DEFAULT false,
          ADD COLUMN IF NOT EXISTS is_bilingual boolean NOT NULL DEFAULT false,
          ADD COLUMN IF NOT EXISTS flagged_keywords text[] NOT NULL DEFAULT '{}'::text[],
          ADD COLUMN IF NOT EXISTS submitted_at timestamptz;

        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'ck_blog_posts_word_count_nonneg'
              AND conrelid = 'public.blog_posts'::regclass
          ) THEN
            ALTER TABLE public.blog_posts
              ADD CONSTRAINT ck_blog_posts_word_count_nonneg CHECK (word_count >= 0);
          END IF;
        END
        $$;

        CREATE INDEX IF NOT EXISTS idx_blog_posts_status_created_asc
          ON public.blog_posts (status, created_at ASC);
        """
    )

    # ------------------------------------------------------------------
    # 2. Harden public.blog_posts RLS policies
    #    - Authors insert only draft or pending.
    #    - Authors edit draft/revision_requested (cannot set approved/rejected).
    #    - Authors editing an approved post may only revert it to pending.
    #    - Only reviewer or admin can approve, reject, or request revision.
    # ------------------------------------------------------------------
    op.execute(
        """
        ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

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

        DROP POLICY IF EXISTS blog_posts_author_insert ON public.blog_posts;
        CREATE POLICY blog_posts_author_insert ON public.blog_posts
          FOR INSERT
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            AND status IN ('draft', 'pending')
          );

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

        DROP POLICY IF EXISTS blog_posts_author_revert_approved_to_pending ON public.blog_posts;
        CREATE POLICY blog_posts_author_revert_approved_to_pending ON public.blog_posts
          FOR UPDATE
          USING (
            (SELECT auth.uid()) = author_id
            AND status = 'approved'
          )
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            AND status = 'pending'
          );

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

        DROP POLICY IF EXISTS blog_posts_author_or_admin_delete ON public.blog_posts;
        CREATE POLICY blog_posts_author_or_admin_delete ON public.blog_posts
          FOR DELETE
          USING (
            ((SELECT auth.uid()) = author_id AND status <> 'approved')
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );
        """
    )

    # ------------------------------------------------------------------
    # 3. Update public.moderation_logs RLS
    #    - Reviewers and admins can INSERT audit rows.
    #    - Admins can SELECT, UPDATE, and DELETE audit rows.
    # ------------------------------------------------------------------
    op.execute(
        """
        ALTER TABLE public.moderation_logs ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS moderation_logs_admin_only ON public.moderation_logs;
        DROP POLICY IF EXISTS moderation_logs_admin_read ON public.moderation_logs;
        DROP POLICY IF EXISTS moderation_logs_mod_insert ON public.moderation_logs;
        DROP POLICY IF EXISTS moderation_logs_admin_update ON public.moderation_logs;
        DROP POLICY IF EXISTS moderation_logs_admin_delete ON public.moderation_logs;

        CREATE POLICY moderation_logs_admin_read ON public.moderation_logs
          FOR SELECT
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        CREATE POLICY moderation_logs_mod_insert ON public.moderation_logs
          FOR INSERT
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        CREATE POLICY moderation_logs_admin_update ON public.moderation_logs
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

        CREATE POLICY moderation_logs_admin_delete ON public.moderation_logs
          FOR DELETE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );
        """
    )


def downgrade() -> None:
    # Restore Phase 1 moderation_logs policy
    op.execute(
        """
        DROP POLICY IF EXISTS moderation_logs_admin_read ON public.moderation_logs;
        DROP POLICY IF EXISTS moderation_logs_mod_insert ON public.moderation_logs;
        DROP POLICY IF EXISTS moderation_logs_admin_update ON public.moderation_logs;
        DROP POLICY IF EXISTS moderation_logs_admin_delete ON public.moderation_logs;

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
        """
    )

    op.execute(
        """
        DROP POLICY IF EXISTS blog_posts_author_revert_approved_to_pending ON public.blog_posts;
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

        DROP INDEX IF EXISTS public.idx_blog_posts_status_created_asc;
        ALTER TABLE public.blog_posts
          DROP CONSTRAINT IF EXISTS ck_blog_posts_word_count_nonneg,
          DROP COLUMN IF EXISTS submitted_at,
          DROP COLUMN IF EXISTS flagged_keywords,
          DROP COLUMN IF EXISTS is_bilingual,
          DROP COLUMN IF EXISTS has_references,
          DROP COLUMN IF EXISTS word_count;
        """
    )
