from __future__ import annotations

import base64
import re
import uuid
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import Text, and_, cast, func, or_, select
from sqlalchemy.dialects.postgresql import ARRAY as PG_ARRAY
from sqlalchemy.orm import Session

from app.config import settings
from app.core.media import (
    decode_image_data_url,
    public_media_url,
    save_post_image,
    save_post_reel,
)
from app.core.rate_limit import enforce_post_limit
from app.core.security import ApiError
from app.core.supabase_auth import (
    PgUser,
    get_current_pg_user_optional,
    require_pg_user,
    require_reviewer_or_admin,
)
from app.core.youtube import (
    extract_youtube_id,
    is_valid_youtube_id,
    youtube_embed_url,
    youtube_thumbnail_url,
)
from app.db.postgres import get_pg_session
from app.models.pg_models import (
    Comment,
    Follow,
    ModerationLog,
    Post,
    PostKind,
    PostReaction,
    Profile,
    ReactionKind,
)

router = APIRouter(tags=["posts-v2"])

_TAG_CLEAN_RE = re.compile(r"[^a-z0-9_-]+")
_ALLOWED_MOD_STATUSES = ("visible", "hidden", "removed")

TOPIC_LEARNING_HOOKS: dict[str, dict[str, str]] = {
    "drift": {
        "tag": "drift",
        "kind": "chapter",
        "targetId": "evo-ch4",
        "href": "#/chapter/evo-ch4",
        "titleEn": "Genetic Drift & Random Sampling",
        "titleBn": "জেনেটিক ড্রিফট ও এলোমেলো পরিবর্তন",
    },
    "selection": {
        "tag": "selection",
        "kind": "chapter",
        "targetId": "evo-ch3",
        "href": "#/chapter/evo-ch3",
        "titleEn": "Natural Selection in Action",
        "titleBn": "প্রাকৃতিক নির্বাচনের মূল প্রক্রিয়া",
    },
    "mutation": {
        "tag": "mutation",
        "kind": "chapter",
        "targetId": "molbio-ch5",
        "href": "#/chapter/molbio-ch5",
        "titleEn": "Mutations & Genetic Variation",
        "titleBn": "মিউটেশন ও জিনগত বৈচিত্র্য",
    },
    "speciation": {
        "tag": "speciation",
        "kind": "chapter",
        "targetId": "evo-ch6",
        "href": "#/chapter/evo-ch6",
        "titleEn": "Speciation & Branching Trees",
        "titleBn": "প্রজাতিকরণ ও শাখা-প্রশাখা",
    },
    "alignment": {
        "tag": "alignment",
        "kind": "chapter",
        "targetId": "bioinfo-ch3",
        "href": "#/chapter/bioinfo-ch3",
        "titleEn": "Sequence Alignment Algorithms",
        "titleBn": "সিকোয়েন্স অ্যালাইনমেন্ট অ্যালগরিদম",
    },
    "antibiotics": {
        "tag": "antibiotics",
        "kind": "myth",
        "targetId": "never-observed",
        "href": "#/proof/myths",
        "titleEn": "Antibiotic Resistance: Observed Evolution",
        "titleBn": "অ্যান্টিবায়োটিক প্রতিরোধ: প্রত্যক্ষ বিবর্তন",
    },
    "phylogenetics": {
        "tag": "phylogenetics",
        "kind": "chapter",
        "targetId": "bioinfo-ch5",
        "href": "#/chapter/bioinfo-ch5",
        "titleEn": "Phylogenetic Trees & Ancestry",
        "titleBn": "ফাইলোজেনেটিক গাছ ও পূর্বপুরুষ",
    },
}


class PostCreateBody(BaseModel):
    kind: str = "thought"
    body: str = ""
    mediaKey: str | None = None
    media_key: str | None = None
    youtubeUrl: str | None = None
    youtube_url: str | None = None
    paperId: str | None = None
    paper_id: str | None = None
    topicTags: list[str] = Field(default_factory=list)
    topic_tags: list[str] | None = None


class PostModerateBody(BaseModel):
    status: str = "visible"
    factCheckNote: str | None = None
    fact_check_note: str | None = None
    factCheckMythId: str | None = None
    fact_check_myth_id: str | None = None
    note: str | None = None


def _enum_val(val: Any) -> str:
    return str(getattr(val, "value", val))


def _iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt is not None else None


