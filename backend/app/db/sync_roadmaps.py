"""Validate and idempotently sync bilingual Git roadmaps into PostgreSQL."""
from __future__ import annotations

import json
import sys
from collections import deque
from pathlib import Path
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.db.postgres import get_pg_session_factory
from app.models.pg_models import (
    LearnerLevel,
    Roadmap,
    RoadmapEdge,
    RoadmapNode,
    RoadmapNodeKind,
)

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
REPO_ROOT = BACKEND_DIR.parent
DEFAULT_ROADMAPS_DIR = REPO_ROOT / "content" / "roadmaps"
DEFAULT_SNAPSHOT_PATH = BACKEND_DIR / "seed_data" / "snapshot.json"
DEFAULT_PROOF_PATH = REPO_ROOT / "content" / "en" / "evolution-proof.json"

ALLOWED_LEVELS = {lv.value for lv in LearnerLevel}
ALLOWED_NODE_KINDS = {k.value for k in RoadmapNodeKind}


def load_known_content_refs(
    *,
    snapshot_path: Path = DEFAULT_SNAPSHOT_PATH,
    proof_path: Path = DEFAULT_PROOF_PATH,
) -> dict[str, set[str]]:
    """Collect all valid content IDs from repo JSON files keyed by node kind."""
    chapters: set[str] = set()
    labs: set[str] = set()
    blogs: set[str] = set()
    myths: set[str] = set()
    pillars: set[str] = set()

    if snapshot_path.is_file():
        snap = json.loads(snapshot_path.read_text(encoding="utf-8"))
        for ch in snap.get("chapters", []):
            ch_id = ch.get("_id")
            if ch_id:
                chapters.add(str(ch_id))
            en = ch.get("data_en") or {}
            lab = en.get("lab") or {}
            comp = lab.get("componentId")
            if comp:
                labs.add(str(comp))
        for b in snap.get("blogs", []):
            b_id = b.get("_id")
            if b_id:
                blogs.add(str(b_id))

    if proof_path.is_file():
        proof = json.loads(proof_path.read_text(encoding="utf-8"))
        for m in proof.get("myths", []):
            m_id = m.get("id")
            if m_id:
                myths.add(str(m_id))
        for p in proof.get("evidencePillars", []):
            p_id = p.get("id")
            if p_id:
                pillars.add(str(p_id))

    return {
        "chapter": chapters,
        "lab": labs | chapters,
        "quiz": chapters,
        "myth": myths,
        "paper": blogs | pillars,
        "video": set(),
    }


