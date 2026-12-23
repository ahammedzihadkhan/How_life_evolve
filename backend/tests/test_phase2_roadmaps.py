from __future__ import annotations

import time
import uuid
from concurrent.futures import ThreadPoolExecutor

import jwt
import psycopg
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.config import settings
from app.db.postgres import create_pg_engine, create_session_factory
from app.db.sync_roadmaps import validate_roadmaps
from app.main import create_app
from app.models.pg_models import LearnerLevel, NodeProgress, Profile, UserRole



def _make_token(user_id: uuid.UUID, email: str = "phase2@example.com") -> str:
    now = int(time.time())
    return jwt.encode(
        {"sub": str(user_id), "email": email, "iat": now, "exp": now + 3600},
        settings.jwt_secret,
        algorithm="HS256",
    )


@pytest.fixture(scope="module")
def pg_engine(live_pg_url: str):
    engine = create_pg_engine(live_pg_url)
    yield engine
    engine.dispose()


@pytest.fixture()
def live_api(pg_engine, tmp_path):
    factory = create_session_factory(pg_engine)
    user_a_id = uuid.uuid4()
    user_b_id = uuid.uuid4()

    # Insert into auth.users so handle_new_user() trigger creates public.profiles rows
    with factory() as session:
        session.execute(
            text(
                "INSERT INTO auth.users (id, email, raw_user_meta_data) "
                "VALUES (:id1, :e1, CAST(:m1 AS jsonb)), (:id2, :e2, CAST(:m2 AS jsonb))"
            ),
            {
                "id1": user_a_id,
                "e1": f"p2a-{user_a_id.hex[:8]}@example.com",
                "m1": '{"display_name": "Phase2 Learner A"}',
                "id2": user_b_id,
                "e2": f"p2b-{user_b_id.hex[:8]}@example.com",
                "m2": '{"display_name": "Phase2 Learner B"}',
            },
        )
        session.commit()

    app = create_app(
        pg_session_factory_override=factory,
        uploads_dir_override=tmp_path / "uploads",
        seed_on_startup=False,
    )
    try:
        with TestClient(app) as client:
            yield {
                "client": client,
                "factory": factory,
                "user_a_id": user_a_id,
                "user_b_id": user_b_id,
                "token_a": _make_token(user_a_id, "p2a@example.com"),
                "token_b": _make_token(user_b_id, "p2b@example.com"),
            }
    finally:
        with factory() as session:
            session.execute(
                text("DELETE FROM auth.users WHERE id IN (:id1, :id2)"),
                {"id1": user_a_id, "id2": user_b_id},
            )
            session.commit()


def test_live_alembic_version_and_roadmap_validation(pg_engine) -> None:
    """Verify 0002_phase2_roadmaps is applied, 3 roadmaps synced, DAGs acyclic, refs valid."""
    report = validate_roadmaps()
    assert report["ok"] is True, f"Validation errors: {report['errors']}"
    assert report["roadmaps"] == 3
    assert report["nodes"] >= 30
    assert report["edges"] >= 30

    with pg_engine.connect() as conn:
        rev = conn.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        assert rev >= "0002_phase2_roadmaps"

        roadmap_ids = {
            row[0]
            for row in conn.execute(text("SELECT id FROM public.roadmaps")).all()
        }
        assert roadmap_ids == {
            "evolution-from-zero",
            "bioinformatics-foundations",
            "becoming-a-researcher",
        }

        for tbl in ("roadmaps", "roadmap_nodes", "roadmap_edges", "node_progress"):
            rls_enabled = conn.execute(
                text(
                    "SELECT relrowsecurity FROM pg_class c "
                    "JOIN pg_namespace n ON n.oid = c.relnamespace "
                    "WHERE n.nspname = 'public' AND c.relname = :tbl"
                ),
                {"tbl": tbl},
            ).scalar_one()
            assert rls_enabled is True, f"RLS not enabled on public.{tbl}"


