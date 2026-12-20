from __future__ import annotations

import os
from typing import Any, Callable, Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from .cache import ComputeCacheAndLimiter, canonical_cache_key
from .compute.bioinfo import (
    run_alignment,
    run_blast_seed,
    run_bwt,
    run_debruijn,
    run_hmm_viterbi,
    run_phylo_tree,
)
from .compute.evolution import (
    run_coalescent,
    run_ltee,
    run_phylo_clock,
    run_wright_fisher,
)
from .jobs import ComputeJobStore


class WrightFisherReq(BaseModel):
    ne: int = Field(default=100, ge=2, le=10000)
    p0: float = Field(default=0.5, ge=0.0, le=1.0)
    s: float = Field(default=0.0, ge=-0.95, le=2.0)
    h: float = Field(default=0.5, ge=0.0, le=1.0)
    mu: float = Field(default=0.0, ge=0.0, le=0.25)
    migration: float = Field(default=0.0, ge=0.0, le=0.5)
    migrant_p: float = Field(default=0.5, ge=0.0, le=1.0)
    generations: int = Field(default=100, ge=1, le=2000)
    replicates: int = Field(default=12, ge=1, le=100)
    seed: int | None = None


class CoalescentReq(BaseModel):
    sample_size: int = Field(default=10, ge=2, le=40)
    ne: int = Field(default=1000, ge=10, le=100000)
    theta: float = Field(default=4.0, gt=0.0, le=50.0)
    seed: int | None = None


class LteeReq(BaseModel):
    generations: int = Field(default=75000, ge=5000, le=100000)
    step: int = Field(default=1500, ge=500, le=5000)
    mutation_rate: float = Field(default=1.0, ge=0.1, le=10.0)
    enable_citrate_event: bool = True
    seed: int | None = None


class NamedSequence(BaseModel):
    name: str = Field(..., min_length=1, max_length=64)
    seq: str = Field(..., min_length=1, max_length=2000)


class PhyloClockReq(BaseModel):
    sequences: list[NamedSequence] = Field(..., min_length=2, max_length=20)
    mutation_rate_per_myr: float = Field(default=0.002, gt=0.0, le=0.5)


class AlignReq(BaseModel):
    seq1: str = Field(..., min_length=1, max_length=1000)
    seq2: str = Field(..., min_length=1, max_length=1000)
    mode: Literal["global", "local"] = "global"
    scoring: Literal["dna", "blosum62"] = "dna"
    match: float = Field(default=2.0, ge=-10.0, le=20.0)
    mismatch: float = Field(default=-1.0, ge=-20.0, le=10.0)
    gap: float = Field(default=-2.0, ge=-20.0, le=0.0)


class BlastSeedReq(BaseModel):
    query: str = Field(..., min_length=3, max_length=500)
    database: str = Field(..., min_length=3, max_length=2000)
    k: int = Field(default=3, ge=2, le=12)
    match: float = Field(default=2.0, ge=0.5, le=10.0)
    mismatch: float = Field(default=-3.0, ge=-15.0, le=-0.5)
    drop_threshold: float = Field(default=4.0, ge=0.0, le=50.0)


class HmmViterbiReq(BaseModel):
    sequence: str = Field(..., min_length=1, max_length=1000)
    states: list[str] = Field(..., min_length=1, max_length=16)
    start_probs: dict[str, float]
    transitions: dict[str, dict[str, float]]
    emissions: dict[str, dict[str, float]]


class DeBruijnReq(BaseModel):
    reads: list[str] = Field(..., min_length=1, max_length=500)
    k: int = Field(default=3, ge=2, le=15)


