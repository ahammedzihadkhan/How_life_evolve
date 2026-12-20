from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import ApiError
from app.core.supabase_auth import PgUser, require_pg_admin
from app.db.postgres import get_pg_session
from app.models.pg_models import ChapterOverride, LearnerLevel, ModerationLog

router = APIRouter(tags=["chapters-v2"])


class ChapterOverridePatchBody(BaseModel):
    lang: str = "en"
    title: str | None = None
    shortTitle: str | None = None
    subtitle: str | None = None
    estimatedMinutes: int | None = None
    level: str | None = None
    analogyTitle: str | None = None
    analogyStory: str | None = None
    analogyKeyTakeaway: str | None = None
    coreSummary: str | None = None
    payload: dict[str, Any] | None = None


def _serialize_override(row: ChapterOverride) -> dict[str, Any]:
    level_val = getattr(row.level, "value", row.level) if row.level is not None else None
    payload = dict(row.payload or {})
    return {
        **payload,
        "id": row.chapter_id,
        "chapterId": row.chapter_id,
        "lang": row.lang,
        "title": row.title,
        "shortTitle": row.short_title,
        "subtitle": row.subtitle,
        "level": level_val,
        "estimatedMinutes": row.estimated_minutes,
        "updatedBy": str(row.updated_by) if row.updated_by else None,
        "updatedAt": row.updated_at.isoformat() if row.updated_at else None,
    }


@router.get("/api/chapters/{chapter_id}/override")
def get_chapter_override(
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
        return {"ok": True, "override": None}
    return {"ok": True, "override": _serialize_override(row)}


@router.put("/api/chapters/{chapter_id}")
def upsert_chapter_override(
    chapter_id: str,
    body: ChapterOverridePatchBody,
    me: PgUser = Depends(require_pg_admin),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    clean_chapter_id = chapter_id.strip()
    if not clean_chapter_id:
        raise ApiError(400, "chapter_id is required.")

    target_lang = body.lang.strip().lower()
    if target_lang not in ("en", "bn"):
        raise ApiError(400, "lang must be 'en' or 'bn'.")

    parsed_level: LearnerLevel | None = None
    if body.level is not None:
        try:
            parsed_level = LearnerLevel(body.level.strip().lower())
        except ValueError as exc:
            raise ApiError(400, "level must be beginner, intermediate, or advanced.") from exc

    if body.estimatedMinutes is not None and body.estimatedMinutes <= 0:
        raise ApiError(400, "estimatedMinutes must be greater than 0.")

    now = datetime.now(timezone.utc)
    actor_uuid = UUID(me.id)

    row = session.execute(
        select(ChapterOverride).where(
            ChapterOverride.chapter_id == clean_chapter_id,
            ChapterOverride.lang == target_lang,
        )
    ).scalar_one_or_none()

    existing_payload = dict(row.payload or {}) if row is not None else {}
    if body.payload:
        existing_payload.update(body.payload)

    analogy = dict(existing_payload.get("analogy") or {})
    if body.analogyTitle is not None:
        analogy["title"] = body.analogyTitle
    if body.analogyStory is not None:
        analogy["story"] = body.analogyStory
    if body.analogyKeyTakeaway is not None:
        analogy["keyTakeaway"] = body.analogyKeyTakeaway
    if analogy:
        existing_payload["analogy"] = analogy

    core_concept = dict(existing_payload.get("coreConcept") or {})
    if body.coreSummary is not None:
        core_concept["summary"] = body.coreSummary
    if core_concept:
        existing_payload["coreConcept"] = core_concept

    if row is None:
        row = ChapterOverride(
            chapter_id=clean_chapter_id,
            lang=target_lang,
            title=body.title,
            short_title=body.shortTitle,
            subtitle=body.subtitle,
            level=parsed_level,
            estimated_minutes=int(body.estimatedMinutes)
            if body.estimatedMinutes is not None
            else None,
            payload=existing_payload,
            updated_by=actor_uuid,
            created_at=now,
            updated_at=now,
        )
        session.add(row)
    else:
        if body.title is not None:
            row.title = body.title
        if body.shortTitle is not None:
            row.short_title = body.shortTitle
        if body.subtitle is not None:
            row.subtitle = body.subtitle
        if parsed_level is not None:
            row.level = parsed_level
        if body.estimatedMinutes is not None:
            row.estimated_minutes = int(body.estimatedMinutes)
        row.payload = existing_payload
        row.updated_by = actor_uuid
        row.updated_at = now

    session.add(
        ModerationLog(
            actor_id=actor_uuid,
            target_type="chapter",
            target_id=clean_chapter_id,
            action=f"override:{target_lang}",
            note=f"Updated override for {clean_chapter_id} ({target_lang})",
            metadata_json={"title": row.title, "lang": target_lang},
            created_at=now,
        )
    )

    session.commit()
    session.refresh(row)

    serialized = _serialize_override(row)
    return {"ok": True, "override": serialized, "chapter": serialized}