def test_roadmaps_list_detail_dag_unlock_and_next_progression(live_api) -> None:
    client: TestClient = live_api["client"]
    headers_a = {"Authorization": f"Bearer {live_api['token_a']}"}
    headers_b = {"Authorization": f"Bearer {live_api['token_b']}"}

    # 1. Guest GET /api/roadmaps returns all 3 in sort order
    list_res = client.get("/api/roadmaps")
    assert list_res.status_code == 200
    rms = list_res.json()["roadmaps"]
    assert [r["id"] for r in rms] == [
        "evolution-from-zero",
        "bioinformatics-foundations",
        "becoming-a-researcher",
    ]
    assert all(r["nodeCount"] > 0 for r in rms)

    # 2. Guest GET /api/roadmaps/{id}/next returns first entry node
    guest_next = client.get("/api/roadmaps/evolution-from-zero/next")
    assert guest_next.status_code == 200
    assert guest_next.json()["node"] is not None
    assert guest_next.json()["node"]["unlocked"] is True

    # 3. Inspect DAG of evolution-from-zero to find an entry node and a downstream locked node
    detail_res = client.get("/api/roadmaps/evolution-from-zero", headers=headers_a)
    assert detail_res.status_code == 200
    detail = detail_res.json()
    nodes = detail["nodes"]
    edges = detail["edges"]
    assert len(nodes) > 0 and len(edges) > 0

    node_by_id = {n["id"]: n for n in nodes}
    # Pick a downstream node whose prerequisites are ALL entry nodes (no prereqs of their own)
    target_downstream = None
    for n in nodes:
        prereqs = n["prerequisites"]
        if prereqs and all(len(node_by_id[p]["prerequisites"]) == 0 for p in prereqs):
            target_downstream = n
            break
    assert target_downstream is not None, "Expected a 2nd-tier node with entry prerequisites"
    assert target_downstream["unlocked"] is False
    assert target_downstream["state"] == "locked"

    # 4. Mark first prereq started -> /next should prefer started node
    first_prereq = target_downstream["prerequisites"][0]
    start_res = client.put(
        f"/api/progress/nodes/{first_prereq}",
        headers=headers_a,
        json={"state": "started"},
    )
    assert start_res.status_code == 200
    assert start_res.json()["progress"]["state"] == "started"

    next_after_start = client.get("/api/roadmaps/evolution-from-zero/next", headers=headers_a)
    assert next_after_start.status_code == 200
    assert next_after_start.json()["node"]["id"] == first_prereq

    # 5. Complete all prerequisites of target_downstream -> target_downstream unlocks!
    newly_unlocked_all: set[str] = set()
    for pid in target_downstream["prerequisites"]:
        comp_res = client.put(
            f"/api/progress/nodes/{pid}",
            headers=headers_a,
            json={"state": "completed"},
        )
        assert comp_res.status_code == 200
        newly_unlocked_all.update(comp_res.json()["newlyUnlocked"])

    assert target_downstream["id"] in newly_unlocked_all

    # Verify detail now shows target_downstream unlocked
    detail_after = client.get("/api/roadmaps/evolution-from-zero", headers=headers_a).json()
    after_node = next(n for n in detail_after["nodes"] if n["id"] == target_downstream["id"])
    assert after_node["unlocked"] is True
    assert after_node["state"] == "unlocked"

    # 6. GET /api/progress/nodes reflects completed count, streak, and badges for user A
    prog_a = client.get("/api/progress/nodes", headers=headers_a)
    assert prog_a.status_code == 200
    prog_a_json = prog_a.json()
    assert prog_a_json["completedCount"] == len(target_downstream["prerequisites"])
    assert prog_a_json["streak"]["currentDays"] >= 1
    assert any(b["id"] == "path_started" for b in prog_a_json["badges"])

    # User B has zero progress (isolated)
    prog_b = client.get("/api/progress/nodes", headers=headers_b)
    assert prog_b.status_code == 200
    assert prog_b.json()["completedCount"] == 0

    # Unknown node returns 404; invalid state returns 400
    assert (
        client.put(
            "/api/progress/nodes/does-not-exist-xyz",
            headers=headers_a,
            json={"state": "completed"},
        ).status_code
        == 404
    )
    assert (
        client.put(
            f"/api/progress/nodes/{first_prereq}",
            headers=headers_a,
            json={"state": "invalid_state"},
        ).status_code
        == 400
    )


