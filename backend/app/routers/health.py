from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.rate_limit import get_rate_limiter
from app.db.postgres import get_pg_session
from app.models.pg_models import BlogPost, Paper, Post, Profile, Roadmap

router = APIRouter(tags=["health"])


@router.get("/api/health")
def health_check(
    request: Request,
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    counts: dict[str, int] = {}
    pg_ok = True
    try:
        counts = {
            "profiles": int(session.execute(select(func.count(Profile.id))).scalar() or 0),
            "roadmaps": int(session.execute(select(func.count(Roadmap.id))).scalar() or 0),
            "posts": int(
                session.execute(
                    select(func.count(Post.id)).where(Post.deleted_at.is_(None))
                ).scalar()
                or 0
            ),
            "blogs": int(session.execute(select(func.count(BlogPost.id))).scalar() or 0),
            "papers": int(session.execute(select(func.count(Paper.id))).scalar() or 0),
        }
    except Exception:
        pg_ok = False

    rl_backend = get_rate_limiter().backend
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    return {
        "ok": pg_ok,
        "engine": getattr(request.app.state, "db_engine", dialect),
        "postgres": {"ok": pg_ok, "dialect": dialect},
        "redis": {"ok": rl_backend == "redis", "backend": rl_backend},
        "counts": counts,
    }
