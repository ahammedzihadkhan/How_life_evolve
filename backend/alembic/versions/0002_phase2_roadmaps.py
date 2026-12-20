"""Phase 2 Architecture v2 learning roadmaps, DAG nodes/edges, and node progress.

Revision ID: 0002_phase2_roadmaps
Revises: 0001_phase1_foundation
Create Date: 2026-12-20
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0002_phase2_roadmaps"
down_revision: Union[str, Sequence[str], None] = "0001_phase1_foundation"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ------------------------------------------------------------------
    # 1. Phase 2 Enums
    # ------------------------------------------------------------------
    op.execute(
        """
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = 'roadmap_node_kind'
          ) THEN
            CREATE TYPE public.roadmap_node_kind AS ENUM (
              'chapter',
              'lab',
              'myth',
              'video',
              'paper',
              'quiz'
            );
          END IF;

          IF NOT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'public' AND t.typname = 'node_progress_state'
          ) THEN
            CREATE TYPE public.node_progress_state AS ENUM ('started', 'completed');
          END IF;
        END
        $$;
        """
    )

    # ------------------------------------------------------------------
    # 2. Phase 2 Tables: roadmaps, roadmap_nodes, roadmap_edges, node_progress
    # ------------------------------------------------------------------
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.roadmaps (
          id              text PRIMARY KEY,
          slug            citext NOT NULL UNIQUE,
          title_en        text NOT NULL,
          title_bn        text NOT NULL DEFAULT '',
          description_en  text NOT NULL DEFAULT '',
          description_bn  text NOT NULL DEFAULT '',
          level           public.learner_level NOT NULL DEFAULT 'beginner',
          estimated_hours smallint NOT NULL DEFAULT 1,
          sort_order      integer NOT NULL DEFAULT 0,
          is_published    boolean NOT NULL DEFAULT true,
          created_at      timestamptz NOT NULL DEFAULT now(),
          updated_at      timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT ck_roadmaps_estimated_hours CHECK (estimated_hours > 0)
        );

        CREATE INDEX IF NOT EXISTS idx_roadmaps_sort_order
          ON public.roadmaps (sort_order ASC);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.roadmap_nodes (
          id                text PRIMARY KEY,
          roadmap_id        text NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
          title_en          text NOT NULL,
          title_bn          text NOT NULL DEFAULT '',
          description_en    text NOT NULL DEFAULT '',
          description_bn    text NOT NULL DEFAULT '',
          kind              public.roadmap_node_kind NOT NULL,
          content_ref       text NOT NULL,
          position_x        integer NOT NULL DEFAULT 0,
          position_y        integer NOT NULL DEFAULT 0,
          estimated_minutes smallint NOT NULL DEFAULT 10,
          sort_order        integer NOT NULL DEFAULT 0,
          created_at        timestamptz NOT NULL DEFAULT now(),
          updated_at        timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT ck_roadmap_nodes_estimated_minutes CHECK (estimated_minutes > 0)
        );

        CREATE INDEX IF NOT EXISTS idx_roadmap_nodes_roadmap_order
          ON public.roadmap_nodes (roadmap_id, sort_order ASC);
        CREATE INDEX IF NOT EXISTS idx_roadmap_nodes_content_ref
          ON public.roadmap_nodes (content_ref);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.roadmap_edges (
          id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          roadmap_id text NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
          from_node  text NOT NULL REFERENCES public.roadmap_nodes(id) ON DELETE CASCADE,
          to_node    text NOT NULL REFERENCES public.roadmap_nodes(id) ON DELETE CASCADE,
          CONSTRAINT uq_roadmap_edges_pair UNIQUE (from_node, to_node),
          CONSTRAINT ck_roadmap_edges_no_self_loop CHECK (from_node <> to_node)
        );

        CREATE INDEX IF NOT EXISTS idx_roadmap_edges_roadmap
          ON public.roadmap_edges (roadmap_id);
        CREATE INDEX IF NOT EXISTS idx_roadmap_edges_to_node
          ON public.roadmap_edges (to_node);
        """
    )

    op.execute(
        """
        CREATE TABLE IF NOT EXISTS public.node_progress (
          id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          user_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
          node_id      text NOT NULL REFERENCES public.roadmap_nodes(id) ON DELETE CASCADE,
          state        public.node_progress_state NOT NULL DEFAULT 'started',
          started_at   timestamptz NOT NULL DEFAULT now(),
          completed_at timestamptz,
          updated_at   timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT uq_node_progress_user_node UNIQUE (user_id, node_id)
        );

        CREATE INDEX IF NOT EXISTS idx_node_progress_user
          ON public.node_progress (user_id, updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_node_progress_node
          ON public.node_progress (node_id);
        """
    )

    # ------------------------------------------------------------------
    # 3. updated_at Triggers
    # ------------------------------------------------------------------
    op.execute(
        """
        DROP TRIGGER IF EXISTS trg_roadmaps_updated_at ON public.roadmaps;
        CREATE TRIGGER trg_roadmaps_updated_at
          BEFORE UPDATE ON public.roadmaps
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

        DROP TRIGGER IF EXISTS trg_roadmap_nodes_updated_at ON public.roadmap_nodes;
        CREATE TRIGGER trg_roadmap_nodes_updated_at
          BEFORE UPDATE ON public.roadmap_nodes
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

        DROP TRIGGER IF EXISTS trg_node_progress_updated_at ON public.node_progress;
        CREATE TRIGGER trg_node_progress_updated_at
          BEFORE UPDATE ON public.node_progress
          FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
        """
    )

    # ------------------------------------------------------------------
    # 4. Row Level Security (RLS) on all 4 Phase 2 tables
    # ------------------------------------------------------------------
    op.execute(
        """
        ALTER TABLE public.roadmaps      ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.roadmap_nodes ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.roadmap_edges ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.node_progress ENABLE ROW LEVEL SECURITY;

        -- roadmaps: public read (published), admin write
        DROP POLICY IF EXISTS roadmaps_public_read ON public.roadmaps;
        CREATE POLICY roadmaps_public_read ON public.roadmaps
          FOR SELECT
          USING (
            is_published = true
            OR EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        DROP POLICY IF EXISTS roadmaps_admin_insert ON public.roadmaps;
        CREATE POLICY roadmaps_admin_insert ON public.roadmaps
          FOR INSERT
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        DROP POLICY IF EXISTS roadmaps_admin_update ON public.roadmaps;
        CREATE POLICY roadmaps_admin_update ON public.roadmaps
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

        DROP POLICY IF EXISTS roadmaps_admin_delete ON public.roadmaps;
        CREATE POLICY roadmaps_admin_delete ON public.roadmaps
          FOR DELETE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- roadmap_nodes: public read, admin write
        DROP POLICY IF EXISTS roadmap_nodes_public_read ON public.roadmap_nodes;
        CREATE POLICY roadmap_nodes_public_read ON public.roadmap_nodes
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS roadmap_nodes_admin_insert ON public.roadmap_nodes;
        CREATE POLICY roadmap_nodes_admin_insert ON public.roadmap_nodes
          FOR INSERT
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        DROP POLICY IF EXISTS roadmap_nodes_admin_update ON public.roadmap_nodes;
        CREATE POLICY roadmap_nodes_admin_update ON public.roadmap_nodes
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

        DROP POLICY IF EXISTS roadmap_nodes_admin_delete ON public.roadmap_nodes;
        CREATE POLICY roadmap_nodes_admin_delete ON public.roadmap_nodes
          FOR DELETE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- roadmap_edges: public read, admin write
        DROP POLICY IF EXISTS roadmap_edges_public_read ON public.roadmap_edges;
        CREATE POLICY roadmap_edges_public_read ON public.roadmap_edges
          FOR SELECT USING (true);

        DROP POLICY IF EXISTS roadmap_edges_admin_insert ON public.roadmap_edges;
        CREATE POLICY roadmap_edges_admin_insert ON public.roadmap_edges
          FOR INSERT
          WITH CHECK (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        DROP POLICY IF EXISTS roadmap_edges_admin_update ON public.roadmap_edges;
        CREATE POLICY roadmap_edges_admin_update ON public.roadmap_edges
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

        DROP POLICY IF EXISTS roadmap_edges_admin_delete ON public.roadmap_edges;
        CREATE POLICY roadmap_edges_admin_delete ON public.roadmap_edges
          FOR DELETE
          USING (
            EXISTS (
              SELECT 1 FROM public.profiles p
              WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin'
            )
          );

        -- node_progress: owner-only read/write
        DROP POLICY IF EXISTS node_progress_owner_all ON public.node_progress;
        CREATE POLICY node_progress_owner_all ON public.node_progress
          FOR ALL
          USING ((SELECT auth.uid()) = user_id)
          WITH CHECK ((SELECT auth.uid()) = user_id);
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS public.node_progress;")
    op.execute("DROP TABLE IF EXISTS public.roadmap_edges;")
    op.execute("DROP TABLE IF EXISTS public.roadmap_nodes;")
    op.execute("DROP TABLE IF EXISTS public.roadmaps;")

    op.execute("DROP TYPE IF EXISTS public.node_progress_state;")
    op.execute("DROP TYPE IF EXISTS public.roadmap_node_kind;")
