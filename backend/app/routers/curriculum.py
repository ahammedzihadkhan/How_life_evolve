from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from pymongo import ASCENDING
from pymongo.database import Database

from app.core.security import ApiError, require_admin
from app.db.mongo import get_db

router = APIRouter(tags=["curriculum"])


def _map_track(doc: dict[str, Any], lang: str) -> dict[str, Any]:
    is_bn = lang == "bn"
    return {
        "id": doc["_id"],
        "volumeLabel": doc["volume_label"],
        "title": doc["title_bn"] if is_bn else doc["title_en"],
        "englishTitle": doc.get("english_title") or doc["title_en"],
        "description": doc["description_bn"] if is_bn else doc["description_en"],
        "badge": doc["badge"],
    }


def _map_chapter(doc: dict[str, Any], lang: str) -> dict[str, Any]:
    payload = doc.get("data_bn") if lang == "bn" else doc.get("data_en")
    if not payload:
        payload = doc.get("data_en") or {}
    return {
        **payload,
        "id": doc["_id"],
        "trackId": doc["track_id"],
        "number": doc["number"],
        "level": doc["level"],
        "estimatedMinutes": doc["estimated_minutes"],
    }


class ChapterPatchBody(BaseModel):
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


@router.get("/api/curriculum")
def get_curriculum(
    lang: str = Query("en"),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    target_lang = "bn" if lang == "bn" else "en"
    track_rows = db["tracks"].find({}, sort=[("sort_order", ASCENDING)])
    chapter_rows = db["chapters"].find({}, sort=[("number", ASCENDING)])
    return {
        "ok": True,
        "tracks": [_map_track(t, target_lang) for t in track_rows],
        "chapters": [_map_chapter(c, target_lang) for c in chapter_rows],
    }


@router.get("/api/chapters/{chapter_id}")
def get_chapter(
    chapter_id: str,
    lang: str = Query("en"),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    target_lang = "bn" if lang == "bn" else "en"
    row = db["chapters"].find_one({"_id": chapter_id})
    if not row:
        raise ApiError(404, "Chapter not found.")
    return {"ok": True, "chapter": _map_chapter(row, target_lang)}


@router.put("/api/chapters/{chapter_id}")
def update_chapter(
    chapter_id: str,
    body: ChapterPatchBody,
    me: dict[str, Any] = Depends(require_admin),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    row = db["chapters"].find_one({"_id": chapter_id})
    if not row:
        raise ApiError(404, "Chapter not found.")

    target_lang = "bn" if body.lang == "bn" else "en"
    field_key = "data_bn" if target_lang == "bn" else "data_en"
    current = dict(row.get(field_key) or {})

    analogy = dict(current.get("analogy") or {})
    if body.analogyTitle is not None:
        analogy["title"] = body.analogyTitle
    if body.analogyStory is not None:
        analogy["story"] = body.analogyStory
    if body.analogyKeyTakeaway is not None:
        analogy["keyTakeaway"] = body.analogyKeyTakeaway

    core_concept = dict(current.get("coreConcept") or {})
    if body.coreSummary is not None:
        core_concept["summary"] = body.coreSummary

    next_level = (
        body.level
        if body.level in ("beginner", "intermediate", "advanced")
        else row["level"]
    )
    next_minutes = (
        round(body.estimatedMinutes)
        if body.estimatedMinutes and body.estimatedMinutes > 0
        else row["estimated_minutes"]
    )

    updated_payload = {
        **current,
        "title": body.title if body.title is not None else current.get("title"),
        "shortTitle": (
            body.shortTitle if body.shortTitle is not None else current.get("shortTitle")
        ),
        "subtitle": body.subtitle if body.subtitle is not None else current.get("subtitle"),
        "analogy": analogy,
        "coreConcept": core_concept,
        "level": next_level,
        "estimatedMinutes": next_minutes,
    }

    now_iso = datetime.now(timezone.utc).isoformat()
    db["chapters"].update_one(
        {"_id": chapter_id},
        {
            "$set": {
                "level": next_level,
                "estimated_minutes": next_minutes,
                field_key: updated_payload,
                "updated_at": now_iso,
            }
        },
    )
    db["moderation_logs"].insert_one(
        {
            "actor_id": me["_id"],
            "target_type": "chapter",
            "target_id": chapter_id,
            "action": f"update:{target_lang}",
            "note": f"Updated {updated_payload.get('title')}",
            "created_at": now_iso,
        }
    )

    fresh = db["chapters"].find_one({"_id": chapter_id})
    return {"ok": True, "chapter": _map_chapter(fresh, target_lang)}
