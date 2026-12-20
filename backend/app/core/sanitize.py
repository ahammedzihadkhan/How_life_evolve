from __future__ import annotations

import re
from typing import Any
from urllib.parse import urlparse

EDITORIAL_ALLOWED_TAGS: set[str] = {
    "p",
    "h2",
    "h3",
    "h4",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "ul",
    "ol",
    "li",
    "blockquote",
    "code",
    "pre",
    "a",
    "img",
    "figure",
    "figcaption",
    "br",
    "hr",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "span",
    "sub",
    "sup",
}

EDITORIAL_ALLOWED_ATTRIBUTES: dict[str, set[str]] = {
    "a": {"href", "title"},
    "img": {"src", "alt", "title"},
}

EDITORIAL_URL_SCHEMES: set[str] = {"http", "https", "mailto"}

EDITORIAL_STRIP_CONTENT_TAGS: set[str] = {
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "svg",
    "math",
    "noscript",
}

# Common spam, crypto, and science-misinformation red flags surfaced for reviewer triage.
FLAGGED_KEYWORD_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("casino", re.compile(r"\bcasino\b", re.IGNORECASE)),
    ("crypto", re.compile(r"\b(?:crypto\s+giveaway|airdrop|free\s+bitcoin)\b", re.IGNORECASE)),
    ("guaranteed-cure", re.compile(r"\b(?:miracle\s+cure|guaranteed\s+cure|100%\s+cure)\b", re.IGNORECASE)),
    ("anti-vax", re.compile(r"\b(?:vaccines?\s+cause\s+autism|microchip\s+vaccine)\b", re.IGNORECASE)),
    ("evolution-hoax", re.compile(r"\bevolution\s+is\s+(?:a\s+)?hoax\b", re.IGNORECASE)),
    ("seo-spam", re.compile(r"\b(?:buy\s+backlinks|payday\s+loan|cheap\s+viagra)\b", re.IGNORECASE)),
    ("click-here-scam", re.compile(r"\b(?:whatsapp\s+me\s+for|telegram\s+@|earn\s+\$\d+\s+daily)\b", re.IGNORECASE)),
)

_TAG_STRIP_RE = re.compile(r"<[^>]+>")
_WS_RE = re.compile(r"\s+")


def sanitize_blog_html(html: str | None) -> str:
    """Sanitize editorial blog HTML using ``nh3`` with a strict tag/attribute allowlist."""
    if not html or not isinstance(html, str):
        return ""
    raw = html.strip()
    if not raw:
        return ""

    import nh3

    return nh3.clean(
        raw,
        tags=EDITORIAL_ALLOWED_TAGS,
        attributes=EDITORIAL_ALLOWED_ATTRIBUTES,
        url_schemes=EDITORIAL_URL_SCHEMES,
        clean_content_tags=EDITORIAL_STRIP_CONTENT_TAGS,
        link_rel="noopener noreferrer",
        strip_comments=True,
    )


def _safe_http_url(url: str | None) -> str:
    if not url or not isinstance(url, str):
        return ""
    val = url.strip()
    if not val:
        return ""
    if val.startswith("/uploads/"):
        return val
    parsed = urlparse(val)
    if parsed.scheme.lower() in ("http", "https") and parsed.netloc:
        return val
    return ""


def sanitize_blog_blocks(blocks: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    """Sanitize structured editorial blog blocks before storing in PostgreSQL."""
    if not blocks or not isinstance(blocks, list):
        return []

    cleaned: list[dict[str, Any]] = []
    for raw_block in blocks[:120]:
        if not isinstance(raw_block, dict):
            continue
        item: dict[str, Any] = {}
        for k, v in raw_block.items():
            key = str(k)
            if isinstance(v, str):
                if key in ("url", "href", "src"):
                    item[key] = _safe_http_url(v)
                elif key in ("html", "htmlEn", "htmlBn", "content"):
                    item[key] = sanitize_blog_html(v)
                else:
                    # Strip tags from plain text fields too as defense in depth.
                    item[key] = _TAG_STRIP_RE.sub("", v)
            elif isinstance(v, list):
                item[key] = [
                    _TAG_STRIP_RE.sub("", el) if isinstance(el, str) else el
                    for el in v[:50]
                ]
            elif isinstance(v, (int, float, bool)) or v is None:
                item[key] = v
            elif isinstance(v, dict):
                item[key] = sanitize_blog_blocks([v])[0] if v else {}
        if item:
            cleaned.append(item)
    return cleaned


def _strip_html_to_text(html: str | None) -> str:
    if not html:
        return ""
    return _WS_RE.sub(" ", _TAG_STRIP_RE.sub(" ", html)).strip()


def _extract_block_text(blocks: list[dict[str, Any]] | None) -> tuple[str, str]:
    en_parts: list[str] = []
    bn_parts: list[str] = []
    if not blocks:
        return "", ""
    for block in blocks:
        if not isinstance(block, dict):
            continue
        for k, v in block.items():
            if not isinstance(v, str) or not v.strip():
                continue
            lk = k.lower()
            if lk.endswith("bn"):
                bn_parts.append(_strip_html_to_text(v))
            elif lk in ("text", "body", "content", "html", "caption", "title", "heading") or lk.endswith("en"):
                en_parts.append(_strip_html_to_text(v))
    return " ".join(en_parts), " ".join(bn_parts)


def analyze_blog_metadata(
    *,
    title_en: str | None,
    title_bn: str | None,
    html_en: str | None,
    html_bn: str | None,
    blocks: list[dict[str, Any]] | None = None,
    references_list: list[Any] | None = None,
) -> dict[str, Any]:
    """Compute reviewer-triage metadata for a blog post."""
    blocks_en, blocks_bn = _extract_block_text(blocks)
    text_en = " ".join(
        p for p in ((title_en or "").strip(), _strip_html_to_text(html_en), blocks_en) if p
    ).strip()
    text_bn = " ".join(
        p for p in ((title_bn or "").strip(), _strip_html_to_text(html_bn), blocks_bn) if p
    ).strip()

    combined = f"{text_en} {text_bn}".strip()
    words = [w for w in _WS_RE.split(combined) if w] if combined else []

    has_refs = False
    if isinstance(references_list, list):
        for ref in references_list:
            if isinstance(ref, str) and ref.strip():
                has_refs = True
                break
            if isinstance(ref, dict) and any(
                isinstance(v, str) and v.strip() for v in ref.values()
            ):
                has_refs = True
                break

    has_en_body = bool((_strip_html_to_text(html_en) or blocks_en).strip())
    has_bn_body = bool((_strip_html_to_text(html_bn) or blocks_bn).strip())
    is_bilingual = bool((title_en or "").strip()) and bool((title_bn or "").strip()) and (
        has_en_body and has_bn_body
    )

    flagged: list[str] = []
    for label, pattern in FLAGGED_KEYWORD_PATTERNS:
        if pattern.search(combined):
            flagged.append(label)

    return {
        "word_count": len(words),
        "has_references": has_refs,
        "is_bilingual": is_bilingual,
        "flagged_keywords": flagged,
    }
