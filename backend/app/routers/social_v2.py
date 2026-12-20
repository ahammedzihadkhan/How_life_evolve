from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.core.rate_limit import enforce_comment_limit, enforce_report_limit
from app.core.security import ApiError
from app.core.supabase_auth import (
    PgUser,
    require_pg_user,
    require_reviewer_or_admin,
)
from app.db.postgres import get_pg_session
from app.models.pg_models import (
    Comment,
    Follow,
    ModerationLog,
    Notification,
    Post,
    PostReaction,
    Profile,
    ReactionKind,
    Report,
)

router = APIRouter(tags=["social-v2"])

MAX_COMMENT_DEPTH = 4
AUTO_HIDE_REPORT_THRESHOLD = 3


class ReactionToggleBody(BaseModel):
    kind: str = "like"


class CommentCreateBody(BaseModel):
    body: str = ""
    parentId: str | None = None
    parent_id: str | None = None


class ReportCreateBody(BaseModel):
    postId: str | None = None
    post_id: str | None = None
    commentId: str | None = None
    comment_id: str | None = None
    blogPostId: int | None = None
    blog_post_id: int | None = None
    reason: str = ""


class AdminReportResolveBody(BaseModel):
    status: str = "actioned"
    postStatus: str | None = None
    factCheckNote: str | None = None
    factCheckMythId: str | None = None
    note: str | None = None


class NotificationsReadBody(BaseModel):
    ids: list[int] | None = None


def _enum_val(val: Any) -> str:
    return str(getattr(val, "value", val))


def _iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt is not None else None


def _parse_uuid(raw: str, msg: str = "Invalid ID.") -> UUID:
    try:
        return UUID(str(raw).strip())
    except (ValueError, TypeError) as exc:
        raise ApiError(404, msg) from exc


def _create_notification(
    session: Session,
    *,
    user_id: UUID,
    actor_id: UUID,
    notif_type: str,
    payload: dict[str, Any],
) -> None:
    if user_id == actor_id:
        return
    session.add(
        Notification(
            user_id=user_id,
            type=notif_type,
            payload=payload,
            created_at=datetime.now(timezone.utc),
        )
    )


def _reaction_summary(
    session: Session, post_uuid: UUID, viewer_uuid: UUID
) -> tuple[dict[str, int], list[str]]:
    counts = {"like": 0, "star": 0, "brain": 0}
    for kind, cnt in session.execute(
        select(PostReaction.kind, func.count())
        .where(PostReaction.post_id == post_uuid)
        .group_by(PostReaction.kind)
    ).all():
        counts[_enum_val(kind)] = int(cnt)
    mine = [
        _enum_val(k)
        for k in session.execute(
            select(PostReaction.kind).where(
                PostReaction.post_id == post_uuid,
                PostReaction.user_id == viewer_uuid,
            )
        ).scalars()
    ]
    return counts, mine


