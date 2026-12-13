import re
import secrets
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from pymongo import ASCENDING
from pymongo.database import Database

from app.config import settings
from app.core.security import (
    ApiError,
    hash_password,
    profile_to_actor,
    profile_to_public_account,
    require_user,
    sign_token,
    verify_password,
)
from app.db.mongo import get_db
from app.db.seed import default_preferences

router = APIRouter(tags=["auth"])

DEMO_ACCOUNT_IDS = {
    "admin-1",
    "blogger-1",
    "student-1",
    "member-2",
    "member-3",
    "member-4",
}
_AVATAR_PALETTE = ["#0f766e", "#0284c7", "#d97706", "#e11d48", "#4f46e5"]


class RegisterBody(BaseModel):
    name: str = ""
    email: str = ""
    password: str = ""
    role: str = "member"
    handle: str | None = None
    bio: str | None = None


class LoginBody(BaseModel):
    email: str = ""
    password: str = ""


class DemoBody(BaseModel):
    role: str | None = None
    userId: str | None = None


@router.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
def register(body: RegisterBody, db: Database = Depends(get_db)) -> dict[str, Any]:
    name = body.name.strip()
    email = body.email.strip().lower()
    password = body.password
    role = "blogger" if body.role == "blogger" else "member"

    if not name or not email or len(password) < 4:
        raise ApiError(400, "Name, email, and 4+ char password required.")

    if db["users"].find_one({"email": email}):
        raise ApiError(409, "An account with this email already exists.")

    raw_handle = (body.handle or "").strip().lstrip("@")
    slug_base = re.sub(r"[^a-z0-9]+", "_", raw_handle.lower()).strip("_")
    if not slug_base:
        slug_base = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_") or "member"
    clean_handle = f"@{slug_base}"
    if db["users"].find_one({"handle_lower": clean_handle.lower()}):
        clean_handle = f"{clean_handle}_{secrets.token_hex(2)}"

    user_id = f"user-{uuid.uuid4().hex[:12]}"
    bio = (body.bio or "").strip() or "Learning evolution through interactive memes & simulations."
    profile_count = db["users"].count_documents({})
    avatar_color = _AVATAR_PALETTE[profile_count % len(_AVATAR_PALETTE)]
    now_iso = datetime.now(timezone.utc).isoformat()

    doc = {
        "_id": user_id,
        "email": email,
        "password_hash": hash_password(password),
        "handle": clean_handle,
        "handle_lower": clean_handle.lower(),
        "display_name": name,
        "bio": bio,
        "avatar_url": None,
        "avatar_color": avatar_color,
        "role": role,
        "preferences": default_preferences(),
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    db["users"].insert_one(doc)
    token = sign_token(user_id, role)
    return {
        "ok": True,
        "token": token,
        "actor": profile_to_actor(doc),
        "account": profile_to_public_account(doc),
    }


@router.post("/api/auth/login")
def login(body: LoginBody, db: Database = Depends(get_db)) -> dict[str, Any]:
    email = body.email.strip().lower()
    row = db["users"].find_one({"email": email})
    if not row or not verify_password(body.password, row.get("password_hash", "")):
        raise ApiError(401, "Invalid email or password.")
    token = sign_token(row["_id"], row.get("role", "member"))
    return {"ok": True, "token": token, "actor": profile_to_actor(row)}


@router.post("/api/auth/demo")
def switch_demo(body: DemoBody, db: Database = Depends(get_db)) -> dict[str, Any]:
    if settings.app_env == "production" and not settings.allow_demo_switch:
        raise ApiError(403, "Demo switch disabled in production.")

    row = None
    if body.userId and body.userId in DEMO_ACCOUNT_IDS:
        row = db["users"].find_one({"_id": body.userId})
    elif body.role:
        row = db["users"].find_one(
            {"role": body.role, "_id": {"$in": list(DEMO_ACCOUNT_IDS)}},
            sort=[("created_at", ASCENDING)],
        )
    if not row:
        raise ApiError(404, "Starter demo profile not found.")
    token = sign_token(row["_id"], row.get("role", "member"))
    return {"ok": True, "token": token, "actor": profile_to_actor(row)}


@router.post("/api/auth/logout")
def logout() -> dict[str, bool]:
    return {"ok": True}


@router.get("/api/auth/me")
def get_me(me: dict[str, Any] = Depends(require_user)) -> dict[str, Any]:
    return {"ok": True, "actor": profile_to_actor(me)}


@router.get("/api/profiles")
def list_profiles(db: Database = Depends(get_db)) -> dict[str, Any]:
    rows = db["users"].find({}, sort=[("created_at", ASCENDING)])
    return {"ok": True, "accounts": [profile_to_public_account(r) for r in rows]}
