from __future__ import annotations

import time
import uuid

import jwt
import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.db.postgres import Base, create_pg_engine, create_session_factory
from app.main import create_app
from app.models.pg_models import Profile, UserRole
from app.routers.posts_v2 import _media_url_from_key


def _headers(user_id: uuid.UUID) -> dict[str, str]:
    now = int(time.time())
    token = jwt.encode(
        {"sub": str(user_id), "email": "a@example.com", "iat": now, "exp": now + 3600},
        settings.jwt_secret,
        algorithm="HS256",
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def env(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "allow_demo_switch", True)
    engine = create_pg_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    factory = create_session_factory(engine)
    ids = [uuid.uuid4(), uuid.uuid4()]
    with factory() as session:
        for i, uid in enumerate(ids):
            session.add(
                Profile(
                    id=uid,
                    handle=f"reader_{i}",
                    display_name=f"Reader {i}",
                    role=UserRole.member,
                    is_verified_researcher=False,
                )
            )
        session.commit()
    app = create_app(
        pg_session_factory_override=factory,
        uploads_dir_override=tmp_path / "uploads",
        seed_on_startup=False,
    )
    with TestClient(app) as client:
        yield client, ids
    engine.dispose()


def test_poll_votes_and_stories_belong_to_the_signed_in_user(env) -> None:
    client, (a, b) = env
    assert client.get("/api/me/community").status_code == 401
    assert client.post("/api/polls/vote", json={"pollId": "p", "optionId": "x"}).status_code == 401

    for option in ("x", "y"):  # a second vote replaces the first
        res = client.post(
            "/api/polls/vote", headers=_headers(a), json={"pollId": "p", "optionId": option}
        )
        assert res.status_code == 200
    for _ in range(2):  # seeing a story twice is not an error
        res = client.post("/api/stories/seen", headers=_headers(a), json={"storyId": "s"})
        assert res.status_code == 200

    mine = client.get("/api/me/community", headers=_headers(a)).json()
    assert mine["pollVotes"] == {"p": "y"}
    assert mine["storyIds"] == ["s"]
    other = client.get("/api/me/community", headers=_headers(b)).json()
    assert other["pollVotes"] == {} and other["storyIds"] == []


def test_engagements_never_list_other_users(env) -> None:
    client, (a, b) = env
    created = client.post(
        "/api/posts", headers=_headers(a), json={"kind": "thought", "body": "Drift is random."}
    )
    assert created.status_code in (200, 201), created.text
    post_id = client.get("/api/posts").json()["items"][0]["id"]
    for uid in (a, b):
        res = client.post(
            f"/api/posts/{post_id}/reactions", headers=_headers(uid), json={"kind": "like"}
        )
        assert res.status_code == 200, res.text
    res = client.post(
        f"/api/posts/{post_id}/comments", headers=_headers(b), json={"body": "Agreed"}
    )
    assert res.status_code in (200, 201), res.text

    seen = client.get("/api/engagements", headers=_headers(b)).json()["engagements"][post_id]
    assert seen["likes"] == 2
    assert seen["likedByUserIds"] == [str(b)]
    assert [c["text"] for c in seen["comments"]] == ["Agreed"]
    anonymous = client.get("/api/engagements").json()["engagements"][post_id]
    assert anonymous["likes"] == 2 and anonymous["likedByUserIds"] == []


def test_demo_login_never_falls_back_to_another_account(env, monkeypatch) -> None:
    client, (_, b) = env
    assert client.post("/api/auth/demo", json={"role": "admin"}).status_code == 404
    assert client.post("/api/auth/demo", json={"userId": str(uuid.uuid4())}).status_code == 404
    ok = client.post("/api/auth/demo", json={"userId": str(b)})
    assert ok.status_code == 200 and ok.json()["actor"]["id"] == str(b)

    monkeypatch.setattr(settings, "allow_demo_switch", False)
    assert client.post("/api/auth/demo", json={"userId": str(b)}).status_code == 403


def test_repeated_sign_in_attempts_are_blocked(env) -> None:
    client, _ = env
    body = {"email": "a@example.com", "password": "wrong-password"}
    codes = [client.post("/api/auth/login", json=body).status_code for _ in range(11)]
    assert codes == [401] * 10 + [429]


def test_starter_images_keep_their_site_path() -> None:
    assert _media_url_from_key("./memes/x.png") == "./memes/x.png"