def load_roadmap_files(roadmaps_dir: Path = DEFAULT_ROADMAPS_DIR) -> list[dict[str, Any]]:
    """Load all ``*.json`` roadmap definitions sorted by ``sort_order`` then ``id``."""
    if not roadmaps_dir.is_dir():
        raise FileNotFoundError(f"Roadmaps directory not found: {roadmaps_dir}")

    payloads: list[dict[str, Any]] = []
    for path in sorted(roadmaps_dir.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        data["_source_file"] = str(path)
        payloads.append(data)

    payloads.sort(key=lambda r: (int(r.get("sort_order", 0)), str(r.get("id", ""))))
    return payloads


def _check_acyclic(roadmap_id: str, node_ids: set[str], edges: list[dict[str, Any]]) -> list[str]:
    """Return errors if the roadmap graph contains cycles or unknown endpoints."""
    errors: list[str] = []
    adj: dict[str, list[str]] = {nid: [] for nid in node_ids}
    indegree: dict[str, int] = {nid: 0 for nid in node_ids}
    seen_pairs: set[tuple[str, str]] = set()

    for edge in edges:
        src = str(edge.get("from_node") or "")
        dst = str(edge.get("to_node") or "")
        if src not in node_ids:
            errors.append(f"[{roadmap_id}] Edge references unknown from_node '{src}'")
            continue
        if dst not in node_ids:
            errors.append(f"[{roadmap_id}] Edge references unknown to_node '{dst}'")
            continue
        if src == dst:
            errors.append(f"[{roadmap_id}] Self-loop edge on node '{src}'")
            continue
        pair = (src, dst)
        if pair in seen_pairs:
            errors.append(f"[{roadmap_id}] Duplicate edge '{src}' -> '{dst}'")
            continue
        seen_pairs.add(pair)
        adj[src].append(dst)
        indegree[dst] += 1

    if errors:
        return errors

    queue = deque(nid for nid, deg in indegree.items() if deg == 0)
    visited = 0
    while queue:
        curr = queue.popleft()
        visited += 1
        for nxt in adj[curr]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                queue.append(nxt)

    if visited != len(node_ids):
        errors.append(
            f"[{roadmap_id}] DAG cycle detected (topologically visited {visited}/{len(node_ids)} nodes)"
        )
    return errors


def validate_roadmaps(
    roadmaps: list[dict[str, Any]] | None = None,
    *,
    roadmaps_dir: Path = DEFAULT_ROADMAPS_DIR,
    snapshot_path: Path = DEFAULT_SNAPSHOT_PATH,
    proof_path: Path = DEFAULT_PROOF_PATH,
) -> dict[str, Any]:
    """Validate roadmap JSONs for unique IDs, valid ``content_ref``, and acyclic DAGs."""
    items = roadmaps if roadmaps is not None else load_roadmap_files(roadmaps_dir)
    known = load_known_content_refs(snapshot_path=snapshot_path, proof_path=proof_path)

    errors: list[str] = []
    seen_roadmap_ids: set[str] = set()
    seen_node_ids: set[str] = set()
    total_nodes = 0
    total_edges = 0

    for rm in items:
        rm_id = str(rm.get("id") or "").strip()
        if not rm_id:
            errors.append(f"Roadmap missing id ({rm.get('_source_file', 'unknown')})")
            continue
        if rm_id in seen_roadmap_ids:
            errors.append(f"Duplicate roadmap id '{rm_id}'")
            continue
        seen_roadmap_ids.add(rm_id)

        level = str(rm.get("level") or "")
        if level not in ALLOWED_LEVELS:
            errors.append(f"[{rm_id}] Invalid level '{level}'")

        title = rm.get("title") or {}
        if not title.get("en") or not title.get("bn"):
            errors.append(f"[{rm_id}] Roadmap title must include non-empty 'en' and 'bn'")

        nodes = rm.get("nodes") or []
        edges = rm.get("edges") or []
        local_node_ids: set[str] = set()

        for node in nodes:
            nid = str(node.get("id") or "").strip()
            if not nid:
                errors.append(f"[{rm_id}] Node missing id")
                continue
            if nid in seen_node_ids:
                errors.append(f"[{rm_id}] Duplicate node id '{nid}' across roadmaps")
                continue
            seen_node_ids.add(nid)
            local_node_ids.add(nid)

            ntitle = node.get("title") or {}
            ndesc = node.get("description") or {}
            if not ntitle.get("en") or not ntitle.get("bn"):
                errors.append(f"[{rm_id}:{nid}] Node title missing 'en' or 'bn'")
            if not ndesc.get("en") or not ndesc.get("bn"):
                errors.append(f"[{rm_id}:{nid}] Node description missing 'en' or 'bn'")

            kind = str(node.get("kind") or "")
            if kind not in ALLOWED_NODE_KINDS:
                errors.append(f"[{rm_id}:{nid}] Invalid node kind '{kind}'")
                continue

            content_ref = str(node.get("content_ref") or "").strip()
            if not content_ref:
                errors.append(f"[{rm_id}:{nid}] Missing content_ref")
            else:
                valid_set = known.get(kind, set())
                if kind != "video" and content_ref not in valid_set:
                    errors.append(
                        f"[{rm_id}:{nid}] Dangling content_ref '{content_ref}' for kind '{kind}'"
                    )

        errors.extend(_check_acyclic(rm_id, local_node_ids, edges))
        total_nodes += len(nodes)
        total_edges += len(edges)

    return {
        "ok": len(errors) == 0,
        "roadmaps": len(items),
        "nodes": total_nodes,
        "edges": total_edges,
        "errors": errors,
    }


def sync_roadmaps_to_db(
    session: Session,
    *,
    roadmaps_dir: Path = DEFAULT_ROADMAPS_DIR,
    validate: bool = True,
) -> dict[str, int]:
    """Idempotently upsert roadmaps, nodes, and edges from Git JSON into PostgreSQL."""
    items = load_roadmap_files(roadmaps_dir)
    if validate:
        report = validate_roadmaps(items, roadmaps_dir=roadmaps_dir)
        if not report["ok"]:
            raise ValueError("Roadmap validation failed:\n- " + "\n- ".join(report["errors"]))

    synced_roadmaps = 0
    synced_nodes = 0
    synced_edges = 0

    for rm in items:
        rm_id = str(rm["id"]).strip()
        slug = str(rm.get("slug") or rm_id).strip()
        title = rm.get("title") or {}
        desc = rm.get("description") or {}

        existing_rm = session.execute(
            select(Roadmap).where(Roadmap.id == rm_id)
        ).scalar_one_or_none()
        if existing_rm is None:
            existing_rm = Roadmap(id=rm_id, slug=slug)
            session.add(existing_rm)

        existing_rm.slug = slug
        existing_rm.title_en = str(title.get("en") or "")
        existing_rm.title_bn = str(title.get("bn") or "")
        existing_rm.description_en = str(desc.get("en") or "")
        existing_rm.description_bn = str(desc.get("bn") or "")
        existing_rm.level = LearnerLevel(str(rm["level"]))
        existing_rm.estimated_hours = max(1, int(rm.get("estimated_hours") or 1))
        existing_rm.sort_order = int(rm.get("sort_order") or 0)
        existing_rm.is_published = bool(rm.get("is_published", True))
        session.flush()
        synced_roadmaps += 1

        nodes = rm.get("nodes") or []
        desired_node_ids: set[str] = set()
        for idx, node in enumerate(nodes):
            nid = str(node["id"]).strip()
            desired_node_ids.add(nid)
            ntitle = node.get("title") or {}
            ndesc = node.get("description") or {}
            pos = node.get("position") or {}

            existing_node = session.execute(
                select(RoadmapNode).where(RoadmapNode.id == nid)
            ).scalar_one_or_none()
            if existing_node is None:
                existing_node = RoadmapNode(id=nid, roadmap_id=rm_id)
                session.add(existing_node)

            existing_node.roadmap_id = rm_id
            existing_node.title_en = str(ntitle.get("en") or "")
            existing_node.title_bn = str(ntitle.get("bn") or "")
            existing_node.description_en = str(ndesc.get("en") or "")
            existing_node.description_bn = str(ndesc.get("bn") or "")
            existing_node.kind = RoadmapNodeKind(str(node["kind"]))
            existing_node.content_ref = str(node["content_ref"]).strip()
            existing_node.position_x = int(pos.get("x") or 0)
            existing_node.position_y = int(pos.get("y") or 0)
            existing_node.estimated_minutes = max(1, int(node.get("estimated_minutes") or 10))
            existing_node.sort_order = int(node.get("sort_order", idx))
            synced_nodes += 1

        session.flush()

        # Replace edges for this roadmap idempotently
        session.execute(delete(RoadmapEdge).where(RoadmapEdge.roadmap_id == rm_id))
        for edge in rm.get("edges") or []:
            session.add(
                RoadmapEdge(
                    roadmap_id=rm_id,
                    from_node=str(edge["from_node"]).strip(),
                    to_node=str(edge["to_node"]).strip(),
                )
            )
            synced_edges += 1

        # Remove stale nodes removed from Git JSON
        if desired_node_ids:
            stale_nodes = session.execute(
                select(RoadmapNode).where(
                    RoadmapNode.roadmap_id == rm_id,
                    RoadmapNode.id.not_in(desired_node_ids),
                )
            ).scalars().all()
            for stale in stale_nodes:
                session.delete(stale)

    session.commit()
    return {
        "roadmaps": synced_roadmaps,
        "nodes": synced_nodes,
        "edges": synced_edges,
    }


def main() -> int:
    report = validate_roadmaps()
    if not report["ok"]:
        print("VALIDATION FAILED:", file=sys.stderr)
        for err in report["errors"]:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print(
        f"Validation OK: {report['roadmaps']} roadmaps, "
        f"{report['nodes']} nodes, {report['edges']} edges"
    )
    if "--validate-only" in sys.argv:
        return 0

    factory = get_pg_session_factory()
    with factory() as session:
        counts = sync_roadmaps_to_db(session, validate=False)
    print(f"Synced to DB: {counts}")
    return 0


__all__ = [
    "DEFAULT_ROADMAPS_DIR",
    "load_known_content_refs",
    "load_roadmap_files",
    "sync_roadmaps_to_db",
    "validate_roadmaps",
]


if __name__ == "__main__":
    raise SystemExit(main())
