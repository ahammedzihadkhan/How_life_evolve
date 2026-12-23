from __future__ import annotations

import base64
import time
import uuid
from pathlib import Path

import jwt
import pytest
from alembic import command
from alembic.config import Config
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

from app.config import DEV_JWT_SECRET, settings
from app.core.supabase_auth import decode_supabase_jwt, validate_security_settings
from app.db.postgres import Base, create_pg_engine, create_session_factory
from app.main import create_app
from app.models.pg_models import (
    BlogPost,
    BlogStatus,
    ChapterOverride,
    ModerationLog,
    Profile,
    QuizAttempt,
    UserProgress,
    UserRole,
)

BACKEND_DIR = Path(__file__).resolve().parent.parent
MIGRATION_FILE = BACKEND_DIR / "alembic" / "versions" / "0001_phase1_foundation.py"


def _make_hs256_token(user_id: uuid.UUID, email: str = "user@example.com") -> str:
    now = int(time.time())
    return jwt.encode(
        {
            "sub": str(user_id),
            "email": email,
            "iat": now,
            "exp": now + 3600,
        },
        settings.jwt_secret,
        algorithm="HS256",
    )


@pytest.fixture()
def pg_env(tmp_path: Path):
    engine = create_pg_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    session_factory = create_session_factory(engine)

    member_id = uuid.uuid4()
    other_id = uuid.uuid4()
    reviewer_id = uuid.uuid4()
    admin_id = uuid.uuid4()

    with session_factory() as session:
        session.add_all(
            [
                Profile(
                    id=member_id,
                    handle=None,
                    display_name="New Learner",
                    role=UserRole.member,
                    is_verified_researcher=False,
                ),
                Profile(
                    id=other_id,
                    handle="other_bio",
                    display_name="Other Biologist",
                    role=UserRole.member,
                    is_verified_researcher=False,
                ),
                Profile(
                    id=reviewer_id,
                    handle="peer_reviewer",
                    display_name="Peer Reviewer",
                    role=UserRole.reviewer,
                    is_verified_researcher=True,
                ),
                Profile(
                    id=admin_id,
                    handle="site_admin",
                    display_name="Site Admin",
                    role=UserRole.admin,
                    is_verified_researcher=True,
                ),
            ]
        )
        session.commit()

    app = create_app(
        pg_session_factory_override=session_factory,
        uploads_dir_override=tmp_path / "uploads",
        seed_on_startup=False,
    )
    with TestClient(app) as client:
        yield {
            "client": client,
            "session_factory": session_factory,
            "member_id": member_id,
            "other_id": other_id,
            "reviewer_id": reviewer_id,
            "admin_id": admin_id,
            "member_token": _make_hs256_token(member_id, "member@example.com"),
            "other_token": _make_hs256_token(other_id, "other@example.com"),
            "reviewer_token": _make_hs256_token(reviewer_id, "reviewer@example.com"),
            "admin_token": _make_hs256_token(admin_id, "admin@example.com"),
        }
    engine.dispose()


def test_migration_sql_contains_phase1_schema_triggers_and_rls(capsys) -> None:
    """Verify Alembic offline SQL matches Section 6 & 7 of Architecture v2."""
    assert MIGRATION_FILE.is_file()
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option(
        "sqlalchemy.url",
        "postgresql+psycopg://postgres:postgres@localhost:5432/howlifeevolves",
    )
    command.upgrade(cfg, "head", sql=True)
    sql = capsys.readouterr().out

    # Extensions
    for ext in ("pgcrypto", "citext", "pg_trgm"):
        assert f"CREATE EXTENSION IF NOT EXISTS {ext}" in sql

    # Local-safe auth stub
    assert "schema_name = 'auth'" in sql
    assert "CREATE TABLE auth.users" in sql
    assert "CREATE OR REPLACE FUNCTION auth.uid()" in sql

    # Enums
    for enum_name in (
        "public.user_role",
        "public.profession_kind",
        "public.learner_level",
        "public.blog_status",
    ):
        assert enum_name in sql

    # All 6 Phase 1 tables
    for table_name in (
        "public.profiles",
        "public.user_progress",
        "public.quiz_attempts",
        "public.chapter_overrides",
        "public.moderation_logs",
        "public.blog_posts",
    ):
        assert f"CREATE TABLE IF NOT EXISTS {table_name}" in sql
        assert f"ALTER TABLE {table_name}" in sql and "ENABLE ROW LEVEL SECURITY" in sql

    # Trigger & search vector
    assert "CREATE OR REPLACE FUNCTION public.handle_new_user()" in sql
    assert "CREATE TRIGGER on_auth_user_created" in sql
    assert "search_vector" in sql and "tsvector GENERATED ALWAYS AS" in sql

    # RLS policies: forbidden writes & role/verification escalation protection
    assert "CREATE POLICY profiles_public_read ON public.profiles" in sql
    assert "CREATE POLICY profiles_owner_update ON public.profiles" in sql
    assert "AND role = (SELECT p.role FROM public.profiles" in sql
    assert "AND is_verified_researcher =" in sql
    assert "CREATE POLICY user_progress_owner_all ON public.user_progress" in sql
    assert "CREATE POLICY quiz_attempts_owner_all ON public.quiz_attempts" in sql
    assert "CREATE POLICY chapter_overrides_admin_only ON public.chapter_overrides" in sql
    assert "CREATE POLICY moderation_logs_admin_only ON public.moderation_logs" in sql
    assert "CREATE POLICY blog_posts_read_approved_or_own ON public.blog_posts" in sql
    assert "CREATE POLICY blog_posts_author_insert ON public.blog_posts" in sql
    assert "AND status IN ('draft', 'pending')" in sql
    assert "CREATE POLICY blog_posts_author_edit_draft_or_revision ON public.blog_posts" in sql
    assert "AND status IN ('draft', 'pending', 'revision_requested')" in sql
    assert "CREATE POLICY blog_posts_reviewer_admin_update ON public.blog_posts" in sql


