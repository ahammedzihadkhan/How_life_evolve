from __future__ import annotations

import re
from urllib.parse import parse_qs, urlparse

YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")

_FULL_YT_HOSTS = frozenset({"youtube.com", "www.youtube.com", "m.youtube.com"})
_SHORT_YT_HOSTS = frozenset({"youtu.be"})
_NOCOOKIE_YT_HOSTS = frozenset({"www.youtube-nocookie.com"})
_ALL_ALLOWED_HOSTS = _FULL_YT_HOSTS | _SHORT_YT_HOSTS | _NOCOOKIE_YT_HOSTS


def is_valid_youtube_id(video_id: str | None) -> bool:
    if not video_id or not isinstance(video_id, str):
        return False
    return bool(YOUTUBE_ID_RE.match(video_id))


def extract_youtube_id(raw: str | None) -> str | None:
    """Strictly extract an 11-char YouTube video ID from verified YouTube URLs only.

    Rejects lookalike domains (e.g. ``evil-youtube.com``, ``youtube.com.evil.org``),
    credential-in-URL spoofing (``youtube.com@evil.com``), non-http(s) schemes
    (``javascript:``), and HTML/XSS payloads.
    """
    if not raw or not isinstance(raw, str):
        return None

    candidate = raw.strip()
    if not candidate or len(candidate) > 512:
        return None
    if any(ch in candidate for ch in ("<", ">", '"', "'", "\n", "\r", "\t", " ")):
        return None

    try:
        parsed = urlparse(candidate)
    except Exception:
        return None

    if parsed.scheme.lower() not in ("http", "https"):
        return None
    if parsed.username is not None or parsed.password is not None:
        return None

    host = (parsed.hostname or "").lower()
    if not host or host not in _ALL_ALLOWED_HOSTS:
        return None

    path = parsed.path or ""
    # Reject path traversal or malformed empty segments beyond a leading slash
    segments = [seg for seg in path.split("/") if seg != ""]

    video_id: str | None = None

    if host in _SHORT_YT_HOSTS:
        if len(segments) == 1:
            video_id = segments[0]
    elif host in _NOCOOKIE_YT_HOSTS:
        if len(segments) == 2 and segments[0] == "embed":
            video_id = segments[1]
    elif host in _FULL_YT_HOSTS:
        if path == "/watch" or segments == ["watch"]:
            qs = parse_qs(parsed.query, keep_blank_values=False)
            vals = qs.get("v")
            if vals and len(vals) == 1:
                video_id = vals[0]
        elif len(segments) == 2 and segments[0] in ("shorts", "embed"):
            video_id = segments[1]

    if video_id and YOUTUBE_ID_RE.match(video_id):
        return video_id
    return None


def youtube_embed_url(video_id: str) -> str:
    if not is_valid_youtube_id(video_id):
        raise ValueError("Invalid YouTube video ID.")
    return f"https://www.youtube-nocookie.com/embed/{video_id}"


def youtube_thumbnail_url(video_id: str) -> str:
    if not is_valid_youtube_id(video_id):
        raise ValueError("Invalid YouTube video ID.")
    return f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
