from __future__ import annotations

import os
from collections.abc import Generator
from threading import Lock
from typing import Any

from fastapi import Request
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings


class Base(DeclarativeBase):
    """Shared SQLAlchemy 2 declarative base for all PostgreSQL ORM models."""


def normalize_database_url(raw_url: str | None) -> str:
    """Normalize Postgres DSNs to use the psycopg v3 SQLAlchemy driver."""
    url = (raw_url or "").strip()
    if not url:
        return ""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def create_pg_engine(database_url: str | None = None, *, echo: bool = False) -> Engine:
    """Create a SQLAlchemy 2 engine for PostgreSQL (or SQLite for unit tests)."""
    resolved = normalize_database_url(
        database_url if database_url is not None else getattr(settings, "database_url", None) or os.getenv("DATABASE_URL")
    )
    if not resolved:
        raise RuntimeError(
            "DATABASE_URL is not configured. Set DATABASE_URL in backend/.env or environment."
        )

    if resolved.startswith("sqlite"):
        kwargs: dict[str, Any] = {
            "echo": echo,
            "future": True,
            "connect_args": {"check_same_thread": False},
            "execution_options": {"schema_translate_map": {"public": None}},
        }
        if resolved in ("sqlite://", "sqlite:///:memory:"):
            kwargs["poolclass"] = StaticPool
        return create_engine(resolved, **kwargs)

    return create_engine(
        resolved,
        echo=echo,
        future=True,
        pool_pre_ping=True,
        pool_size=int(os.getenv("PG_POOL_SIZE", "5")),
        max_overflow=int(os.getenv("PG_MAX_OVERFLOW", "10")),
    )


def create_session_factory(engine: Engine) -> sessionmaker[Session]:
    """Create a configured SQLAlchemy 2 sessionmaker bound to ``engine``."""
    return sessionmaker(bind=engine, class_=Session, autoflush=False, autocommit=False, expire_on_commit=False)


_engine_lock = Lock()
_default_engine: Engine | None = None
_default_session_factory: sessionmaker[Session] | None = None


def get_pg_engine() -> Engine:
    """Lazily initialize and return the process-wide SQLAlchemy engine."""
    global _default_engine, _default_session_factory
    if _default_engine is None:
        with _engine_lock:
            if _default_engine is None:
                _default_engine = create_pg_engine()
                _default_session_factory = create_session_factory(_default_engine)
    return _default_engine


def get_pg_session_factory() -> sessionmaker[Session]:
    """Lazily initialize and return the process-wide SQLAlchemy sessionmaker."""
    global _default_session_factory
    if _default_session_factory is None:
        engine = get_pg_engine()
        with _engine_lock:
            if _default_session_factory is None:
                _default_session_factory = create_session_factory(engine)
    return _default_session_factory


def dispose_pg_engine() -> None:
    """Dispose the process-wide engine (used on FastAPI shutdown or in tests)."""
    global _default_engine, _default_session_factory
    with _engine_lock:
        if _default_engine is not None:
            _default_engine.dispose()
        _default_engine = None
        _default_session_factory = None


def get_pg_session(request: Request) -> Generator[Session, None, None]:
    """FastAPI dependency yielding a SQLAlchemy 2 Session.

    Uses ``request.app.state.pg_session_factory`` if overridden by the app/tests,
    otherwise falls back to the lazy process-wide session factory.
    """
    factory: sessionmaker[Session] | None = getattr(
        request.app.state, "pg_session_factory", None
    )
    if factory is None:
        factory = get_pg_session_factory()

    session = factory()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def check_pg_health(engine: Engine | None = None) -> dict[str, Any]:
    """Execute a lightweight ``SELECT 1`` health probe against PostgreSQL."""
    target = engine
    if target is None:
        raw_url = getattr(settings, "database_url", None) or os.getenv("DATABASE_URL")
        if not raw_url:
            return {"ok": False, "configured": False, "error": "DATABASE_URL not configured"}
        target = get_pg_engine()

    try:
        with target.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"ok": True, "configured": True, "dialect": target.dialect.name}
    except Exception as exc:
        return {"ok": False, "configured": True, "error": str(exc)}