def test_progress_saves_from_many_tabs_at_once(live_api) -> None:
    client: TestClient = live_api["client"]
    headers = {"Authorization": f"Bearer {live_api['token_a']}"}
    for round_no in range(5):
        chapters = [f"tab-test-{round_no}-{i}" for i in range(20)]
        body = {"progress": {"completedChapters": chapters, "activeChapterId": chapters[0]}}
        with ThreadPoolExecutor(8) as pool:
            codes = list(
                pool.map(
                    lambda _: client.put("/api/progress", json=body, headers=headers).status_code,
                    range(8),
                )
            )
        assert codes == [200] * 8


def test_placement_quiz_scoring_and_profile_persistence(live_api) -> None:
    client: TestClient = live_api["client"]
    headers_a = {"Authorization": f"Bearer {live_api['token_a']}"}

    # Guest beginner placement with misconceptions
    guest_res = client.post(
        "/api/roadmaps/placement",
        json={
            "placementAnswers": {"q1": 0, "q2": 0, "q3": 0, "q4": 1, "q5": 0},
            "misconceptionAnswers": {
                "just-a-theory": True,
                "monkeys-still-here": True,
                "evolution-has-goal": True,
                "never-observed": False,
            },
        },
    )
    assert guest_res.status_code == 200
    gb = guest_res.json()
    assert gb["recommendedLevel"] == "beginner"
    assert gb["recommendedRoadmapId"] == "evolution-from-zero"
    assert set(gb["wrongMythIds"]) == {
        "just-a-theory",
        "monkeys-still-here",
        "evolution-has-goal",
    }
    assert gb["persisted"] is False

    # Authenticated advanced placement persists learner_level='advanced' on profiles
    auth_res = client.post(
        "/api/roadmaps/placement",
        headers=headers_a,
        json={
            "placementAnswers": {"q1": 1, "q2": 2, "q3": 1, "q4": 0, "q5": 2},
            "misconceptionAnswers": {
                "just-a-theory": False,
                "monkeys-still-here": False,
            },
        },
    )
    assert auth_res.status_code == 200
    ab = auth_res.json()
    assert ab["score"] == 5
    assert ab["recommendedLevel"] == "advanced"
    assert ab["recommendedRoadmapId"] == "becoming-a-researcher"
    assert ab["persisted"] is True

    with live_api["factory"]() as session:
        prof = session.get(Profile, live_api["user_a_id"])
        assert prof is not None
        assert prof.learner_level == LearnerLevel.advanced

    # Frontend exact payload format (quiz_answers pq-1..pq-5 + misconception_answers mc-*)
    fe_res = client.post(
        "/api/roadmaps/placement",
        json={
            "quiz_answers": {"pq-1": 0, "pq-2": 1, "pq-3": 0, "pq-4": 0, "pq-5": 0},
            "misconception_answers": {
                "mc-theory": False,
                "mc-monkeys": True,
                "mc-random": False,
                "mc-strongest": True,
                "mc-goal": False,
                "mc-observed": True,
            },
        },
    )
    assert fe_res.status_code == 200
    fb = fe_res.json()
    assert fb["quiz_score"] == 5
    assert fb["misconception_score"] == 6
    assert fb["wrong_myth_ids"] == []
    assert fb["recommended_level"] == "advanced"
    assert fb["recommended_roadmap_id"] == "becoming-a-researcher"


