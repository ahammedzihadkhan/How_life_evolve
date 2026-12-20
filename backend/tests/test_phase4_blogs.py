from __future__ import annotations

import os
import time
import uuid

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.config import settings
from app.core.sanitize import sanitize_blog_html
from app.db.postgres import create_pg_engine, create_session_factory
from app.main import create_app
from app.models.pg_models import BlogPost, ModerationLog, Notification

LIVE_PG_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@127.0.0.1:5432/howlifeevolves",
)


def _make_token(user_id: uuid.UUID, email: str = "phase4@example.com") -> str:
    now = int(time.time())
    return jwt.encode(
        {"sub": str(user_id), "email": email, "iat": now, "exp": now + 3600},
        settings.jwt_secret,
        algorithm="HS256",
    )


@pytest.fixture(scope="module")
def pg_engine():
    engine = create_pg_engine(LIVE_PG_URL)
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        engine.dispose()
        pytest.skip(f"Live PostgreSQL 16 not reachable at {LIVE_PG_URL}: {exc}")
    yield engine
    engine.dispose()


@pytest.fixture()
def live_p4(pg_engine, tmp_path):
    factory = create_session_factory(pg_engine)
    member_id = uuid.uuid4()
    reviewer_id = uuid.uuid4()
    admin_id = uuid.uuid4()

    with factory() as session:
        session.execute(
            text(
                """
                INSERT INTO auth.users (id, email, raw_user_meta_data)
                VALUES
                  (:m, :em, CAST(:mm AS jsonb)),
                  (:r, :er, CAST(:mr AS jsonb)),
                  (:a, :ea, CAST(:ma AS jsonb))
                """
            ),
            {
                "m": member_id,
                "em": f"p4-m-{member_id.hex[:8]}@example.com",
                "mm": f'{{"display_name": "Member Author", "handle": "p4_m_{member_id.hex[:6]}"}}',
                "r": reviewer_id,
                "er": f"p4-r-{reviewer_id.hex[:8]}@example.com",
                "mr": f'{{"display_name": "Peer Reviewer", "handle": "p4_r_{reviewer_id.hex[:6]}"}}',
                "a": admin_id,
                "ea": f"p4-a-{admin_id.hex[:8]}@example.com",
                "ma": f'{{"display_name": "Editorial Admin", "handle": "p4_a_{admin_id.hex[:6]}"}}',
            },
        )
        session.execute(
            text(
                "UPDATE public.profiles "
                "SET profession_kind = 'researcher', profession_title = 'Evolutionary Biologist', "
                "institution = 'Dhaka Bio Lab' WHERE id = :m"
            ),
            {"m": member_id},
        )
        session.execute(
            text("UPDATE public.profiles SET role = 'reviewer' WHERE id = :r"),
            {"r": reviewer_id},
        )
        session.execute(
            text("UPDATE public.profiles SET role = 'admin' WHERE id = :a"),
            {"a": admin_id},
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
                "member_id": member_id,
                "reviewer_id": reviewer_id,
                "admin_id": admin_id,
                "t_member": _make_token(member_id, "m@example.com"),
                "t_reviewer": _make_token(reviewer_id, "r@example.com"),
                "t_admin": _make_token(admin_id, "a@example.com"),
            }
    finally:
        with factory() as session:
            session.execute(
                text(
                    "DELETE FROM public.blog_posts WHERE author_id IN (:m, :r, :a)"
                ),
                {"m": member_id, "r": reviewer_id, "a": admin_id},
            )
            session.execute(
                text(
                    "DELETE FROM public.moderation_logs WHERE actor_id IN (:m, :r, :a)"
                ),
                {"m": member_id, "r": reviewer_id, "a": admin_id},
            )
            session.execute(
                text("DELETE FROM auth.users WHERE id IN (:m, :r, :a)"),
                {"m": member_id, "r": reviewer_id, "a": admin_id},
            )
            session.commit()


def test_live_alembic_0004_and_starter_blogs(pg_engine) -> None:
    with pg_engine.connect() as conn:
        rev = conn.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        assert rev >= "0004_phase4_blogs"

        blog_cnt = conn.execute(
            text("SELECT count(*) FROM public.blog_posts WHERE status = 'approved'")
        ).scalar_one()
        assert blog_cnt >= 7

        cols = {
            row[0]
            for row in conn.execute(
                text(
                    "SELECT column_name FROM information_schema.columns "
                    "WHERE table_schema = 'public' AND table_name = 'blog_posts'"
                )
            ).all()
        }
        for required_col in (
            "word_count",
            "has_references",
            "is_bilingual",
            "flagged_keywords",
            "submitted_at",
        ):
            assert required_col in cols


