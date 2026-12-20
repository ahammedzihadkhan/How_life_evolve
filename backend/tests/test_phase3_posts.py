from __future__ import annotations

import base64
import io
import os
import time
import uuid
from pathlib import Path

import jwt
import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import text

from app.config import settings
from app.core.rate_limit import RateLimiter
from app.core.youtube import extract_youtube_id
from app.db.postgres import create_pg_engine, create_session_factory
from app.main import create_app
from app.models.pg_models import ModerationLog, Post

LIVE_PG_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@127.0.0.1:5432/howlifeevolves",
)
LIVE_REDIS_URL = os.getenv("REDIS_URL", "redis://127.0.0.1:6379/0")


def _make_token(user_id: uuid.UUID, email: str = "phase3@example.com") -> str:
    now = int(time.time())
    return jwt.encode(
        {"sub": str(user_id), "email": email, "iat": now, "exp": now + 3600},
        settings.jwt_secret,
        algorithm="HS256",
    )


def _jpeg_with_exif_bytes() -> bytes:
    img = Image.new("RGB", (48, 32), color=(24, 140, 120))
    exif = Image.Exif()
    exif[271] = "SECRET-CAMERA-MAKE-EXIF"  # Make tag
    buf = io.BytesIO()
    img.save(buf, format="JPEG", exif=exif.tobytes())
    raw = buf.getvalue()
    assert b"SECRET-CAMERA-MAKE-EXIF" in raw
    return raw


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
def live_p3(pg_engine, tmp_path: Path):
    factory = create_session_factory(pg_engine)
    u1 = uuid.uuid4()
    u2 = uuid.uuid4()
    u3 = uuid.uuid4()
    u4 = uuid.uuid4()
    admin_u = uuid.uuid4()

    with factory() as session:
        session.execute(
            text(
                """
                INSERT INTO auth.users (id, email, raw_user_meta_data)
                VALUES
                  (:u1, :e1, CAST(:m1 AS jsonb)),
                  (:u2, :e2, CAST(:m2 AS jsonb)),
                  (:u3, :e3, CAST(:m3 AS jsonb)),
                  (:u4, :e4, CAST(:m4 AS jsonb)),
                  (:adm, :eadm, CAST(:madm AS jsonb))
                """
            ),
            {
                "u1": u1,
                "e1": f"p3-1-{u1.hex[:8]}@example.com",
                "m1": f'{{"display_name": "Author One", "handle": "p3_u1_{u1.hex[:6]}"}}',
                "u2": u2,
                "e2": f"p3-2-{u2.hex[:8]}@example.com",
                "m2": f'{{"display_name": "Reader Two", "handle": "p3_u2_{u2.hex[:6]}"}}',
                "u3": u3,
                "e3": f"p3-3-{u3.hex[:8]}@example.com",
                "m3": f'{{"display_name": "Reader Three", "handle": "p3_u3_{u3.hex[:6]}"}}',
                "u4": u4,
                "e4": f"p3-4-{u4.hex[:8]}@example.com",
                "m4": f'{{"display_name": "Reader Four", "handle": "p3_u4_{u4.hex[:6]}"}}',
                "adm": admin_u,
                "eadm": f"p3-adm-{admin_u.hex[:8]}@example.com",
                "madm": f'{{"display_name": "P3 Admin", "handle": "p3_adm_{admin_u.hex[:6]}"}}',
            },
        )
        session.execute(
            text("UPDATE public.profiles SET role = 'admin' WHERE id = :adm"),
            {"adm": admin_u},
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
                "uploads_dir": tmp_path / "uploads",
                "u1": u1,
                "u2": u2,
                "u3": u3,
                "u4": u4,
                "admin_u": admin_u,
                "h1": f"p3_u1_{u1.hex[:6]}",
                "h2": f"p3_u2_{u2.hex[:6]}",
                "t1": _make_token(u1, "u1@example.com"),
                "t2": _make_token(u2, "u2@example.com"),
                "t3": _make_token(u3, "u3@example.com"),
                "t4": _make_token(u4, "u4@example.com"),
                "t_admin": _make_token(admin_u, "adm@example.com"),
            }
    finally:
        with factory() as session:
            session.execute(
                text(
                    "DELETE FROM public.moderation_logs WHERE actor_id IN (:u1, :u2, :u3, :u4, :adm)"
                ),
                {"u1": u1, "u2": u2, "u3": u3, "u4": u4, "adm": admin_u},
            )
            session.execute(
                text("DELETE FROM auth.users WHERE id IN (:u1, :u2, :u3, :u4, :adm)"),
                {"u1": u1, "u2": u2, "u3": u3, "u4": u4, "adm": admin_u},
            )
            session.commit()