def test_live_postgres_rls_enforcement_phase2(pg_engine) -> None:
    """Verify real PostgreSQL 16 RLS policies on node_progress & roadmaps using NOBYPASSRLS role."""
    user_a = uuid.uuid4()
    user_b = uuid.uuid4()
    admin_u = uuid.uuid4()

    with pg_engine.connect() as conn:
        trans = conn.begin()
        try:
            # Create non-superuser role inside transaction (rolled back cleanly)
            conn.execute(
                text(
                    """
                    DO $$
                    BEGIN
                      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hle_rls_verifier') THEN
                        CREATE ROLE hle_rls_verifier NOLOGIN NOBYPASSRLS;
                      END IF;
                    END
                    $$;
                    GRANT USAGE ON SCHEMA public, auth TO hle_rls_verifier;
                    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO hle_rls_verifier;
                    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO hle_rls_verifier;
                    """
                )
            )

            # Create users via auth.users (triggers handle_new_user -> public.profiles)
            conn.execute(
                text(
                    "INSERT INTO auth.users (id, email) VALUES (:a, :ea), (:b, :eb), (:adm, :eadm)"
                ),
                {
                    "a": user_a,
                    "ea": f"rls-a-{user_a.hex[:8]}@example.com",
                    "b": user_b,
                    "eb": f"rls-b-{user_b.hex[:8]}@example.com",
                    "adm": admin_u,
                    "eadm": f"rls-adm-{admin_u.hex[:8]}@example.com",
                },
            )
            conn.execute(
                text("UPDATE public.profiles SET role = 'admin' WHERE id = :adm"),
                {"adm": admin_u},
            )

            sample_node = conn.execute(
                text("SELECT id FROM public.roadmap_nodes LIMIT 1")
            ).scalar_one()

            # Seed one node_progress row for user_b as superuser
            conn.execute(
                text(
                    "INSERT INTO public.node_progress (user_id, node_id, state) "
                    "VALUES (:b, :nid, 'started')"
                ),
                {"b": user_b, "nid": sample_node},
            )

            # Switch to non-superuser role so PostgreSQL enforces RLS!
            conn.execute(text("SET LOCAL ROLE hle_rls_verifier"))
            conn.execute(
                text("SELECT set_config('request.jwt.claim.sub', :uid, true)"),
                {"uid": str(user_a)},
            )

            # 1. Member A can read published roadmaps
            rm_cnt = conn.execute(text("SELECT count(*) FROM public.roadmaps")).scalar_one()
            assert rm_cnt == 3

            # 2. Member A CANNOT see Member B's node_progress
            visible_b = conn.execute(
                text("SELECT count(*) FROM public.node_progress WHERE user_id = :b"),
                {"b": user_b},
            ).scalar_one()
            assert visible_b == 0

            # 3. Member A CAN insert and read own node_progress
            conn.execute(
                text(
                    "INSERT INTO public.node_progress (user_id, node_id, state) "
                    "VALUES (:a, :nid, 'completed')"
                ),
                {"a": user_a, "nid": sample_node},
            )
            visible_a = conn.execute(
                text("SELECT count(*) FROM public.node_progress WHERE user_id = :a"),
                {"a": user_a},
            ).scalar_one()
            assert visible_a == 1

            # 4. Member A CANNOT insert node_progress for Member B (RLS violation)
            sp1 = conn.begin_nested()
            with pytest.raises(Exception) as exc_info:
                conn.execute(
                    text(
                        "INSERT INTO public.node_progress (user_id, node_id, state) "
                        "VALUES (:b, :nid, 'completed')"
                    ),
                    {"b": user_b, "nid": sample_node},
                )
            sp1.rollback()
            assert "row-level security" in str(exc_info.value).lower()

            # 5. Member A CANNOT insert into roadmaps (admin-only RLS)
            sp2 = conn.begin_nested()
            with pytest.raises(Exception) as exc_info2:
                conn.execute(
                    text(
                        "INSERT INTO public.roadmaps (id, slug, title_en) "
                        "VALUES ('rls-blocked', 'rls-blocked', 'Blocked')"
                    )
                )
            sp2.rollback()
            assert "row-level security" in str(exc_info2.value).lower()

            # 6. Admin CAN insert into roadmaps
            conn.execute(
                text("SELECT set_config('request.jwt.claim.sub', :uid, true)"),
                {"uid": str(admin_u)},
            )
            conn.execute(
                text(
                    "INSERT INTO public.roadmaps (id, slug, title_en) "
                    "VALUES ('rls-admin-ok', 'rls-admin-ok', 'Admin Allowed')"
                )
            )
            inserted = conn.execute(
                text("SELECT count(*) FROM public.roadmaps WHERE id = 'rls-admin-ok'")
            ).scalar_one()
            assert inserted == 1
        finally:
            trans.rollback()