def test_nh3_sanitization_strips_xss_and_keeps_safe_html() -> None:
    dirty = (
        '<h2>Evolution Evidence</h2>'
        '<p>Safe <strong>bold</strong> and <a href="https://example.org/paper">citation</a>.</p>'
        '<script>alert(1)</script>'
        '<img src="https://example.org/fig.png" alt="Fig 1" onerror="alert(2)">'
        '<a href="javascript:alert(3)">evil link</a>'
        '<iframe src="https://evil.example"></iframe>'
    )
    cleaned = sanitize_blog_html(dirty)
    assert "<h2>Evolution Evidence</h2>" in cleaned
    assert "<strong>bold</strong>" in cleaned
    assert 'href="https://example.org/paper"' in cleaned
    assert "alert(1)" not in cleaned
    assert "<script" not in cleaned
    assert "onerror" not in cleaned
    assert "javascript:" not in cleaned
    assert "<iframe" not in cleaned


def test_blog_submission_approval_state_machine_and_queue(live_p4) -> None:
    client: TestClient = live_p4["client"]
    hm = {"Authorization": f"Bearer {live_p4['t_member']}"}
    hr = {"Authorization": f"Bearer {live_p4['t_reviewer']}"}
    ha = {"Authorization": f"Bearer {live_p4['t_admin']}"}

    # 1. Any signed-in member creates a draft (with XSS + flagged keyword + bilingual + refs)
    c1 = client.post(
        "/api/blogs",
        headers=hm,
        json={
            "category": "evolution",
            "titleEn": "Why Antibiotic Resistance Evolves Quickly",
            "titleBn": "অ্যান্টিবায়োটিক প্রতিরোধ কেন দ্রুত বিবর্তিত হয়",
            "excerptEn": "Natural selection in bacterial populations.",
            "excerptBn": "ব্যাকটেরিয়ার জনসংখ্যায় প্রাকৃতিক নির্বাচন।",
            "htmlEn": '<p>Selection filters mutations, not a miracle cure.<script>alert(1)</script></p>',
            "htmlBn": '<p>প্রাকৃতিক নির্বাচন মিউটেশন বাছাই করে।</p>',
            "referencesList": [{"title": "Lenski et al.", "url": "https://example.org/ltee"}],
            "tagsEn": ["antibiotics", "selection"],
        },
    )
    assert c1.status_code in (200, 201)
    blog = c1.json()["blog"]
    blog_id = blog["id"]
    assert blog["status"] == "draft"
    assert "<script" not in (blog.get("htmlEn") or "")
    assert blog["isBilingual"] is True
    assert blog["hasReferences"] is True
    assert "guaranteed-cure" in blog["flaggedKeywords"]

    # Member cannot self-approve via PATCH or decision endpoint
    assert (
        client.patch(
            f"/api/blogs/{blog_id}", headers=hm, json={"status": "approved"}
        ).status_code
        == 403
    )

    # Create a second draft to verify oldest-first queue ordering
    c2 = client.post(
        "/api/blogs",
        headers=hm,
        json={
            "category": "bioinformatics",
            "titleEn": "Second Pending Essay",
            "htmlEn": "<p>Second essay content.</p>",
        },
    )
    assert c2.status_code in (200, 201)
    blog2_id = c2.json()["blog"]["id"]

    # 2. Submit both drafts -> pending
    s1 = client.post(f"/api/blogs/{blog_id}/submit", headers=hm)
    assert s1.status_code == 200
    assert s1.json()["blog"]["status"] == "pending"

    s2 = client.post(f"/api/blogs/{blog2_id}/submit", headers=hm)
    assert s2.status_code == 200

    # Member cannot call admin decision endpoint -> 403
    assert (
        client.post(
            f"/api/admin/blogs/{blog_id}/decision",
            headers=hm,
            json={"action": "approve"},
        ).status_code
        == 403
    )

    # 3. Reviewer views oldest-first pending queue with author profession & triage metadata
    q_res = client.get("/api/admin/blogs?status=pending", headers=hr)
    assert q_res.status_code == 200
    q_items = q_res.json()["items"]
    ids_in_queue = [item["id"] for item in q_items]
    assert blog_id in ids_in_queue and blog2_id in ids_in_queue
    assert ids_in_queue.index(blog_id) < ids_in_queue.index(blog2_id), "Expected oldest-first ordering"

    q_entry = next(item for item in q_items if item["id"] == blog_id)
    assert q_entry["author"]["professionKind"] == "researcher"
    assert q_entry["author"]["professionTitle"] == "Evolutionary Biologist"
    assert q_entry["author"]["institution"] == "Dhaka Bio Lab"
    assert q_entry["wordCount"] > 0
    assert q_entry["hasReferences"] is True
    assert q_entry["isBilingual"] is True
    assert "guaranteed-cure" in q_entry["flaggedKeywords"]

    # 4. Reviewer requests revision -> status revision_requested + reviewNote + notification + mod log
    rev_res = client.post(
        f"/api/admin/blogs/{blog_id}/decision",
        headers=hr,
        json={"action": "request_revision", "note": "Please remove flagged phrasing."},
    )
    assert rev_res.status_code == 200
    assert rev_res.json()["blog"]["status"] == "revision_requested"
    assert rev_res.json()["blog"]["reviewNote"] == "Please remove flagged phrasing."

    # 5. Member edits revision_requested blog & resubmits -> pending
    ed_res = client.patch(
        f"/api/blogs/{blog_id}",
        headers=hm,
        json={"htmlEn": "<p>Selection filters beneficial mutations in bacteria.</p>"},
    )
    assert ed_res.status_code == 200
    assert client.post(f"/api/blogs/{blog_id}/submit", headers=hm).status_code == 200

    # 6. Admin approves -> approved & appears in public GET /api/blogs
    app_res = client.post(
        f"/api/admin/blogs/{blog_id}/decision",
        headers=ha,
        json={"action": "approve", "note": "Great work!"},
    )
    assert app_res.status_code == 200
    assert app_res.json()["blog"]["status"] == "approved"

    pub_res = client.get("/api/blogs")
    assert pub_res.status_code == 200
    assert any(item["id"] == blog_id for item in pub_res.json()["items"])

    # Verify moderation_logs & blog_status notifications written
    with live_p4["factory"]() as session:
        notifs = (
            session.query(Notification)
            .filter_by(user_id=live_p4["member_id"], type="blog_status")
            .all()
        )
        assert len(notifs) >= 2
        mod_logs = (
            session.query(ModerationLog)
            .filter_by(target_type="blog", target_id=str(blog_id))
            .all()
        )
        assert len(mod_logs) >= 2

    # 7. Editing an approved blog resets status back to pending
    revert_res = client.patch(
        f"/api/blogs/{blog_id}",
        headers=hm,
        json={"titleEn": "Why Antibiotic Resistance Evolves Quickly (Revised)"},
    )
    assert revert_res.status_code == 200
    assert revert_res.json()["blog"]["status"] == "pending"


