"""Per-user community state (follows, brain reactions, polls, stories) and public engagement counts."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.supabase_auth import PgUser, get_current_pg_user_optional, require_pg_user
from app.db.postgres import get_pg_session
from app.models.pg_models import (
    BlogPost,
    BlogReaction,
    BlogStatus,
    Comment,
    Follow,
    PollVote,
    Post,
    PostReaction,
    Profile,
    ReactionKind,
    StoryView,
)

router = APIRouter(tags=["community"])

# shortcut: engagement covers the newest posts/blogs only, paginate when a feed shows more than this.
ENGAGEMENT_LIMIT = 100


class PollVoteBody(BaseModel):
    pollId: str = Field(min_length=1, max_length=120)
    optionId: str = Field(min_length=1, max_length=120)


class StorySeenBody(BaseModel):
    storyId: str = Field(min_length=1, max_length=120)


@router.get("/api/me/community")
def my_community_state(
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    uid = UUID(me.id)
    follows = session.scalars(select(Follow.following_id).where(Follow.follower_id == uid))
    brains = session.scalars(
        select(PostReaction.post_id).where(
            PostReaction.user_id == uid, PostReaction.kind == ReactionKind.brain
        )
    )
    votes = session.execute(
        select(PollVote.poll_id, PollVote.option_id).where(PollVote.user_id == uid)
    )
    stories = session.scalars(select(StoryView.story_id).where(StoryView.user_id == uid))
    return {
        "ok": True,
        "followingIds": [str(i) for i in follows],
        "brainPostIds": [str(i) for i in brains],
        "pollVotes": {poll: option for poll, option in votes},
        "storyIds": list(stories),
    }


@router.post("/api/polls/vote")
def vote_on_poll(
    body: PollVoteBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    session.merge(
        PollVote(
            user_id=UUID(me.id),
            poll_id=body.pollId,
            option_id=body.optionId,
            created_at=datetime.now(timezone.utc),
        )
    )
    session.commit()
    return {"ok": True}


@router.post("/api/stories/seen")
def mark_story_seen(
    body: StorySeenBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    session.merge(
        StoryView(
            user_id=UUID(me.id), story_id=body.storyId, viewed_at=datetime.now(timezone.utc)
        )
    )
    session.commit()
    return {"ok": True}


def _collect(
    session: Session,
    keys: dict[Any, str],
    reaction: Any,
    reaction_target: Any,
    comment_target: Any,
    viewer: PgUser | None,
    out: dict[str, dict[str, Any]],
) -> None:
    for key in keys.values():
        out[key] = {
            "likes": 0,
            "stars": 0,
            "likedByUserIds": [],
            "starredByUserIds": [],
            "comments": [],
        }
    if not keys:
        return

    fields = {"like": ("likes", "likedByUserIds"), "star": ("stars", "starredByUserIds")}
    kinds = [ReactionKind.like, ReactionKind.star]
    for target, kind, count in session.execute(
        select(reaction_target, reaction.kind, func.count())
        .where(reaction_target.in_(keys), reaction.kind.in_(kinds))
        .group_by(reaction_target, reaction.kind)
    ):
        out[keys[target]][fields[kind.value][0]] = int(count)

    # Only the viewer's own id is exposed, never the list of everyone who reacted.
    if viewer is not None:
        for target, kind in session.execute(
            select(reaction_target, reaction.kind).where(
                reaction_target.in_(keys),
                reaction.kind.in_(kinds),
                reaction.user_id == UUID(viewer.id),
            )
        ):
            out[keys[target]][fields[kind.value][1]].append(viewer.id)

    for comment, name, role in session.execute(
        select(Comment, Profile.display_name, Profile.role)
        .join(Profile, Profile.id == Comment.author_id)
        .where(comment_target.in_(keys), Comment.deleted_at.is_(None))
        .order_by(Comment.created_at.desc())
    ):
        target = getattr(comment, comment_target.key)
        out[keys[target]]["comments"].append(
            {
                "id": str(comment.id),
                "authorName": name,
                "authorRole": role.value,
                "text": comment.body,
                "createdAt": comment.created_at.date().isoformat(),
            }
        )


@router.get("/api/engagements")
def list_engagements(
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    """Likes, stars and comments keyed by post UUID or blog slug."""
    posts = {
        pid: str(pid)
        for pid in session.scalars(
            select(Post.id)
            .where(Post.deleted_at.is_(None), Post.status == "visible")
            .order_by(Post.created_at.desc())
            .limit(ENGAGEMENT_LIMIT)
        )
    }
    blogs = {
        bid: slug
        for bid, slug in session.execute(
            select(BlogPost.id, BlogPost.slug)
            .where(BlogPost.status == BlogStatus.approved)
            .order_by(BlogPost.published_at.desc())
            .limit(ENGAGEMENT_LIMIT)
        )
    }
    out: dict[str, dict[str, Any]] = {}
    _collect(session, posts, PostReaction, PostReaction.post_id, Comment.post_id, viewer, out)
    _collect(session, blogs, BlogReaction, BlogReaction.blog_post_id, Comment.blog_post_id, viewer, out)
    return {"ok": True, "engagements": out}
