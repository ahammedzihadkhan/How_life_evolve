from __future__ import annotations

import re
import secrets
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import Text, cast, delete, func, or_, select
from sqlalchemy.dialects.postgresql import ARRAY as PG_ARRAY, insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.core.rate_limit import enforce_comment_limit
from app.core.sanitize import (
    analyze_blog_metadata,
    sanitize_blog_blocks,
    sanitize_blog_html,
)
from app.core.security import ApiError
from app.core.supabase_auth import (
    PgUser,
    get_current_pg_user_optional,
    require_pg_user,
    require_reviewer_or_admin,
)
from app.db.postgres import get_pg_session
from app.models.pg_models import (
    BlogPost,
    BlogReaction,
    BlogStatus,
    Comment,
    ModerationLog,
    Notification,
    Profile,
    ReactionKind,
)

router = APIRouter(tags=["blogs-v2"])

_ALLOWED_CATEGORIES = ("evolution", "bioinformatics", "bioinformetrics")
_ALLOWED_SERIES = (
    "myth-vs-science",
    "evolution-in-real-life",
    "cs-meets-biology",
    "paper-breakdowns",
)
_SLUG_CLEAN_RE = re.compile(r"[^a-z0-9]+")
MAX_COMMENT_DEPTH = 4


class BlogCreateBody(BaseModel):
    category: str = "evolution"
    series: str | None = None
    title_en: str | None = None
    titleEn: str | None = None
    title_bn: str | None = None
    titleBn: str | None = None
    excerpt_en: str | None = None
    excerptEn: str | None = None
    excerpt_bn: str | None = None
    excerptBn: str | None = None
    html_en: str | None = None
    htmlEn: str | None = None
    html_bn: str | None = None
    htmlBn: str | None = None
    cover_url: str | None = None
    coverUrl: str | None = None
    blocks: list[dict[str, Any]] = Field(default_factory=list)
    references_list: list[Any] | None = None
    referencesList: list[Any] | None = None
    references: list[Any] | None = None
    related_chapter_id: str | None = None
    relatedChapterId: str | None = None
    tags_en: list[str] | None = None
    tagsEn: list[str] | None = None
    tags_bn: list[str] | None = None
    tagsBn: list[str] | None = None
    read_minutes: int | None = None
    readMinutes: int | None = None
    status: str | None = None


class BlogPatchBody(BaseModel):
    category: str | None = None
    series: str | None = None
    title_en: str | None = None
    titleEn: str | None = None
    title_bn: str | None = None
    titleBn: str | None = None
    excerpt_en: str | None = None
    excerptEn: str | None = None
    excerpt_bn: str | None = None
    excerptBn: str | None = None
    html_en: str | None = None
    htmlEn: str | None = None
    html_bn: str | None = None
    htmlBn: str | None = None
    cover_url: str | None = None
    coverUrl: str | None = None
    blocks: list[dict[str, Any]] | None = None
    references_list: list[Any] | None = None
    referencesList: list[Any] | None = None
    references: list[Any] | None = None
    related_chapter_id: str | None = None
    relatedChapterId: str | None = None
    tags_en: list[str] | None = None
    tagsEn: list[str] | None = None
    tags_bn: list[str] | None = None
    tagsBn: list[str] | None = None
    read_minutes: int | None = None
    readMinutes: int | None = None
    status: str | None = None


class BlogDecisionBody(BaseModel):
    action: str
    note: str | None = None


class BlogReactionBody(BaseModel):
    kind: str = "like"


class BlogCommentBody(BaseModel):
    body: str = ""
    parentId: str | None = None
    parent_id: str | None = None


def _enum_val(val: Any) -> str:
    return str(getattr(val, "value", val))


def _iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt is not None else None


def _pick_first(*values: Any) -> Any:
    for v in values:
        if v is not None:
            return v
    return None


def _slugify(title_en: str, title_bn: str) -> str:
    base = _SLUG_CLEAN_RE.sub("-", (title_en or "").strip().lower()).strip("-")
    if not base:
        base = f"story-{secrets.token_hex(4)}"
    return base[:64].strip("-") or f"story-{secrets.token_hex(4)}"