def test_profile_onboarding_crud_and_duplicate_handle(pg_env) -> None:
    client: TestClient = pg_env["client"]
    headers = {"Authorization": f"Bearer {pg_env['member_token']}"}

    # Initial profile needs onboarding (handle is NULL)
    me_res = client.get("/api/profiles/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["profile"]["needsOnboarding"] is True

    # Onboarding update
    patch_res = client.patch(
        "/api/profiles/me",
        headers=headers,
        json={
            "display_name": "Dr. Darwin Fan",
            "handle": "@darwin_fan",
            "bio": "Studying phylogenetics and evolutionary genomics.",
            "profession_kind": "bioinformatician",
            "profession_title": "Computational Biologist",
            "institution": "Dhaka Evolution Lab",
            "field": "Phylogenetics",
            "orcid": "0000-0002-1825-0097",
            "scholar_url": "https://scholar.google.com/citations?user=test",
            "website": "https://example.org",
            "learner_level": "advanced",
            "interests": ["evolution", "genomics", "phylogenetics"],
            "preferred_lang": "bn",
            "preferences": {"theme": "dark"},
        },
    )
    assert patch_res.status_code == 200
    prof = patch_res.json()["profile"]
    assert prof["handle"] == "darwin_fan"
    assert prof["display_name"] == "Dr. Darwin Fan"
    assert prof["profession_kind"] == "bioinformatician"
    assert prof["learner_level"] == "advanced"
    assert prof["preferred_lang"] == "bn"
    assert prof["onboarding_completed_at"] is not None
    assert prof["needsOnboarding"] is False

    # Bio > 500 chars rejected
    long_bio = client.patch(
        "/api/profiles/me", headers=headers, json={"bio": "x" * 501}
    )
    assert long_bio.status_code == 400

    # Duplicate handle rejected with 409 (case-insensitive)
    dup_res = client.patch(
        "/api/profiles/me", headers=headers, json={"handle": "OTHER_BIO"}
    )
    assert dup_res.status_code == 409

    # Public profile lookup works and omits private preferences
    pub_res = client.get("/api/profiles/darwin_fan")
    assert pub_res.status_code == 200
    pub = pub_res.json()["profile"]
    assert pub["display_name"] == "Dr. Darwin Fan"
    assert "preferences" not in pub
    assert "stats" in pub

    # Paginated profile tabs
    for tab in ("posts", "blogs", "papers"):
        r = client.get(f"/api/profiles/darwin_fan/{tab}")
        assert r.status_code == 200
        body = r.json()
        assert body["ok"] is True
        assert body["items"] == []
        assert body["page"] == 1


def test_forbidden_role_and_verification_self_escalation(pg_env) -> None:
    client: TestClient = pg_env["client"]
    headers = {"Authorization": f"Bearer {pg_env['member_token']}"}

    for payload in (
        {"role": "admin"},
        {"role": "reviewer"},
        {"is_verified_researcher": True},
        {"isVerifiedResearcher": True},
        {"id": str(pg_env["admin_id"])},
    ):
        res = client.patch("/api/profiles/me", headers=headers, json=payload)
        assert res.status_code == 403, f"Expected 403 for {payload}, got {res.status_code}"

    # Verify DB state unchanged
    with pg_env["session_factory"]() as session:
        prof = session.get(Profile, pg_env["member_id"])
        assert prof is not None
        assert prof.role == UserRole.member
        assert prof.is_verified_researcher is False


def test_cookie_auth_and_jwks_rs256_verification(pg_env) -> None:
    client: TestClient = pg_env["client"]

    # Auth via httpOnly cookie (no Authorization header / no localStorage)
    for cookie_name in ("sb-access-token", "hle_session"):
        client.cookies.clear()
        client.cookies.set(cookie_name, pg_env["member_token"])
        res = client.get("/api/profiles/me")
        assert res.status_code == 200
        assert res.json()["profile"]["id"] == str(pg_env["member_id"])
    client.cookies.clear()

    # RS256 JWKS verification via mock PyJWKClient
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()

    class _FakeSigningKey:
        key = public_key

    class _FakeJWKClient:
        def get_signing_key_from_jwt(self, _token: str):
            return _FakeSigningKey()

    now = int(time.time())
    rs_token = jwt.encode(
        {"sub": str(pg_env["member_id"]), "email": "rsa@example.com", "iat": now, "exp": now + 600},
        private_key,
        algorithm="RS256",
        headers={"kid": "test-key-1"},
    )
    claims = decode_supabase_jwt(rs_token, jwk_client=_FakeJWKClient())  # type: ignore[arg-type]
    assert claims is not None
    assert claims["sub"] == str(pg_env["member_id"])


def test_avatar_and_cover_uploads(pg_env) -> None:
    client: TestClient = pg_env["client"]
    headers = {"Authorization": f"Bearer {pg_env['member_token']}"}
    png_1x1 = base64.b64encode(
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
    ).decode("ascii")
    data_url = f"data:image/png;base64,{png_1x1}"

    av_res = client.post("/api/profiles/me/avatar", headers=headers, json={"dataUrl": data_url})
    assert av_res.status_code == 200
    assert av_res.json()["profile"]["avatar_url"] is not None

    cv_res = client.post("/api/profiles/me/cover", headers=headers, json={"dataUrl": data_url})
    assert cv_res.status_code == 200
    assert cv_res.json()["profile"]["cover_url"] is not None


def test_progress_quiz_attempts_reading_time_and_user_isolation(pg_env) -> None:
    client: TestClient = pg_env["client"]
    member_headers = {"Authorization": f"Bearer {pg_env['member_token']}"}
    other_headers = {"Authorization": f"Bearer {pg_env['other_token']}"}

    # Member saves progress and quiz attempt
    put_res = client.put(
        "/api/progress",
        headers=member_headers,
        json={
            "progress": {
                "completedChapters": ["molbio-ch1", "evo-ch1"],
                "bookmarks": ["molbio-ch2"],
                "quizScores": {
                    "molbio-ch1": {
                        "score": 3,
                        "total": 4,
                        "selectedAnswers": {"q1": 0, "q2": 2},
                    }
                },
                "activeTrack": "evolution",
                "activeChapterId": "evo-ch1",
                "theme": "dark",
                "fontSize": 17,
                "graphicsScale": 1.0,
                "language": "bn",
                "depthMode": "researcher",
            }
        },
    )
    assert put_res.status_code == 200

    # Atomic reading-time increments
    r1 = client.post(
        "/api/reading-time",
        headers=member_headers,
        json={"chapterId": "molbio-ch1", "deltaSeconds": 45},
    )
    assert r1.status_code == 200
    assert r1.json()["readingSeconds"] == 45

    r2 = client.post(
        "/api/reading-time",
        headers=member_headers,
        json={"chapterId": "molbio-ch1", "deltaSeconds": 30},
    )
    assert r2.status_code == 200
    assert r2.json()["readingSeconds"] == 75

    # Read back member progress
    get_res = client.get("/api/progress", headers=member_headers)
    assert get_res.status_code == 200
    data = get_res.json()
    assert set(data["progress"]["completedChapters"]) == {"molbio-ch1", "evo-ch1"}
    assert data["progress"]["bookmarks"] == ["molbio-ch2"]
    assert data["progress"]["quizScores"]["molbio-ch1"]["score"] == 3
    assert data["progress"]["quizScores"]["molbio-ch1"]["total"] == 4
    assert data["progress"]["language"] == "bn"
    assert data["readingStats"]["totalSeconds"] == 75
    assert data["readingStats"]["byItemSeconds"]["molbio-ch1"] == 75

    # Other user's progress is completely isolated
    other_get = client.get("/api/progress", headers=other_headers)
    assert other_get.status_code == 200
    assert other_get.json()["progress"]["completedChapters"] == []
    assert other_get.json()["readingStats"]["totalSeconds"] == 0

    # Verify DB rows directly
    with pg_env["session_factory"]() as session:
        assert session.query(UserProgress).filter_by(user_id=pg_env["member_id"]).count() == 3
        assert session.query(QuizAttempt).filter_by(user_id=pg_env["member_id"]).count() == 1


def test_blog_visibility_privacy_by_role(pg_env) -> None:
    client: TestClient = pg_env["client"]
    with pg_env["session_factory"]() as session:
        session.add_all(
            [
                BlogPost(
                    slug="approved-post",
                    author_id=pg_env["other_id"],
                    category="evolution",
                    status=BlogStatus.approved,
                    title_en="Approved Essay",
                ),
                BlogPost(
                    slug="draft-post",
                    author_id=pg_env["other_id"],
                    category="bioinformatics",
                    status=BlogStatus.draft,
                    title_en="Private Draft",
                ),
            ]
        )
        session.commit()

    # Unauthenticated & another member only see approved blogs
    anon_res = client.get("/api/profiles/other_bio/blogs")
    assert anon_res.status_code == 200
    assert [b["slug"] for b in anon_res.json()["items"]] == ["approved-post"]

    member_res = client.get(
        "/api/profiles/other_bio/blogs",
        headers={"Authorization": f"Bearer {pg_env['member_token']}"},
    )
    assert [b["slug"] for b in member_res.json()["items"]] == ["approved-post"]

    # Owner and reviewer see both approved and draft
    owner_res = client.get(
        "/api/profiles/other_bio/blogs",
        headers={"Authorization": f"Bearer {pg_env['other_token']}"},
    )
    assert len(owner_res.json()["items"]) == 2

    rev_res = client.get(
        "/api/profiles/other_bio/blogs",
        headers={"Authorization": f"Bearer {pg_env['reviewer_token']}"},
    )
    assert len(rev_res.json()["items"]) == 2


def test_chapter_overrides_admin_only(pg_env) -> None:
    client: TestClient = pg_env["client"]
    payload = {
        "lang": "en",
        "title": "DNA Replication — Updated",
        "estimatedMinutes": 18,
        "level": "intermediate",
    }

    # Unauthenticated -> 401
    assert client.put("/api/chapters/molbio-ch1", json=payload).status_code == 401

    # Member -> 403
    assert (
        client.put(
            "/api/chapters/molbio-ch1",
            headers={"Authorization": f"Bearer {pg_env['member_token']}"},
            json=payload,
        ).status_code
        == 403
    )

    # Reviewer -> 403
    assert (
        client.put(
            "/api/chapters/molbio-ch1",
            headers={"Authorization": f"Bearer {pg_env['reviewer_token']}"},
            json=payload,
        ).status_code
        == 403
    )

    # Admin -> 200 & writes ChapterOverride + ModerationLog
    admin_res = client.put(
        "/api/chapters/molbio-ch1",
        headers={"Authorization": f"Bearer {pg_env['admin_token']}"},
        json=payload,
    )
    assert admin_res.status_code == 200
    assert admin_res.json()["override"]["title"] == "DNA Replication — Updated"

    get_res = client.get("/api/chapters/molbio-ch1/override?lang=en")
    assert get_res.status_code == 200
    assert get_res.json()["override"]["estimatedMinutes"] == 18

    with pg_env["session_factory"]() as session:
        assert session.query(ChapterOverride).count() == 1
        assert session.query(ModerationLog).filter_by(target_type="chapter").count() == 1


def test_production_guardrails_cors_and_demo(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "app_env", "production")
    monkeypatch.setattr(settings, "cors_origins", "*")
    with pytest.raises(ValueError, match="CORS_ORIGINS"):
        validate_security_settings()

    # With explicit CORS origin, /api/auth/demo is still disabled in production
    monkeypatch.setattr(settings, "cors_origins", "https://howlifeevolves.org")
    for weak in (DEV_JWT_SECRET, "short"):
        monkeypatch.setattr(settings, "jwt_secret", weak)
        with pytest.raises(ValueError, match="JWT_SECRET"):
            validate_security_settings()
    monkeypatch.setattr(settings, "jwt_secret", "a-private-test-secret-that-is-long-enough")
    validate_security_settings()
    app = create_app(seed_on_startup=False)
    with TestClient(app) as client:
        res = client.post("/api/auth/demo", json={"role": "admin"})
        assert res.status_code == 403


def test_static_site_page_addresses(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    (tmp_path / "images").mkdir()
    (tmp_path / "images" / "a.txt").write_text("a")
    (tmp_path / "index.html").write_text("app")
    (tmp_path / "404.html").write_text("github pages redirect")
    monkeypatch.setattr(settings, "serve_static_dist", True)
    monkeypatch.setattr(settings, "static_dist_dir", str(tmp_path))
    with TestClient(create_app(seed_on_startup=False)) as client:
        assert client.get("/").text == "app"
        res = client.get("/u/some.reader", follow_redirects=False)
        assert (res.status_code, res.headers["location"]) == (302, "/?route=u%2Fsome.reader")
        assert client.get("/u/some.reader").text == "app"
        assert client.get("/images/a.txt").text == "a"
        for missing in ("/images/none.jpg", "/books/none.webp", "/api/none"):
            assert client.get(missing).status_code == 404, missing
