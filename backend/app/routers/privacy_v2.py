from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Response
from sqlalchemy import delete, or_, select, text
from sqlalchemy.orm import Session

from app.core.security import ApiError
from app.core.supabase_auth import PgUser, clear_session_cookie, require_pg_user
from app.db.postgres import get_pg_session
from app.models.pg_models import (
    BlogPost,
    Comment,
    Follow,
    NodeProgress,
    Paper,
    PaperSave,
    Post,
    Profile,
    QuizAttempt,
    UserProgress,
)

router = APIRouter(tags=["privacy-v2"])


def _enum_val(val: Any) -> str | None:
    if val is None:
        return None
    return str(getattr(val, "value", val))


def _iso(dt: Any) -> str | None:
    if dt is None:
        return None
    return dt.isoformat()


@router.get("/api/account/export")
def export_account_data(
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    """Export all personal data stored for the signed-in account."""
    user_uuid = UUID(me.id)
    profile = session.get(Profile, user_uuid)
    if profile is None:
        raise ApiError(404, "Profile not found.")

    progress_rows = session.execute(
        select(UserProgress).where(UserProgress.user_id == user_uuid)
    ).scalars().all()
    quiz_rows = session.execute(
        select(QuizAttempt).where(QuizAttempt.user_id == user_uuid)
    ).scalars().all()
    node_rows = session.execute(
        select(NodeProgress).where(NodeProgress.user_id == user_uuid)
    ).scalars().all()
    post_rows = session.execute(
        select(Post).where(Post.author_id == user_uuid).order_by(Post.created_at.desc())
    ).scalars().all()
    blog_rows = session.execute(
        select(BlogPost).where(BlogPost.author_id == user_uuid).order_by(BlogPost.created_at.desc())
    ).scalars().all()
    comment_rows = session.execute(
        select(Comment).where(Comment.author_id == user_uuid).order_by(Comment.created_at.desc())
    ).scalars().all()
    saved_rows = session.execute(
        select(Paper, PaperSave.created_at)
        .join(PaperSave, PaperSave.paper_id == Paper.id)
        .where(PaperSave.user_id == user_uuid)
    ).all()
    follow_rows = session.execute(
        select(Follow).where(or_(Follow.follower_id == user_uuid, Follow.following_id == user_uuid))
    ).scalars().all()

    return {
        "ok": True,
        "exportedAt": datetime.now(timezone.utc).isoformat(),
        "profile": {
            "id": str(profile.id),
            "handle": profile.handle,
            "displayName": profile.display_name,
            "bio": profile.bio,
            "role": _enum_val(profile.role),
            "isVerifiedResearcher": bool(profile.is_verified_researcher),
            "professionKind": _enum_val(profile.profession_kind),
            "professionTitle": profile.profession_title,
            "institution": profile.institution,
            "field": profile.field,
            "orcid": profile.orcid,
            "scholarUrl": profile.scholar_url,
            "website": profile.website,
            "learnerLevel": _enum_val(profile.learner_level),
            "interests": list(profile.interests or []),
            "preferredLang": profile.preferred_lang,
            "preferences": dict(profile.preferences or {}),
            "createdAt": _iso(profile.created_at),
            "updatedAt": _iso(profile.updated_at),
        },
        "userProgress": [
            {
                "chapterId": r.chapter_id,
                "isCompleted": bool(r.is_completed),
                "isBookmarked": bool(r.is_bookmarked),
                "readingSeconds": int(r.reading_seconds or 0),
                "completedAt": _iso(r.completed_at),
                "lastReadAt": _iso(r.last_read_at),
            }
            for r in progress_rows
        ],
        "quizAttempts": [
            {
                "chapterId": q.chapter_id,
                "score": int(q.score),
                "total": int(q.total),
                "selectedAnswers": dict(q.selected_answers or {}),
                "updatedAt": _iso(q.updated_at),
            }
            for q in quiz_rows
        ],
        "roadmapProgress": [
            {
                "nodeId": n.node_id,
                "state": _enum_val(n.state),
                "startedAt": _iso(n.started_at),
                "completedAt": _iso(n.completed_at),
            }
            for n in node_rows
        ],
        "posts": [
            {
                "id": str(p.id),
                "kind": _enum_val(p.kind),
                "body": p.body,
                "mediaKey": p.media_key,
                "youtubeId": p.youtube_id,
                "topicTags": list(p.topic_tags or []),
                "status": p.status,
                "createdAt": _iso(p.created_at),
                "deletedAt": _iso(p.deleted_at),
            }
            for p in post_rows
        ],
        "blogs": [
            {
                "id": b.id,
                "slug": b.slug,
                "category": b.category,
                "series": b.series,
                "status": _enum_val(b.status),
                "titleEn": b.title_en,
                "titleBn": b.title_bn,
                "htmlEn": b.html_en,
                "htmlBn": b.html_bn,
                "references": list(b.references_list or []),
                "createdAt": _iso(b.created_at),
                "publishedAt": _iso(b.published_at),
            }
            for b in blog_rows
        ],
        "savedPapers": [
            {
                "paperId": str(paper.id),
                "doi": paper.doi,
                "title": paper.title,
                "url": paper.url,
                "savedAt": _iso(saved_at),
            }
            for paper, saved_at in saved_rows
        ],
        "comments": [
            {
                "id": str(c.id),
                "postId": str(c.post_id) if c.post_id else None,
                "blogPostId": c.blog_post_id,
                "paperId": str(c.paper_id) if c.paper_id else None,
                "body": c.body,
                "createdAt": _iso(c.created_at),
                "deletedAt": _iso(c.deleted_at),
            }
            for c in comment_rows
        ],
        "follows": {
            "following": [str(f.following_id) for f in follow_rows if f.follower_id == user_uuid],
            "followers": [str(f.follower_id) for f in follow_rows if f.following_id == user_uuid],
        },
    }


@router.delete("/api/account")
def delete_account(
    response: Response,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    """Permanently delete the signed-in user's account and cascading personal data."""
    user_uuid = UUID(me.id)
    profile = session.get(Profile, user_uuid)
    if profile is None:
        raise ApiError(404, "Profile not found.")

    # blog_posts.author_id uses ON DELETE RESTRICT, so delete author's blog rows explicitly first.
    session.execute(delete(BlogPost).where(BlogPost.author_id == user_uuid))
    session.delete(profile)
    session.flush()

    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    if dialect == "postgresql":
        try:
            session.execute(text("DELETE FROM auth.users WHERE id = :uid"), {"uid": user_uuid})
        except Exception:
            # Managed Supabase may restrict direct SQL delete on auth.users; profile cascade already ran.
            pass

    session.commit()
    clear_session_cookie(response)
    return {"ok": True, "deleted": True, "id": str(user_uuid)}
