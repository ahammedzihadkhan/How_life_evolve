from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.core.security import ApiError
from app.core.supabase_auth import PgUser, require_pg_user
from app.db.postgres import get_pg_session
from app.models.pg_models import Profile, QuizAttempt, UserProgress


def default_preferences() -> dict[str, Any]:
    return {
        "theme": "light",
        "language": "en",
        "font_size": 15,
        "graphics_scale": 0.85,
        "depth_mode": "student",
        "active_track": "molbio",
        "active_chapter_id": "molbio-ch1",
    }

router = APIRouter(tags=["progress-v2"])


class ProgressPutBody(BaseModel):
    progress: dict[str, Any] = {}


class ReadingTimeBody(BaseModel):
    chapterId: str = ""
    deltaSeconds: int | None = None
    readingSeconds: int | None = None


@router.get("/api/progress")
def get_progress_v2(
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    user_uuid = UUID(me.id)
    profile = session.get(Profile, user_uuid)
    if profile is None:
        raise ApiError(404, "Profile not found.")

    prefs = {**default_preferences(), **(profile.preferences or {})}
    if not prefs.get("language") and profile.preferred_lang:
        prefs["language"] = profile.preferred_lang

    progress_rows = (
        session.execute(
            select(UserProgress).where(UserProgress.user_id == user_uuid)
        )
        .scalars()
        .all()
    )
    quiz_rows = (
        session.execute(
            select(QuizAttempt).where(QuizAttempt.user_id == user_uuid)
        )
        .scalars()
        .all()
    )

    completed: list[str] = []
    bookmarks: list[str] = []
    by_item_seconds: dict[str, int] = {}
    total_seconds = 0

    for row in progress_rows:
        ch_id = row.chapter_id
        if row.is_completed:
            completed.append(ch_id)
        if row.is_bookmarked:
            bookmarks.append(ch_id)
        secs = int(row.reading_seconds or 0)
        if secs > 0:
            by_item_seconds[ch_id] = secs
            total_seconds += secs

    quiz_scores: dict[str, Any] = {}
    for q in quiz_rows:
        quiz_scores[q.chapter_id] = {
            "score": int(q.score),
            "total": int(q.total),
            "selectedAnswers": dict(q.selected_answers or {}),
        }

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
def save_progress_v2(
    body: ProgressPutBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, bool]:
    user_uuid = UUID(me.id)
    # The lock makes two open tabs save one after the other, not both insert the same row.
    profile = session.get(Profile, user_uuid, with_for_update=True)
    if profile is None:
        raise ApiError(404, "Profile not found.")

    prog = body.progress or {}
    now = datetime.now(timezone.utc)

    font_size = max(12, min(22, int(prog.get("fontSize") or 15)))
    graphics_scale = max(0.65, min(1.2, float(prog.get("graphicsScale") or 0.85)))
    depth_mode = (
        prog.get("depthMode")
        if prog.get("depthMode") in ("beginner", "student", "researcher")
        else "student"
    )
    lang = "bn" if prog.get("language") == "bn" else "en"

    merged_prefs = dict(profile.preferences or {})
    merged_prefs.update(
        {
            "theme": "dark" if prog.get("theme") == "dark" else "light",
            "language": lang,
            "font_size": font_size,
            "graphics_scale": graphics_scale,
            "depth_mode": depth_mode,
            "active_track": str(prog.get("activeTrack") or "molbio"),
            "active_chapter_id": str(prog.get("activeChapterId") or "molbio-ch1"),
        }
    )
    profile.preferences = merged_prefs
    if prog.get("language") in ("en", "bn"):
        profile.preferred_lang = lang
    profile.updated_at = now

    completed = (
        {str(c) for c in prog["completedChapters"] if c}
        if isinstance(prog.get("completedChapters"), list)
        else set()
    )
    bookmarks = (
        {str(c) for c in prog["bookmarks"] if c}
        if isinstance(prog.get("bookmarks"), list)
        else set()
    )
    quiz_scores = (
        prog["quizScores"] if isinstance(prog.get("quizScores"), dict) else {}
    )

    active_ch = prog.get("activeChapterId")
    all_chapter_ids = sorted(
        {
            *completed,
            *bookmarks,
            *(str(k) for k in quiz_scores.keys() if k),
            *([str(active_ch)] if active_ch else []),
        }
    )

    if all_chapter_ids:
        existing_progress = {
            row.chapter_id: row
            for row in session.execute(
                select(UserProgress).where(
                    UserProgress.user_id == user_uuid,
                    UserProgress.chapter_id.in_(all_chapter_ids),
                )
            )
            .scalars()
            .all()
        }

        for ch_id in all_chapter_ids:
            is_done = ch_id in completed
            is_book = ch_id in bookmarks
            row = existing_progress.get(ch_id)
            if row is None:
                row = UserProgress(
                    user_id=user_uuid,
                    chapter_id=ch_id,
                    is_completed=is_done,
                    is_bookmarked=is_book,
                    reading_seconds=0,
                    completed_at=now if is_done else None,
                    last_read_at=now,
                )
                session.add(row)
            else:
                row.is_completed = is_done
                row.is_bookmarked = is_book
                row.last_read_at = now
                if is_done and row.completed_at is None:
                    row.completed_at = now

    quiz_chapter_ids = [
        str(k) for k, v in quiz_scores.items() if k and isinstance(v, dict)
    ]
    if quiz_chapter_ids:
        existing_quizzes = {
            row.chapter_id: row
            for row in session.execute(
                select(QuizAttempt).where(
                    QuizAttempt.user_id == user_uuid,
                    QuizAttempt.chapter_id.in_(quiz_chapter_ids),
                )
            )
            .scalars()
            .all()
        }

        for ch_id in quiz_chapter_ids:
            q = quiz_scores[ch_id]
            total = max(1, int(q.get("total") or 4))
            score = max(0, min(total, int(q.get("score") or 0)))
            selected = (
                dict(q["selectedAnswers"])
                if isinstance(q.get("selectedAnswers"), dict)
                else {}
            )
            existing_q = existing_quizzes.get(ch_id)
            if existing_q is None:
                session.add(
                    QuizAttempt(
                        user_id=user_uuid,
                        chapter_id=ch_id,
                        score=score,
                        total=total,
                        selected_answers=selected,
                        created_at=now,
                        updated_at=now,
                    )
                )
            else:
                existing_q.score = score
                existing_q.total = total
                existing_q.selected_answers = selected
                existing_q.updated_at = now

    session.commit()
    return {"ok": True}


@router.post("/api/reading-time")
def record_reading_time_v2(
    body: ReadingTimeBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    chapter_id = body.chapterId.strip()
    if not chapter_id:
        raise ApiError(400, "chapterId required.")

    raw_delta = body.deltaSeconds if body.deltaSeconds is not None else body.readingSeconds
    if raw_delta is None:
        raise ApiError(400, "deltaSeconds (or readingSeconds) required.")
    delta = int(raw_delta)
    if delta < 0:
        raise ApiError(400, "deltaSeconds cannot be negative.")
    if delta > 86400:
        raise ApiError(400, "deltaSeconds exceeds maximum single update (86400).")

    user_uuid = UUID(me.id)
    now = datetime.now(timezone.utc)
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"

    values = {
        "user_id": user_uuid,
        "chapter_id": chapter_id,
        "is_completed": False,
        "is_bookmarked": False,
        "reading_seconds": delta,
        "last_read_at": now,
    }

    if dialect == "postgresql":
        stmt = (
            pg_insert(UserProgress)
            .values(**values)
            .on_conflict_do_update(
                constraint="uq_user_progress_user_chapter",
                set_={
                    "reading_seconds": UserProgress.reading_seconds + delta,
                    "last_read_at": now,
                },
            )
            .returning(UserProgress.reading_seconds)
        )
        updated_seconds = int(session.execute(stmt).scalar_one())
    elif dialect == "sqlite":
        stmt = (
            sqlite_insert(UserProgress)
            .values(**values)
            .on_conflict_do_update(
                index_elements=["user_id", "chapter_id"],
                set_={
                    "reading_seconds": UserProgress.reading_seconds + delta,
                    "last_read_at": now,
                },
            )
        )
        session.execute(stmt)
        updated_seconds = int(
            session.execute(
                select(UserProgress.reading_seconds).where(
                    UserProgress.user_id == user_uuid,
                    UserProgress.chapter_id == chapter_id,
                )
            ).scalar_one()
        )
    else:
        row = session.execute(
            select(UserProgress)
            .where(
                UserProgress.user_id == user_uuid,
                UserProgress.chapter_id == chapter_id,
            )
            .with_for_update()
        ).scalar_one_or_none()
        if row is None:
            row = UserProgress(**values)
            session.add(row)
            updated_seconds = delta
        else:
            row.reading_seconds = int(row.reading_seconds or 0) + delta
            row.last_read_at = now
            updated_seconds = row.reading_seconds

    session.commit()
    return {"ok": True, "chapterId": chapter_id, "readingSeconds": updated_seconds}
