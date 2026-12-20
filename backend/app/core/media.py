from __future__ import annotations

import base64
import io
import re
import subprocess
import uuid
from pathlib import Path
from typing import Any

from app.config import settings
from app.core.security import ApiError

MAX_POST_IMAGE_BYTES = 5 * 1024 * 1024
MAX_REEL_BYTES = 50 * 1024 * 1024
MAX_REEL_SECONDS = 60.0
MAX_IMAGE_PIXELS = 25_000_000
_DATA_URL_RE = re.compile(r"^data:([^;]+);base64,([A-Za-z0-9+/=\s]+)$")


def sniff_image_format(raw_bytes: bytes) -> str | None:
    """Detect supported raster image type strictly from magic bytes."""
    if len(raw_bytes) < 12:
        return None
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if raw_bytes[:6] in (b"GIF87a", b"GIF89a"):
        return "gif"
    if raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        return "webp"
    return None


def sniff_video_format(raw_bytes: bytes) -> tuple[str, str] | None:
    """Detect MP4 or WebM strictly from magic bytes.

    Returns ``(ext, mime_type)`` or ``None`` if unsupported.
    """
    if len(raw_bytes) < 12:
        return None
    # ISO BMFF / MP4: bytes 4..8 are b"ftyp"
    if raw_bytes[4:8] == b"ftyp":
        return "mp4", "video/mp4"
    # Matroska / WebM EBML header
    if raw_bytes.startswith(b"\x1a\x45\xdf\xa3"):
        return "webm", "video/webm"
    return None


def decode_image_data_url(data_url: str) -> bytes:
    match = _DATA_URL_RE.match((data_url or "").strip())
    if not match:
        raise ApiError(400, "Invalid base64 data URL.")
    try:
        return base64.b64decode(match.group(2), validate=True)
    except Exception as exc:
        raise ApiError(400, "Invalid base64 payload.") from exc


def reencode_to_webp_strip_exif(
    raw_bytes: bytes,
    *,
    max_bytes: int = MAX_POST_IMAGE_BYTES,
    quality: int = 84,
) -> tuple[bytes, int, int]:
    """Validate magic bytes, re-encode image to WebP, and strip all EXIF metadata."""
    if not raw_bytes:
        raise ApiError(400, "Empty image upload.")
    if len(raw_bytes) > max_bytes:
        limit_mb = max(1, max_bytes // (1024 * 1024))
        raise ApiError(413, f"Image exceeds {limit_mb} MB limit.")

    detected = sniff_image_format(raw_bytes)
    if detected is None:
        raise ApiError(
            415,
            "Unsupported image format. Only JPEG, PNG, WebP, and GIF images are allowed.",
        )

    from PIL import Image, ImageOps, UnidentifiedImageError

    Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            transposed = ImageOps.exif_transpose(img)
            if transposed.mode in ("RGBA", "LA") or (
                transposed.mode == "P" and "transparency" in transposed.info
            ):
                clean = transposed.convert("RGBA")
            else:
                clean = transposed.convert("RGB")

            # Construct a fresh Image from raw pixel bytes so zero EXIF/ICC/text chunks remain.
            stripped = Image.frombytes(clean.mode, clean.size, clean.tobytes())

            out = io.BytesIO()
            stripped.save(out, format="WEBP", quality=quality, method=4)
            return out.getvalue(), int(stripped.size[0]), int(stripped.size[1])
    except UnidentifiedImageError as exc:
        raise ApiError(415, "Invalid or corrupted image file.") from exc
    except Image.DecompressionBombError as exc:
        raise ApiError(413, "Image dimensions exceed safety limits.") from exc
    except ApiError:
        raise
    except Exception as exc:
        raise ApiError(400, "Could not process image upload.") from exc


def _probe_video_duration_seconds(video_path: Path) -> float | None:
    """Use ``ffprobe`` when available to inspect video duration."""
    try:
        proc = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                str(video_path),
            ],
            capture_output=True,
            text=True,
            timeout=10,
            check=True,
        )
        val = float((proc.stdout or "").strip())
        return val if val >= 0 else None
    except Exception:
        return None


def public_media_url(relative_path: str) -> str:
    base = (settings.media_base_url or "").strip().rstrip("/")
    if base:
        return f"{base}/{relative_path.lstrip('/')}"
    return relative_path


def save_post_image(
    raw_bytes: bytes,
    *,
    uploads_dir: str | Path,
) -> dict[str, Any]:
    """Process an uploaded meme/post image and persist it as stripped WebP."""
    webp_bytes, width, height = reencode_to_webp_strip_exif(raw_bytes)
    target_dir = Path(uploads_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    filename = f"post-{uuid.uuid4().hex}.webp"
    (target_dir / filename).write_bytes(webp_bytes)

    return {
        "mediaKey": f"posts/{filename}",
        "url": public_media_url(f"/uploads/{filename}"),
        "width": width,
        "height": height,
        "contentType": "image/webp",
        "sizeBytes": len(webp_bytes),
    }


def save_post_reel(
    raw_bytes: bytes,
    *,
    uploads_dir: str | Path,
) -> dict[str, Any]:
    """Validate MP4/WebM reel by magic bytes (<=50 MB, <=60s) and store under ``reels/``."""
    if not raw_bytes:
        raise ApiError(400, "Empty video upload.")
    if len(raw_bytes) > MAX_REEL_BYTES:
        raise ApiError(413, "Reel video exceeds 50 MB limit.")

    detected = sniff_video_format(raw_bytes)
    if detected is None:
        raise ApiError(415, "Unsupported video format. Only MP4 and WebM reels are allowed.")
    ext, mime_type = detected

    target_dir = Path(uploads_dir) / "reels"
    target_dir.mkdir(parents=True, exist_ok=True)

    filename = f"reel-{uuid.uuid4().hex}.{ext}"
    full_path = target_dir / filename
    full_path.write_bytes(raw_bytes)

    duration = _probe_video_duration_seconds(full_path)
    if duration is not None and duration > MAX_REEL_SECONDS:
        full_path.unlink(missing_ok=True)
        raise ApiError(400, f"Reel video exceeds {int(MAX_REEL_SECONDS)} second limit.")

    return {
        "mediaKey": f"reels/{filename}",
        "url": public_media_url(f"/uploads/reels/{filename}"),
        "contentType": mime_type,
        "sizeBytes": len(raw_bytes),
        "durationSeconds": round(duration, 2) if duration is not None else None,
    }
