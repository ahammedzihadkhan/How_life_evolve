"""Idempotently migrate starter EvoCommons posts from snapshot.json into Postgres ``posts``."""
from __future__ import annotations

import json
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.db.postgres import get_pg_session_factory
from app.models.pg_models import Post, PostKind, Profile, UserRole

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_SNAPSHOT_PATH = BACKEND_DIR / "seed_data" / "snapshot.json"

_SEED_NAMESPACE = uuid.UUID("6f8d2f4e-7b2d-4c87-9d90-2b6e6d1a4c11")
_YT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
_VALID_HANDLE_RE = re.compile(r"^[a-zA-Z0-9_.-]{3,40}$")


def deterministic_user_uuid(legacy_id: str) -> uuid.UUID:
    return uuid.uuid5(_SEED_NAMESPACE, f"user:{legacy_id}")


def deterministic_post_uuid(legacy_id: str) -> uuid.UUID:
    return uuid.uuid5(_SEED_NAMESPACE, f"post:{legacy_id}")


def _extract_yt_id(url: str | None) -> str | None:
    if not url:
        return None
    try:
        parsed = urlparse(url.strip())
    except ValueError:
        return None
    host = (parsed.hostname or "").lower()
    if host not in (
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
        "www.youtube-nocookie.com",
    ):
        return None
    candidate: str | None = None
    if host == "youtu.be":
        candidate = parsed.path.lstrip("/").split("/")[0]
    elif parsed.path.startswith("/embed/") or parsed.path.startswith("/shorts/"):
        parts = [p for p in parsed.path.split("/") if p]
        if len(parts) >= 2:
            candidate = parts[1]
    elif parsed.path == "/watch":
        qs = parse_qs(parsed.query)
        candidate = (qs.get("v") or [None])[0]
    if candidate and _YT_ID_RE.match(candidate):
        return candidate
    return None


def _parse_dt(raw: str | None) -> datetime:
    if not raw:
        return datetime.now(timezone.utc)
    try:
        cleaned = raw.replace("Z", "+00:00")
        dt = datetime.fromisoformat(cleaned)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return datetime.now(timezone.utc)


def _clean_tag(raw: str | None) -> str | None:
    if not raw:
        return None
    t = raw.strip().lstrip("#").lower()
    return t if t else None


def _map_role(raw_role: str | None) -> UserRole:
    val = (raw_role or "member").strip().lower()
    if val == "admin":
        return UserRole.admin
    if val == "reviewer":
        return UserRole.reviewer
    return UserRole.member


def _ensure_seed_auth_user(session: Session, uid: uuid.UUID, email: str, name: str) -> None:
    """Create a local auth.users row if absent (works on both stub and Supabase-shaped auth)."""
    if session.bind and session.bind.dialect.name != "postgresql":
        return
    exists = session.execute(
        text("SELECT 1 FROM auth.users WHERE id = :id"),
        {"id": uid},
    ).scalar_one_or_none()
    if exists is not None:
        return
    existing_email = session.execute(
        text("SELECT id FROM auth.users WHERE email = :email"),
        {"email": email},
    ).scalar_one_or_none()
    if existing_email is not None:
        return
    session.execute(
        text(
            """
            INSERT INTO auth.users (id, email, raw_user_meta_data)
            VALUES (:id, :email, CAST(:meta AS jsonb))
            ON CONFLICT (id) DO NOTHING
            """
        ),
        {
            "id": uid,
            "email": email,
            "meta": json.dumps({"display_name": name}),
        },
    )


