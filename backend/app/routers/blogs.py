from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel
from pymongo import DESCENDING
from pymongo.database import Database

from app.core.security import ApiError, get_optional_user, require_admin, require_blogger_or_admin, require_user
from app.db.mongo import get_db

router = APIRouter(tags=["blogs"])


def _map_blog(doc: dict[str, Any]) -> dict[str, Any]:
    raw_cat = doc.get("category", "evolution")
    category = "bioinformatics" if raw_cat in ("bioinformatics", "bioinformetrics") else "evolution"
    pub = doc.get("published_at") or doc.get("created_at") or ""
    out: dict[str, Any] = {
        "id": doc["_id"],
        "date": str(pub)[:10],
        "readMinutes": doc.get("read_minutes", 4),
        "category": category,
        "title": doc.get("title_en", ""),
        "titleBn": doc.get("title_bn", ""),
        "excerpt": doc.get("excerpt_en", ""),
        "excerptBn": doc.get("excerpt_bn", ""),
        "paragraphs": doc.get("paragraphs_en", []),
        "paragraphsBn": doc.get("paragraphs_bn", []),
        "blocks": doc.get("blocks", []),
        "authorId": doc.get("author_id"),
        "authorName": doc.get("author_name"),
        "status": doc.get("status", "approved"),
        "references": doc.get("references", []),
        "referenceUrls": doc.get("reference_urls", []),
        "relatedChapterId": doc.get("related_chapter_id", "molbio-ch1"),
        "relatedLabel": doc.get("related_label_en") or doc.get("related_chapter_id", "Chapter"),
        "relatedLabelBn": doc.get("related_label_bn") or doc.get("related_chapter_id", "অধ্যায়"),
        "tags": doc.get("tags_en", []),
        "tagsBn": doc.get("tags_bn", []),
    }
    if doc.get("series") is not None:
        out["series"] = doc["series"]
    if doc.get("html_en") is not None:
        out["htmlEn"] = doc["html_en"]
    if doc.get("html_bn") is not None:
        out["htmlBn"] = doc["html_bn"]
    if doc.get("review_note") is not None:
        out["reviewNote"] = doc["review_note"]
    return out


class BlogStatusBody(BaseModel):
    status: str = "pending"
    reviewNote: str | None = None


@router.get("/api/blogs")
def list_blogs(
    me: dict[str, Any] | None = Depends(get_optional_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    if me and me.get("role") == "admin":
        query: dict[str, Any] = {}
    elif me:
        query = {"$or": [{"status": "approved"}, {"author_id": me["_id"]}]}
    else:
        query = {"status": "approved"}

    rows = list(db["blog_posts"].find(query))
    rows.sort(
        key=lambda r: str(r.get("published_at") or r.get("created_at") or ""),
        reverse=True,
    )
    return {"ok": True, "posts": [_map_blog(r) for r in rows]}


@router.post("/api/blogs")
async def upsert_blog(
    request: Request,
    me: dict[str, Any] = Depends(require_blogger_or_admin),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    post = await request.json()
    slug = str(post.get("id") or "").strip()
    title = str(post.get("title") or "").strip()
    if not slug or not title:
        raise ApiError(400, "Post slug id and title required.")

    raw_cat = post.get("category")
    category = (
        "bioinformatics"
        if raw_cat in ("bioinformatics", "bioinformetrics")
        else "evolution"
    )
    status_val = post.get("status") or ("approved" if me.get("role") == "admin" else "pending")
    now_iso = datetime.now(timezone.utc).isoformat()
    existing = db["blog_posts"].find_one({"_id": slug})
    published_at = (
        existing.get("published_at")
        if existing and existing.get("published_at")
        else (now_iso if status_val == "approved" else None)
    )

    related_ch = str(post.get("relatedChapterId") or "molbio-ch1")
    doc = {
        "_id": slug,
        "author_id": existing.get("author_id", me["_id"]) if existing else me["_id"],
        "author_name": post.get("authorName") or me["display_name"],
        "category": category,
        "series": post.get("series"),
        "status": status_val,
        "review_note": post.get("reviewNote"),
        "read_minutes": max(1, int(post.get("readMinutes") or 4)),
        "title_en": title,
        "title_bn": str(post.get("titleBn") or title),
        "excerpt_en": str(post.get("excerpt") or ""),
        "excerpt_bn": str(post.get("excerptBn") or post.get("excerpt") or ""),
        "paragraphs_en": post.get("paragraphs") or [],
        "paragraphs_bn": post.get("paragraphsBn") or [],
        "html_en": post.get("htmlEn"),
        "html_bn": post.get("htmlBn"),
        "blocks": post.get("blocks") or [],
        "references": post.get("references") or [],
        "reference_urls": post.get("referenceUrls") or [],
        "related_chapter_id": related_ch,
        "related_label_en": str(post.get("relatedLabel") or related_ch),
        "related_label_bn": str(post.get("relatedLabelBn") or related_ch),
        "tags_en": post.get("tags") or [],
        "tags_bn": post.get("tagsBn") or [],
        "published_at": published_at,
        "created_at": existing.get("created_at", now_iso) if existing else now_iso,
        "updated_at": now_iso,
    }
    db["blog_posts"].replace_one({"_id": slug}, doc, upsert=True)
    saved = db["blog_posts"].find_one({"_id": slug})
    return {"ok": True, "post": _map_blog(saved)}


@router.patch("/api/blogs/{slug}/status")
def update_blog_status(
    slug: str,
    body: BlogStatusBody,
    me: dict[str, Any] = Depends(require_admin),
    db: Database = Depends(get_db),
) -> dict[str, bool]:
    if body.status not in ("approved", "pending", "revision_requested", "rejected"):
        raise ApiError(400, "Invalid status.")
    existing = db["blog_posts"].find_one({"_id": slug})
    if not existing:
        raise ApiError(404, "Blog post not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    set_fields: dict[str, Any] = {"status": body.status, "updated_at": now_iso}
    if body.reviewNote is not None:
        set_fields["review_note"] = body.reviewNote
    if body.status == "approved" and not existing.get("published_at"):
        set_fields["published_at"] = now_iso

    db["blog_posts"].update_one({"_id": slug}, {"$set": set_fields})
    db["moderation_logs"].insert_one(
        {
            "actor_id": me["_id"],
            "target_type": "blog",
            "target_id": slug,
            "action": f"status:{body.status}",
            "note": body.reviewNote,
            "created_at": now_iso,
        }
    )
    return {"ok": True}


@router.delete("/api/blogs/{slug}")
def delete_blog(
    slug: str,
    me: dict[str, Any] = Depends(require_user),
    db: Database = Depends(get_db),
) -> dict[str, bool]:
    existing = db["blog_posts"].find_one({"_id": slug})
    if not existing:
        raise ApiError(404, "Blog post not found.")
    if me.get("role") != "admin" and existing.get("author_id") != me["_id"]:
        raise ApiError(403, "Not allowed to delete this post.")
    db["blog_posts"].delete_one({"_id": slug})
    return {"ok": True}
