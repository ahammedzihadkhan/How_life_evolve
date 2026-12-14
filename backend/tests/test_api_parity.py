import base64


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_seeded_counts(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["ok"] is True
    assert body["engine"] == "mongomock"
    assert body["counts"]["tracks"] == 5
    assert body["counts"]["chapters"] == 47
    assert body["counts"]["profiles"] == 6
    assert body["counts"]["blogs"] == 6
    assert body["counts"]["commons"] == 14


def test_auth_lifecycle_and_demo_switch(client):
    # Public profiles list without password leak
    profiles = client.get("/api/profiles")
    assert profiles.status_code == 200
    accounts = profiles.json()["accounts"]
    assert len(accounts) == 6
    assert all(a["password"] == "" for a in accounts)

    # Register
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Zihad Learner",
            "email": "zihad@example.com",
            "password": "secret123",
            "role": "member",
        },
    )
    assert reg.status_code == 201
    reg_body = reg.json()
    assert reg_body["actor"]["email"] == "zihad@example.com"
    assert reg_body["token"]

    # Duplicate email conflict
    dup = client.post(
        "/api/auth/register",
        json={"name": "Dup", "email": "zihad@example.com", "password": "secret123"},
    )
    assert dup.status_code == 409

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login", json={"email": "zihad@example.com", "password": "wrong"}
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["ok"] is False

    # Valid login + /api/auth/me
    login = client.post(
        "/api/auth/login", json={"email": "zihad@example.com", "password": "secret123"}
    )
    assert login.status_code == 200
    token = login.json()["token"]
    me = client.get("/api/auth/me", headers=_auth_header(token))
    assert me.status_code == 200
    assert me.json()["actor"]["handle"].startswith("@zihad_learner")

    # Demo switch
    demo = client.post("/api/auth/demo", json={"role": "admin"})
    assert demo.status_code == 200
    assert demo.json()["actor"]["role"] == "admin"


def test_curriculum_en_bn_and_admin_chapter_cms(client):
    en = client.get("/api/curriculum?lang=en").json()
    bn = client.get("/api/curriculum?lang=bn").json()
    assert len(en["tracks"]) == 5
    assert len(en["chapters"]) == 47
    assert [t["id"] for t in en["tracks"]] == ["molbio", "evolution", "cellbio", "bioinformatics", "futuyma"]
    assert bn["tracks"][0]["title"] != en["tracks"][0]["title"]

    ch = client.get("/api/chapters/evo-ch1?lang=en")
    assert ch.status_code == 200
    assert ch.json()["chapter"]["id"] == "evo-ch1"

    # Member cannot edit chapter
    student_tok = client.post("/api/auth/demo", json={"userId": "student-1"}).json()["token"]
    forbidden = client.put(
        "/api/chapters/evo-ch1",
        headers=_auth_header(student_tok),
        json={"lang": "en", "title": "Tampered"},
    )
    assert forbidden.status_code == 403

    # Admin can update chapter
    admin_tok = client.post("/api/auth/demo", json={"userId": "admin-1"}).json()["token"]
    updated = client.put(
        "/api/chapters/evo-ch1",
        headers=_auth_header(admin_tok),
        json={"lang": "en", "title": "Updated Selection Chapter", "estimatedMinutes": 25},
    )
    assert updated.status_code == 200
    assert updated.json()["chapter"]["title"] == "Updated Selection Chapter"
    assert updated.json()["chapter"]["estimatedMinutes"] == 25