def _ensure_unique_slug(session: Session, raw_base: str) -> str:
    candidate = raw_base
    if (
        session.execute(
            select(BlogPost.id).where(func.lower(BlogPost.slug) == candidate.lower())
        ).scalar_one_or_none()
        is None
    ):
        return candidate
    for _ in range(8):
        with_suffix = f"{raw_base}-{secrets.token_hex(2)}"
        if (
            session.execute(
                select(BlogPost.id).where(func.lower(BlogPost.slug) == with_suffix.lower())
            ).scalar_one_or_none()
            is None
        ):
            return with_suffix
    return f"{raw_base}-{secrets.token_hex(4)}"


def _clean_tags(tags: list[str] | None) -> list[str]:
    if not tags:
        return []
    out: list[str] = []
    seen: set[str] = set()
    for t in tags:
        s = str(t or "").strip().lstrip("#")[:40]
        if not s:
            continue
        key = s.lower()
        if key not in seen:
            seen.add(key)
            out.append(s)
        if len(out) >= 12:
            break
    return out


def _find_blog(session: Session, slug_or_id: str) -> BlogPost:
    raw = str(slug_or_id or "").strip()
    if not raw:
        raise ApiError(404, "Blog post not found.")
    post: BlogPost | None = None
    if raw.isdigit():
        post = session.get(BlogPost, int(raw))
    if post is None:
        post = session.execute(
            select(BlogPost).where(func.lower(BlogPost.slug) == raw.lower())
        ).scalar_one_or_none()
    if post is None:
        raise ApiError(404, "Blog post not found.")
    return post


def _safe_references(refs: list[Any] | None) -> list[Any]:
    if not refs or not isinstance(refs, list):
        return []
    cleaned: list[Any] = []
    for item in refs[:50]:
        if isinstance(item, str):
            val = item.strip()[:500]
            if val:
                cleaned.append(val)
        elif isinstance(item, dict):
            entry = {
                str(k): (v.strip()[:500] if isinstance(v, str) else v)
                for k, v in item.items()
                if isinstance(v, (str, int, float, bool)) or v is None
            }
            if entry:
                cleaned.append(entry)
    return cleaned


def _serialize_author(author: Profile | None, *, include_profession: bool = False) -> dict[str, Any] | None:
    if author is None:
        return None
    data: dict[str, Any] = {
        "id": str(author.id),
        "handle": author.handle,
        "displayName": author.display_name,
        "display_name": author.display_name,
        "avatarUrl": author.avatar_url,
        "avatarColor": author.avatar_color,
        "isVerifiedResearcher": bool(author.is_verified_researcher),
    }
    if include_profession:
        prof_kind = _enum_val(author.profession_kind) if author.profession_kind else None
        data["professionKind"] = prof_kind
        data["profession_kind"] = prof_kind
        data["professionTitle"] = author.profession_title
        data["profession_title"] = author.profession_title
        data["institution"] = author.institution
        data["field"] = author.field
    return data