def test_live_postgres_rls_member_cannot_self_approve_blog(pg_engine) -> None:
    """Real NOBYPASSRLS PostgreSQL 16 proof: member cannot self-approve own blog_posts row."""
    member_id = uuid.uuid4()
    reviewer_id = uuid.uuid4()

    with pg_engine.connect() as conn:
        trans = conn.begin()
        try:
            conn.execute(
                text(
                    """
                    DO $$
                    BEGIN
                      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hle_rls_p4_verifier') THEN
                        CREATE ROLE hle_rls_p4_verifier NOLOGIN NOBYPASSRLS;
                      END IF;
                    END
                    $$;
                    GRANT USAGE ON SCHEMA public, auth TO hle_rls_p4_verifier;
                    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO hle_rls_p4_verifier;
                    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO hle_rls_p4_verifier;
                    """
                )
            )
            conn.execute(
                text("INSERT INTO auth.users (id, email) VALUES (:m, :em), (:r, :er)"),
                {
                    "m": member_id,
                    "em": f"rls4-m-{member_id.hex[:8]}@example.com",
                    "r": reviewer_id,
                    "er": f"rls4-r-{reviewer_id.hex[:8]}@example.com",
                },
            )
            conn.execute(
                text("UPDATE public.profiles SET role = 'reviewer' WHERE id = :r"),
                {"r": reviewer_id},
            )

            # Enforce RLS as member
            conn.execute(text("SET LOCAL ROLE hle_rls_p4_verifier"))
            conn.execute(
                text("SELECT set_config('request.jwt.claim.sub', :uid, true)"),
                {"uid": str(member_id)},
            )

            # Member CAN insert a draft
            slug = f"rls-test-{member_id.hex[:8]}"
            blog_id = conn.execute(
                text(
                    "INSERT INTO public.blog_posts (slug, author_id, category, status, title_en) "
                    "VALUES (:slug, :m, 'evolution', 'draft', 'RLS Draft') RETURNING id"
                ),
                {"slug": slug, "m": member_id},
            ).scalar_one()

            # Member CANNOT self-approve own blog_posts row (RLS WITH CHECK violation)
            sp = conn.begin_nested()
            with pytest.raises(Exception) as exc_info:
                conn.execute(
                    text(
                        "UPDATE public.blog_posts SET status = 'approved' WHERE id = :bid"
                    ),
                    {"bid": blog_id},
                )
            sp.rollback()
            assert "row-level security" in str(exc_info.value).lower()

            # Member CANNOT directly insert an approved blog
            sp2 = conn.begin_nested()
            with pytest.raises(Exception) as exc_info2:
                conn.execute(
                    text(
                        "INSERT INTO public.blog_posts (slug, author_id, category, status, title_en) "
                        "VALUES (:slug, :m, 'evolution', 'approved', 'Self Approved')"
                    ),
                    {"slug": slug + "-2", "m": member_id},
                )
            sp2.rollback()
            assert "row-level security" in str(exc_info2.value).lower()

            # Reviewer CAN approve the blog
            conn.execute(
                text("SELECT set_config('request.jwt.claim.sub', :uid, true)"),
                {"uid": str(reviewer_id)},
            )
            upd = conn.execute(
                text("UPDATE public.blog_posts SET status = 'approved' WHERE id = :bid"),
                {"bid": blog_id},
            )
            assert upd.rowcount == 1
        finally:
            trans.rollback()