def test_live_alembic_0003_rls_and_migrated_posts(pg_engine) -> None:
    """Verify 0003_phase3_posts applied, RLS on all 9 new tables, and legacy posts migrated."""
    with pg_engine.connect() as conn:
        rev = conn.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        assert rev >= "0003_phase3_posts"

        post_count = conn.execute(text("SELECT count(*) FROM public.posts")).scalar_one()
        assert post_count >= 14

        for tbl in (
            "posts",
            "post_reactions",
            "blog_reactions",
            "comments",
            "follows",
            "poll_votes",
            "story_views",
            "reports",
            "notifications",
        ):
            rls = conn.execute(
                text(
                    "SELECT relrowsecurity FROM pg_class c "
                    "JOIN pg_namespace n ON n.oid = c.relnamespace "
                    "WHERE n.nspname = 'public' AND c.relname = :tbl"
                ),
                {"tbl": tbl},
            ).scalar_one()
            assert rls is True, f"RLS not enabled on public.{tbl}"


def test_extract_youtube_id_strict_validation() -> None:
    valid_cases = [
        ("https://www.youtube.com/watch?v=w4sLAQvEH-M", "w4sLAQvEH-M"),
        ("https://youtube.com/watch?v=dQw4w9WgXcQ&t=42s", "dQw4w9WgXcQ"),
        ("https://m.youtube.com/watch?v=abcDEF123_-", "abcDEF123_-"),
        ("https://youtu.be/w4sLAQvEH-M?si=xyz", "w4sLAQvEH-M"),
        ("https://www.youtube.com/shorts/w4sLAQvEH-M", "w4sLAQvEH-M"),
        ("https://www.youtube-nocookie.com/embed/w4sLAQvEH-M", "w4sLAQvEH-M"),
    ]
    for raw, expected in valid_cases:
        assert extract_youtube_id(raw) == expected, f"Failed valid URL: {raw}"

    malicious_or_invalid = [
        "https://evil-youtube.com/watch?v=w4sLAQvEH-M",
        "https://youtube.com.evil.org/watch?v=w4sLAQvEH-M",
        "https://user:pass@youtube.com/watch?v=w4sLAQvEH-M",
        "javascript:alert(1)",
        "<iframe src='https://youtube.com/embed/w4sLAQvEH-M'></iframe>",
        "https://youtu.be/short",
        "https://youtu.be/waytoolongyoutubeid123",
        "https://vimeo.com/123456789",
        "",
    ]
    for bad in malicious_or_invalid:
        assert extract_youtube_id(bad) is None, f"Should reject malicious/invalid: {bad}"


def test_posts_lifecycle_webp_exif_hook_pagination_and_soft_delete(live_p3) -> None:
    client: TestClient = live_p3["client"]
    h1 = {"Authorization": f"Bearer {live_p3['t1']}"}

    # 1. Upload JPEG with EXIF -> re-encoded to clean WebP with EXIF stripped
    jpeg_raw = _jpeg_with_exif_bytes()
    data_url = "data:image/jpeg;base64," + base64.b64encode(jpeg_raw).decode("ascii")
    up_res = client.post("/api/posts/upload-image", headers=h1, json={"dataUrl": data_url})
    assert up_res.status_code in (200, 201)
    up_json = up_res.json()
    assert up_json["contentType"] == "image/webp"
    assert up_json["mediaKey"].endswith(".webp")

    # Verify saved WebP file on disk has no EXIF secret
    saved_path = live_p3["uploads_dir"] / Path(up_json["mediaKey"]).name
    assert saved_path.is_file()
    saved_bytes = saved_path.read_bytes()
    assert saved_bytes[:4] == b"RIFF" and saved_bytes[8:12] == b"WEBP"
    assert b"SECRET-CAMERA-MAKE-EXIF" not in saved_bytes

    # 2. Create meme post with #drift -> returns relatedLesson learning hook
    meme_res = client.post(
        "/api/posts",
        headers=h1,
        json={
            "kind": "meme",
            "body": "Small island populations feel genetic drift fast! #drift",
            "mediaKey": up_json["mediaKey"],
            "topicTags": ["#drift"],
        },
    )
    assert meme_res.status_code == 201
    meme_post = meme_res.json()["post"]
    assert meme_post["relatedLesson"] is not None
    assert meme_post["relatedLesson"]["tag"] == "drift"
    assert meme_post["relatedLesson"]["targetId"] == "evo-ch4"

    # 3. Create video_link post -> stores only youtube_id
    vid_res = client.post(
        "/api/posts",
        headers=h1,
        json={
            "kind": "video_link",
            "body": "Great evolution explainer",
            "youtubeUrl": "https://youtu.be/w4sLAQvEH-M?t=10",
            "topicTags": ["selection"],
        },
    )
    assert vid_res.status_code == 201
    vid_post = vid_res.json()["post"]
    assert vid_post["youtubeId"] == "w4sLAQvEH-M"

    # 4. Cursor pagination on GET /api/posts
    page1 = client.get("/api/posts?tab=latest&limit=2")
    assert page1.status_code == 200
    p1 = page1.json()
    assert len(p1["items"]) == 2
    assert p1["nextCursor"] is not None
    page2 = client.get(f"/api/posts?tab=latest&limit=2&cursor={p1['nextCursor']}")
    assert page2.status_code == 200
    p2_ids = {i["id"] for i in page2.json()["items"]}
    p1_ids = {i["id"] for i in p1["items"]}
    assert p1_ids.isdisjoint(p2_ids)

    # 5. Soft-delete removes post from GET /api/posts/{id}
    del_res = client.delete(f"/api/posts/{vid_post['id']}", headers=h1)
    assert del_res.status_code == 200
    assert client.get(f"/api/posts/{vid_post['id']}").status_code == 404


