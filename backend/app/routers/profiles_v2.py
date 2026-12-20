from __future__ import annotations

import base64
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.core.security import ApiError
from app.core.supabase_auth import PgUser, get_current_pg_user_optional, require_pg_user
from app.db.postgres import get_pg_session
from app.models.pg_models import (
    BlogPost,
    BlogStatus,
    Follow,
    LearnerLevel,
    Post,
    ProfessionKind,
    Profile,
    UserProgress,
)

router = APIRouter(tags=["profiles-v2"])

_HANDLE_RE = re.compile(r"^[a-zA-Z0-9_.-]{3,40}$")
_ORCID_RE = re.compile(r"^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$")
_DATA_URL_RE = re.compile(r"^data:([^;]+);base64,([A-Za-z0-9+/=\s]+)$")

_ALLOWED_IMAGE_MIMES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
}
_MAX_AVATAR_BYTES = 5 * 1024 * 1024
_MAX_COVER_BYTES = 10 * 1024 * 1024
_FORBIDDEN_PROFILE_KEYS = frozenset(
    {"role", "is_verified_researcher", "isVerifiedResearcher", "id"}
)


def _normalize_handle(raw: str) -> str:
    return raw.strip().lstrip("@")


def _validate_http_url(raw: str | None, field_name: str) -> str | None:
    if raw is None:
        return None
    val = raw.strip()
    if not val:
        return None
    parsed = urlparse(val)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ApiError(400, f"{field_name} must be a valid http(s) URL.")
    return val


def _validate_orcid(raw: str | None) -> str | None:
    if raw is None:
        return None
    val = raw.strip()
    if not val:
        return None
    for prefix in ("https://orcid.org/", "http://orcid.org/"):
        if val.lower().startswith(prefix):
            val = val[len(prefix) :].strip()
    if not _ORCID_RE.match(val):
        raise ApiError(400, "Invalid ORCID format (expected 0000-0000-0000-0000).")
    return val


def _enum_val(val: Any) -> str | None:
    if val is None:
        return None
    return str(getattr(val, "value", val))


def _iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    return dt.isoformat()


def _serialize_profile(
    profile: Profile,
    *,
    include_preferences: bool = False,
    stats: dict[str, int] | None = None,
) -> dict[str, Any]:
    data: dict[str, Any] = {
        "id": str(profile.id),
        "handle": profile.handle,
        "display_name": profile.display_name,
        "displayName": profile.display_name,
        "bio": profile.bio or "",
        "avatar_url": profile.avatar_url,
        "avatarUrl": profile.avatar_url,
        "cover_url": profile.cover_url,
        "coverUrl": profile.cover_url,
        "avatar_color": profile.avatar_color,
        "avatarColor": profile.avatar_color,
        "role": _enum_val(profile.role) or "member",
        "is_verified_researcher": bool(profile.is_verified_researcher),
        "isVerifiedResearcher": bool(profile.is_verified_researcher),
        "profession_kind": _enum_val(profile.profession_kind),
        "professionKind": _enum_val(profile.profession_kind),
        "profession_title": profile.profession_title,
        "professionTitle": profile.profession_title,
        "institution": profile.institution,
        "field": profile.field,
        "orcid": profile.orcid,
        "scholar_url": profile.scholar_url,
        "scholarUrl": profile.scholar_url,
        "website": profile.website,
        "learner_level": _enum_val(profile.learner_level),
        "learnerLevel": _enum_val(profile.learner_level),
        "interests": list(profile.interests or []),
        "preferred_lang": profile.preferred_lang or "en",
        "preferredLang": profile.preferred_lang or "en",
        "onboarding_completed_at": _iso(profile.onboarding_completed_at),
        "onboardingCompletedAt": _iso(profile.onboarding_completed_at),
        "created_at": _iso(profile.created_at),
        "createdAt": _iso(profile.created_at),
        "updated_at": _iso(profile.updated_at),
        "updatedAt": _iso(profile.updated_at),
    }
    if include_preferences:
        data["preferences"] = dict(profile.preferences or {})
        data["needsOnboarding"] = not bool(profile.handle)
    if stats is not None:
        data["stats"] = stats
    return data


