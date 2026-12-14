from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pymongo.database import Database

from app.config import settings
from app.core.security import ApiError
from app.db.mongo import create_mongo_client, ensure_indexes
from app.db.seed import seed_database
from app.routers import auth, blogs, commons, compute, curriculum, health, progress, social, uploads


def create_app(
    *,
    db_override: Database | None = None,
    db_engine_override: str | None = None,
    uploads_dir_override: str | Path | None = None,
    seed_on_startup: bool = True,
) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if db_override is not None:
            app.state.client = None
            app.state.db = db_override
            app.state.db_engine = db_engine_override or "mongomock"
        else:
            client, engine = create_mongo_client()
            app.state.client = client
            app.state.db = client[settings.mongodb_db_name]
            app.state.db_engine = engine

        app.state.uploads_dir = str(uploads_dir_override or settings.uploads_dir)
        Path(app.state.uploads_dir).mkdir(parents=True, exist_ok=True)

        ensure_indexes(app.state.db)
        if seed_on_startup:
            seed_database(app.state.db)

        try:
            yield
        finally:
            if app.state.client is not None:
                app.state.client.close()

    app = FastAPI(
        title="How Life Evolves API",
        version="0.1.0",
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
    async def add_asset_cache_headers(request: Request, call_next: Any) -> Any:
        response = await call_next(request)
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
        curriculum.router,
        progress.router,
        blogs.router,
        commons.router,
        uploads.router,
        social.router,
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
