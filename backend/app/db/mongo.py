from typing import Any

from fastapi import Request
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database

from app.config import settings


def create_mongo_client(
    uri: str | None = None,
    use_mock: bool | None = None,
) -> tuple[Any, str]:
    resolved_uri = uri if uri is not None else settings.mongodb_uri
    mock_flag = use_mock if use_mock is not None else settings.use_mock_db
    if mock_flag or resolved_uri.startswith("mongomock://"):
        import mongomock

        return mongomock.MongoClient(), "mongomock"
    return MongoClient(resolved_uri, serverSelectionTimeoutMS=5000), "mongodb"


def ensure_indexes(db: Database) -> None:
    db["tracks"].create_index([("sort_order", ASCENDING)])
    db["chapters"].create_index([("track_id", ASCENDING), ("number", ASCENDING)])

    db["users"].create_index([("email", ASCENDING)], unique=True)
    db["users"].create_index([("handle_lower", ASCENDING)], unique=True)

    db["user_progress"].create_index(
        [("user_id", ASCENDING), ("chapter_id", ASCENDING)], unique=True
    )
    db["blog_posts"].create_index([("status", ASCENDING), ("published_at", DESCENDING)])
    db["commons_posts"].create_index([("deleted_at", ASCENDING), ("created_at", DESCENDING)])
    db["reactions"].create_index(
        [
            ("user_id", ASCENDING),
            ("target_type", ASCENDING),
            ("target_id", ASCENDING),
            ("reaction_type", ASCENDING),
        ],
        unique=True,
    )
    db["reactions"].create_index([("target_type", ASCENDING), ("target_id", ASCENDING)])
    db["comments"].create_index([("target_type", ASCENDING), ("target_id", ASCENDING)])
    db["follows"].create_index(
        [("follower_id", ASCENDING), ("following_id", ASCENDING)], unique=True
    )
    db["poll_votes"].create_index([("user_id", ASCENDING), ("poll_id", ASCENDING)], unique=True)
    db["story_views"].create_index([("user_id", ASCENDING), ("story_id", ASCENDING)], unique=True)
    db["moderation_logs"].create_index([("created_at", DESCENDING)])


def get_db(request: Request) -> Database:
    return request.app.state.db