def _serialize_blog_summary(post: BlogPost, author: Profile) -> dict[str, Any]:
    return {
        "id": post.id,
        "slug": post.slug,
        "category": post.category,
        "series": post.series,
        "status": _enum_val(post.status) or "draft",
        "readMinutes": post.read_minutes,
        "titleEn": post.title_en,
        "titleBn": post.title_bn,
        "excerptEn": post.excerpt_en,
        "excerptBn": post.excerpt_bn,
        "coverUrl": post.cover_url,
        "tagsEn": list(post.tags_en or []),
        "tagsBn": list(post.tags_bn or []),
        "relatedChapterId": post.related_chapter_id,
        "publishedAt": _iso(post.published_at),
        "createdAt": _iso(post.created_at),
        "author": {
            "id": str(author.id),
            "handle": author.handle,
            "displayName": author.display_name,
            "avatarUrl": author.avatar_url,
            "avatarColor": author.avatar_color,
            "isVerifiedResearcher": bool(author.is_verified_researcher),
        },
    }


def _find_profile_by_handle(session: Session, raw_handle: str) -> Profile:
    clean = _normalize_handle(raw_handle)
    if not clean:
        raise ApiError(404, "Profile not found.")
    profile = session.execute(
        select(Profile).where(func.lower(Profile.handle) == clean.lower())
    ).scalar_one_or_none()
    if profile is None:
        raise ApiError(404, "Profile not found.")
    return profile


def _get_uploads_dir(request: Request) -> Path:
    configured = getattr(request.app.state, "uploads_dir", settings.uploads_dir)
    path = Path(configured)
    path.mkdir(parents=True, exist_ok=True)
    return path


def _public_media_url(relative_path: str) -> str:
    base = (settings.media_base_url or "").strip().rstrip("/")
    if base:
        return f"{base}/{relative_path.lstrip('/')}"
    return relative_path


def _follow_counts(session: Session, profile_id: UUID) -> tuple[int, int]:
    followers_count = int(
        session.execute(
            select(func.count()).select_from(Follow).where(Follow.following_id == profile_id)
        ).scalar()
        or 0
    )
    following_count = int(
        session.execute(
            select(func.count()).select_from(Follow).where(Follow.follower_id == profile_id)
        ).scalar()
        or 0
    )
    return followers_count, following_count


def _pick(body: dict[str, Any], *keys: str) -> tuple[bool, Any]:
    for k in keys:
        if k in body:
            return True, body[k]
    return False, None


