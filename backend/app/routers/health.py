from fastapi import APIRouter, Depends, Request
from pymongo.database import Database

from app.db.mongo import get_db

router = APIRouter(tags=["health"])


@router.get("/api/health")
def health_check(request: Request, db: Database = Depends(get_db)) -> dict:
    return {
        "ok": True,
        "engine": getattr(request.app.state, "db_engine", "mongodb"),
        "counts": {
            "tracks": db["tracks"].count_documents({}),
            "chapters": db["chapters"].count_documents({}),
            "profiles": db["users"].count_documents({}),
            "blogs": db["blog_posts"].count_documents({}),
            "commons": db["commons_posts"].count_documents({"deleted_at": None}),
        },
    }
