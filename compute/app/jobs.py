from __future__ import annotations

import json
import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Lock
from typing import Any, Callable

from .cache import ComputeCacheAndLimiter


class ComputeJobStore:
    """Thread-pooled async job runner with Redis-backed status/result storage."""

    def __init__(self, cache: ComputeCacheAndLimiter, *, max_workers: int = 4) -> None:
        self._cache = cache
        self._executor = ThreadPoolExecutor(max_workers=max_workers, thread_name_prefix="hle-compute")
        self._lock = Lock()
        self._mem_jobs: dict[str, dict[str, Any]] = {}

    def _job_key(self, job_id: str) -> str:
        return f"hle:compute:job:{job_id}"

    def _save(self, job_id: str, record: dict[str, Any], ttl: int = 3600) -> None:
        c = self._cache._get_redis()
        if c is not None:
            try:
                c.setex(self._job_key(job_id), ttl, json.dumps(record, default=str))
                return
            except Exception:
                pass
        with self._lock:
            if len(self._mem_jobs) > 256:
                self._mem_jobs.clear()
            self._mem_jobs[job_id] = dict(record)

    def get(self, job_id: str) -> dict[str, Any] | None:
        c = self._cache._get_redis()
        if c is not None:
            try:
                raw = c.get(self._job_key(job_id))
                if raw:
                    return json.loads(raw)
            except Exception:
                pass
        with self._lock:
            rec = self._mem_jobs.get(job_id)
            return dict(rec) if rec else None

    def enqueue(
        self,
        endpoint: str,
        fn: Callable[[], dict[str, Any]],
        *,
        cache_key: str | None = None,
        cache_ttl: int = 3600,
    ) -> dict[str, Any]:
        job_id = f"job-{uuid.uuid4().hex[:16]}"
        queued = {
            "ok": True,
            "jobId": job_id,
            "endpoint": endpoint,
            "status": "queued",
            "result": None,
            "error": None,
        }
        self._save(job_id, queued)

        def _runner() -> None:
            running = {**queued, "status": "running"}
            self._save(job_id, running)
            try:
                result = fn()
                if cache_key:
                    self._cache.set_json(cache_key, result, ttl_seconds=cache_ttl)
                self._save(
                    job_id,
                    {
                        "ok": True,
                        "jobId": job_id,
                        "endpoint": endpoint,
                        "status": "completed",
                        "result": result,
                        "error": None,
                    },
                )
            except Exception as exc:
                self._save(
                    job_id,
                    {
                        "ok": False,
                        "jobId": job_id,
                        "endpoint": endpoint,
                        "status": "failed",
                        "result": None,
                        "error": str(exc),
                    },
                )

        self._executor.submit(_runner)
        return queued
