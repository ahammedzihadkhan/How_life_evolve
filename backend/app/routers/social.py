import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from pymongo import DESCENDING
from pymongo.database import Database

from app.core.security import ApiError, get_optional_user, require_user
from app.db.mongo import get_db

router = APIRouter(tags=["social"])


class ReactionToggleBody(BaseModel):
    targetType: str = "commons"
    targetId: str = ""
    reactionType: str = "like"


class CommentCreateBody(BaseModel):
    targetType: str = "blog"
    targetId: str = ""
    body: str = ""


class FollowToggleBody(BaseModel):
    followingId: str = ""


class PollVoteBody(BaseModel):
    pollId: str = ""
    optionId: str = ""


class StorySeenBody(BaseModel):
    storyId: str = ""


@router.get("/api/engagements")
def get_engagements(db: Database = Depends(get_db)) -> dict[str, Any]:
    eng_map: dict[str, dict[str, Any]] = {}

    def ensure(tid: str) -> dict[str, Any]:
        if tid not in eng_map:
            eng_map[tid] = {
                "likes": 0,
                "stars": 0,
                "likedByUserIds": [],
                "starredByUserIds": [],
                "comments": [],
            }
        return eng_map[tid]

    for r in db["reactions"].find({}):
        bucket = ensure(r["target_id"])
        if r.get("reaction_type") == "like":
            bucket["likes"] += 1
            bucket["likedByUserIds"].append(r["user_id"])
        elif r.get("reaction_type") == "star":
            bucket["stars"] += 1
            bucket["starredByUserIds"].append(r["user_id"])

    users_by_id = {
        u["_id"]: u for u in db["users"].find({}, {"display_name": 1, "role": 1})
    }
    cmt_rows = list(
        db["comments"].find({"deleted_at": None}, sort=[("created_at", DESCENDING)])
    )
    for c in cmt_rows:
        author = users_by_id.get(c["author_id"], {})
        raw_id = str(c["_id"])
        cmt_id = raw_id if raw_id.startswith("cmt-") else f"cmt-{raw_id}"
        ensure(c["target_id"])["comments"].append(
            {
                "id": cmt_id,
                "authorName": author.get("display_name", "Reader"),
                "authorRole": author.get("role", "member"),
                "text": c["body"],
                "createdAt": str(c.get("created_at", ""))[:10],
            }
        )

    return {"ok": True, "engagements": eng_map}


@router.post("/api/reactions/toggle")
def toggle_reaction(
    body: ReactionToggleBody,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    target_type = (
        body.targetType if body.targetType in ("blog", "commons", "visual") else "commons"
    )
    reaction_type = (
        body.reactionType if body.reactionType in ("like", "star", "brain") else "like"
    )
    target_id = body.targetId.strip()
    if not target_id:
        raise ApiError(400, "targetId required.")

    key = {
        "user_id": me["_id"],
        "target_type": target_type,
        "target_id": target_id,
        "reaction_type": reaction_type,
    }
    existing = db["reactions"].find_one(key)
    if existing:
        db["reactions"].delete_one({"_id": existing["_id"]})
        return {"ok": True, "active": False}

    db["reactions"].insert_one(
        {**key, "created_at": datetime.now(timezone.utc).isoformat()}
    )
    return {"ok": True, "active": True}


@router.post("/api/comments", status_code=status.HTTP_201_CREATED)
def add_comment(
    body: CommentCreateBody,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    target_type = (
        body.targetType if body.targetType in ("blog", "commons", "visual") else "blog"
    )
    target_id = body.targetId.strip()
    text = body.body.strip()
    if not target_id or not text:
        raise ApiError(400, "targetId and body required.")

    now_iso = datetime.now(timezone.utc).isoformat()
    cmt_id = f"cmt-{uuid.uuid4().hex[:12]}"
    db["comments"].insert_one(
        {
            "_id": cmt_id,
            "author_id": me["_id"],
            "target_type": target_type,
            "target_id": target_id,
            "parent_id": None,
            "body": text,
            "created_at": now_iso,
            "deleted_at": None,
        }
    )
    return {
        "ok": True,
        "comment": {
            "id": cmt_id,
            "authorName": me["display_name"],
            "authorRole": me.get("role", "member"),
            "text": text,
            "createdAt": now_iso[:10],
        },
    }


@router.get("/api/follows")
def get_follows(
    me: dict[str, Any] | None = Depends(get_optional_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    if not me:
        return {"ok": True, "followingIds": []}
    rows = db["follows"].find({"follower_id": me["_id"]}, {"following_id": 1})
    return {"ok": True, "followingIds": [r["following_id"] for r in rows]}


@router.post("/api/follows/toggle")
def toggle_follow(
    body: FollowToggleBody,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    target_user_id = body.followingId.strip()
    if not target_user_id or target_user_id == me["_id"]:
        raise ApiError(400, "Valid followingId required.")

    key = {"follower_id": me["_id"], "following_id": target_user_id}
    existing = db["follows"].find_one(key)
    if existing:
        db["follows"].delete_one({"_id": existing["_id"]})
        return {"ok": True, "following": False}

    db["follows"].insert_one(
        {**key, "created_at": datetime.now(timezone.utc).isoformat()}
    )
    return {"ok": True, "following": True}


@router.get("/api/reactions/brain")
def get_brain_reactions(
    me: dict[str, Any] | None = Depends(get_optional_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    if not me:
        return {"ok": True, "postIds": []}
    rows = db["reactions"].find(
        {"user_id": me["_id"], "target_type": "commons", "reaction_type": "brain"},
        {"target_id": 1},
    )
    return {"ok": True, "postIds": [r["target_id"] for r in rows]}


@router.get("/api/polls")
def get_poll_votes(
    me: dict[str, Any] | None = Depends(get_optional_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    if not me:
        return {"ok": True, "votes": {}}
    rows = db["poll_votes"].find({"user_id": me["_id"]})
    return {"ok": True, "votes": {r["poll_id"]: r["option_id"] for r in rows}}


@router.post("/api/polls/vote")
def save_poll_vote(
    body: PollVoteBody,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, bool]:
    poll_id = body.pollId.strip()
    option_id = body.optionId.strip()
    if not poll_id or not option_id:
        raise ApiError(400, "pollId and optionId required.")
    db["poll_votes"].update_one(
        {"user_id": me["_id"], "poll_id": poll_id},
        {
            "$set": {
                "option_id": option_id,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        },
        upsert=True,
    )
    return {"ok": True}


@router.get("/api/stories/seen")
def get_seen_stories(
    me: dict[str, Any] | None = Depends(get_optional_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    if not me:
        return {"ok": True, "storyIds": []}
    rows = db["story_views"].find({"user_id": me["_id"]}, {"story_id": 1})
    return {"ok": True, "storyIds": [r["story_id"] for r in rows]}


@router.post("/api/stories/seen")
def mark_story_seen(
    body: StorySeenBody,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, bool]:
    story_id = body.storyId.strip()
    if not story_id:
        raise ApiError(400, "storyId required.")
    db["story_views"].update_one(
        {"user_id": me["_id"], "story_id": story_id},
        {"$setOnInsert": {"viewed_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return {"ok": True}
