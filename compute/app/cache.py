from __future__ import annotations

import hashlib
import json
import math
import os
import time
from threading import Lock
from typing import Any


def canonical_cache_key(endpoint: str, params: dict[str, Any], seed: int | None = None) -> str:
    """Compute deterministic cache key: ``sha256(endpoint + canonical_json(params) + seed)``."""
    payload = json.dumps(params, sort_keys=True, separators=(",", ":"), default=str)
    seed_part = "" if seed is None else str(seed)
    digest = hashlib.sha256(f"{endpoint}|{payload}|{seed_part}".encode("utf-8")).hexdigest()
    return f"hle:compute:cache:{digest}"


class ComputeCacheAndLimiter:
    """Redis-backed result cache + per-IP rate limiter with in-memory fallback."""

    def __init__(self, redis_url: str | None = None) -> None:
        self._redis_url = (redis_url if redis_url is not None else os.getenv("REDIS_URL", "")).strip() or None
        self._client: Any | None = None
        self._init_done = False
        self._lock = Lock()
        self._mem_cache: dict[str, tuple[str, float]] = {}
        self._mem_rl: dict[str, tuple[int, float]] = {}

    def _get_redis(self) -> Any | None:
        if self._client is not None:
            return self._client
        if not self._redis_url or self._init_done:
            return None
        with self._lock:
            if self._init_done:
                return self._client
            self._init_done = True
            try:
                import redis

                c = redis.Redis.from_url(
                    self._redis_url,
                    decode_responses=True,
                    socket_connect_timeout=1.5,
                    socket_timeout=1.5,
                )
                c.ping()
                self._client = c
            except Exception:
                self._client = None
        return self._client

    @property
    def backend(self) -> str:
        return "redis" if self._get_redis() is not None else "memory"

    def get_json(self, key: str) -> dict[str, Any] | None:
        c = self._get_redis()
        if c is not None:
            try:
                raw = c.get(key)
                return json.loads(raw) if raw else None
            except Exception:
                pass
        now = time.monotonic()
        with self._lock:
            entry = self._mem_cache.get(key)
            if not entry:
                return None
            raw, exp = entry
            if now >= exp:
                self._mem_cache.pop(key, None)
                return None
            return json.loads(raw)

    def set_json(self, key: str, value: dict[str, Any], ttl_seconds: int = 3600) -> None:
        raw = json.dumps(value, separators=(",", ":"), default=str)
        c = self._get_redis()
        if c is not None:
            try:
                c.setex(key, ttl_seconds, raw)
                return
            except Exception:
                pass
        with self._lock:
            if len(self._mem_cache) > 512:
                self._mem_cache.clear()
            self._mem_cache[key] = (raw, time.monotonic() + ttl_seconds)

    def allow_ip(self, ip: str, *, limit: int = 60, window_seconds: int = 60) -> tuple[bool, int]:
        rl_key = f"hle:compute:rl:{ip or 'unknown'}"
        c = self._get_redis()
        if c is not None:
            try:
                pipe = c.pipeline(transaction=True)
                pipe.incr(rl_key)
                pipe.ttl(rl_key)
                count, ttl = pipe.execute()
                if int(ttl) < 0:
                    c.expire(rl_key, window_seconds)
                    ttl = window_seconds
                if int(count) > limit:
                    return False, max(1, int(ttl))
                return True, 0
            except Exception:
                pass
        now = time.monotonic()
        with self._lock:
            count, exp = self._mem_rl.get(rl_key, (0, 0.0))
            if now >= exp:
                count = 1
                exp = now + window_seconds
            else:
                count += 1
            self._mem_rl[rl_key] = (count, exp)
            if count > limit:
                return False, max(1, math.ceil(exp - now))
            return True, 0
