from __future__ import annotations

import json
import re
import secrets
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Request, Response, status
from pydantic import BaseModel
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.config import settings
from app.core.rate_limit import get_rate_limiter
from app.core.security import ApiError, hash_password, sign_token, verify_password
from app.core.supabase_auth import (
    PgUser,
    clear_session_cookie,
    require_pg_user,
    set_session_cookie,
)
from app.db.postgres import get_pg_session
from app.models.pg_models import Profile, UserRole

router = APIRouter(tags=["auth"])

MIN_PASSWORD_LENGTH = 8

_AVATAR_PALETTE = ["#0f766e", "#0284c7", "#d97706", "#e11d48", "#4f46e5"]


class RegisterBody(BaseModel):
    name: str = ""
    email: str = ""
    password: str = ""
    handle: str | None = None
    bio: str | None = None


class LoginBody(BaseModel):
    email: str = ""
    password: str = ""


class DemoBody(BaseModel):
    role: str | None = None
    userId: str | None = None


def _enum_val(val: Any) -> str:
    return str(getattr(val, "value", val))


def _profile_to_actor(profile: Profile, email: str = "") -> dict[str, Any]:
    return {
        "id": str(profile.id),
        "name": profile.display_name,
        "displayName": profile.display_name,
        "handle": f"@{profile.handle}" if profile.handle and not profile.handle.startswith("@") else (profile.handle or ""),
        "rawHandle": profile.handle,
        "bio": profile.bio or "",
        "avatarUrl": profile.avatar_url,
        "avatarColor": profile.avatar_color,
        "email": email,
        "role": _enum_val(profile.role),
        "isVerifiedResearcher": bool(profile.is_verified_researcher),
        "needsOnboarding": not bool(profile.handle),
    }


def _slug_handle(raw: str, fallback: str) -> str:
    base = re.sub(r"[^a-z0-9_]+", "_", raw.strip().lstrip("@").lower()).strip("_")
    if not base:
        base = re.sub(r"[^a-z0-9_]+", "_", fallback.strip().lower()).strip("_") or "learner"
    if len(base) < 3:
        base = f"{base}_bio"
    return base[:36]


