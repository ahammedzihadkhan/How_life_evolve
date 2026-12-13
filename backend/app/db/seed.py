import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from pymongo.database import Database

from app.config import settings
from app.core.security import hash_password


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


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


def seed_database(
    db: Database,
    snapshot_path: str | Path | None = None,
    force: bool = False,
) -> dict[str, int]:
    path = Path(snapshot_path or settings.seed_snapshot_path)
    if not path.exists():
        raise FileNotFoundError(f"Seed snapshot not found at {path}")

    snapshot = json.loads(path.read_text(encoding="utf-8"))
    now = _now_iso()

    # 1. Seed Tracks
    if force or db["tracks"].count_documents({}) == 0:
        for track in snapshot.get("tracks", []):
            doc = {**track, "updated_at": now}
            db["tracks"].replace_one({"_id": track["_id"]}, doc, upsert=True)

    # 2. Seed Chapters
    if force or db["chapters"].count_documents({}) == 0:
        for ch in snapshot.get("chapters", []):
            doc = {**ch, "updated_at": now}
            db["chapters"].replace_one({"_id": ch["_id"]}, doc, upsert=True)

    # 3. Seed Starter Demo Profiles
    if force or db["users"].count_documents({}) == 0:
        for acc in snapshot.get("profiles", []):
            existing = db["users"].find_one({"_id": acc["id"]})
            if existing and not force:
                continue
            doc = {
                "_id": acc["id"],
                "email": acc["email"].lower(),
                "password_hash": hash_password(acc["password"]),
                "handle": acc["handle"],
                "handle_lower": acc["handle"].lower(),
                "display_name": acc["name"],
                "bio": acc.get("bio", ""),
                "avatar_url": None,
                "avatar_color": acc.get("avatarColor", "#0f766e"),
                "role": acc.get("role", "member"),
                "preferences": default_preferences(),
                "created_at": acc.get("createdAt", now),
                "updated_at": now,
            }
            db["users"].replace_one({"_id": acc["id"]}, doc, upsert=True)

    # 4. Seed Blog Posts
    if force or db["blog_posts"].count_documents({}) == 0:
        for post in snapshot.get("blogs", []):
            if not force and db["blog_posts"].find_one({"_id": post["_id"]}):
                continue
            db["blog_posts"].replace_one({"_id": post["_id"]}, dict(post), upsert=True)

    # 5. Seed EvoCommons Posts
    if force or db["commons_posts"].count_documents({}) == 0:
        for cp in snapshot.get("commons", []):
            if not force and db["commons_posts"].find_one({"_id": cp["_id"]}):
                continue
            db["commons_posts"].replace_one({"_id": cp["_id"]}, dict(cp), upsert=True)

    # 6. Seed Starter Comments
    if force or db["comments"].count_documents({}) == 0:
        for cmt in snapshot.get("comments", []):
            if not force and db["comments"].find_one({"_id": cmt["_id"]}):
                continue
            db["comments"].replace_one({"_id": cmt["_id"]}, dict(cmt), upsert=True)

    return {
        "tracks": db["tracks"].count_documents({}),
        "chapters": db["chapters"].count_documents({}),
        "profiles": db["users"].count_documents({}),
        "blogs": db["blog_posts"].count_documents({}),
        "commons": db["commons_posts"].count_documents({"deleted_at": None}),
    }