class BwtReq(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    pattern: str = Field(default="", max_length=500)


class PhyloTreeReq(BaseModel):
    method: Literal["nj", "upgma"] = "nj"
    labels: list[str] | None = None
    distance_matrix: list[list[float]] | None = None
    sequences: list[NamedSequence] | None = None


def create_compute_app(
    *,
    redis_url: str | None = None,
    ip_rate_limit: int = 60,
    ip_rate_window: int = 60,
) -> FastAPI:
    cache = ComputeCacheAndLimiter(redis_url=redis_url)
    jobs = ComputeJobStore(cache)

    app = FastAPI(title="How Life Evolves Compute Service", version="2.0.0")
    app.state.compute_cache = cache
    app.state.compute_jobs = jobs

    raw_origins = os.getenv("CORS_ORIGINS", "*").strip()
    origins = ["*"] if raw_origins == "*" or not raw_origins else [o.strip() for o in raw_origins.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    @app.middleware("http")
    async def rate_limit_and_headers(request: Request, call_next: Any) -> Any:
        if request.url.path.startswith("/api/compute/") and request.url.path != "/api/compute/health":
            client_ip = request.client.host if request.client else "unknown"
            allowed, retry_after = cache.allow_ip(client_ip, limit=ip_rate_limit, window_seconds=ip_rate_window)
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={"ok": False, "error": f"Compute rate limit exceeded. Retry in {retry_after}s."},
                    headers={"Retry-After": str(retry_after)},
                )
        resp = await call_next(request)
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        return resp

    def _run_cached(
        endpoint: str,
        params: dict[str, Any],
        fn: Callable[[], dict[str, Any]],
        *,
        seed: int | None = None,
        heavy: bool = False,
    ) -> JSONResponse:
        ckey = canonical_cache_key(endpoint, params, seed)
        cached = cache.get_json(ckey)
        if cached is not None:
            return JSONResponse(
                status_code=200,
                content=cached,
                headers={"X-Compute-Cache": "HIT", "X-Compute-Cache-Key": ckey},
            )

        if heavy:
            queued = jobs.enqueue(
                endpoint,
                lambda: {"ok": True, **fn()},
                cache_key=ckey,
            )
            return JSONResponse(
                status_code=202,
                content=queued,
                headers={"X-Compute-Cache": "MISS", "X-Compute-Cache-Key": ckey},
            )

        try:
            payload = {"ok": True, **fn()}
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

        cache.set_json(ckey, payload)
        return JSONResponse(
            status_code=200,
            content=payload,
            headers={"X-Compute-Cache": "MISS", "X-Compute-Cache-Key": ckey},
        )

    @app.get("/api/compute/health")
    def compute_health() -> dict[str, Any]:
        return {"ok": True, "service": "compute", "cacheBackend": cache.backend}

    @app.get("/api/compute/jobs/{job_id}")
    def get_job(job_id: str) -> JSONResponse:
        rec = jobs.get(job_id)
        if rec is None:
            return JSONResponse(status_code=404, content={"ok": False, "error": "Compute job not found."})
        return JSONResponse(status_code=200, content=rec)

    @app.post("/api/compute/evolution/wright-fisher")
    def wright_fisher(body: WrightFisherReq) -> JSONResponse:
        params = body.model_dump()
        heavy = body.generations > 500 or body.replicates > 50
        return _run_cached("evolution/wright-fisher", params, lambda: run_wright_fisher(**params), seed=body.seed, heavy=heavy)

    @app.post("/api/compute/evolution/coalescent")
    def coalescent(body: CoalescentReq) -> JSONResponse:
        params = body.model_dump()
        heavy = body.sample_size > 25
        return _run_cached("evolution/coalescent", params, lambda: run_coalescent(**params), seed=body.seed, heavy=heavy)

    @app.post("/api/compute/evolution/ltee")
    def ltee(body: LteeReq) -> JSONResponse:
        params = body.model_dump()
        heavy = body.generations > 80000
        return _run_cached("evolution/ltee", params, lambda: run_ltee(**params), seed=body.seed, heavy=heavy)

    @app.post("/api/compute/evolution/phylo-clock")
    def phylo_clock(body: PhyloClockReq) -> JSONResponse:
        params = body.model_dump()
        return _run_cached(
            "evolution/phylo-clock",
            params,
            lambda: run_phylo_clock(
                sequences=[s.model_dump() for s in body.sequences],
                mutation_rate_per_myr=body.mutation_rate_per_myr,
            ),
        )

    @app.post("/api/compute/bioinfo/align")
    def align(body: AlignReq) -> JSONResponse:
        params = body.model_dump()
        return _run_cached("bioinfo/align", params, lambda: run_alignment(**params))

    @app.post("/api/compute/bioinfo/blast-seed")
    def blast_seed(body: BlastSeedReq) -> JSONResponse:
        params = body.model_dump()
        return _run_cached("bioinfo/blast-seed", params, lambda: run_blast_seed(**params))

    @app.post("/api/compute/bioinfo/hmm-viterbi")
    def hmm_viterbi(body: HmmViterbiReq) -> JSONResponse:
        params = body.model_dump()
        return _run_cached("bioinfo/hmm-viterbi", params, lambda: run_hmm_viterbi(**params))

    @app.post("/api/compute/bioinfo/debruijn")
    def debruijn(body: DeBruijnReq) -> JSONResponse:
        params = body.model_dump()
        return _run_cached("bioinfo/debruijn", params, lambda: run_debruijn(**params))

    @app.post("/api/compute/bioinfo/bwt")
    def bwt(body: BwtReq) -> JSONResponse:
        params = body.model_dump()
        return _run_cached("bioinfo/bwt", params, lambda: run_bwt(**params))

    @app.post("/api/compute/bioinfo/tree")
    def phylo_tree(body: PhyloTreeReq) -> JSONResponse:
        params = body.model_dump()
        return _run_cached(
            "bioinfo/tree",
            params,
            lambda: run_phylo_tree(
                method=body.method,
                labels=body.labels,
                distance_matrix=body.distance_matrix,
                sequences=[s.model_dump() for s in body.sequences] if body.sequences else None,
            ),
        )

    return app


app = create_compute_app()
