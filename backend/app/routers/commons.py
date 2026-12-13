import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query, Request, status
from pymongo import DESCENDING
from pymongo.database import Database

from app.core.security import ApiError, require_user
from app.db.mongo import get_db

router = APIRouter(tags=["commons"])


def _map_commons(doc: dict[str, Any], lang: str) -> dict[str, Any]:
    is_bn = lang == "bn"
    caption = (doc.get("caption_bn") if is_bn else None) or doc.get("caption_en", "")
    science_breakdown = (
        (doc.get("science_breakdown_bn") if is_bn else None)
        or doc.get("science_breakdown_en")
        or None
    )
    out: dict[str, Any] = {
        "id": doc["_id"],
        "kind": doc["kind"],
        "authorId": doc["author_id"],
        "authorName": doc["author_name"],
        "authorHandle": doc["author_handle"],
        "avatarColor": doc.get("avatar_color", "#0f766e"),
        "createdAt": str(doc.get("created_at", ""))[:10],
        "tag": doc.get("tag", "#NaturalSelection"),
        "caption": caption,
        "isFullMemeImage": bool(doc.get("is_full_meme_image", False)),
        "likeSeed": doc.get("like_seed", 1),
        "brainSeed": doc.get("brain_seed", 1),
        "isUserCreated": True,
    }
    if doc.get("media_url") is not None:
        out["image"] = doc["media_url"]
    if doc.get("source_credit") is not None:
        out["sourceCredit"] = doc["source_credit"]
    if doc.get("source_url") is not None:
        out["sourceUrl"] = doc["source_url"]
    if doc.get("video_embed_url") is not None:
        out["videoEmbedUrl"] = doc["video_embed_url"]
    if doc.get("top_text") is not None:
        out["topText"] = doc["top_text"]
    if doc.get("bottom_text") is not None:
        out["bottomText"] = doc["bottom_text"]
    if science_breakdown is not None:
        out["scienceBreakdown"] = science_breakdown
    if doc.get("chapter_id") is not None:
        out["chapterId"] = doc["chapter_id"]
    if doc.get("reel_slides") is not None:
        out["reelSlides"] = doc["reel_slides"]
    return out


@router.get("/api/commons")
def list_commons(
    lang: str = Query("en"),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    target_lang = "bn" if lang == "bn" else "en"
    rows = list(
        db["commons_posts"].find(
            {"deleted_at": None},
            sort=[("created_at", DESCENDING)],
            limit=120,
        )
    )
    return {"ok": True, "posts": [_map_commons(r, target_lang) for r in rows]}


@router.post("/api/commons", status_code=status.HTTP_201_CREATED)
async def create_commons_post(
    request: Request,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    body = await request.json()
    lang = "bn" if body.get("lang") == "bn" else "en"
    kind = body.get("kind") if body.get("kind") in ("meme", "reel", "thought") else "meme"
    caption = str(body.get("caption") or "").strip()
    if not caption:
        raise ApiError(400, "Caption required.")

    post_id = f"post-{uuid.uuid4().hex[:10]}"
    now_iso = datetime.now(timezone.utc).isoformat()
    science_breakdown = body.get("scienceBreakdown")

    doc = {
        "_id": post_id,
        "author_id": me["_id"],
        "author_name": me["display_name"],
        "author_handle": me["handle"],
        "avatar_color": me.get("avatar_color", "#0f766e"),
        "kind": kind,
        "tag": str(body.get("tag") or "#NaturalSelection"),
        "media_url": body.get("image"),
        "is_full_meme_image": bool(body.get("isFullMemeImage")),
        "source_credit": body.get("sourceCredit"),
        "source_url": body.get("sourceUrl"),
        "video_embed_url": body.get("videoEmbedUrl"),
        "top_text": body.get("topText"),
        "bottom_text": body.get("bottomText"),
        "caption_en": caption,
        "caption_bn": caption if lang == "bn" else None,
        "science_breakdown_en": science_breakdown,
        "science_breakdown_bn": science_breakdown if lang == "bn" else None,
        "reel_slides": body.get("reelSlides"),
        "chapter_id": body.get("chapterId") or "evo-ch1",
        "like_seed": 1,
        "brain_seed": 1,
        "created_at": now_iso,
        "deleted_at": None,
    }
    db["commons_posts"].insert_one(doc)
    saved = db["commons_posts"].find_one({"_id": post_id})
    return {"ok": True, "post": _map_commons(saved, lang)}


@router.delete("/api/commons/{post_id}")
def delete_commons_post(
    post_id: str,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, bool]:
    existing = db["commons_posts"].find_one({"_id": post_id, "deleted_at": None})
    if not existing:
        raise ApiError(404, "Post not found.")
    if me.get("role") != "admin" and existing.get("author_id") != me["_id"]:
        raise ApiError(403, "Not allowed.")
    db["commons_posts"].update_one(
        {"_id": post_id},
        {"$set": {"deleted_at": datetime.now(timezone.utc).isoformat()}},
    )
    return {"ok": True}