def _parse_uuid(raw: str, message: str = "Invalid post ID.") -> UUID:
    try:
        return UUID(str(raw).strip())
    except (ValueError, TypeError) as exc:
        raise ApiError(404, message) from exc


def _normalize_tags(raw_tags: list[str] | None) -> list[str]:
    if not raw_tags:
        return []
    cleaned: list[str] = []
    seen: set[str] = set()
    for t in raw_tags:
        s = _TAG_CLEAN_RE.sub("", str(t or "").strip().lstrip("#").lower())
        if not s or len(s) > 32 or s in seen:
            continue
        seen.add(s)
        cleaned.append(s)
        if len(cleaned) >= 8:
            break
    return cleaned


def _resolve_related_lesson(tags: list[str] | None) -> dict[str, str] | None:
    if not tags:
        return None
    for raw in tags:
        key = str(raw or "").strip().lstrip("#").lower()
        if key in TOPIC_LEARNING_HOOKS:
            return dict(TOPIC_LEARNING_HOOKS[key])
    return None


def _media_url_from_key(media_key: str | None) -> str | None:
    if not media_key:
        return None
    clean = media_key.strip()
    if not clean:
        return None
    if clean.startswith("./") or clean.startswith("/uploads/") or clean.startswith("http://") or clean.startswith("https://"):
        return clean
    if clean.startswith("posts/"):
        filename = clean[len("posts/") :]
        return public_media_url(f"/uploads/{filename}")
    if clean.startswith("reels/"):
        filename = Path(clean[len("reels/") :]).name
        return public_media_url(f"/uploads/reels/{filename}")
    return public_media_url(f"/uploads/{Path(clean).name}")


def _encode_cursor(created_at: datetime, post_id: UUID) -> str:
    raw = f"{created_at.isoformat()}|{post_id}".encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _decode_cursor(cursor: str | None) -> tuple[datetime, UUID] | None:
    if not cursor or not cursor.strip():
        return None
    try:
        padded = cursor.strip() + "=" * (-len(cursor.strip()) % 4)
        decoded = base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8")
        ts_str, uid_str = decoded.split("|", 1)
        ts = datetime.fromisoformat(ts_str)
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        return ts, UUID(uid_str)
    except Exception as exc:
        raise ApiError(400, "Invalid pagination cursor.") from exc


def _get_uploads_dir(request: Request) -> Path:
    configured = getattr(request.app.state, "uploads_dir", settings.uploads_dir)
    path = Path(configured)
    path.mkdir(parents=True, exist_ok=True)
    return path


