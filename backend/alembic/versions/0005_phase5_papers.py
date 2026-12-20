"""Phase 5 Architecture v2 research papers, summaries, saves, authorships, and reactions.

Revision ID: 0005_phase5_papers
Revises: 0004_phase4_blogs
Create Date: 2026-12-20
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0005_phase5_papers"
down_revision: Union[str, Sequence[str], None] = "0004_phase4_blogs"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ------------------------------------------------------------------
    # 1. Phase 5 Tables (5 tables)
    # ------------------------------------------------------------------
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.papers (
          id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          doi                   text UNIQUE,
          pmid                  text UNIQUE,
          preprint_id           text UNIQUE,
          title                 text NOT NULL,
          authors               jsonb NOT NULL DEFAULT '[]'::jsonb,
          journal               text,
          published_at          date,
          is_preprint           boolean NOT NULL DEFAULT false,
          abstract              text,
          abstract_license      text,
          url                   text NOT NULL,
          topics                text[] NOT NULL DEFAULT '{}'::text[],
          prerequisite_node_ids text[] NOT NULL DEFAULT '{}'::text[],
          citation_count        integer,
          source                text NOT NULL,
          search_vector         tsvector GENERATED ALWAYS AS (
            setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
            setweight(to_tsvector('english', coalesce(journal, '')), 'B') ||
            setweight(to_tsvector('english', coalesce(abstract, '')), 'C')
          ) STORED,
          fetched_at            timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT ck_papers_citation_count_nonneg CHECK (
            citation_count IS NULL OR citation_count >= 0
          ),
          CONSTRAINT ck_papers_source CHECK (
            source IN (
              'pubmed',
              'biorxiv',
              'medrxiv',
              'europepmc',
              'openalex',
              'crossref',
              'user_import'
            )
          )
        );

        CREATE INDEX IF NOT EXISTS idx_papers_published_at
          ON public.papers (published_at DESC);
        CREATE INDEX IF NOT EXISTS idx_papers_topics
          ON public.papers USING gin (topics);
        CREATE INDEX IF NOT EXISTS idx_papers_search_vector
          ON public.papers USING gin (search_vector);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.paper_summaries (
          id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          paper_id   uuid NOT NULL REFERENCES public.papers(id) ON DELETE CASCADE,
          author_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          lang       text NOT NULL,
          body       text NOT NULL,
          status     text NOT NULL DEFAULT 'pending',
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT ck_paper_summaries_lang CHECK (lang IN ('en', 'bn')),
          CONSTRAINT ck_paper_summaries_status CHECK (
            status IN ('pending', 'approved', 'rejected')
          )
        );

        CREATE INDEX IF NOT EXISTS idx_paper_summaries_paper_status
          ON public.paper_summaries (paper_id, status);

        DROP TRIGGER IF EXISTS trg_paper_summaries_updated_at ON public.paper_summaries;
        CREATE TRIGGER trg_paper_summaries_updated_at
          BEFORE UPDATE ON public.paper_summaries
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.paper_saves (
          user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          paper_id   uuid NOT NULL REFERENCES public.papers(id) ON DELETE CASCADE,
          created_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, paper_id)
        );

        CREATE INDEX IF NOT EXISTS idx_paper_saves_paper
          ON public.paper_saves (paper_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.paper_authorships (
          profile_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          paper_id     uuid NOT NULL REFERENCES public.papers(id) ON DELETE CASCADE,
          verified_via text NOT NULL,
          created_at   timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (profile_id, paper_id),
          CONSTRAINT ck_paper_authorships_verified_via CHECK (
            verified_via IN ('orcid', 'admin')
          )
        );

        CREATE INDEX IF NOT EXISTS idx_paper_authorships_paper
          ON public.paper_authorships (paper_id);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.paper_reactions (
          user_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          paper_id   uuid NOT NULL REFERENCES public.papers(id) ON DELETE CASCADE,
          kind       public.reaction_kind NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, paper_id, kind)
        );

        CREATE INDEX IF NOT EXISTS idx_paper_reactions_paper_kind
          ON public.paper_reactions (paper_id, kind);
        """
    )

    # ------------------------------------------------------------------
    # 2. Wire Phase 3 posts.paper_id & comments.paper_id FKs to papers
    # ------------------------------------------------------------------
    op.execute(
        """
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'fk_posts_paper_id'
              AND conrelid = 'public.posts'::regclass
          ) THEN
            ALTER TABLE public.posts
              ADD CONSTRAINT fk_posts_paper_id
              FOREIGN KEY (paper_id) REFERENCES public.papers(id) ON DELETE SET NULL;
          END IF;

          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'fk_comments_paper_id'
              AND conrelid = 'public.comments'::regclass
          ) THEN
            ALTER TABLE public.comments
              ADD CONSTRAINT fk_comments_paper_id
              FOREIGN KEY (paper_id) REFERENCES public.papers(id) ON DELETE CASCADE;
          END IF;
        END
        $$;
        """
    )

    # ------------------------------------------------------------------
    # 3. Row Level Security (RLS) on all 5 Phase 5 tables
    # ------------------------------------------------------------------
    op.execute(
        """
        ALTER TABLE public.papers            ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.paper_summaries   ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.paper_saves       ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.paper_authorships ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.paper_reactions   ENABLE ROW LEVEL SECURITY;

        -- papers: public read, authenticated/admin insert, admin update/delete
        DROP POLICY IF EXISTS papers_public_read ON public.papers;
        CREATE POLICY papers_public_read ON public.papers
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS papers_auth_insert ON public.papers;
        CREATE POLICY papers_auth_insert ON public.papers
          FOR INSERT
          WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

        DROP POLICY IF EXISTS papers_admin_update ON public.papers;
        CREATE POLICY papers_admin_update ON public.papers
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

        DROP POLICY IF EXISTS papers_admin_delete ON public.papers;
        CREATE POLICY papers_admin_delete ON public.papers
          FOR DELETE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- paper_summaries: approved or own or reviewer/admin read; author inserts pending; reviewer/admin approves
        DROP POLICY IF EXISTS paper_summaries_read_approved_or_own ON public.paper_summaries;
        CREATE POLICY paper_summaries_read_approved_or_own ON public.paper_summaries
          FOR SELECT
          USING (
            status = 'approved'
            OR (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role IN ('reviewer', 'admin')
            )
          );

        DROP POLICY IF EXISTS paper_summaries_author_insert ON public.paper_summaries;
        CREATE POLICY paper_summaries_author_insert ON public.paper_summaries
          FOR INSERT
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            AND status = 'pending'
          );

        DROP POLICY IF EXISTS paper_summaries_author_update ON public.paper_summaries;
        CREATE POLICY paper_summaries_author_update ON public.paper_summaries
          FOR UPDATE
          USING (
            (SELECT auth.uid()) = author_id
            AND status = 'pending'
          )
          WITH CHECK (
            (SELECT auth.uid()) = author_id
            AND status = 'pending'
          );

        DROP POLICY IF EXISTS paper_summaries_reviewer_admin_update ON public.paper_summaries;
        CREATE POLICY paper_summaries_reviewer_admin_update ON public.paper_summaries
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

        DROP POLICY IF EXISTS paper_summaries_owner_or_admin_delete ON public.paper_summaries;
        CREATE POLICY paper_summaries_owner_or_admin_delete ON public.paper_summaries
          FOR DELETE
          USING (
            (SELECT auth.uid()) = author_id
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- paper_saves: owner-only
        DROP POLICY IF EXISTS paper_saves_owner_all ON public.paper_saves;
        CREATE POLICY paper_saves_owner_all ON public.paper_saves
          FOR ALL
          USING ((SELECT auth.uid()) = user_id)
          WITH CHECK ((SELECT auth.uid()) = user_id);

        -- paper_authorships: public read, verified researcher self-claim or admin write
        DROP POLICY IF EXISTS paper_authorships_public_read ON public.paper_authorships;
        CREATE POLICY paper_authorships_public_read ON public.paper_authorships
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS paper_authorships_verified_or_admin_insert ON public.paper_authorships;
        CREATE POLICY paper_authorships_verified_or_admin_insert ON public.paper_authorships
          FOR INSERT
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
            OR (
              (SELECT auth.uid()) = profile_id
              AND verified_via = 'orcid'
              AND EXISTS (
                SELECT 1 FROM public.profiles p
                WHERE p.id = (SELECT auth.uid()) AND p.is_verified_researcher = true
              )
            )
          );

        DROP POLICY IF EXISTS paper_authorships_admin_update ON public.paper_authorships;
        CREATE POLICY paper_authorships_admin_update ON public.paper_authorships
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

        DROP POLICY IF EXISTS paper_authorships_admin_delete ON public.paper_authorships;
        CREATE POLICY paper_authorships_admin_delete ON public.paper_authorships
          FOR DELETE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- paper_reactions: public read, owner write
        DROP POLICY IF EXISTS paper_reactions_public_read ON public.paper_reactions;
        CREATE POLICY paper_reactions_public_read ON public.paper_reactions
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS paper_reactions_owner_insert ON public.paper_reactions;
        CREATE POLICY paper_reactions_owner_insert ON public.paper_reactions
          FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);

        DROP POLICY IF EXISTS paper_reactions_owner_delete ON public.paper_reactions;
        CREATE POLICY paper_reactions_owner_delete ON public.paper_reactions
          FOR DELETE USING ((SELECT auth.uid()) = user_id);
        """
    )


def downgrade() -> None:
    op.execute("ALTER TABLE public.comments DROP CONSTRAINT IF EXISTS fk_comments_paper_id;")
    op.execute("ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS fk_posts_paper_id;")

    op.execute("DROP TABLE IF EXISTS public.paper_reactions;")
    op.execute("DROP TABLE IF EXISTS public.paper_authorships;")
    op.execute("DROP TABLE IF EXISTS public.paper_saves;")
    op.execute("DROP TABLE IF EXISTS public.paper_summaries;")
    op.execute("DROP TABLE IF EXISTS public.papers;")