@router.get("/api/profiles/me")
def get_my_profile(
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    profile = session.get(Profile, UUID(me.id))
    if profile is None:
        raise ApiError(404, "Profile not found.")
    completed_count = int(
        session.execute(
            select(func.count(UserProgress.id)).where(
                UserProgress.user_id == profile.id,
                UserProgress.is_completed.is_(True),
            )
        ).scalar()
        or 0
    )
    published_blogs = int(
        session.execute(
            select(func.count(BlogPost.id)).where(
                BlogPost.author_id == profile.id,
                BlogPost.status == BlogStatus.approved,
            )
        ).scalar()
        or 0
    )
    followers_count, following_count = _follow_counts(session, profile.id)
    stats = {
        "completedChapters": completed_count,
        "publishedBlogs": published_blogs,
        "followersCount": followers_count,
        "followingCount": following_count,
    }
    return {
        "ok": True,
        "profile": _serialize_profile(profile, include_preferences=True, stats=stats),
    }


@router.patch("/api/profiles/me")
async def update_my_profile(
    request: Request,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    try:
        body = await request.json()
    except Exception as exc:
        raise ApiError(400, "Invalid JSON payload.") from exc

    if not isinstance(body, dict):
        raise ApiError(400, "Request body must be a JSON object.")

    forbidden_attempted = [k for k in body.keys() if k in _FORBIDDEN_PROFILE_KEYS]
    if forbidden_attempted:
        raise ApiError(
            403,
            f"Cannot modify restricted fields: {', '.join(sorted(forbidden_attempted))}.",
        )

    profile = session.get(Profile, UUID(me.id))
    if profile is None:
        raise ApiError(404, "Profile not found.")

    present, val = _pick(body, "display_name", "displayName")
    if present:
        name = str(val or "").strip()
        if not name:
            raise ApiError(400, "display_name cannot be empty.")
        if len(name) > 80:
            raise ApiError(400, "display_name must be 80 characters or fewer.")
        profile.display_name = name

    present, val = _pick(body, "handle")
    if present:
        if val is None or str(val).strip() == "":
            raise ApiError(400, "handle cannot be empty.")
        candidate = _normalize_handle(str(val))
        if not _HANDLE_RE.match(candidate):
            raise ApiError(
                400,
                "Handle must be 3-40 characters using letters, numbers, '_', '.', or '-'.",
            )
        existing = session.execute(
            select(Profile.id).where(
                func.lower(Profile.handle) == candidate.lower(),
                Profile.id != profile.id,
            )
        ).scalar_one_or_none()
        if existing is not None:
            raise ApiError(409, "That handle is already taken.")
        profile.handle = candidate

    present, val = _pick(body, "bio")
    if present:
        bio = str(val or "").strip()
        if len(bio) > 500:
            raise ApiError(400, "bio must be 500 characters or fewer.")
        profile.bio = bio

    present, val = _pick(body, "profession_kind", "professionKind")
    if present:
        if val is None or str(val).strip() == "":
            profile.profession_kind = None
        else:
            try:
                profile.profession_kind = ProfessionKind(str(val).strip().lower())
            except ValueError as exc:
                raise ApiError(400, "Invalid profession_kind value.") from exc

    present, val = _pick(body, "profession_title", "professionTitle")
    if present:
        profile.profession_title = (str(val).strip()[:120] or None) if val is not None else None

    present, val = _pick(body, "institution")
    if present:
        profile.institution = (str(val).strip()[:160] or None) if val is not None else None

    present, val = _pick(body, "field")
    if present:
        profile.field = (str(val).strip()[:120] or None) if val is not None else None

    present, val = _pick(body, "orcid")
    if present:
        profile.orcid = _validate_orcid(None if val is None else str(val))

    present, val = _pick(body, "scholar_url", "scholarUrl")
    if present:
        profile.scholar_url = _validate_http_url(
            None if val is None else str(val), "scholar_url"
        )

    present, val = _pick(body, "website")
    if present:
        profile.website = _validate_http_url(
            None if val is None else str(val), "website"
        )

    present, val = _pick(body, "learner_level", "learnerLevel")
    if present:
        if val is None or str(val).strip() == "":
            profile.learner_level = None
        else:
            try:
                profile.learner_level = LearnerLevel(str(val).strip().lower())
            except ValueError as exc:
                raise ApiError(400, "Invalid learner_level value.") from exc

    present, val = _pick(body, "interests")
    if present:
        if not isinstance(val, list):
            raise ApiError(400, "interests must be a list of strings.")
        cleaned: list[str] = []
        seen: set[str] = set()
        for item in val:
            s = str(item or "").strip()
            if not s or len(s) > 48:
                continue
            key = s.lower()
            if key not in seen:
                seen.add(key)
                cleaned.append(s)
            if len(cleaned) >= 20:
                break
        profile.interests = cleaned

    present, val = _pick(body, "preferred_lang", "preferredLang")
    if present:
        lang = str(val or "").strip().lower()
        if lang not in ("en", "bn"):
            raise ApiError(400, "preferred_lang must be 'en' or 'bn'.")
        profile.preferred_lang = lang

    present, val = _pick(body, "preferences")
    if present:
        if not isinstance(val, dict):
            raise ApiError(400, "preferences must be an object.")
        merged = dict(profile.preferences or {})
        merged.update(val)
        profile.preferences = merged

    if profile.handle and profile.onboarding_completed_at is None:
        profile.onboarding_completed_at = datetime.now(timezone.utc)

    profile.updated_at = datetime.now(timezone.utc)
    session.commit()
    session.refresh(profile)

    return {
        "ok": True,
        "profile": _serialize_profile(profile, include_preferences=True),
    }


async def _handle_profile_media(
    *,
    kind: str,
    max_bytes: int,
    request: Request,
    me: PgUser,
    session: Session,
) -> dict[str, Any]:
    profile = session.get(Profile, UUID(me.id))
    if profile is None:
        raise ApiError(404, "Profile not found.")

    content_type_header = (request.headers.get("content-type") or "").lower()
    raw_bytes: bytes | None = None
    ext: str | None = None
    mime: str | None = None

    if "multipart/form-data" in content_type_header:
        form = await request.form()
        upload = form.get("file")
        if upload is None or not hasattr(upload, "read"):
            raise ApiError(400, "Missing file field.")
        mime = str(getattr(upload, "content_type", "") or "").lower().strip()
        ext = _ALLOWED_IMAGE_MIMES.get(mime)
        if not ext:
            raise ApiError(415, "Unsupported image file type.")
        raw_bytes = await upload.read()
    else:
        try:
            body = await request.json()
        except Exception as exc:
            raise ApiError(400, "Invalid JSON payload.") from exc

        if not isinstance(body, dict):
            raise ApiError(400, "Request body must be a JSON object.")

        data_url = str(body.get("dataUrl") or "").strip()
        if data_url:
            match = _DATA_URL_RE.match(data_url)
            if not match:
                raise ApiError(400, "Invalid base64 data URL.")
            mime = match.group(1).lower().strip()
            ext = _ALLOWED_IMAGE_MIMES.get(mime)
            if not ext:
                raise ApiError(415, "Unsupported image file type.")
            try:
                raw_bytes = base64.b64decode(match.group(2), validate=True)
            except Exception as exc:
                raise ApiError(400, "Invalid base64 payload.") from exc
        else:
            # Signed upload handshake
            req_mime = str(body.get("contentType") or "image/webp").lower().strip()
            ext = _ALLOWED_IMAGE_MIMES.get(req_mime)
            if not ext:
                raise ApiError(415, "Unsupported image file type.")
            object_key = f"profiles/{profile.id}/{kind}-{uuid.uuid4().hex[:12]}.{ext}"

            if settings.supabase_url and settings.supabase_service_role_key:
                bucket = "media"
                base_url = settings.supabase_url.rstrip("/")
                sign_endpoint = f"{base_url}/storage/v1/object/upload/sign/{bucket}/{object_key}"
                try:
                    async with httpx.AsyncClient(timeout=10.0) as client:
                        resp = await client.post(
                            sign_endpoint,
                            headers={
                                "Authorization": f"Bearer {settings.supabase_service_role_key}",
                                "apikey": settings.supabase_service_role_key,
                            },
                        )
                    if resp.status_code < 300:
                        data = resp.json()
                        signed_path = str(data.get("url") or "")
                        upload_url = (
                            signed_path
                            if signed_path.startswith("http")
                            else f"{base_url}/storage/v1{signed_path}"
                        )
                        public_url = f"{base_url}/storage/v1/object/public/{bucket}/{object_key}"
                        return {
                            "ok": True,
                            "mode": "signed",
                            "uploadUrl": upload_url,
                            "publicUrl": public_url,
                            "objectKey": object_key,
                            "contentType": req_mime,
                            "maxBytes": max_bytes,
                        }
                except Exception:
                    pass

            return {
                "ok": True,
                "mode": "local",
                "uploadUrl": f"/api/profiles/me/{kind}",
                "objectKey": object_key,
                "contentType": req_mime,
                "maxBytes": max_bytes,
            }

    if raw_bytes is None or not ext:
        raise ApiError(400, "No image data provided.")
    if len(raw_bytes) > max_bytes:
        limit_mb = max_bytes // (1024 * 1024)
        raise ApiError(413, f"Image exceeds {limit_mb} MB limit.")

    uploads_dir = _get_uploads_dir(request)
    filename = f"{kind}-{str(profile.id)[:8]}-{uuid.uuid4().hex[:10]}.{ext}"
    (uploads_dir / filename).write_bytes(raw_bytes)
    public_url = _public_media_url(f"/uploads/{filename}")

    if kind == "avatar":
        profile.avatar_url = public_url
    else:
        profile.cover_url = public_url
    profile.updated_at = datetime.now(timezone.utc)
    session.commit()
    session.refresh(profile)

    return {
        "ok": True,
        "mode": "local",
        "url": public_url,
        "publicUrl": public_url,
        "profile": _serialize_profile(profile, include_preferences=True),
    }


@router.post("/api/profiles/me/avatar", status_code=status.HTTP_200_OK)
async def upload_my_avatar(
    request: Request,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    return await _handle_profile_media(
        kind="avatar",
        max_bytes=_MAX_AVATAR_BYTES,
        request=request,
        me=me,
        session=session,
    )


@router.post("/api/profiles/me/cover", status_code=status.HTTP_200_OK)
async def upload_my_cover(
    request: Request,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    return await _handle_profile_media(
        kind="cover",
        max_bytes=_MAX_COVER_BYTES,
        request=request,
        me=me,
        session=session,
    )


@router.get("/api/profiles/{handle}")
def get_profile_by_handle(
    handle: str,
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    profile = _find_profile_by_handle(session, handle)
    completed_count = int(
        session.execute(
            select(func.count(UserProgress.id)).where(
                UserProgress.user_id == profile.id,
                UserProgress.is_completed.is_(True),
            )
        ).scalar()
        or 0
    )
    published_blogs = int(
        session.execute(
            select(func.count(BlogPost.id)).where(
                BlogPost.author_id == profile.id,
                BlogPost.status == BlogStatus.approved,
            )
        ).scalar()
        or 0
    )
    followers_count, following_count = _follow_counts(session, profile.id)
    is_following = False
    if viewer is not None and viewer.id != str(profile.id):
        is_following = (
            session.execute(
                select(Follow.follower_id).where(
                    Follow.follower_id == UUID(viewer.id),
                    Follow.following_id == profile.id,
                )
            ).scalar_one_or_none()
            is not None
        )
    stats = {
        "completedChapters": completed_count,
        "publishedBlogs": published_blogs,
        "followersCount": followers_count,
        "followingCount": following_count,
    }
    serialized = _serialize_profile(profile, include_preferences=False, stats=stats)
    serialized["isFollowing"] = is_following
    serialized["is_following"] = is_following
    serialized["followersCount"] = followers_count
    serialized["followingCount"] = following_count
    return {
        "ok": True,
        "profile": serialized,
        "isFollowing": is_following,
    }


@router.get("/api/profiles/{handle}/posts")
def get_profile_posts(
    handle: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    from app.routers.posts_v2 import hydrate_posts

    profile = _find_profile_by_handle(session, handle)
    can_view_all = viewer is not None and (
        viewer.id == str(profile.id) or viewer.role in ("reviewer", "admin")
    )
    filters: list[Any] = [Post.author_id == profile.id, Post.deleted_at.is_(None)]
    if not can_view_all:
        filters.append(Post.status == "visible")

    total = int(
        session.execute(select(func.count(Post.id)).where(*filters)).scalar() or 0
    )
    offset = (page - 1) * page_size
    rows = (
        session.execute(
            select(Post)
            .where(*filters)
            .order_by(Post.created_at.desc(), Post.id.desc())
            .offset(offset)
            .limit(page_size)
        )
        .scalars()
        .all()
    )
    items = hydrate_posts(session, list(rows), viewer)
    return {
        "ok": True,
        "items": items,
        "total": total,
        "page": page,
        "pageSize": page_size,
        "hasMore": offset + len(items) < total,
    }


@router.get("/api/profiles/{handle}/blogs")
def get_profile_blogs(
    handle: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    blog_status: str | None = Query(None, alias="status"),
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    profile = _find_profile_by_handle(session, handle)
    can_view_all = viewer is not None and (
        viewer.id == str(profile.id) or viewer.role in ("reviewer", "admin")
    )

    filters = [BlogPost.author_id == profile.id]
    if not can_view_all:
        filters.append(BlogPost.status == BlogStatus.approved)
    elif blog_status:
        try:
            filters.append(BlogPost.status == BlogStatus(blog_status.strip().lower()))
        except ValueError as exc:
            raise ApiError(400, "Invalid blog status filter.") from exc

    total = int(
        session.execute(select(func.count(BlogPost.id)).where(*filters)).scalar() or 0
    )
    offset = (page - 1) * page_size
    rows = (
        session.execute(
            select(BlogPost)
            .where(*filters)
            .order_by(BlogPost.published_at.desc(), BlogPost.created_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        .scalars()
        .all()
    )
    items = [_serialize_blog_summary(post, profile) for post in rows]
    return {
        "ok": True,
        "items": items,
        "total": total,
        "page": page,
        "pageSize": page_size,
        "hasMore": offset + len(items) < total,
    }


@router.get("/api/profiles/{handle}/papers")
def get_profile_papers(
    handle: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    from app.models.pg_models import Paper, PaperAuthorship
    from app.routers.papers_v2 import hydrate_papers

    profile = _find_profile_by_handle(session, handle)
    authored_ids = set(
        session.execute(
            select(PaperAuthorship.paper_id).where(
                PaperAuthorship.profile_id == profile.id
            )
        ).scalars()
    )
    shared_ids = set(
        session.execute(
            select(Post.paper_id).where(
                Post.author_id == profile.id,
                Post.paper_id.is_not(None),
                Post.deleted_at.is_(None),
            )
        ).scalars()
    )
    combined_ids = list(authored_ids | shared_ids)
    if not combined_ids:
        return {
            "ok": True,
            "items": [],
            "total": 0,
            "page": page,
            "pageSize": page_size,
            "hasMore": False,
        }

    total = len(combined_ids)
    offset = (page - 1) * page_size
    rows = (
        session.execute(
            select(Paper)
            .where(Paper.id.in_(combined_ids))
            .order_by(Paper.published_at.desc(), Paper.id.desc())
            .offset(offset)
            .limit(page_size)
        )
        .scalars()
        .all()
    )
    items = hydrate_papers(session, list(rows), viewer, include_details=False)
    for item in items:
        item["isAuthored"] = UUID(item["id"]) in authored_ids
    return {
        "ok": True,
        "items": items,
        "total": total,
        "page": page,
        "pageSize": page_size,
        "hasMore": offset + len(items) < total,
    }