def migrate_legacy_commons(
    session: Session,
    *,
    snapshot_path: Path = DEFAULT_SNAPSHOT_PATH,
) -> dict[str, int]:
    """Idempotently migrate seed profiles and EvoCommons posts into PostgreSQL."""
    if not snapshot_path.is_file():
        raise FileNotFoundError(f"Snapshot not found: {snapshot_path}")

    snap = json.loads(snapshot_path.read_text(encoding="utf-8"))
    legacy_profiles = snap.get("profiles", [])
    legacy_commons = snap.get("commons", [])

    user_id_map: dict[str, uuid.UUID] = {}
    profiles_created = 0
    profiles_existing = 0

    for acc in legacy_profiles:
        legacy_id = str(acc.get("id") or "").strip()
        if not legacy_id:
            continue
        email = str(acc.get("email") or f"{legacy_id}@howlifeevolves.local").strip().lower()
        name = str(acc.get("name") or legacy_id).strip()
        raw_handle = str(acc.get("handle") or "").strip().lstrip("@").lower()
        clean_handle = raw_handle if _VALID_HANDLE_RE.match(raw_handle) else None

        # Prefer an already-existing profile matching the same handle if present.
        profile: Profile | None = None
        if clean_handle:
            profile = session.execute(
                select(Profile).where(Profile.handle == clean_handle)
            ).scalar_one_or_none()

        if profile is None:
            uid = deterministic_user_uuid(legacy_id)
            _ensure_seed_auth_user(session, uid, email, name)
            profile = session.execute(
                select(Profile).where(Profile.id == uid)
            ).scalar_one_or_none()

            if profile is None:
                profile = Profile(
                    id=uid,
                    handle=clean_handle,
                    display_name=name,
                    bio=str(acc.get("bio") or "")[:500],
                    avatar_color=str(acc.get("avatarColor") or "#0f766e"),
                    role=_map_role(acc.get("role")),
                )
                session.add(profile)
                session.flush()
                profiles_created += 1
            else:
                if profile.handle is None and clean_handle:
                    profile.handle = clean_handle
                profile.display_name = profile.display_name or name
                if not profile.bio and acc.get("bio"):
                    profile.bio = str(acc["bio"])[:500]
                profiles_existing += 1
        else:
            profiles_existing += 1

        user_id_map[legacy_id] = profile.id

    fallback_author_id = next(iter(user_id_map.values()), None)
    if fallback_author_id is None:
        return {
            "profiles_created": profiles_created,
            "profiles_existing": profiles_existing,
            "posts_created": 0,
            "posts_skipped": 0,
        }

    posts_created = 0
    posts_skipped = 0

    for item in legacy_commons:
        legacy_post_id = str(item.get("_id") or "").strip()
        if not legacy_post_id:
            continue
        post_uuid = deterministic_post_uuid(legacy_post_id)

        existing = session.execute(
            select(Post).where(Post.id == post_uuid)
        ).scalar_one_or_none()
        if existing is not None:
            posts_skipped += 1
            continue

        raw_author = str(item.get("author_id") or "")
        author_id = user_id_map.get(raw_author, fallback_author_id)

        yt_id = _extract_yt_id(item.get("video_embed_url"))
        raw_kind = str(item.get("kind") or "thought").strip().lower()
        if yt_id:
            kind = PostKind.video_link
        elif raw_kind == "meme":
            kind = PostKind.meme
        elif raw_kind == "reel":
            kind = PostKind.reel
        else:
            kind = PostKind.thought

        body = str(item.get("caption_en") or item.get("top_text") or "").strip()[:1000]
        media_key = item.get("media_url")
        if media_key is not None:
            media_key = str(media_key).strip() or None

        tags: list[str] = []
        primary_tag = _clean_tag(item.get("tag"))
        if primary_tag:
            tags.append(primary_tag)

        fact_note = item.get("science_breakdown_en")
        if fact_note is not None:
            fact_note = str(fact_note).strip() or None

        created_at = _parse_dt(item.get("created_at"))
        deleted_at = _parse_dt(item.get("deleted_at")) if item.get("deleted_at") else None

        session.add(
            Post(
                id=post_uuid,
                author_id=author_id,
                kind=kind,
                body=body,
                media_key=media_key,
                youtube_id=yt_id,
                topic_tags=tags,
                fact_check_note=fact_note,
                status="visible",
                created_at=created_at,
                deleted_at=deleted_at,
            )
        )
        posts_created += 1

    session.commit()
    return {
        "profiles_created": profiles_created,
        "profiles_existing": profiles_existing,
        "posts_created": posts_created,
        "posts_skipped": posts_skipped,
    }


def main() -> int:
    factory = get_pg_session_factory()
    with factory() as session:
        summary = migrate_legacy_commons(session)
    print(f"Legacy commons migration complete: {summary}")
    return 0


__all__ = [
    "DEFAULT_SNAPSHOT_PATH",
    "deterministic_post_uuid",
    "deterministic_user_uuid",
    "migrate_legacy_commons",
]


if __name__ == "__main__":
    raise SystemExit(main())
