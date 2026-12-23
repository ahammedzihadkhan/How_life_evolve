from __future__ import annotations

from dataclasses import dataclass, field
from functools import lru_cache
from typing import Any
from uuid import UUID

import jwt
from fastapi import Depends, Request, Response
from jwt import PyJWKClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import DEV_JWT_SECRET, settings
from app.core.security import ApiError
from app.db.postgres import get_pg_session
from app.models.pg_models import Profile

SESSION_COOKIE_NAMES = ("sb-access-token", "hle_session")
ALLOWED_ROLES = ("member", "reviewer", "admin")
_ASYMMETRIC_ALGS = {"RS256", "RS384", "RS512", "ES256", "ES384", "ES512", "PS256", "EdDSA"}


@dataclass
class PgUser:
    id: str
    email: str | None = None
    handle: str | None = None
    display_name: str | None = None
    role: str = "member"
    is_verified_researcher: bool = False
    token_claims: dict[str, Any] = field(default_factory=dict)
    profile: Profile | None = None


@lru_cache(maxsize=8)
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True, lifespan=300)


def clear_jwks_cache() -> None:
    _get_jwk_client.cache_clear()


def extract_token(request: Request) -> str | None:
    """Extract JWT from Authorization Bearer header or httpOnly session cookies."""
    auth_header = request.headers.get("authorization", "")
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        if token:
            return token

    for cookie_name in SESSION_COOKIE_NAMES:
        cookie_val = request.cookies.get(cookie_name)
        if cookie_val and cookie_val.strip():
            return cookie_val.strip()

    return None


def set_session_cookie(
    response: Response,
    token: str,
    *,
    cookie_name: str = "hle_session",
    max_age: int = 60 * 60 * 24 * 7,
) -> None:
    response.set_cookie(
        key=cookie_name,
        value=token,
        max_age=max_age,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    for cookie_name in SESSION_COOKIE_NAMES:
        response.delete_cookie(key=cookie_name, path="/")


def validate_security_settings() -> None:
    """Enforce production security invariants on startup."""
    if settings.is_production:
        # Triggers ValueError if CORS_ORIGINS is '*' or empty or contains '*'.
        _ = settings.cors_origin_list
        # This secret signs logins, so a known or short one lets anyone sign in as admin.
        if settings.jwt_secret == DEV_JWT_SECRET or len(settings.jwt_secret) < 32:
            raise ValueError("JWT_SECRET must be a private value of 32+ characters in production.")


def decode_supabase_jwt(
    token: str,
    *,
    jwk_client: PyJWKClient | None = None,
) -> dict[str, Any] | None:
    """Verify a Supabase JWT via JWKS (RS/ES/PS/EdDSA) or HS256 secret fallback."""
    if not token:
        return None

    try:
        header = jwt.get_unverified_header(token)
    except jwt.PyJWTError:
        return None

    alg = str(header.get("alg") or "").upper()
    payload: dict[str, Any] | None = None

    if alg in _ASYMMETRIC_ALGS:
        jwks_url = settings.effective_supabase_jwks_url()
        client = jwk_client or (_get_jwk_client(jwks_url) if jwks_url else None)
        if client is None:
            return None
        try:
            signing_key = client.get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                options={"verify_aud": False, "verify_exp": True},
            )
        except Exception:
            return None
    elif alg == "HS256":
        secrets_to_try: list[str] = []
        if settings.supabase_jwt_secret and settings.supabase_jwt_secret.strip():
            secrets_to_try.append(settings.supabase_jwt_secret.strip())
        # Allow local dev/test HS256 fallback with jwt_secret outside production.
        if not settings.is_production and settings.jwt_secret:
            if settings.jwt_secret not in secrets_to_try:
                secrets_to_try.append(settings.jwt_secret)

        for secret in secrets_to_try:
            try:
                payload = jwt.decode(
                    token,
                    secret,
                    algorithms=["HS256"],
                    options={"verify_aud": False, "verify_exp": True},
                )
                break
            except jwt.PyJWTError:
                continue
    else:
        return None

    if not isinstance(payload, dict):
        return None

    sub = payload.get("sub")
    if not isinstance(sub, str) or not sub.strip():
        return None

    return payload


def _parse_uuid(value: str) -> UUID | None:
    try:
        return UUID(str(value))
    except (ValueError, TypeError, AttributeError):
        return None


def _role_value(raw_role: Any) -> str:
    if raw_role is None:
        return "member"
    val = getattr(raw_role, "value", raw_role)
    s = str(val).strip().lower()
    return s if s in ALLOWED_ROLES else "member"


def get_current_pg_user_optional(
    request: Request,
    session: Session = Depends(get_pg_session),
) -> PgUser | None:
    token = extract_token(request)
    if not token:
        return None

    claims = decode_supabase_jwt(token)
    if not claims:
        return None

    user_uuid = _parse_uuid(str(claims["sub"]))
    if user_uuid is None:
        return None

    profile = session.execute(
        select(Profile).where(Profile.id == user_uuid)
    ).scalar_one_or_none()

    if profile is None:
        return None

    role = _role_value(getattr(profile, "role", "member"))
    return PgUser(
        id=str(profile.id),
        email=claims.get("email") or getattr(profile, "email", None),
        handle=getattr(profile, "handle", None),
        display_name=getattr(profile, "display_name", None),
        role=role,
        is_verified_researcher=bool(getattr(profile, "is_verified_researcher", False)),
        token_claims=claims,
        profile=profile,
    )


def require_pg_user(
    user: PgUser | None = Depends(get_current_pg_user_optional),
) -> PgUser:
    if user is None:
        raise ApiError(401, "Sign in required.")
    return user


def require_reviewer_or_admin(
    user: PgUser = Depends(require_pg_user),
) -> PgUser:
    if user.role not in ("reviewer", "admin"):
        raise ApiError(403, "Reviewer or admin role required.")
    return user


def require_pg_admin(
    user: PgUser = Depends(require_pg_user),
) -> PgUser:
    if user.role != "admin":
        raise ApiError(403, "Admin access required.")
    return user