def test_reactions_nested_comments_follows_notifications_and_reports(live_p3) -> None:
    client: TestClient = live_p3["client"]
    h1 = {"Authorization": f"Bearer {live_p3['t1']}"}
    h2 = {"Authorization": f"Bearer {live_p3['t2']}"}
    h3 = {"Authorization": f"Bearer {live_p3['t3']}"}
    h4 = {"Authorization": f"Bearer {live_p3['t4']}"}
    h_adm = {"Authorization": f"Bearer {live_p3['t_admin']}"}

    # Author creates a thought post
    post_res = client.post(
        "/api/posts",
        headers=h1,
        json={"kind": "thought", "body": "Testing social graph & moderation.", "topicTags": ["mutation"]},
    )
    assert post_res.status_code == 201
    post_id = post_res.json()["post"]["id"]

    # 1. Atomic reaction toggle on -> off -> on
    r_on = client.post(f"/api/posts/{post_id}/reactions", headers=h2, json={"kind": "brain"})
    assert r_on.status_code == 200
    assert r_on.json()["active"] is True
    assert r_on.json()["reactions"]["brain"] == 1

    r_off = client.post(f"/api/posts/{post_id}/reactions", headers=h2, json={"kind": "brain"})
    assert r_off.status_code == 200
    assert r_off.json()["active"] is False
    assert r_off.json()["reactions"]["brain"] == 0

    # 2. Nested comments up to depth 4; depth 5 rejected with 400
    parent_id = None
    for depth in range(1, 5):
        c_res = client.post(
            f"/api/posts/{post_id}/comments",
            headers=h2,
            json={"body": f"Comment depth {depth}", "parentId": parent_id},
        )
        assert c_res.status_code == 201
        parent_id = c_res.json()["comment"]["id"]

    c5 = client.post(
        f"/api/posts/{post_id}/comments",
        headers=h2,
        json={"body": "Too deep", "parentId": parent_id},
    )
    assert c5.status_code == 400

    # 3. Follow toggle updates profile follower counts & notifies author
    f_res = client.post(f"/api/profiles/{live_p3['h1']}/follow", headers=h2)
    assert f_res.status_code == 200
    assert f_res.json()["following"] is True

    prof_res = client.get(f"/api/profiles/{live_p3['h1']}", headers=h2)
    assert prof_res.status_code == 200
    assert prof_res.json()["profile"]["stats"]["followersCount"] >= 1
    assert prof_res.json()["profile"]["isFollowing"] is True

    # 4. Notifications created for author & mark-all-read works
    notif_res = client.get("/api/notifications", headers=h1)
    assert notif_res.status_code == 200
    assert notif_res.json()["unreadCount"] >= 2

    read_res = client.post("/api/notifications/read", headers=h1, json={})
    assert read_res.status_code == 200
    assert client.get("/api/notifications", headers=h1).json()["unreadCount"] == 0

    # 5. Report auto-hide at threshold 3 + admin resolution & fact-check note
    report_ids = []
    for hdr in (h2, h3, h4):
        rep = client.post(
            "/api/reports",
            headers=hdr,
            json={"postId": post_id, "reason": "Needs scientific fact check"},
        )
        assert rep.status_code == 201
        report_ids.append(rep.json()["report"]["id"])

    with live_p3["factory"]() as session:
        row = session.get(Post, uuid.UUID(post_id))
        assert row is not None and row.status == "hidden"

    # Admin resolves report, restores post with fact-check note, logs moderation_logs
    mod_res = client.patch(
        f"/api/admin/reports/{report_ids[0]}",
        headers=h_adm,
        json={
            "status": "actioned",
            "postStatus": "visible",
            "factCheckNote": "Mutations are random; selection is non-random.",
            "factCheckMythId": "pure-random-chance",
        },
    )
    assert mod_res.status_code == 200
    restored = client.get(f"/api/posts/{post_id}").json()["post"]
    assert restored["status"] == "visible"
    assert restored["factCheckNote"] == "Mutations are random; selection is non-random."
    assert restored["factCheckMythId"] == "pure-random-chance"

    with live_p3["factory"]() as session:
        mod_cnt = (
            session.query(ModerationLog)
            .filter_by(actor_id=live_p3["admin_u"])
            .count()
        )
        assert mod_cnt >= 1


