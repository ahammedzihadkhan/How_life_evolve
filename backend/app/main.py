from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.core.security import ApiError
from app.core.supabase_auth import validate_security_settings
from app.routers import (
    auth,
    blogs_v2,
    chapters_v2,
    compute,
    curriculum,
    health,
    papers_v2,
    posts_v2,
    privacy_v2,
    profiles_v2,
    progress_v2,
    roadmaps_v2,
    social_v2,
    uploads,
)


def _build_csp_header() -> str:
    media_origin = (settings.media_base_url or "").strip().rstrip("/")
    img_sources = ["'self'", "data:", "blob:", "https://i.ytimg.com"]
    media_sources = ["'self'", "blob:"]
    connect_sources = ["'self'"]
    if media_origin:
        img_sources.append(media_origin)
        media_sources.append(media_origin)
    if settings.supabase_url and settings.supabase_url.strip():
        connect_sources.append(settings.supabase_url.strip().rstrip("/"))
    if settings.compute_base_url and settings.compute_base_url.strip():
        connect_sources.append(settings.compute_base_url.strip().rstrip("/"))

    directives = [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'self'",
        "frame-src https://www.youtube-nocookie.com",
        f"img-src {' '.join(img_sources)}",
        f"media-src {' '.join(media_sources)}",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "script-src 'self'",
        f"connect-src {' '.join(connect_sources)}",
    ]
    return "; ".join(directives)


def create_app(
    *,
    pg_session_factory_override: Any | None = None,
    uploads_dir_override: str | Path | None = None,
    seed_on_startup: bool = True,
) -> FastAPI:
    validate_security_settings()
    csp_header = _build_csp_header()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.pg_session_factory = pg_session_factory_override
        app.state.db_engine = "postgres"
        app.state.uploads_dir = str(uploads_dir_override or settings.uploads_dir)
        Path(app.state.uploads_dir).mkdir(parents=True, exist_ok=True)
        (Path(app.state.uploads_dir) / "reels").mkdir(parents=True, exist_ok=True)

        if seed_on_startup and (
            pg_session_factory_override is not None or bool((settings.database_url or "").strip())
        ):
            try:
                from sqlalchemy import func, select
                from app.db.postgres import get_pg_session_factory
                from app.db.sync_roadmaps import sync_roadmaps_to_db
                from app.models.pg_models import Roadmap

                sf = app.state.pg_session_factory or get_pg_session_factory()
                with sf() as pg_session:
                    roadmap_count = int(
                        pg_session.execute(select(func.count(Roadmap.id))).scalar() or 0
                    )
                    if roadmap_count == 0:
                        sync_roadmaps_to_db(pg_session)
                        pg_session.commit()
            except Exception:
                pass

        yield

    app = FastAPI(
        title="How Life Evolves API",
        version="2.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )
    app.add_middleware(GZipMiddleware, minimum_size=500)

    @app.middleware("http")
    async def security_and_cache_headers(request: Request, call_next: Any) -> Any:
        response = await call_next(request)
        response.headers.setdefault("Content-Security-Policy", csp_header)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        if request.url.path.startswith("/assets/"):
            response.headers.setdefault("Cache-Control", "public, max-age=31536000, immutable")
        return response

    @app.exception_handler(ApiError)
    async def api_error_handler(_request: Request, exc: ApiError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"ok": False, "error": exc.message},
        )

    for r in (
        health.router,
        auth.router,
        profiles_v2.router,
        progress_v2.router,
        chapters_v2.router,
        roadmaps_v2.router,
        posts_v2.router,
        social_v2.router,
        blogs_v2.router,
        papers_v2.router,
        privacy_v2.router,
        curriculum.router,
        uploads.router,
        compute.router,
    ):
        app.include_router(r)

    if settings.serve_static_dist:
        dist_dir = Path(settings.static_dist_dir)
        if dist_dir.is_dir():
            app.mount("/", StaticFiles(directory=str(dist_dir), html=True), name="frontend")

            @app.exception_handler(404)
            async def spa_fallback(request: Request, _exc: Any) -> Any:
                if request.url.path.startswith("/api/") or request.url.path.startswith("/uploads/"):
                    return JSONResponse(
                        status_code=404, content={"ok": False, "error": "Not found."}
                    )
                index_file = dist_dir / "index.html"
                if index_file.is_file():
                    return FileResponse(str(index_file))
                return JSONResponse(status_code=404, content={"ok": False, "error": "Not found."})

    return app


app = create_app()
