from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from pymongo.database import Database

from app.core.security import ApiError, require_user
from app.db.mongo import get_db
from app.db.seed import default_preferences

router = APIRouter(tags=["progress"])


class ProgressPutBody(BaseModel):
    progress: dict[str, Any] = {}


class ReadingTimeBody(BaseModel):
    chapterId: str = ""
    readingSeconds: int = 0


@router.get("/api/progress")
def get_progress(
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    prefs = {**default_preferences(), **(me.get("preferences") or {})}
    rows = list(db["user_progress"].find({"user_id": me["_id"]}))

    completed: list[str] = []
    bookmarks: list[str] = []
    quiz_scores: dict[str, Any] = {}
    by_item_seconds: dict[str, int] = {}
    total_seconds = 0

    for doc in rows:
        ch_id = doc["chapter_id"]
        if doc.get("is_completed"):
            completed.append(ch_id)
        if doc.get("is_bookmarked"):
            bookmarks.append(ch_id)
        if isinstance(doc.get("quiz"), dict):
            quiz_scores[ch_id] = doc["quiz"]
        secs = int(doc.get("reading_seconds") or 0)
        if secs > 0:
            by_item_seconds[ch_id] = secs
            total_seconds += secs

    return {
        "ok": True,
        "progress": {
            "completedChapters": completed,
            "bookmarks": bookmarks,
            "quizScores": quiz_scores,
            "activeTrack": prefs.get("active_track", "molbio"),
            "activeChapterId": prefs.get("active_chapter_id", "molbio-ch1"),
            "theme": "dark" if prefs.get("theme") == "dark" else "light",
            "fontSize": prefs.get("font_size", 15),
            "graphicsScale": prefs.get("graphics_scale", 0.85),
            "language": "bn" if prefs.get("language") == "bn" else "en",
            "depthMode": prefs.get("depth_mode", "student"),
        },
        "readingStats": {
            "totalSeconds": total_seconds,
            "byItemSeconds": by_item_seconds,
        },
    }


@router.put("/api/progress")
def save_progress(
    body: ProgressPutBody,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, bool]:
    prog = body.progress or {}
    now_iso = datetime.now(timezone.utc).isoformat()

    font_size = max(12, min(22, int(prog.get("fontSize") or 15)))
    graphics_scale = max(0.65, min(1.2, float(prog.get("graphicsScale") or 0.85)))
    depth_mode = (
        prog.get("depthMode")
        if prog.get("depthMode") in ("beginner", "student", "researcher")
        else "student"
    )

    prefs = {
        "theme": "dark" if prog.get("theme") == "dark" else "light",
        "language": "bn" if prog.get("language") == "bn" else "en",
        "font_size": font_size,
        "graphics_scale": graphics_scale,
        "depth_mode": depth_mode,
        "active_track": str(prog.get("activeTrack") or "molbio"),
        "active_chapter_id": str(prog.get("activeChapterId") or "molbio-ch1"),
    }
    db["users"].update_one(
        {"_id": me["_id"]},
        {"$set": {"preferences": prefs, "updated_at": now_iso}},
    )

    completed = prog.get("completedChapters") if isinstance(prog.get("completedChapters"), list) else []
    bookmarks = prog.get("bookmarks") if isinstance(prog.get("bookmarks"), list) else []
    quiz_scores = prog.get("quizScores") if isinstance(prog.get("quizScores"), dict) else {}

    all_chapter_ids = list(
        {
            str(cid)
            for cid in [*completed, *bookmarks, prog.get("activeChapterId"), *quiz_scores.keys()]
            if cid
        }
    )

    for ch_id in all_chapter_ids:
        is_done = ch_id in completed
        is_book = ch_id in bookmarks
        set_fields: dict[str, Any] = {
            "is_completed": is_done,
            "is_bookmarked": is_book,
            "last_read_at": now_iso,
        }
        if is_done:
            set_fields["completed_at"] = now_iso
        if ch_id in quiz_scores and isinstance(quiz_scores[ch_id], dict):
            q = quiz_scores[ch_id]
            total = max(1, int(q.get("total") or 4))
            score = max(0, min(total, int(q.get("score") or 0)))
            selected = (
                q.get("selectedAnswers")
                if isinstance(q.get("selectedAnswers"), dict)
                else {}
            )
            set_fields["quiz"] = {
                "score": score,
                "total": total,
                "selectedAnswers": selected,
            }

        db["user_progress"].update_one(
            {"user_id": me["_id"], "chapter_id": ch_id},
            {
                "$set": set_fields,
                "$setOnInsert": {"reading_seconds": 0},
            },
            upsert=True,
        )

    return {"ok": True}


@router.post("/api/reading-time")
def save_reading_time(
    body: ReadingTimeBody,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, bool]:
    chapter_id = body.chapterId.strip()
    reading_seconds = max(0, int(body.readingSeconds or 0))
    if not chapter_id:
        raise ApiError(400, "chapterId required.")
    now_iso = datetime.now(timezone.utc).isoformat()
    db["user_progress"].update_one(
        {"user_id": me["_id"], "chapter_id": chapter_id},
        {
            "$set": {"reading_seconds": reading_seconds, "last_read_at": now_iso},
            "$setOnInsert": {"is_completed": False, "is_bookmarked": False},
        },
        upsert=True,
    )
    return {"ok": True}