def test_live_redis_rate_limiter() -> None:
    limiter = RateLimiter(LIVE_REDIS_URL)
    if limiter.backend != "redis":
        pytest.skip("Live Redis not reachable")
    key = f"test:phase3:{uuid.uuid4().hex}"
    assert limiter.check(key, limit=2, window_seconds=30) == (True, 0)
    assert limiter.check(key, limit=2, window_seconds=30) == (True, 0)
    allowed, retry_after = limiter.check(key, limit=2, window_seconds=30)
    assert allowed is False and retry_after >= 1
    # Cleanup test key
    limiter._get_redis().delete(f"hle:rl:{key}")


def test_live_postgres_rls_enforcement_phase3(pg_engine) -> None:
    """Verify real PostgreSQL 16 RLS policies on posts, comments, reports, notifications."""
    user_a = uuid.uuid4()
    user_b = uuid.uuid4()
    post_b = uuid.uuid4()
    comment_b = uuid.uuid4()

    with pg_engine.connect() as conn:
        trans = conn.begin()
        try:
            conn.execute(
                text(
                    """
                    DO $$
                    BEGIN
                      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hle_rls_p3_verifier') THEN
                        CREATE ROLE hle_rls_p3_verifier NOLOGIN NOBYPASSRLS;
                      END IF;
                    END
                    $$;
                    GRANT USAGE ON SCHEMA public, auth TO hle_rls_p3_verifier;
                    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO hle_rls_p3_verifier;
                    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO hle_rls_p3_verifier;
                    """
                )
            )
            conn.execute(
                text("INSERT INTO auth.users (id, email) VALUES (:a, :ea), (:b, :eb)"),
                {
                    "a": user_a,
                    "ea": f"rls3-a-{user_a.hex[:8]}@example.com",
                    "b": user_b,
                    "eb": f"rls3-b-{user_b.hex[:8]}@example.com",
                },
            )
            conn.execute(
                text(
                    "INSERT INTO public.posts (id, author_id, kind, body, status) "
                    "VALUES (:pid, :b, 'thought', 'User B post', 'visible')"
                ),
                {"pid": post_b, "b": user_b},
            )
            conn.execute(
                text(
                    "INSERT INTO public.comments (id, author_id, post_id, body) "
                    "VALUES (:cid, :b, :pid, 'User B comment')"
                ),
                {"cid": comment_b, "b": user_b, "pid": post_b},
            )
            conn.execute(
                text(
                    "INSERT INTO public.reports (reporter_id, post_id, reason) "
                    "VALUES (:b, :pid, 'User B report')"
                ),
                {"b": user_b, "pid": post_b},
            )
            conn.execute(
                text(
                    "INSERT INTO public.notifications (user_id, type, payload) "
                    "VALUES (:b, 'follow', '{}'::jsonb)"
                ),
                {"b": user_b},
            )

            # Enforce RLS as user_a
            conn.execute(text("SET LOCAL ROLE hle_rls_p3_verifier"))
            conn.execute(
                text("SELECT set_config('request.jwt.claim.sub', :uid, true)"),
                {"uid": str(user_a)},
            )

            # 1. User A cannot update User B's post (0 rows affected under RLS)
            res_post = conn.execute(
                text("UPDATE public.posts SET body = 'hacked' WHERE id = :pid"),
                {"pid": post_b},
            )
            assert res_post.rowcount == 0

            # 2. User A cannot insert a post impersonating User B
            sp1 = conn.begin_nested()
            with pytest.raises(Exception) as exc1:
                conn.execute(
                    text(
                        "INSERT INTO public.posts (author_id, kind, body) "
                        "VALUES (:b, 'thought', 'impersonated')"
                    ),
                    {"b": user_b},
                )
            sp1.rollback()
            assert "row-level security" in str(exc1.value).lower()

            # 3. User A cannot update User B's comment
            res_com = conn.execute(
                text("UPDATE public.comments SET body = 'hacked' WHERE id = :cid"),
                {"cid": comment_b},
            )
            assert res_com.rowcount == 0

            # 4. User A cannot see User B's reports or notifications
            assert (
                conn.execute(
                    text("SELECT count(*) FROM public.reports WHERE reporter_id = :b"),
                    {"b": user_b},
                ).scalar_one()
                == 0
            )
            assert (
                conn.execute(
                    text("SELECT count(*) FROM public.notifications WHERE user_id = :b"),
                    {"b": user_b},
                ).scalar_one()
                == 0
            )
        finally:
            trans.rollback()
