"""Idempotently migrate starter approved blog posts from snapshot.json into Postgres ``blog_posts``."""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.migrate_legacy_commons import _ensure_seed_auth_user, deterministic_user_uuid
from app.db.postgres import get_pg_session_factory
from app.models.pg_models import BlogPost, BlogStatus, Profile, UserRole

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_SNAPSHOT_PATH = BACKEND_DIR / "seed_data" / "snapshot.json"

_VALID_HANDLE_RE = re.compile(r"^[a-zA-Z0-9_.-]{3,40}$")
_VALID_SERIES = {
    "myth-vs-science",
    "evolution-in-real-life",
    "cs-meets-biology",
    "paper-breakdowns",
}


def _parse_dt(raw: str | None) -> datetime:
    if not raw:
        return datetime.now(timezone.utc)
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return datetime.now(timezone.utc)


def _count_words(item: dict[str, Any]) -> int:
    chunks: list[str] = [
        str(item.get("title_en") or ""),
        str(item.get("excerpt_en") or ""),
        str(item.get("html_en") or ""),
    ]
    for p in item.get("paragraphs_en") or []:
        chunks.append(str(p))
    for blk in item.get("blocks") or []:
        if isinstance(blk, dict):
            for key in ("text", "heading", "caption", "quote", "body"):
                if blk.get(key):
                    chunks.append(str(blk[key]))
    text = re.sub(r"<[^>]+>", " ", " ".join(chunks))
    return len([w for w in text.split() if w.strip()])


def _build_references_list(item: dict[str, Any]) -> list[dict[str, Any]]:
    raw_refs = item.get("references") or []
    raw_urls = item.get("reference_urls") or []
    out: list[dict[str, Any]] = []
    for idx, ref in enumerate(raw_refs):
        if isinstance(ref, dict):
            out.append(ref)
        else:
            url = raw_urls[idx] if idx < len(raw_urls) else None
            out.append({"citation": str(ref), **({"url": str(url)} if url else {})})
    return out


def _resolve_author_map(session: Session, profiles: list[dict[str, Any]]) -> dict[str, Profile]:
    result: dict[str, Profile] = {}
    for acc in profiles:
        legacy_id = str(acc.get("id") or "").strip()
        if not legacy_id:
            continue
        raw_handle = str(acc.get("handle") or "").strip().lstrip("@").lower()
        clean_handle = raw_handle if _VALID_HANDLE_RE.match(raw_handle) else None

        profile: Profile | None = None
        if clean_handle:
            profile = session.execute(
                select(Profile).where(Profile.handle == clean_handle)
            ).scalar_one_or_none()

        if profile is None:
            uid = deterministic_user_uuid(legacy_id)
            email = str(acc.get("email") or f"{legacy_id}@howlifeevolves.local").strip().lower()
            name = str(acc.get("name") or legacy_id).strip()
            _ensure_seed_auth_user(session, uid, email, name)
            profile = session.execute(
                select(Profile).where(Profile.id == uid)
            ).scalar_one_or_none()
            if profile is None:
                raw_role = str(acc.get("role") or "member").strip().lower()
                role = (
                    UserRole.admin
                    if raw_role == "admin"
                    else UserRole.reviewer
                    if raw_role == "reviewer"
                    else UserRole.member
                )
                profile = Profile(
                    id=uid,
                    handle=clean_handle,
                    display_name=name,
                    bio=str(acc.get("bio") or "")[:500],
                    avatar_color=str(acc.get("avatarColor") or "#0f766e"),
                    role=role,
                )
                session.add(profile)
                session.flush()

        result[legacy_id] = profile
    return result


def migrate_legacy_blogs(
    session: Session,
    *,
    snapshot_path: Path = DEFAULT_SNAPSHOT_PATH,
) -> dict[str, int]:
    """Idempotently seed approved starter blogs from snapshot.json into Postgres."""
    if not snapshot_path.is_file():
        raise FileNotFoundError(f"Snapshot not found: {snapshot_path}")

    snap = json.loads(snapshot_path.read_text(encoding="utf-8"))
    author_map = _resolve_author_map(session, snap.get("profiles", []))
    fallback_author = next(iter(author_map.values()), None)
    if fallback_author is None:
        return {"blogs_created": 0, "blogs_skipped": 0}

    created = 0
    skipped = 0

    for item in snap.get("blogs", []):
        slug = str(item.get("_id") or "").strip().lower()
        if not slug:
            continue

        existing = session.execute(
            select(BlogPost).where(BlogPost.slug == slug)
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue

        raw_author = str(item.get("author_id") or "")
        author = author_map.get(raw_author, fallback_author)

        raw_cat = str(item.get("category") or "evolution").strip().lower()
        category = (
            raw_cat
            if raw_cat in ("evolution", "bioinformatics", "bioinformetrics")
            else "evolution"
        )
        raw_series = item.get("series")
        series = str(raw_series).strip().lower() if raw_series in _VALID_SERIES else None

        raw_status = str(item.get("status") or "approved").strip().lower()
        status = BlogStatus(raw_status) if raw_status in {s.value for s in BlogStatus} else BlogStatus.approved

        refs = _build_references_list(item)
        title_en = str(item.get("title_en") or slug).strip()
        title_bn = str(item.get("title_bn") or "").strip()
        excerpt_en = str(item.get("excerpt_en") or "").strip()
        excerpt_bn = str(item.get("excerpt_bn") or "").strip()
        blocks = list(item.get("blocks") or [])
        if not blocks and item.get("paragraphs_en"):
            paragraphs_en = item.get("paragraphs_en") or []
            paragraphs_bn = item.get("paragraphs_bn") or []
            for idx, para in enumerate(paragraphs_en):
                blocks.append(
                    {
                        "type": "paragraph",
                        "text": str(para),
                        "textBn": str(paragraphs_bn[idx]) if idx < len(paragraphs_bn) else "",
                    }
                )

        pub_dt = _parse_dt(item.get("published_at") or item.get("created_at"))
        created_dt = _parse_dt(item.get("created_at") or item.get("published_at"))

        session.add(
            BlogPost(
                slug=slug,
                author_id=author.id,
                category=category,
                series=series,
                status=status,
                read_minutes=max(1, int(item.get("read_minutes") or 4)),
                title_en=title_en,
                title_bn=title_bn,
                excerpt_en=excerpt_en,
                excerpt_bn=excerpt_bn,
                html_en=item.get("html_en"),
                html_bn=item.get("html_bn"),
                blocks=blocks,
                references_list=refs,
                related_chapter_id=item.get("related_chapter_id"),
                tags_en=[str(t) for t in (item.get("tags_en") or [])],
                tags_bn=[str(t) for t in (item.get("tags_bn") or [])],
                word_count=_count_words(item),
                has_references=len(refs) > 0,
                is_bilingual=bool(title_en and title_bn),
                flagged_keywords=[],
                submitted_at=created_dt if status != BlogStatus.draft else None,
                published_at=pub_dt if status == BlogStatus.approved else None,
                created_at=created_dt,
            )
        )
        created += 1

    session.commit()
    return {"blogs_created": created, "blogs_skipped": skipped}


def main() -> int:
    factory = get_pg_session_factory()
    with factory() as session:
        summary = migrate_legacy_blogs(session)
    print(f"Legacy blogs migration complete: {summary}")
    return 0


__all__ = ["DEFAULT_SNAPSHOT_PATH", "migrate_legacy_blogs"]


if __name__ == "__main__":
    raise SystemExit(main())