def test_progress_and_reading_time_roundtrip(client):
    token = client.post("/api/auth/demo", json={"userId": "student-1"}).json()["token"]
    headers = _auth_header(token)

    save = client.put(
        "/api/progress",
        headers=headers,
        json={
            "progress": {
                "completedChapters": ["evo-ch1", "bioinfo-ch1"],
                "bookmarks": ["bioinfo-ch4"],
                "quizScores": {
                    "evo-ch1": {"score": 4, "total": 4, "selectedAnswers": {"q1": 0}}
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
    assert save.status_code == 200

    rt = client.post(
        "/api/reading-time",
        headers=headers,
        json={"chapterId": "evo-ch1", "readingSeconds": 185},
    )
    assert rt.status_code == 200

    loaded = client.get("/api/progress", headers=headers).json()
    p = loaded["progress"]
    assert set(p["completedChapters"]) == {"evo-ch1", "bioinfo-ch1"}
    assert p["bookmarks"] == ["bioinfo-ch4"]
    assert p["quizScores"]["evo-ch1"]["score"] == 4
    assert p["theme"] == "dark"
    assert p["language"] == "bn"
    assert p["depthMode"] == "researcher"
    assert loaded["readingStats"]["totalSeconds"] == 185
    assert loaded["readingStats"]["byItemSeconds"]["evo-ch1"] == 185


def test_blogs_and_moderation_lifecycle(client):
    member_tok = client.post("/api/auth/demo", json={"userId": "student-1"}).json()["token"]
    blogger_tok = client.post("/api/auth/demo", json={"userId": "blogger-1"}).json()["token"]
    admin_tok = client.post("/api/auth/demo", json={"userId": "admin-1"}).json()["token"]

    # Member cannot create blog post
    denied = client.post(
        "/api/blogs",
        headers=_auth_header(member_tok),
        json={"id": "member-post", "title": "Not allowed"},
    )
    assert denied.status_code == 403

    # Blogger submits pending bioinformatics post
    created = client.post(
        "/api/blogs",
        headers=_auth_header(blogger_tok),
        json={
            "id": "viterbi-deep-dive",
            "title": "Decoding Exons with Viterbi",
            "category": "bioinformatics",
            "excerpt": "How HMM transitions score splice junctions.",
            "paragraphs": ["Paragraph one."],
            "relatedChapterId": "bioinfo-ch6",
        },
    )
    assert created.status_code == 200
    assert created.json()["post"]["status"] == "pending"

    # Anonymous user does not see pending post
    anon_slugs = {p["id"] for p in client.get("/api/blogs").json()["posts"]}
    assert "viterbi-deep-dive" not in anon_slugs

    # Admin approves post
    mod = client.patch(
        "/api/blogs/viterbi-deep-dive/status",
        headers=_auth_header(admin_tok),
        json={"status": "approved", "reviewNote": "Clean math"},
    )
    assert mod.status_code == 200

    anon_after = {p["id"] for p in client.get("/api/blogs").json()["posts"]}
    assert "viterbi-deep-dive" in anon_after

    # Delete post
    deleted = client.delete(
        "/api/blogs/viterbi-deep-dive", headers=_auth_header(blogger_tok)
    )
    assert deleted.status_code == 200


def test_commons_social_and_uploads(client):
    token = client.post("/api/auth/demo", json={"userId": "student-1"}).json()["token"]
    headers = _auth_header(token)

    # Create commons post & soft-delete
    created = client.post(
        "/api/commons",
        headers=headers,
        json={"kind": "meme", "tag": "#Evo101", "caption": "Drift beats weak selection in small bottlenecks."},
    )
    assert created.status_code == 201
    post_id = created.json()["post"]["id"]

    # Toggle like & brain reactions, comment, follow, poll, story
    assert client.post(
        "/api/reactions/toggle",
        headers=headers,
        json={"targetType": "commons", "targetId": post_id, "reactionType": "like"},
    ).json()["active"] is True
    assert client.post(
        "/api/reactions/toggle",
        headers=headers,
        json={"targetType": "commons", "targetId": post_id, "reactionType": "brain"},
    ).json()["active"] is True

    cmt = client.post(
        "/api/comments",
        headers=headers,
        json={"targetType": "commons", "targetId": post_id, "body": "Great bottleneck intuition!"},
    )
    assert cmt.status_code == 201

    eng = client.get("/api/engagements").json()["engagements"]
    assert eng[post_id]["likes"] == 1
    assert eng[post_id]["comments"][0]["text"] == "Great bottleneck intuition!"
    assert post_id in client.get("/api/reactions/brain", headers=headers).json()["postIds"]

    assert client.post(
        "/api/follows/toggle", headers=headers, json={"followingId": "blogger-1"}
    ).json()["following"] is True
    assert "blogger-1" in client.get("/api/follows", headers=headers).json()["followingIds"]

    assert client.post(
        "/api/polls/vote", headers=headers, json={"pollId": "poll-chimps", "optionId": "a"}
    ).status_code == 200
    assert client.get("/api/polls", headers=headers).json()["votes"]["poll-chimps"] == "a"

    assert client.post(
        "/api/stories/seen", headers=headers, json={"storyId": "story-ltee"}
    ).status_code == 200
    assert "story-ltee" in client.get("/api/stories/seen", headers=headers).json()["storyIds"]

    # Delete commons post (soft delete hides from list)
    assert client.delete(f"/api/commons/{post_id}", headers=headers).status_code == 200
    assert all(p["id"] != post_id for p in client.get("/api/commons?lang=en").json()["posts"])

    # Uploads: valid PNG & reject unsupported MIME
    tiny_png_b64 = base64.b64encode(b"\x89PNG\r\n\x1a\nfake").decode("ascii")
    up_ok = client.post(
        "/api/uploads",
        headers=headers,
        json={"dataUrl": f"data:image/png;base64,{tiny_png_b64}", "filename": "tiny.png"},
    )
    assert up_ok.status_code == 201
    url = up_ok.json()["url"]
    fetched = client.get(url)
    assert fetched.status_code == 200
    assert fetched.headers["content-type"].startswith("image/png")

    up_bad = client.post(
        "/api/uploads",
        headers=headers,
        json={"dataUrl": f"data:text/plain;base64,{tiny_png_b64}", "filename": "bad.txt"},
    )
    assert up_bad.status_code == 415
