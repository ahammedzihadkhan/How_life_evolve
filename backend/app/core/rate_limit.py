from __future__ import annotations

import math
import time
from datetime import datetime, timezone
from threading import Lock
from typing import Any

from app.config import settings
from app.core.security import ApiError

# Default rate-limit windows (seconds) and caps
POST_BURST_LIMIT = 5
POST_BURST_WINDOW = 60
NEW_ACCOUNT_DAYS = 7
NEW_ACCOUNT_DAILY_POST_LIMIT = 10
ESTABLISHED_DAILY_POST_LIMIT = 60
DAILY_WINDOW = 86400

COMMENT_BURST_LIMIT = 15
COMMENT_BURST_WINDOW = 60

REPORT_BURST_LIMIT = 10
REPORT_BURST_WINDOW = 60


class RateLimiter:
    """Redis-backed fixed-window rate limiter with thread-safe in-memory fallback."""

    def __init__(self, redis_url: str | None = None) -> None:
        self._redis_url = (redis_url or "").strip() or None
        self._redis_client: Any | None = None
        self._redis_init_attempted = False
        self._lock = Lock()
        self._memory: dict[str, tuple[int, float]] = {}

    def _get_redis(self) -> Any | None:
        if self._redis_client is not None:
            return self._redis_client
        if not self._redis_url:
            return None
        if self._redis_init_attempted:
            return None
        with self._lock:
            if self._redis_client is not None:
                return self._redis_client
            if self._redis_init_attempted:
                return None
            self._redis_init_attempted = True
            try:
                import redis

                client = redis.Redis.from_url(
                    self._redis_url,
                    decode_responses=True,
                    socket_connect_timeout=1.5,
                    socket_timeout=1.5,
                )
                client.ping()
                self._redis_client = client
            except Exception:
                self._redis_client = None
        return self._redis_client

    @property
    def backend(self) -> str:
        return "redis" if self._get_redis() is not None else "memory"

    def check(self, key: str, limit: int, window_seconds: int) -> tuple[bool, int]:
        """Increment ``key`` in the current window.

        Returns ``(allowed, retry_after_seconds)``.
        """
        namespaced = f"hle:rl:{key}"
        client = self._get_redis()
        if client is not None:
            try:
                pipe = client.pipeline(transaction=True)
                pipe.incr(namespaced)
                pipe.ttl(namespaced)
                count, ttl = pipe.execute()
                count = int(count)
                ttl = int(ttl)
                if ttl < 0:
                    client.expire(namespaced, window_seconds)
                    ttl = window_seconds
                if count > limit:
                    return False, max(1, ttl)
                return True, 0
            except Exception:
                # Fall through to in-memory limiter if Redis drops momentarily.
                pass

        now = time.monotonic()
        with self._lock:
            count, expires_at = self._memory.get(namespaced, (0, 0.0))
            if now >= expires_at:
                count = 1
                expires_at = now + window_seconds
            else:
                count += 1
            self._memory[namespaced] = (count, expires_at)
            if count > limit:
                return False, max(1, math.ceil(expires_at - now))
            return True, 0

    def enforce(self, key: str, limit: int, window_seconds: int, message: str) -> None:
        allowed, retry_after = self.check(key, limit, window_seconds)
        if not allowed:
            raise ApiError(429, f"{message} Try again in {retry_after}s.")

    def reset_memory(self) -> None:
        with self._lock:
            self._memory.clear()


_default_limiter_lock = Lock()
_default_limiter: RateLimiter | None = None


def get_rate_limiter() -> RateLimiter:
    global _default_limiter
    if _default_limiter is None:
        with _default_limiter_lock:
            if _default_limiter is None:
                _default_limiter = RateLimiter(redis_url=settings.redis_url)
    return _default_limiter


def reset_rate_limiter() -> None:
    global _default_limiter
    with _default_limiter_lock:
        if _default_limiter is not None:
            _default_limiter.reset_memory()
        _default_limiter = None


def is_new_account(created_at: datetime | None, *, days: int = NEW_ACCOUNT_DAYS) -> bool:
    if created_at is None:
        return True
    now = datetime.now(timezone.utc)
    ts = created_at if created_at.tzinfo is not None else created_at.replace(tzinfo=timezone.utc)
    return (now - ts).total_seconds() < days * 86400


def enforce_post_limit(
    user_id: str,
    account_created_at: datetime | None = None,
    *,
    limiter: RateLimiter | None = None,
) -> None:
    rl = limiter or get_rate_limiter()
    rl.enforce(
        f"post:burst:{user_id}",
        limit=POST_BURST_LIMIT,
        window_seconds=POST_BURST_WINDOW,
        message="Posting too quickly.",
    )
    daily_cap = (
        NEW_ACCOUNT_DAILY_POST_LIMIT
        if is_new_account(account_created_at)
        else ESTABLISHED_DAILY_POST_LIMIT
    )
    label = (
        f"New accounts are limited to {daily_cap} posts per day."
        if is_new_account(account_created_at)
        else f"Daily post limit ({daily_cap}) reached."
    )
    rl.enforce(
        f"post:daily:{user_id}",
        limit=daily_cap,
        window_seconds=DAILY_WINDOW,
        message=label,
    )


def enforce_comment_limit(user_id: str, *, limiter: RateLimiter | None = None) -> None:
    rl = limiter or get_rate_limiter()
    rl.enforce(
        f"comment:burst:{user_id}",
        limit=COMMENT_BURST_LIMIT,
        window_seconds=COMMENT_BURST_WINDOW,
        message="Commenting too quickly.",
    )


def enforce_report_limit(user_id: str, *, limiter: RateLimiter | None = None) -> None:
    rl = limiter or get_rate_limiter()
    rl.enforce(
        f"report:burst:{user_id}",
        limit=REPORT_BURST_LIMIT,
        window_seconds=REPORT_BURST_WINDOW,
        message="Submitting reports too quickly.",
    )
