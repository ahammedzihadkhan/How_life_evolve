from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from fastapi import Depends, Request
from pymongo.database import Database

from app.config import settings
from app.db.mongo import get_db

_hasher = PasswordHasher()
_JWT_ALG = "HS256"
_TOKEN_TTL_DAYS = 14


class ApiError(Exception):
    def __init__(self, status_code: int, message: str) -> None:
        self.status_code = status_code
        self.message = message
        super().__init__(message)


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, stored_hash: str) -> bool:
    if not password or not stored_hash:
        return False
    try:
        return _hasher.verify(stored_hash, password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def sign_token(user_id: str, role: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "userId": user_id,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(days=_TOKEN_TTL_DAYS)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=_JWT_ALG)


def verify_token(token: str) -> dict[str, Any] | None:
    if not token:
        return None
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[_JWT_ALG])
        if not isinstance(payload.get("userId"), str):
            return None
        return payload
    except jwt.PyJWTError:
        return None


def _extract_bearer_token(request: Request) -> str | None:
    header = request.headers.get("authorization", "")
    if not header.lower().startswith("bearer "):
        return None
    token = header[7:].strip()
    return token or None


def profile_to_actor(user_doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": user_doc["_id"],
        "name": user_doc["display_name"],
        "handle": user_doc["handle"],
        "bio": user_doc.get("bio", ""),
        "avatarColor": user_doc.get("avatar_color", "#0f766e"),
        "email": user_doc["email"],
        "role": user_doc.get("role", "member"),
    }


def profile_to_public_account(user_doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": user_doc["_id"],
        "name": user_doc["display_name"],
        "handle": user_doc["handle"],
        "bio": user_doc.get("bio", ""),
        "avatarColor": user_doc.get("avatar_color", "#0f766e"),
        "email": user_doc["email"],
        "password": "",
        "role": user_doc.get("role", "member"),
        "createdAt": str(user_doc.get("created_at", ""))[:10],
    }


def get_optional_user(
    request: Request,
    db: Database = Depends(get_db),
) -> dict[str, Any] | None:
    token = _extract_bearer_token(request)
    if not token:
        return None
    payload = verify_token(token)
    if not payload:
        return None
    return db["users"].find_one({"_id": payload["userId"]})


def require_user(
    user: dict[str, Any] | None = Depends(get_optional_user),
) -> dict[str, Any]:
    if not user:
        raise ApiError(401, "Sign in required.")
    return user


def require_blogger_or_admin(
    user: dict[str, Any] = Depends(require_user),
) -> dict[str, Any]:
    if user.get("role") not in ("blogger", "admin"):
        raise ApiError(403, "Blogger or admin role required.")
    return user


def require_admin(
    user: dict[str, Any] = Depends(require_user),
) -> dict[str, Any]:
    if user.get("role") != "admin":
        raise ApiError(403, "Admin access required.")
    return user
