import base64
import re
import uuid
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import FileResponse

from app.config import settings
from app.core.security import ApiError, require_user

router = APIRouter(tags=["uploads"])

MAX_UPLOAD_BYTES = 15 * 1024 * 1024

ALLOWED_UPLOAD_MIMES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/webm": "webm",
}

MIME_BY_EXT = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
}

_DATA_URL_RE = re.compile(r"^data:([^;]+);base64,([A-Za-z0-9+/=\s]+)$")


def _get_uploads_dir(request: Request) -> Path:
    configured = getattr(request.app.state, "uploads_dir", settings.uploads_dir)
    path = Path(configured)
    path.mkdir(parents=True, exist_ok=True)
    return path


@router.post("/api/uploads", status_code=status.HTTP_201_CREATED)
async def upload_media(
    request: Request,
    me: dict[str, Any] = Depends(require_user),
) -> dict[str, Any]:
    body = await request.json()
    data_url = str(body.get("dataUrl") or "")
    match = _DATA_URL_RE.match(data_url)
    if not match:
        raise ApiError(400, "Invalid base64 data URL.")

    mime = match.group(1).lower().strip()
    ext = ALLOWED_UPLOAD_MIMES.get(mime)
    if not ext:
        raise ApiError(415, "Unsupported media file type.")

    try:
        raw_bytes = base64.b64decode(match.group(2), validate=True)
    except Exception as exc:
        raise ApiError(400, "Invalid base64 payload.") from exc

    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise ApiError(413, "File exceeds 15 MB limit.")

    uploads_dir = _get_uploads_dir(request)
    filename = f"{str(me['_id'])[:12]}-{uuid.uuid4().hex[:10]}.{ext}"
    (uploads_dir / filename).write_bytes(raw_bytes)
    return {"ok": True, "url": f"/uploads/{filename}"}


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
