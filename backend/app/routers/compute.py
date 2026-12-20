from __future__ import annotations

from typing import Any, Literal

import httpx
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.compute.bioinfo import (
    run_alignment,
    run_blast_seed,
    run_bwt,
    run_debruijn,
    run_hmm_viterbi,
    run_phylo_tree,
)
from app.compute.evolution import (
    run_coalescent,
    run_ltee,
    run_phylo_clock,
    run_wright_fisher,
)
from app.config import settings
from app.core.security import ApiError

router = APIRouter(prefix="/api/compute", tags=["compute"])


def _proxy_compute(method: str, path: str, payload: dict[str, Any] | None = None) -> JSONResponse | None:
    base = (settings.compute_base_url or "").strip().rstrip("/")
    if not base:
        return None
    url = f"{base}/api/compute{path}"
    try:
        with httpx.Client(timeout=30.0) as client:
            resp = client.request(method, url, json=payload)
        headers: dict[str, str] = {}
        for h in ("X-Compute-Cache", "X-Compute-Cache-Key", "Retry-After"):
            if h in resp.headers:
                headers[h] = resp.headers[h]
        return JSONResponse(status_code=resp.status_code, content=resp.json(), headers=headers)
    except Exception as exc:
        raise ApiError(502, f"Compute service unavailable: {exc}") from exc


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


@router.get("/health")
def compute_health() -> Any:
    proxied = _proxy_compute("GET", "/health")
    if proxied is not None:
        return proxied
    return {"ok": True, "service": "compute-embedded"}


@router.get("/jobs/{job_id}")
def get_compute_job(job_id: str) -> Any:
    proxied = _proxy_compute("GET", f"/jobs/{job_id}")
    if proxied is not None:
        return proxied
    raise ApiError(404, "Compute job not found (standalone compute service not configured).")


@router.post("/evolution/wright-fisher")
def compute_wright_fisher(body: WrightFisherReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/evolution/wright-fisher", params)
    if proxied is not None:
        return proxied
    return {"ok": True, **run_wright_fisher(**params)}


@router.post("/evolution/coalescent")
def compute_coalescent(body: CoalescentReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/evolution/coalescent", params)
    if proxied is not None:
        return proxied
    return {"ok": True, **run_coalescent(**params)}


@router.post("/evolution/ltee")
def compute_ltee(body: LteeReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/evolution/ltee", params)
    if proxied is not None:
        return proxied
    return {"ok": True, **run_ltee(**params)}


@router.post("/evolution/phylo-clock")
def compute_phylo_clock(body: PhyloClockReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/evolution/phylo-clock", params)
    if proxied is not None:
        return proxied
    try:
        res = run_phylo_clock(
            sequences=[s.model_dump() for s in body.sequences],
            mutation_rate_per_myr=body.mutation_rate_per_myr,
        )
        return {"ok": True, **res}
    except ValueError as exc:
        raise ApiError(400, str(exc)) from exc


@router.post("/bioinfo/align")
def compute_align(body: AlignReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/bioinfo/align", params)
    if proxied is not None:
        return proxied
    return {"ok": True, **run_alignment(**params)}


@router.post("/bioinfo/blast-seed")
def compute_blast_seed(body: BlastSeedReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/bioinfo/blast-seed", params)
    if proxied is not None:
        return proxied
    return {"ok": True, **run_blast_seed(**params)}


@router.post("/bioinfo/hmm-viterbi")
def compute_hmm_viterbi(body: HmmViterbiReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/bioinfo/hmm-viterbi", params)
    if proxied is not None:
        return proxied
    try:
        return {"ok": True, **run_hmm_viterbi(**params)}
    except ValueError as exc:
        raise ApiError(400, str(exc)) from exc


@router.post("/bioinfo/debruijn")
def compute_debruijn(body: DeBruijnReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/bioinfo/debruijn", params)
    if proxied is not None:
        return proxied
    try:
        return {"ok": True, **run_debruijn(**params)}
    except ValueError as exc:
        raise ApiError(400, str(exc)) from exc


@router.post("/bioinfo/bwt")
def compute_bwt(body: BwtReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/bioinfo/bwt", params)
    if proxied is not None:
        return proxied
    try:
        return {"ok": True, **run_bwt(**params)}
    except ValueError as exc:
        raise ApiError(400, str(exc)) from exc


@router.post("/bioinfo/tree")
def compute_phylo_tree(body: PhyloTreeReq) -> Any:
    params = body.model_dump()
    proxied = _proxy_compute("POST", "/bioinfo/tree", params)
    if proxied is not None:
        return proxied
    try:
        res = run_phylo_tree(
            method=body.method,
            labels=body.labels,
            distance_matrix=body.distance_matrix,
            sequences=[s.model_dump() for s in body.sequences] if body.sequences else None,
        )
        return {"ok": True, **res}
    except ValueError as exc:
        raise ApiError(400, str(exc)) from exc