def hydrate_posts(
    session: Session,
    posts: list[Post],
    viewer: PgUser | None,
) -> list[dict[str, Any]]:
    if not posts:
        return []

    post_ids = [p.id for p in posts]
    author_ids = list({p.author_id for p in posts})

    authors = {
        prof.id: prof
        for prof in session.execute(select(Profile).where(Profile.id.in_(author_ids)))
        .scalars()
        .all()
    }

    reaction_counts: dict[UUID, dict[str, int]] = defaultdict(
        lambda: {"like": 0, "star": 0, "brain": 0}
    )
    for post_id, kind, cnt in session.execute(
        select(PostReaction.post_id, PostReaction.kind, func.count())
        .where(PostReaction.post_id.in_(post_ids))
        .group_by(PostReaction.post_id, PostReaction.kind)
    ).all():
        reaction_counts[post_id][_enum_val(kind)] = int(cnt)

    comment_counts: dict[UUID, int] = defaultdict(int)
    for post_id, cnt in session.execute(
        select(Comment.post_id, func.count(Comment.id))
        .where(Comment.post_id.in_(post_ids), Comment.deleted_at.is_(None))
        .group_by(Comment.post_id)
    ).all():
        if post_id is not None:
            comment_counts[post_id] = int(cnt)

    viewer_reactions: dict[UUID, list[str]] = defaultdict(list)
    following_set: set[UUID] = set()
    if viewer is not None:
        v_uuid = UUID(viewer.id)
        for post_id, kind in session.execute(
            select(PostReaction.post_id, PostReaction.kind).where(
                PostReaction.user_id == v_uuid,
                PostReaction.post_id.in_(post_ids),
            )
        ).all():
            viewer_reactions[post_id].append(_enum_val(kind))

        for target_id in session.execute(
            select(Follow.following_id).where(
                Follow.follower_id == v_uuid,
                Follow.following_id.in_(author_ids),
            )
        ).scalars():
            following_set.add(target_id)

    paper_ids = list({p.paper_id for p in posts if p.paper_id is not None})
    papers_by_id: dict[UUID, dict[str, Any]] = {}
    if paper_ids:
        from app.models.pg_models import Paper

        for pp in (
            session.execute(select(Paper).where(Paper.id.in_(paper_ids)))
            .scalars()
            .all()
        ):
            papers_by_id[pp.id] = {
                "id": str(pp.id),
                "doi": pp.doi,
                "title": pp.title,
                "journal": pp.journal,
                "publishedAt": pp.published_at.isoformat() if pp.published_at else None,
                "isPreprint": bool(pp.is_preprint),
                "url": pp.url,
                "topics": list(pp.topics or []),
            }

    results: list[dict[str, Any]] = []
    for p in posts:
        author = authors.get(p.author_id)
        tags = list(p.topic_tags or [])
        yt_id = p.youtube_id if is_valid_youtube_id(p.youtube_id) else None
        related = _resolve_related_lesson(tags)
        results.append(
            {
                "id": str(p.id),
                "authorId": str(p.author_id),
                "author": (
                    {
                        "id": str(author.id),
                        "handle": author.handle,
                        "displayName": author.display_name,
                        "avatarUrl": author.avatar_url,
                        "avatarColor": author.avatar_color,
                        "role": _enum_val(author.role),
                        "isVerifiedResearcher": bool(author.is_verified_researcher),
                        "isFollowing": author.id in following_set,
                    }
                    if author is not None
                    else None
                ),
                "kind": _enum_val(p.kind),
                "body": p.body or "",
                "mediaKey": p.media_key,
                "mediaUrl": _media_url_from_key(p.media_key),
                "youtubeId": yt_id,
                "youtubeEmbedUrl": youtube_embed_url(yt_id) if yt_id else None,
                "youtubeThumbnailUrl": youtube_thumbnail_url(yt_id) if yt_id else None,
                "paperId": str(p.paper_id) if p.paper_id else None,
                "paper": papers_by_id.get(p.paper_id) if p.paper_id else None,
                "topicTags": tags,
                "factCheckNote": p.fact_check_note,
                "factCheckMythId": p.fact_check_myth_id,
                "status": p.status,
                "createdAt": _iso(p.created_at),
                "reactions": dict(reaction_counts[p.id]),
                "viewerReactions": list(viewer_reactions[p.id]),
                "commentCount": int(comment_counts[p.id]),
                "relatedLesson": related,
            }
        )
    return results


@router.post("/api/posts/upload-image", status_code=status.HTTP_201_CREATED)
async def upload_post_image(
    request: Request,
    _me: PgUser = Depends(require_pg_user),
) -> dict[str, Any]:
    ct = (request.headers.get("content-type") or "").lower()
    if "multipart/form-data" in ct:
        form = await request.form()
        upload = form.get("file")
        if upload is None or not hasattr(upload, "read"):
            raise ApiError(400, "Missing file field.")
        raw_bytes = await upload.read()
    else:
        try:
            body = await request.json()
        except Exception as exc:
            raise ApiError(400, "Invalid JSON payload.") from exc
        data_url = str((body or {}).get("dataUrl") or "")
        raw_bytes = decode_image_data_url(data_url)

    saved = save_post_image(raw_bytes, uploads_dir=_get_uploads_dir(request))
    return {"ok": True, **saved}


@router.post("/api/posts/upload-reel", status_code=status.HTTP_201_CREATED)
async def upload_post_reel(
    request: Request,
    _me: PgUser = Depends(require_pg_user),
) -> dict[str, Any]:
    ct = (request.headers.get("content-type") or "").lower()
    if "multipart/form-data" in ct:
        form = await request.form()
        upload = form.get("file")
        if upload is None or not hasattr(upload, "read"):
            raise ApiError(400, "Missing file field.")
        raw_bytes = await upload.read()
    else:
        try:
            body = await request.json()
        except Exception as exc:
            raise ApiError(400, "Invalid JSON payload.") from exc
        data_url = str((body or {}).get("dataUrl") or "")
        raw_bytes = decode_image_data_url(data_url)

    saved = save_post_reel(raw_bytes, uploads_dir=_get_uploads_dir(request))
    return {"ok": True, **saved}