@router.post("/api/posts/{post_id}/reactions")
def toggle_post_reaction(
    post_id: str,
    body: ReactionToggleBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post_uuid = _parse_uuid(post_id, "Post not found.")
    raw_kind = body.kind.strip().lower()
    try:
        kind = ReactionKind(raw_kind)
    except ValueError as exc:
        raise ApiError(400, "Reaction kind must be like, star, or brain.") from exc

    post = session.get(Post, post_uuid)
    if post is None or post.deleted_at is not None:
        raise ApiError(404, "Post not found.")

    user_uuid = UUID(me.id)
    now = datetime.now(timezone.utc)
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"

    if dialect == "postgresql":
        ins = (
            pg_insert(PostReaction)
            .values(user_id=user_uuid, post_id=post_uuid, kind=kind, created_at=now)
            .on_conflict_do_nothing(
                index_elements=["user_id", "post_id", "kind"]
            )
            .returning(PostReaction.post_id)
        )
    elif dialect == "sqlite":
        ins = (
            sqlite_insert(PostReaction)
            .values(user_id=user_uuid, post_id=post_uuid, kind=kind, created_at=now)
            .on_conflict_do_nothing(
                index_elements=["user_id", "post_id", "kind"]
            )
            .returning(PostReaction.post_id)
        )
    else:
        raise ApiError(500, "Unsupported database dialect.")

    inserted = session.execute(ins).scalar_one_or_none()
    if inserted is not None:
        active = True
        _create_notification(
            session,
            user_id=post.author_id,
            actor_id=user_uuid,
            notif_type="post_reaction",
            payload={
                "postId": str(post.id),
                "kind": raw_kind,
                "actorHandle": me.handle,
                "actorName": me.display_name,
            },
        )
    else:
        session.execute(
            delete(PostReaction).where(
                PostReaction.user_id == user_uuid,
                PostReaction.post_id == post_uuid,
                PostReaction.kind == kind,
            )
        )
        active = False

    session.commit()
    counts, mine = _reaction_summary(session, post_uuid, user_uuid)
    return {
        "ok": True,
        "postId": str(post_uuid),
        "kind": raw_kind,
        "active": active,
        "reactions": counts,
        "viewerReactions": mine,
    }


def _compute_comment_depths(comments: list[Comment]) -> dict[UUID, int]:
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


@router.get("/api/posts/{post_id}/comments")
def list_post_comments(
    post_id: str,
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    post_uuid = _parse_uuid(post_id, "Post not found.")
    post = session.get(Post, post_uuid)
    if post is None or post.deleted_at is not None:
        raise ApiError(404, "Post not found.")

    rows = (
        session.execute(
            select(Comment)
            .where(Comment.post_id == post_uuid, Comment.deleted_at.is_(None))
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
    depths = _compute_comment_depths(list(rows))
    items = []
    for c in rows:
        a = authors.get(c.author_id)
        items.append(
            {
                "id": str(c.id),
                "postId": str(c.post_id) if c.post_id else None,
                "parentId": str(c.parent_id) if c.parent_id else None,
                "depth": depths.get(c.id, 1),
                "body": c.body,
                "isAuthorResponse": bool(c.is_author_response),
                "createdAt": _iso(c.created_at),
                "author": (
                    {
                        "id": str(a.id),
                        "handle": a.handle,
                        "displayName": a.display_name,
                        "avatarUrl": a.avatar_url,
                        "avatarColor": a.avatar_color,
                        "isVerifiedResearcher": bool(a.is_verified_researcher),
                    }
                    if a is not None
                    else None
                ),
            }
        )
    return {"ok": True, "items": items, "total": len(items)}


@router.post("/api/posts/{post_id}/comments", status_code=status.HTTP_201_CREATED)
def add_post_comment(
    post_id: str,
    body: CommentCreateBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    enforce_comment_limit(me.id)

    post_uuid = _parse_uuid(post_id, "Post not found.")
    post = session.get(Post, post_uuid)
    if post is None or post.deleted_at is not None:
        raise ApiError(404, "Post not found.")

    text_body = (body.body or "").strip()
    if not text_body:
        raise ApiError(400, "Comment body cannot be empty.")
    if len(text_body) > 2000:
        raise ApiError(400, "Comment must be 2000 characters or fewer.")

    raw_parent = (body.parentId or body.parent_id or "").strip()
    parent_comment: Comment | None = None
    depth = 1
    if raw_parent:
        parent_uuid = _parse_uuid(raw_parent, "Parent comment not found.")
        parent_comment = session.get(Comment, parent_uuid)
        if (
            parent_comment is None
            or parent_comment.deleted_at is not None
            or parent_comment.post_id != post_uuid
        ):
            raise ApiError(404, "Parent comment not found.")
        # Walk ancestor chain to enforce depth limit (max 4 levels: root=1 .. leaf=4).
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
        id=uuid.uuid4(),
        author_id=user_uuid,
        post_id=post_uuid,
        parent_id=parent_comment.id if parent_comment is not None else None,
        body=text_body,
        is_author_response=(user_uuid == post.author_id),
        created_at=now,
    )
    session.add(comment)

    notified_users: set[UUID] = set()
    if parent_comment is not None and parent_comment.author_id != user_uuid:
        _create_notification(
            session,
            user_id=parent_comment.author_id,
            actor_id=user_uuid,
            notif_type="comment_reply",
            payload={
                "postId": str(post.id),
                "commentId": str(comment.id),
                "actorHandle": me.handle,
                "actorName": me.display_name,
                "excerpt": text_body[:120],
            },
        )
        notified_users.add(parent_comment.author_id)

    if post.author_id != user_uuid and post.author_id not in notified_users:
        _create_notification(
            session,
            user_id=post.author_id,
            actor_id=user_uuid,
            notif_type="post_comment",
            payload={
                "postId": str(post.id),
                "commentId": str(comment.id),
                "actorHandle": me.handle,
                "actorName": me.display_name,
                "excerpt": text_body[:120],
            },
        )

    session.commit()
    session.refresh(comment)
    author = session.get(Profile, user_uuid)

    return {
        "ok": True,
        "comment": {
            "id": str(comment.id),
            "postId": str(comment.post_id),
            "parentId": str(comment.parent_id) if comment.parent_id else None,
            "depth": depth,
            "body": comment.body,
            "isAuthorResponse": bool(comment.is_author_response),
            "createdAt": _iso(comment.created_at),
            "author": (
                {
                    "id": str(author.id),
                    "handle": author.handle,
                    "displayName": author.display_name,
                    "avatarUrl": author.avatar_url,
                    "avatarColor": author.avatar_color,
                    "isVerifiedResearcher": bool(author.is_verified_researcher),
                }
                if author is not None
                else None
            ),
        },
    }


@router.delete("/api/comments/{comment_id}")
def delete_comment(
    comment_id: str,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    comment_uuid = _parse_uuid(comment_id, "Comment not found.")
    comment = session.get(Comment, comment_uuid)
    if comment is None or comment.deleted_at is not None:
        raise ApiError(404, "Comment not found.")

    post_owner_id: UUID | None = None
    if comment.post_id is not None:
        post = session.get(Post, comment.post_id)
        if post is not None:
            post_owner_id = post.author_id

    allowed = (
        str(comment.author_id) == me.id
        or (post_owner_id is not None and str(post_owner_id) == me.id)
        or me.role in ("reviewer", "admin")
    )
    if not allowed:
        raise ApiError(403, "Not allowed to delete this comment.")

    comment.deleted_at = datetime.now(timezone.utc)
    session.commit()
    return {"ok": True, "id": str(comment.id), "deleted": True}


@router.post("/api/profiles/{handle}/follow")
def toggle_follow(
    handle: str,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    clean = handle.strip().lstrip("@")
    if not clean:
        raise ApiError(404, "Profile not found.")
    target = session.execute(
        select(Profile).where(func.lower(Profile.handle) == clean.lower())
    ).scalar_one_or_none()
    if target is None:
        raise ApiError(404, "Profile not found.")

    user_uuid = UUID(me.id)
    if target.id == user_uuid:
        raise ApiError(400, "Cannot follow yourself.")

    now = datetime.now(timezone.utc)
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"

    if dialect == "postgresql":
        ins = (
            pg_insert(Follow)
            .values(follower_id=user_uuid, following_id=target.id, created_at=now)
            .on_conflict_do_nothing(index_elements=["follower_id", "following_id"])
            .returning(Follow.following_id)
        )
    elif dialect == "sqlite":
        ins = (
            sqlite_insert(Follow)
            .values(follower_id=user_uuid, following_id=target.id, created_at=now)
            .on_conflict_do_nothing(index_elements=["follower_id", "following_id"])
            .returning(Follow.following_id)
        )
    else:
        raise ApiError(500, "Unsupported database dialect.")

    inserted = session.execute(ins).scalar_one_or_none()
    if inserted is not None:
        is_following = True
        _create_notification(
            session,
            user_id=target.id,
            actor_id=user_uuid,
            notif_type="follow",
            payload={
                "followerId": str(user_uuid),
                "actorHandle": me.handle,
                "actorName": me.display_name,
            },
        )
    else:
        session.execute(
            delete(Follow).where(
                Follow.follower_id == user_uuid,
                Follow.following_id == target.id,
            )
        )
        is_following = False

    session.commit()
    followers_count = int(
        session.execute(
            select(func.count()).select_from(Follow).where(Follow.following_id == target.id)
        ).scalar()
        or 0
    )
    return {
        "ok": True,
        "handle": target.handle,
        "following": is_following,
        "isFollowing": is_following,
        "followersCount": followers_count,
    }


@router.post("/api/reports", status_code=status.HTTP_201_CREATED)
def create_report(
    body: ReportCreateBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    enforce_report_limit(me.id)

    reason = (body.reason or "").strip()
    if not reason:
        raise ApiError(400, "Report reason is required.")
    if len(reason) > 500:
        raise ApiError(400, "Report reason must be 500 characters or fewer.")

    raw_post = (body.postId or body.post_id or "").strip()
    raw_comment = (body.commentId or body.comment_id or "").strip()
    raw_blog = body.blogPostId if body.blogPostId is not None else body.blog_post_id

    post_uuid = _parse_uuid(raw_post, "Post not found.") if raw_post else None
    comment_uuid = _parse_uuid(raw_comment, "Comment not found.") if raw_comment else None

    if post_uuid is None and comment_uuid is None and raw_blog is None:
        raise ApiError(400, "Specify postId, commentId, or blogPostId to report.")

    target_post: Post | None = None
    if post_uuid is not None:
        target_post = session.get(Post, post_uuid)
        if target_post is None or target_post.deleted_at is not None:
            raise ApiError(404, "Post not found.")

    report = Report(
        id=uuid.uuid4(),
        reporter_id=UUID(me.id),
        post_id=post_uuid,
        comment_id=comment_uuid,
        blog_post_id=raw_blog,
        reason=reason,
        status="open",
        created_at=datetime.now(timezone.utc),
    )
    session.add(report)
    session.flush()

    auto_hidden = False
    if target_post is not None and target_post.status == "visible":
        open_count = int(
            session.execute(
                select(func.count(Report.id)).where(
                    Report.post_id == target_post.id,
                    Report.status == "open",
                )
            ).scalar()
            or 0
        )
        if open_count >= AUTO_HIDE_REPORT_THRESHOLD:
            target_post.status = "hidden"
            auto_hidden = True
            session.add(
                ModerationLog(
                    actor_id=None,
                    target_type="post",
                    target_id=str(target_post.id),
                    action="auto_hide:reports",
                    note=f"Auto-hidden after {open_count} open reports pending admin review.",
                    metadata_json={"openReports": open_count},
                    created_at=datetime.now(timezone.utc),
                )
            )

    session.commit()
    session.refresh(report)
    return {
        "ok": True,
        "report": {
            "id": str(report.id),
            "postId": str(report.post_id) if report.post_id else None,
            "commentId": str(report.comment_id) if report.comment_id else None,
            "blogPostId": report.blog_post_id,
            "reason": report.reason,
            "status": report.status,
            "createdAt": _iso(report.created_at),
        },
        "autoHidden": auto_hidden,
    }


@router.get("/api/admin/reports")
def list_admin_reports(
    report_status: str = Query("open", alias="status"),
    limit: int = Query(50, ge=1, le=200),
    _me: PgUser = Depends(require_reviewer_or_admin),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    st = report_status.strip().lower()
    if st not in ("open", "actioned", "dismissed", "all"):
        raise ApiError(400, "Invalid report status filter.")

    stmt = select(Report).order_by(Report.created_at.desc()).limit(limit)
    if st != "all":
        stmt = stmt.where(Report.status == st)
    rows = session.execute(stmt).scalars().all()

    reporter_ids = list({r.reporter_id for r in rows})
    post_ids = list({r.post_id for r in rows if r.post_id is not None})
    reporters = (
        {
            p.id: p
            for p in session.execute(select(Profile).where(Profile.id.in_(reporter_ids)))
            .scalars()
            .all()
        }
        if reporter_ids
        else {}
    )
    posts = (
        {
            p.id: p
            for p in session.execute(select(Post).where(Post.id.in_(post_ids)))
            .scalars()
            .all()
        }
        if post_ids
        else {}
    )

    items = []
    for r in rows:
        rep = reporters.get(r.reporter_id)
        p = posts.get(r.post_id) if r.post_id else None
        items.append(
            {
                "id": str(r.id),
                "postId": str(r.post_id) if r.post_id else None,
                "commentId": str(r.comment_id) if r.comment_id else None,
                "blogPostId": r.blog_post_id,
                "reason": r.reason,
                "status": r.status,
                "createdAt": _iso(r.created_at),
                "reporter": (
                    {
                        "id": str(rep.id),
                        "handle": rep.handle,
                        "displayName": rep.display_name,
                    }
                    if rep is not None
                    else None
                ),
                "postPreview": (
                    {
                        "id": str(p.id),
                        "body": p.body[:280],
                        "status": p.status,
                        "kind": _enum_val(p.kind),
                        "factCheckNote": p.fact_check_note,
                    }
                    if p is not None
                    else None
                ),
            }
        )
    return {"ok": True, "items": items, "total": len(items)}


@router.patch("/api/admin/reports/{report_id}")
def resolve_admin_report(
    report_id: str,
    body: AdminReportResolveBody,
    me: PgUser = Depends(require_reviewer_or_admin),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    rep_uuid = _parse_uuid(report_id, "Report not found.")
    report = session.get(Report, rep_uuid)
    if report is None:
        raise ApiError(404, "Report not found.")

    next_status = body.status.strip().lower()
    if next_status not in ("actioned", "dismissed"):
        raise ApiError(400, "status must be actioned or dismissed.")

    report.status = next_status
    now = datetime.now(timezone.utc)

    if report.post_id is not None and (
        body.postStatus is not None
        or body.factCheckNote is not None
        or body.factCheckMythId is not None
    ):
        post = session.get(Post, report.post_id)
        if post is not None:
            if body.postStatus is not None:
                ps = body.postStatus.strip().lower()
                if ps not in ("visible", "hidden", "removed"):
                    raise ApiError(400, "postStatus must be visible, hidden, or removed.")
                post.status = ps
            if body.factCheckNote is not None:
                post.fact_check_note = body.factCheckNote.strip()[:1000] or None
            if body.factCheckMythId is not None:
                post.fact_check_myth_id = body.factCheckMythId.strip()[:80] or None

    session.add(
        ModerationLog(
            actor_id=UUID(me.id),
            target_type="post" if report.post_id else "other",
            target_id=str(report.post_id or report.id),
            action=f"report:{next_status}",
            note=body.note or f"Report {report.id} marked {next_status}",
            metadata_json={
                "reportId": str(report.id),
                "postStatus": body.postStatus,
            },
            created_at=now,
        )
    )
    session.commit()
    session.refresh(report)
    return {
        "ok": True,
        "report": {
            "id": str(report.id),
            "postId": str(report.post_id) if report.post_id else None,
            "status": report.status,
        },
    }


@router.get("/api/notifications")
def list_notifications(
    limit: int = Query(30, ge=1, le=100),
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    user_uuid = UUID(me.id)
    rows = (
        session.execute(
            select(Notification)
            .where(Notification.user_id == user_uuid)
            .order_by(Notification.created_at.desc(), Notification.id.desc())
            .limit(limit)
        )
        .scalars()
        .all()
    )
    unread_count = int(
        session.execute(
            select(func.count(Notification.id)).where(
                Notification.user_id == user_uuid,
                Notification.read_at.is_(None),
            )
        ).scalar()
        or 0
    )
    items = [
        {
            "id": n.id,
            "type": n.type,
            "payload": dict(n.payload or {}),
            "readAt": _iso(n.read_at),
            "createdAt": _iso(n.created_at),
        }
        for n in rows
    ]
    return {"ok": True, "items": items, "unreadCount": unread_count}


@router.post("/api/notifications/read")
def mark_notifications_read(
    body: NotificationsReadBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    user_uuid = UUID(me.id)
    now = datetime.now(timezone.utc)
    stmt = select(Notification).where(
        Notification.user_id == user_uuid,
        Notification.read_at.is_(None),
    )
    if body.ids:
        stmt = stmt.where(Notification.id.in_(body.ids))
    rows = session.execute(stmt).scalars().all()
    for row in rows:
        row.read_at = now
    session.commit()
    return {"ok": True, "marked": len(rows)}
