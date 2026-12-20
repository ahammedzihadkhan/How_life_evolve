from __future__ import annotations

import uuid
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import FileResponse

from app.config import settings
from app.core.media import (
    decode_image_data_url,
    save_post_image,
    save_post_reel,
    sniff_video_format,
)
from app.core.security import ApiError
from app.core.supabase_auth import PgUser, require_pg_user

router = APIRouter(tags=["uploads"])

MIME_BY_EXT = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
}


def _get_uploads_dir(request: Request) -> Path:
    configured = getattr(request.app.state, "uploads_dir", settings.uploads_dir)
    path = Path(configured)
    path.mkdir(parents=True, exist_ok=True)
    return path


@router.post("/api/uploads", status_code=status.HTTP_201_CREATED)
async def upload_media(
    request: Request,
    _me: PgUser = Depends(require_pg_user),
) -> dict[str, Any]:
    body = await request.json()
    raw_bytes = decode_image_data_url(str((body or {}).get("dataUrl") or ""))
    uploads_dir = _get_uploads_dir(request)
    if sniff_video_format(raw_bytes) is not None:
        saved = save_post_reel(raw_bytes, uploads_dir=uploads_dir)
    else:
        saved = save_post_image(raw_bytes, uploads_dir=uploads_dir)
    return {"ok": True, "url": saved["url"], "mediaKey": saved["mediaKey"]}


@router.get("/uploads/reels/{filename}")
def serve_reel_upload(filename: str, request: Request) -> FileResponse:
    safe_name = Path(filename).name
    full_path = _get_uploads_dir(request) / "reels" / safe_name
    if not full_path.is_file():
        raise ApiError(404, "File not found.")
    media_type = MIME_BY_EXT.get(full_path.suffix.lower(), "application/octet-stream")
    return FileResponse(
        path=str(full_path),
        media_type=media_type,
        headers={"Cache-Control": "public, max-age=31536000"},
    )


@router.get("/uploads/{filename}")
def serve_upload(filename: str, request: Request) -> FileResponse:
    safe_name = Path(filename).name
    full_path = _get_uploads_dir(request) / safe_name
    if not full_path.is_file():
        raise ApiError(404, "File not found.")
    media_type = MIME_BY_EXT.get(full_path.suffix.lower(), "application/octet-stream")
    return FileResponse(
        path=str(full_path),
        media_type=media_type,
        headers={"Cache-Control": "public, max-age=31536000"},
    )