@router.post("/api/posts", status_code=status.HTTP_201_CREATED)
def create_post(
    body: PostCreateBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    author_uuid = UUID(me.id)
    profile = session.get(Profile, author_uuid)
    if profile is None:
        raise ApiError(404, "Profile not found.")

    enforce_post_limit(me.id, profile.created_at)

    raw_kind = body.kind.strip().lower()
    try:
        post_kind = PostKind(raw_kind)
    except ValueError as exc:
        raise ApiError(400, "Invalid post kind.") from exc

    text_body = (body.body or "").strip()
    if len(text_body) > 1000:
        raise ApiError(400, "Post body must be 1000 characters or fewer.")

    media_key = (body.mediaKey or body.media_key or "").strip() or None
    raw_yt = (body.youtubeUrl or body.youtube_url or "").strip()
    youtube_id: str | None = None

    if post_kind == PostKind.video_link:
        if not raw_yt:
            # Attempt extracting a verified URL from the body text as fallback.
            for token in text_body.split():
                found = extract_youtube_id(token)
                if found:
                    youtube_id = found
                    break
        else:
            youtube_id = extract_youtube_id(raw_yt)
        if not youtube_id:
            raise ApiError(
                400,
                "A valid YouTube URL (youtube.com, youtu.be, shorts, embed) is required for video_link posts.",
            )
    elif raw_yt:
        youtube_id = extract_youtube_id(raw_yt)
        if not youtube_id:
            raise ApiError(400, "Invalid or unsupported YouTube URL.")

    raw_paper = (body.paperId or body.paper_id or "").strip()
    paper_uuid: UUID | None = None
    if post_kind == PostKind.paper_share:
        if not raw_paper:
            raise ApiError(400, "paperId is required for paper_share posts.")
        paper_uuid = _parse_uuid(raw_paper, "Invalid paperId.")
    elif raw_paper:
        paper_uuid = _parse_uuid(raw_paper, "Invalid paperId.")

    if post_kind == PostKind.thought and not text_body:
        raise ApiError(400, "Thought post body cannot be empty.")
    if post_kind == PostKind.meme and not media_key:
        raise ApiError(400, "Meme post requires an uploaded image (mediaKey).")
    if post_kind == PostKind.reel and not media_key:
        raise ApiError(400, "Reel post requires an uploaded video (mediaKey).")

    raw_tags = body.topic_tags if body.topic_tags is not None else body.topicTags
    tags = _normalize_tags(raw_tags)

    post = Post(
        id=uuid.uuid4(),
        author_id=author_uuid,
        kind=post_kind,
        body=text_body,
        media_key=media_key,
        youtube_id=youtube_id,
        paper_id=paper_uuid,
        topic_tags=tags,
        status="visible",
        created_at=datetime.now(timezone.utc),
    )
    session.add(post)
    session.commit()
    session.refresh(post)

    hydrated = hydrate_posts(session, [post], me)[0]
    return {
        "ok": True,
        "post": hydrated,
        "relatedLesson": hydrated["relatedLesson"],
    }


@router.get("/api/posts")
def list_posts_feed(
    tab: str = Query("latest"),
    topic: str | None = Query(None),
    cursor: str | None = Query(None),
    limit: int = Query(20, ge=1, le=50),
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    active_tab = tab.strip().lower()
    if active_tab not in ("latest", "following", "for-you", "topic"):
        raise ApiError(400, "tab must be latest, following, for-you, or topic.")

    decoded_cursor = _decode_cursor(cursor)
    filters: list[Any] = [Post.deleted_at.is_(None), Post.status == "visible"]

    if decoded_cursor is not None:
        cur_dt, cur_id = decoded_cursor
        filters.append(
            or_(
                Post.created_at < cur_dt,
                and_(Post.created_at == cur_dt, Post.id < cur_id),
            )
        )

    if active_tab == "following":
        if viewer is None:
            return {"ok": True, "items": [], "nextCursor": None, "hasMore": False}
        followed_ids = list(
            session.execute(
                select(Follow.following_id).where(Follow.follower_id == UUID(viewer.id))
            ).scalars()
        )
        if not followed_ids:
            return {"ok": True, "items": [], "nextCursor": None, "hasMore": False}
        filters.append(Post.author_id.in_(followed_ids))

    clean_topic = _TAG_CLEAN_RE.sub("", (topic or "").strip().lstrip("#").lower())
    if active_tab == "topic" and not clean_topic:
        return {"ok": True, "items": [], "nextCursor": None, "hasMore": False}

    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    if clean_topic and dialect == "postgresql":
        filters.append(cast(Post.topic_tags, PG_ARRAY(Text)).contains([clean_topic]))

    # For SQLite tests with topic filter, scan slightly more then filter in Python.
    fetch_limit = limit + 1 if not (clean_topic and dialect != "postgresql") else 200
    rows = (
        session.execute(
            select(Post)
            .where(*filters)
            .order_by(Post.created_at.desc(), Post.id.desc())
            .limit(fetch_limit)
        )
        .scalars()
        .all()
    )

    if clean_topic and dialect != "postgresql":
        rows = [
            p
            for p in rows
            if clean_topic in [str(t).lower() for t in (p.topic_tags or [])]
        ]

    has_more = len(rows) > limit
    page_rows = rows[:limit]
    next_cursor = (
        _encode_cursor(page_rows[-1].created_at, page_rows[-1].id)
        if has_more and page_rows
        else None
    )

    items = hydrate_posts(session, list(page_rows), viewer)
    if active_tab == "for-you" and viewer is not None and items:
        prof = session.get(Profile, UUID(viewer.id))
        interest_set = {str(i).lower() for i in ((prof.interests if prof else None) or [])}

        def _score(item: dict[str, Any]) -> int:
            score = 0
            if item.get("author") and item["author"].get("isFollowing"):
                score += 4
            if interest_set and any(t.lower() in interest_set for t in item["topicTags"]):
                score += 3
            score += min(3, sum(item["reactions"].values()) + item["commentCount"])
            return score

        items.sort(key=_score, reverse=True)

    return {
        "ok": True,
        "items": items,
        "nextCursor": next_cursor,
        "hasMore": has_more,
    }


@router.get("/api/posts/{post_id}")
def get_post_detail(
    post_id: str,
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post_uuid = _parse_uuid(post_id)
    post = session.get(Post, post_uuid)
    if post is None or post.deleted_at is not None:
        raise ApiError(404, "Post not found.")
    if post.status != "visible":
        can_view = viewer is not None and (
            viewer.id == str(post.author_id) or viewer.role in ("reviewer", "admin")
        )
        if not can_view:
            raise ApiError(404, "Post not found.")

    hydrated = hydrate_posts(session, [post], viewer)[0]
    return {"ok": True, "post": hydrated}


@router.delete("/api/posts/{post_id}")
def delete_post(
    post_id: str,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post_uuid = _parse_uuid(post_id)
    post = session.get(Post, post_uuid)
    if post is None or post.deleted_at is not None:
        raise ApiError(404, "Post not found.")
    if str(post.author_id) != me.id and me.role != "admin":
        raise ApiError(403, "Not allowed to delete this post.")

    post.deleted_at = datetime.now(timezone.utc)
    session.commit()
    return {"ok": True, "id": str(post.id), "deleted": True}


@router.patch("/api/admin/posts/{post_id}/moderate")
def moderate_post(
    post_id: str,
    body: PostModerateBody,
    me: PgUser = Depends(require_reviewer_or_admin),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post_uuid = _parse_uuid(post_id)
    post = session.get(Post, post_uuid)
    if post is None or post.deleted_at is not None:
        raise ApiError(404, "Post not found.")

    next_status = body.status.strip().lower()
    if next_status not in _ALLOWED_MOD_STATUSES:
        raise ApiError(400, "status must be visible, hidden, or removed.")

    post.status = next_status
    fc_note = body.factCheckNote if body.factCheckNote is not None else body.fact_check_note
    fc_myth = (
        body.factCheckMythId if body.factCheckMythId is not None else body.fact_check_myth_id
    )
    if fc_note is not None:
        post.fact_check_note = fc_note.strip()[:1000] or None
    if fc_myth is not None:
        post.fact_check_myth_id = fc_myth.strip()[:80] or None

    now = datetime.now(timezone.utc)
    session.add(
        ModerationLog(
            actor_id=UUID(me.id),
            target_type="post",
            target_id=str(post.id),
            action=f"moderate:{next_status}",
            note=(body.note or post.fact_check_note or f"Set post status to {next_status}"),
            metadata_json={
                "status": next_status,
                "fact_check_myth_id": post.fact_check_myth_id,
            },
            created_at=now,
        )
    )
    session.commit()
    session.refresh(post)

    return {"ok": True, "post": hydrate_posts(session, [post], me)[0]}
