from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import ApiError
from app.db.postgres import get_pg_session
from app.models.pg_models import ChapterOverride

router = APIRouter(tags=["curriculum"])


def _serialize_override(row: ChapterOverride) -> dict[str, Any]:
    level_val = getattr(row.level, "value", row.level) if row.level is not None else None
    return {
        **(dict(row.payload or {})),
        "id": row.chapter_id,
        "chapterId": row.chapter_id,
        "lang": row.lang,
        "title": row.title,
        "shortTitle": row.short_title,
        "subtitle": row.subtitle,
        "level": level_val,
        "estimatedMinutes": row.estimated_minutes,
        "updatedAt": row.updated_at.isoformat() if row.updated_at else None,
    }


@router.get("/api/curriculum")
def get_curriculum_overrides(
    lang: str = Query("en"),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    """Return PostgreSQL chapter overrides for ``lang`` (core chapters ship statically in Git)."""
    target_lang = "bn" if lang == "bn" else "en"
    rows = (
        session.execute(
            select(ChapterOverride)
            .where(ChapterOverride.lang == target_lang)
            .order_by(ChapterOverride.chapter_id.asc())
        )
        .scalars()
        .all()
    )
    return {
        "ok": True,
        "lang": target_lang,
        "overrides": [_serialize_override(r) for r in rows],
    }


@router.get("/api/chapters/{chapter_id}")
def get_chapter_or_override(
    chapter_id: str,
    lang: str = Query("en"),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    target_lang = "bn" if lang == "bn" else "en"
    row = session.execute(
        select(ChapterOverride).where(
            ChapterOverride.chapter_id == chapter_id,
            ChapterOverride.lang == target_lang,
        )
    ).scalar_one_or_none()
    if row is None:
        raise ApiError(404, "No chapter override found.")
    serialized = _serialize_override(row)
    return {"ok": True, "chapter": serialized, "override": serialized}