def _hydrate_blogs(
    session: Session,
    posts: list[BlogPost],
    viewer: PgUser | None,
    *,
    include_body: bool = True,
    include_profession: bool = False,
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

    reaction_counts: dict[int, dict[str, int]] = defaultdict(
        lambda: {"like": 0, "star": 0, "brain": 0}
    )
    for bid, kind, cnt in session.execute(
        select(BlogReaction.blog_post_id, BlogReaction.kind, func.count())
        .where(BlogReaction.blog_post_id.in_(post_ids))
        .group_by(BlogReaction.blog_post_id, BlogReaction.kind)
    ).all():
        reaction_counts[bid][_enum_val(kind)] = int(cnt)

    comment_counts: dict[int, int] = defaultdict(int)
    for bid, cnt in session.execute(
        select(Comment.blog_post_id, func.count(Comment.id))
        .where(Comment.blog_post_id.in_(post_ids), Comment.deleted_at.is_(None))
        .group_by(Comment.blog_post_id)
    ).all():
        if bid is not None:
            comment_counts[bid] = int(cnt)

    viewer_reactions: dict[int, list[str]] = defaultdict(list)
    if viewer is not None:
        v_uuid = UUID(viewer.id)
        for bid, kind in session.execute(
            select(BlogReaction.blog_post_id, BlogReaction.kind).where(
                BlogReaction.user_id == v_uuid,
                BlogReaction.blog_post_id.in_(post_ids),
            )
        ).all():
            viewer_reactions[bid].append(_enum_val(kind))

    items: list[dict[str, Any]] = []
    for p in posts:
        author = authors.get(p.author_id)
        data: dict[str, Any] = {
            "id": p.id,
            "slug": p.slug,
            "authorId": str(p.author_id),
            "author": _serialize_author(author, include_profession=include_profession),
            "category": p.category,
            "series": p.series,
            "status": _enum_val(p.status),
            "reviewNote": p.review_note,
            "review_note": p.review_note,
            "reviewedBy": str(p.reviewed_by) if p.reviewed_by else None,
            "reviewedAt": _iso(p.reviewed_at),
            "readMinutes": int(p.read_minutes),
            "titleEn": p.title_en,
            "title_en": p.title_en,
            "titleBn": p.title_bn,
            "title_bn": p.title_bn,
            "excerptEn": p.excerpt_en,
            "excerpt_en": p.excerpt_en,
            "excerptBn": p.excerpt_bn,
            "excerpt_bn": p.excerpt_bn,
            "coverUrl": p.cover_url,
            "relatedChapterId": p.related_chapter_id,
            "tagsEn": list(p.tags_en or []),
            "tagsBn": list(p.tags_bn or []),
            "wordCount": int(p.word_count or 0),
            "word_count": int(p.word_count or 0),
            "hasReferences": bool(p.has_references),
            "has_references": bool(p.has_references),
            "isBilingual": bool(p.is_bilingual),
            "is_bilingual": bool(p.is_bilingual),
            "flaggedKeywords": list(p.flagged_keywords or []),
            "flagged_keywords": list(p.flagged_keywords or []),
            "submittedAt": _iso(p.submitted_at),
            "publishedAt": _iso(p.published_at),
            "createdAt": _iso(p.created_at),
            "updatedAt": _iso(p.updated_at),
            "reactions": dict(reaction_counts[p.id]),
            "viewerReactions": list(viewer_reactions[p.id]),
            "commentCount": int(comment_counts[p.id]),
        }
        if include_body:
            data["htmlEn"] = p.html_en
            data["html_en"] = p.html_en
            data["htmlBn"] = p.html_bn
            data["html_bn"] = p.html_bn
            data["blocks"] = list(p.blocks or [])
            data["references"] = list(p.references_list or [])
            data["referencesList"] = list(p.references_list or [])
        items.append(data)
    return items


@router.post("/api/blogs", status_code=status.HTTP_201_CREATED)
def create_blog_draft(
    body: BlogCreateBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    if body.status is not None and body.status.strip().lower() not in ("draft",):
        raise ApiError(403, "New blog posts must start as drafts.")

    category = (body.category or "evolution").strip().lower()
    if category not in _ALLOWED_CATEGORIES:
        raise ApiError(400, f"category must be one of {', '.join(_ALLOWED_CATEGORIES)}.")

    series = body.series.strip().lower() if body.series else None
    if series == "":
        series = None
    if series is not None and series not in _ALLOWED_SERIES:
        raise ApiError(400, f"series must be one of {', '.join(_ALLOWED_SERIES)}.")

    title_en = str(_pick_first(body.title_en, body.titleEn, "")).strip()
    title_bn = str(_pick_first(body.title_bn, body.titleBn, "")).strip()
    excerpt_en = str(_pick_first(body.excerpt_en, body.excerptEn, "")).strip()
    excerpt_bn = str(_pick_first(body.excerpt_bn, body.excerptBn, "")).strip()
    raw_html_en = _pick_first(body.html_en, body.htmlEn, "")
    raw_html_bn = _pick_first(body.html_bn, body.htmlBn, "")

    html_en = sanitize_blog_html(str(raw_html_en) if raw_html_en is not None else "")
    html_bn = sanitize_blog_html(str(raw_html_bn) if raw_html_bn is not None else "")
    blocks = sanitize_blog_blocks(body.blocks)

    if not title_en and not title_bn:
        raise ApiError(400, "Provide a title in English or Bangla.")
    if not (html_en or html_bn or blocks):
        raise ApiError(400, "Provide blog content in English or Bangla.")

    refs = _safe_references(
        _pick_first(body.references_list, body.referencesList, body.references, [])
    )
    meta = analyze_blog_metadata(
        title_en=title_en,
        title_bn=title_bn,
        html_en=html_en,
        html_bn=html_bn,
        blocks=blocks,
        references_list=refs,
    )
    read_min_raw = _pick_first(body.read_minutes, body.readMinutes)
    read_minutes = (
        max(1, int(read_min_raw))
        if read_min_raw is not None
        else max(1, round(meta["word_count"] / 200))
    )

    cover_url = _pick_first(body.cover_url, body.coverUrl)
    cover_clean = str(cover_url).strip() if cover_url else None
    if cover_clean and not (
        cover_clean.startswith("https://")
        or cover_clean.startswith("http://")
        or cover_clean.startswith("/uploads/")
    ):
        raise ApiError(400, "coverUrl must be an http(s) URL or /uploads/ path.")

    now = datetime.now(timezone.utc)
    slug = _ensure_unique_slug(session, _slugify(title_en, title_bn))

    post = BlogPost(
        slug=slug,
        author_id=UUID(me.id),
        category=category,
        series=series,
        status=BlogStatus.draft,
        read_minutes=read_minutes,
        title_en=title_en or title_bn,
        title_bn=title_bn,
        excerpt_en=excerpt_en,
        excerpt_bn=excerpt_bn,
        html_en=html_en or None,
        html_bn=html_bn or None,
        cover_url=cover_clean,
        blocks=blocks,
        references_list=refs,
        related_chapter_id=_pick_first(body.related_chapter_id, body.relatedChapterId),
        tags_en=_clean_tags(_pick_first(body.tags_en, body.tagsEn, [])),
        tags_bn=_clean_tags(_pick_first(body.tags_bn, body.tagsBn, [])),
        word_count=meta["word_count"],
        has_references=meta["has_references"],
        is_bilingual=meta["is_bilingual"],
        flagged_keywords=meta["flagged_keywords"],
        created_at=now,
        updated_at=now,
    )
    session.add(post)
    session.commit()
    session.refresh(post)

    hydrated = _hydrate_blogs(session, [post], me, include_body=True)[0]
    return {"ok": True, "blog": hydrated}


@router.get("/api/blogs/mine")
def list_my_blogs(
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    rows = (
        session.execute(
            select(BlogPost)
            .where(BlogPost.author_id == UUID(me.id))
            .order_by(BlogPost.updated_at.desc(), BlogPost.created_at.desc())
        )
        .scalars()
        .all()
    )
    items = _hydrate_blogs(session, list(rows), me, include_body=True)
    return {"ok": True, "items": items, "blogs": items, "total": len(items)}


@router.get("/api/blogs")
def list_public_blogs(
    category: str | None = Query(None),
    series: str | None = Query(None),
    tag: str | None = Query(None),
    q: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    filters: list[Any] = [BlogPost.status == BlogStatus.approved]
    if category and category.strip().lower() in _ALLOWED_CATEGORIES:
        filters.append(BlogPost.category == category.strip().lower())
    if series and series.strip().lower() in _ALLOWED_SERIES:
        filters.append(BlogPost.series == series.strip().lower())
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        filters.append(
            or_(
                BlogPost.title_en.ilike(pattern),
                BlogPost.title_bn.ilike(pattern),
                BlogPost.excerpt_en.ilike(pattern),
                BlogPost.excerpt_bn.ilike(pattern),
            )
        )

    clean_tag = (tag or "").strip().lstrip("#").lower()
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    if clean_tag and dialect == "postgresql":
        filters.append(cast(BlogPost.tags_en, PG_ARRAY(Text)).contains([clean_tag]))

    rows = (
        session.execute(
            select(BlogPost)
            .where(*filters)
            .order_by(BlogPost.published_at.desc(), BlogPost.created_at.desc())
        )
        .scalars()
        .all()
    )
    if clean_tag and dialect != "postgresql":
        rows = [
            p
            for p in rows
            if clean_tag in [t.lower() for t in (p.tags_en or [])]
            or clean_tag in [t.lower() for t in (p.tags_bn or [])]
        ]

    total = len(rows)
    offset = (page - 1) * page_size
    page_rows = list(rows[offset : offset + page_size])
    items = _hydrate_blogs(session, page_rows, viewer, include_body=True)
    return {
        "ok": True,
        "items": items,
        "blogs": items,
        "total": total,
        "page": page,
        "pageSize": page_size,
        "hasMore": offset + len(items) < total,
    }


@router.get("/api/admin/blogs")
def list_admin_blogs_queue(
    blog_status: str = Query("pending", alias="status"),
    limit: int = Query(50, ge=1, le=200),
    _me: PgUser = Depends(require_reviewer_or_admin),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    st = blog_status.strip().lower()
    stmt = select(BlogPost).order_by(BlogPost.created_at.asc(), BlogPost.id.asc()).limit(limit)
    if st != "all":
        try:
            stmt = stmt.where(BlogPost.status == BlogStatus(st))
        except ValueError as exc:
            raise ApiError(400, "Invalid blog status filter.") from exc

    rows = session.execute(stmt).scalars().all()
    items = _hydrate_blogs(
        session,
        list(rows),
        _me,
        include_body=True,
        include_profession=True,
    )
    return {"ok": True, "items": items, "blogs": items, "total": len(items)}


@router.post("/api/admin/blogs/{blog_id}/decision")
def decide_admin_blog(
    blog_id: str,
    body: BlogDecisionBody,
    me: PgUser = Depends(require_reviewer_or_admin),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post = _find_blog(session, blog_id)
    if post.status != BlogStatus.pending:
        raise ApiError(409, f"Only pending blog posts can be decided (current status: {_enum_val(post.status)}).")

    action = body.action.strip().lower()
    action_map = {
        "approve": BlogStatus.approved,
        "request_revision": BlogStatus.revision_requested,
        "reject": BlogStatus.rejected,
    }
    if action not in action_map:
        raise ApiError(400, "action must be approve, request_revision, or reject.")

    next_status = action_map[action]
    note = (body.note or "").strip()[:1000] or None
    now = datetime.now(timezone.utc)

    post.status = next_status
    post.review_note = note
    post.reviewed_by = UUID(me.id)
    post.reviewed_at = now
    post.updated_at = now
    if next_status == BlogStatus.approved:
        post.published_at = now

    session.add(
        ModerationLog(
            actor_id=UUID(me.id),
            target_type="blog",
            target_id=str(post.id),
            action=f"decision:{action}",
            note=note or f"Blog {post.slug} -> {_enum_val(next_status)}",
            metadata_json={"slug": post.slug, "status": _enum_val(next_status)},
            created_at=now,
        )
    )
    session.add(
        Notification(
            user_id=post.author_id,
            type="blog_status",
            payload={
                "blogId": post.id,
                "slug": post.slug,
                "titleEn": post.title_en,
                "titleBn": post.title_bn,
                "status": _enum_val(next_status),
                "action": action,
                "reviewNote": note,
                "actorHandle": me.handle,
                "actorName": me.display_name,
            },
            created_at=now,
        )
    )

    session.commit()
    session.refresh(post)

    hydrated = _hydrate_blogs(session, [post], me, include_body=True, include_profession=True)[0]
    return {"ok": True, "blog": hydrated}


@router.get("/api/blogs/{slug_or_id}")
def get_blog_detail(
    slug_or_id: str,
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post = _find_blog(session, slug_or_id)
    if post.status != BlogStatus.approved:
        can_view = viewer is not None and (
            viewer.id == str(post.author_id) or viewer.role in ("reviewer", "admin")
        )
        if not can_view:
            raise ApiError(404, "Blog post not found.")
    hydrated = _hydrate_blogs(session, [post], viewer, include_body=True, include_profession=True)[0]
    return {"ok": True, "blog": hydrated}


@router.patch("/api/blogs/{blog_id}")
def update_blog_draft(
    blog_id: str,
    body: BlogPatchBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post = _find_blog(session, blog_id)
    if str(post.author_id) != me.id:
        raise ApiError(403, "Only the author can edit this blog post.")

    if body.status is not None and body.status.strip().lower() in (
        "approved",
        "rejected",
        "revision_requested",
    ):
        raise ApiError(403, "Authors cannot set editorial review statuses.")

    if post.status in (BlogStatus.pending, BlogStatus.rejected):
        raise ApiError(
            403,
            f"Cannot edit a blog post while status is '{_enum_val(post.status)}'.",
        )

    if body.category is not None:
        cat = body.category.strip().lower()
        if cat not in _ALLOWED_CATEGORIES:
            raise ApiError(400, f"category must be one of {', '.join(_ALLOWED_CATEGORIES)}.")
        post.category = cat

    if body.series is not None:
        ser = body.series.strip().lower() or None
        if ser is not None and ser not in _ALLOWED_SERIES:
            raise ApiError(400, f"series must be one of {', '.join(_ALLOWED_SERIES)}.")
        post.series = ser

    val = _pick_first(body.title_en, body.titleEn)
    if val is not None:
        post.title_en = str(val).strip()
    val = _pick_first(body.title_bn, body.titleBn)
    if val is not None:
        post.title_bn = str(val).strip()
    val = _pick_first(body.excerpt_en, body.excerptEn)
    if val is not None:
        post.excerpt_en = str(val).strip()
    val = _pick_first(body.excerpt_bn, body.excerptBn)
    if val is not None:
        post.excerpt_bn = str(val).strip()

    val = _pick_first(body.html_en, body.htmlEn)
    if val is not None:
        post.html_en = sanitize_blog_html(str(val)) or None
    val = _pick_first(body.html_bn, body.htmlBn)
    if val is not None:
        post.html_bn = sanitize_blog_html(str(val)) or None

    val = _pick_first(body.cover_url, body.coverUrl)
    if val is not None:
        c = str(val).strip()
        if c and not (c.startswith("https://") or c.startswith("http://") or c.startswith("/uploads/")):
            raise ApiError(400, "coverUrl must be an http(s) URL or /uploads/ path.")
        post.cover_url = c or None

    if body.blocks is not None:
        post.blocks = sanitize_blog_blocks(body.blocks)

    val = _pick_first(body.references_list, body.referencesList, body.references)
    if val is not None:
        post.references_list = _safe_references(val)

    val = _pick_first(body.related_chapter_id, body.relatedChapterId)
    if val is not None:
        post.related_chapter_id = str(val).strip() or None

    val = _pick_first(body.tags_en, body.tagsEn)
    if val is not None:
        post.tags_en = _clean_tags(val)
    val = _pick_first(body.tags_bn, body.tagsBn)
    if val is not None:
        post.tags_bn = _clean_tags(val)

    meta = analyze_blog_metadata(
        title_en=post.title_en,
        title_bn=post.title_bn,
        html_en=post.html_en,
        html_bn=post.html_bn,
        blocks=post.blocks,
        references_list=post.references_list,
    )
    post.word_count = meta["word_count"]
    post.has_references = meta["has_references"]
    post.is_bilingual = meta["is_bilingual"]
    post.flagged_keywords = meta["flagged_keywords"]

    read_min_raw = _pick_first(body.read_minutes, body.readMinutes)
    post.read_minutes = (
        max(1, int(read_min_raw))
        if read_min_raw is not None
        else max(1, round(meta["word_count"] / 200))
    )

    now = datetime.now(timezone.utc)
    reverted = False
    if post.status == BlogStatus.approved:
        post.status = BlogStatus.pending
        post.submitted_at = now
        reverted = True
        session.add(
            ModerationLog(
                actor_id=UUID(me.id),
                target_type="blog",
                target_id=str(post.id),
                action="edit_revert:pending",
                note=f"Approved blog {post.slug} edited by author; reset to pending review.",
                metadata_json={"slug": post.slug},
                created_at=now,
            )
        )

    post.updated_at = now
    session.commit()
    session.refresh(post)

    hydrated = _hydrate_blogs(session, [post], me, include_body=True)[0]
    return {"ok": True, "blog": hydrated, "revertedToPending": reverted}


@router.post("/api/blogs/{blog_id}/submit")
def submit_blog_for_review(
    blog_id: str,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post = _find_blog(session, blog_id)
    if str(post.author_id) != me.id:
        raise ApiError(403, "Only the author can submit this blog post.")
    if post.status not in (BlogStatus.draft, BlogStatus.revision_requested):
        raise ApiError(
            409,
            f"Only draft or revision_requested blogs can be submitted (current status: {_enum_val(post.status)}).",
        )

    now = datetime.now(timezone.utc)
    post.status = BlogStatus.pending
    post.submitted_at = now
    post.updated_at = now
    session.add(
        ModerationLog(
            actor_id=UUID(me.id),
            target_type="blog",
            target_id=str(post.id),
            action="submit:pending",
            note=f"Submitted blog {post.slug} for review.",
            metadata_json={"slug": post.slug},
            created_at=now,
        )
    )
    session.commit()
    session.refresh(post)

    hydrated = _hydrate_blogs(session, [post], me, include_body=True)[0]
    return {"ok": True, "blog": hydrated}


@router.delete("/api/blogs/{blog_id}")
def delete_blog_post(
    blog_id: str,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post = _find_blog(session, blog_id)
    is_owner = str(post.author_id) == me.id
    if me.role == "admin":
        pass
    elif is_owner and post.status != BlogStatus.approved:
        pass
    else:
        raise ApiError(403, "Not allowed to delete this blog post.")

    session.delete(post)
    session.commit()
    return {"ok": True, "id": post.id, "deleted": True}


@router.post("/api/blogs/{blog_id}/reactions")
def toggle_blog_reaction(
    blog_id: str,
    body: BlogReactionBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post = _find_blog(session, blog_id)
    if post.status != BlogStatus.approved:
        raise ApiError(404, "Blog post not found.")

    raw_kind = body.kind.strip().lower()
    try:
        kind = ReactionKind(raw_kind)
    except ValueError as exc:
        raise ApiError(400, "Reaction kind must be like, star, or brain.") from exc

    user_uuid = UUID(me.id)
    now = datetime.now(timezone.utc)
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    if dialect == "postgresql":
        ins = (
            pg_insert(BlogReaction)
            .values(user_id=user_uuid, blog_post_id=post.id, kind=kind, created_at=now)
            .on_conflict_do_nothing(
                index_elements=["user_id", "blog_post_id", "kind"]
            )
            .returning(BlogReaction.blog_post_id)
        )
    elif dialect == "sqlite":
        ins = (
            sqlite_insert(BlogReaction)
            .values(user_id=user_uuid, blog_post_id=post.id, kind=kind, created_at=now)
            .on_conflict_do_nothing(
                index_elements=["user_id", "blog_post_id", "kind"]
            )
            .returning(BlogReaction.blog_post_id)
        )
    else:
        raise ApiError(500, "Unsupported database dialect.")

    inserted = session.execute(ins).scalar_one_or_none()
    if inserted is not None:
        active = True
    else:
        session.execute(
            delete(BlogReaction).where(
                BlogReaction.user_id == user_uuid,
                BlogReaction.blog_post_id == post.id,
                BlogReaction.kind == kind,
            )
        )
        active = False

    session.commit()
    counts = {"like": 0, "star": 0, "brain": 0}
    for k, cnt in session.execute(
        select(BlogReaction.kind, func.count())
        .where(BlogReaction.blog_post_id == post.id)
        .group_by(BlogReaction.kind)
    ).all():
        counts[_enum_val(k)] = int(cnt)
    mine = [
        _enum_val(k)
        for k in session.execute(
            select(BlogReaction.kind).where(
                BlogReaction.blog_post_id == post.id,
                BlogReaction.user_id == user_uuid,
            )
        ).scalars()
    ]
    return {
        "ok": True,
        "blogId": post.id,
        "kind": raw_kind,
        "active": active,
        "reactions": counts,
        "viewerReactions": mine,
    }


def _compute_blog_comment_depths(comments: list[Comment]) -> dict[UUID, int]:
    parent_by_id = {c.id: c.parent_id for c in comments}
    cache: dict[UUID, int] = {}

    def depth_of(cid: UUID) -> int:
        if cid in cache:
            return cache[cid]
        pid = parent_by_id.get(cid)
        if pid is None or pid not in parent_by_id:
            cache[cid] = 1
        else:
            cache[cid] = min(MAX_COMMENT_DEPTH + 1, depth_of(pid) + 1)
        return cache[cid]

    for c in comments:
        depth_of(c.id)
    return cache


@router.get("/api/blogs/{blog_id}/comments")
def list_blog_comments(
    blog_id: str,
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post = _find_blog(session, blog_id)
    rows = (
        session.execute(
            select(Comment)
            .where(Comment.blog_post_id == post.id, Comment.deleted_at.is_(None))
            .order_by(Comment.created_at.asc())
        )
        .scalars()
        .all()
    )
    author_ids = list({c.author_id for c in rows})
    authors = (
        {
            p.id: p
            for p in session.execute(select(Profile).where(Profile.id.in_(author_ids)))
            .scalars()
            .all()
        }
        if author_ids
        else {}
    )
    depths = _compute_blog_comment_depths(list(rows))
    items = [
        {
            "id": str(c.id),
            "blogPostId": c.blog_post_id,
            "parentId": str(c.parent_id) if c.parent_id else None,
            "depth": depths.get(c.id, 1),
            "body": c.body,
            "isAuthorResponse": bool(c.is_author_response),
            "createdAt": _iso(c.created_at),
            "author": _serialize_author(authors.get(c.author_id)),
        }
        for c in rows
    ]
    return {"ok": True, "items": items, "total": len(items)}


@router.post("/api/blogs/{blog_id}/comments", status_code=status.HTTP_201_CREATED)
def add_blog_comment(
    blog_id: str,
    body: BlogCommentBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    enforce_comment_limit(me.id)

    post = _find_blog(session, blog_id)
    if post.status != BlogStatus.approved:
        raise ApiError(404, "Blog post not found.")

    text_body = (body.body or "").strip()
    if not text_body:
        raise ApiError(400, "Comment body cannot be empty.")
    if len(text_body) > 2000:
        raise ApiError(400, "Comment must be 2000 characters or fewer.")

    raw_parent = (body.parentId or body.parent_id or "").strip()
    parent_comment: Comment | None = None
    depth = 1
    if raw_parent:
        try:
            parent_uuid = UUID(raw_parent)
        except (ValueError, TypeError) as exc:
            raise ApiError(404, "Parent comment not found.") from exc
        parent_comment = session.get(Comment, parent_uuid)
        if (
            parent_comment is None
            or parent_comment.deleted_at is not None
            or parent_comment.blog_post_id != post.id
        ):
            raise ApiError(404, "Parent comment not found.")
        depth = 2
        cursor = parent_comment.parent_id
        seen: set[UUID] = {parent_comment.id}
        while cursor is not None and cursor not in seen:
            seen.add(cursor)
            depth += 1
            if depth > MAX_COMMENT_DEPTH:
                raise ApiError(400, f"Maximum reply nesting depth ({MAX_COMMENT_DEPTH}) reached.")
            anc = session.get(Comment, cursor)
            cursor = anc.parent_id if anc is not None else None

    user_uuid = UUID(me.id)
    now = datetime.now(timezone.utc)
    comment = Comment(
        id=uuid4(),
        author_id=user_uuid,
        blog_post_id=post.id,
        parent_id=parent_comment.id if parent_comment is not None else None,
        body=text_body,
        is_author_response=(user_uuid == post.author_id),
        created_at=now,
    )
    session.add(comment)

    notified: set[UUID] = set()
    if parent_comment is not None and parent_comment.author_id != user_uuid:
        session.add(
            Notification(
                user_id=parent_comment.author_id,
                type="comment_reply",
                payload={
                    "blogId": post.id,
                    "slug": post.slug,
                    "commentId": str(comment.id),
                    "actorHandle": me.handle,
                    "actorName": me.display_name,
                    "excerpt": text_body[:120],
                },
                created_at=now,
            )
        )
        notified.add(parent_comment.author_id)

    if post.author_id != user_uuid and post.author_id not in notified:
        session.add(
            Notification(
                user_id=post.author_id,
                type="blog_comment",
                payload={
                    "blogId": post.id,
                    "slug": post.slug,
                    "commentId": str(comment.id),
                    "actorHandle": me.handle,
                    "actorName": me.display_name,
                    "excerpt": text_body[:120],
                },
                created_at=now,
            )
        )

    session.commit()
    session.refresh(comment)
    author = session.get(Profile, user_uuid)

    return {
        "ok": True,
        "comment": {
            "id": str(comment.id),
            "blogPostId": comment.blog_post_id,
            "parentId": str(comment.parent_id) if comment.parent_id else None,
            "depth": depth,
            "body": comment.body,
            "isAuthorResponse": bool(comment.is_author_response),
            "createdAt": _iso(comment.created_at),
            "author": _serialize_author(author),
        },
    }