@router.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
def register(
    body: RegisterBody,
    request: Request,
    response: Response,
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    """Local dev/test registration writing to ``auth.users`` + ``public.profiles``."""
    name = body.name.strip()
    email = body.email.strip().lower()
    password = body.password

    if not name or not email or len(password) < MIN_PASSWORD_LENGTH:
        raise ApiError(400, f"Name, email, and {MIN_PASSWORD_LENGTH}+ character password required.")

    # shortcut: behind the tunnel every visitor shares one address, so this cap is site-wide there.
    client_ip = request.client.host if request.client else "unknown"
    get_rate_limiter().enforce(f"register:{client_ip}", 30, 3600, "Too many new accounts.")

    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    if dialect == "postgresql":
        existing = session.execute(
            text("SELECT id FROM auth.users WHERE lower(email) = :e LIMIT 1"),
            {"e": email},
        ).scalar_one_or_none()
        if existing is not None:
            raise ApiError(409, "An account with this email already exists.")

    candidate_handle = _slug_handle(body.handle or "", name)
    if (
        session.execute(
            select(Profile.id).where(func.lower(Profile.handle) == candidate_handle.lower())
        ).scalar_one_or_none()
        is not None
    ):
        candidate_handle = f"{candidate_handle[:31]}_{secrets.token_hex(2)}"

    user_uuid = uuid.uuid4()
    pw_hash = hash_password(password)
    now = datetime.now(timezone.utc)
    count = int(session.execute(select(func.count(Profile.id))).scalar() or 0)
    color = _AVATAR_PALETTE[count % len(_AVATAR_PALETTE)]

    if dialect == "postgresql":
        session.execute(
            text(
                "INSERT INTO auth.users (id, email, raw_user_meta_data) "
                "VALUES (:id, :email, CAST(:meta AS jsonb))"
            ),
            {
                "id": user_uuid,
                "email": email,
                "meta": json.dumps({"name": name, "password_hash": pw_hash}),
            },
        )

    profile = session.get(Profile, user_uuid)
    if profile is None:
        profile = Profile(
            id=user_uuid,
            handle=candidate_handle,
            display_name=name,
            bio=(body.bio or "").strip()[:500],
            avatar_color=color,
            role=UserRole.member,
            is_verified_researcher=False,
            created_at=now,
            updated_at=now,
        )
        session.add(profile)
    else:
        profile.handle = candidate_handle
        profile.display_name = name
        profile.bio = (body.bio or "").strip()[:500]
        profile.avatar_color = color
        profile.role = UserRole.member
        profile.updated_at = now

    session.commit()
    session.refresh(profile)

    token = sign_token(str(profile.id), "member")
    set_session_cookie(response, token)
    return {
        "ok": True,
        "token": token,
        "actor": _profile_to_actor(profile, email=email),
    }


@router.post("/api/auth/login")
def login(
    body: LoginBody,
    response: Response,
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    """Local dev/test email/password sign-in backed by Postgres ``auth.users`` + ``profiles``."""
    email = body.email.strip().lower()
    if not email or not body.password:
        raise ApiError(401, "Invalid email or password.")

    get_rate_limiter().enforce(f"login:{email}", 10, 300, "Too many sign-in attempts.")

    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    if dialect != "postgresql":
        raise ApiError(401, "Email/password login requires Supabase Auth or PostgreSQL.")

    row = session.execute(
        text("SELECT id, raw_user_meta_data FROM auth.users WHERE lower(email) = :e LIMIT 1"),
        {"e": email},
    ).mappings().first()
    if not row:
        raise ApiError(401, "Invalid email or password.")

    meta = row["raw_user_meta_data"] or {}
    pw_hash = str(meta.get("password_hash") or "")
    if not pw_hash or not verify_password(body.password, pw_hash):
        raise ApiError(401, "Invalid email or password.")

    profile = session.get(Profile, row["id"])
    if profile is None:
        raise ApiError(401, "Profile not found.")

    role = _enum_val(profile.role)
    token = sign_token(str(profile.id), role)
    set_session_cookie(response, token)
    return {
        "ok": True,
        "token": token,
        "actor": _profile_to_actor(profile, email=email),
    }


@router.post("/api/auth/demo")
def switch_demo(
    body: DemoBody,
    response: Response,
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    if settings.is_production:
        raise ApiError(403, "Demo switch disabled in production.")
    if not settings.allow_demo_switch:
        raise ApiError(403, "Demo switch disabled.")

    profile: Profile | None = None
    if body.userId:
        try:
            profile = session.get(Profile, uuid.UUID(body.userId))
        except ValueError:
            profile = None
    elif body.role in ("member", "reviewer", "admin"):
        profile = session.execute(
            select(Profile)
            .where(Profile.role == UserRole(body.role))
            .order_by(Profile.created_at.asc())
            .limit(1)
        ).scalar_one_or_none()
    if profile is None:
        raise ApiError(404, "No matching starter profile found.")

    role = _enum_val(profile.role)
    token = sign_token(str(profile.id), role)
    set_session_cookie(response, token)
    return {
        "ok": True,
        "token": token,
        "actor": _profile_to_actor(profile),
    }


@router.post("/api/auth/logout")
def logout(response: Response) -> dict[str, bool]:
    clear_session_cookie(response)
    return {"ok": True}


@router.get("/api/auth/me")
def get_me(
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    profile = session.get(Profile, uuid.UUID(me.id))
    if profile is None:
        raise ApiError(404, "Profile not found.")
    return {"ok": True, "actor": _profile_to_actor(profile, email=me.email or "")}


@router.get("/api/profiles")
def list_profiles(session: Session = Depends(get_pg_session)) -> dict[str, Any]:
    rows = session.execute(
        select(Profile).order_by(Profile.created_at.asc()).limit(50)
    ).scalars().all()
    return {
        "ok": True,
        "accounts": [_profile_to_actor(r) for r in rows],
    }
