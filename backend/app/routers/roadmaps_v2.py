from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import ApiError
from app.core.supabase_auth import PgUser, get_current_pg_user_optional, require_pg_user
from app.db.postgres import get_pg_session
from app.models.pg_models import (
    LearnerLevel,
    NodeProgress,
    NodeProgressState,
    Profile,
    Roadmap,
    RoadmapEdge,
    RoadmapNode,
    RoadmapNodeKind,
)

router = APIRouter(tags=["roadmaps-v2"])

# Canonical 10 myth IDs matching content/en/evolution-proof.json
VALID_MYTH_IDS = (
    "just-a-theory",
    "monkeys-still-here",
    "pure-random-chance",
    "complex-eye",
    "survival-of-strongest",
    "no-transitional-fossils",
    "evolution-has-goal",
    "never-observed",
    "dna-only-loses-info",
    "does-not-affect-daily-life",
)
VALID_MYTH_ID_SET = frozenset(VALID_MYTH_IDS)

# Frontend misconception prompt keys (src/data/placementQuiz.ts): prompt_id -> (myth_id, is_true)
MC_PROMPT_KEY: dict[str, tuple[str, bool]] = {
    "mc-theory": ("just-a-theory", False),
    "mc-monkeys": ("monkeys-still-here", True),
    "mc-random": ("pure-random-chance", False),
    "mc-strongest": ("survival-of-strongest", True),
    "mc-goal": ("evolution-has-goal", False),
    "mc-observed": ("never-observed", True),
}

# Canonical 5-question placement answer keys (0-based option index).
# Legacy/API keys (q1..q5) and frontend keys (pq-1..pq-5 from src/data/placementQuiz.ts).
PLACEMENT_ANSWER_KEY: dict[str, int] = {
    "q1": 1,
    "q2": 2,
    "q3": 1,
    "q4": 0,
    "q5": 2,
}

PQ_PLACEMENT_ANSWER_KEY: dict[str, int] = {
    "pq-1": 0,
    "pq-2": 1,
    "pq-3": 0,
    "pq-4": 0,
    "pq-5": 0,
}

LEVEL_TO_ROADMAP: dict[str, str] = {
    "beginner": "evolution-from-zero",
    "intermediate": "bioinformatics-foundations",
    "advanced": "becoming-a-researcher",
}


class NodeProgressPutBody(BaseModel):
    state: str


class PlacementBody(BaseModel):
    placementAnswers: dict[str, Any] | list[Any] | None = None
    quiz_answers: dict[str, Any] | list[Any] | None = None
    answers: dict[str, Any] | list[Any] | None = None
    misconceptionAnswers: dict[str, Any] | None = None
    misconception_answers: dict[str, Any] | None = None
    mythAnswers: dict[str, Any] | None = None
    wrongMythIds: list[str] = Field(default_factory=list)


def _enum_str(val: Any) -> str:
    return str(getattr(val, "value", val))


def _iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt is not None else None


def _find_roadmap(session: Session, roadmap_id: str) -> Roadmap:
    clean = roadmap_id.strip()
    if not clean:
        raise ApiError(404, "Roadmap not found.")
    roadmap = session.execute(
        select(Roadmap).where(
            (Roadmap.id == clean) | (func.lower(Roadmap.slug) == clean.lower())
        )
    ).scalar_one_or_none()
    if roadmap is None:
        raise ApiError(404, "Roadmap not found.")
    return roadmap


def _load_roadmap_graph(
    session: Session, roadmap_id: str
) -> tuple[list[RoadmapNode], list[RoadmapEdge], dict[str, list[str]], dict[str, list[str]]]:
    nodes = (
        session.execute(
            select(RoadmapNode)
            .where(RoadmapNode.roadmap_id == roadmap_id)
            .order_by(RoadmapNode.sort_order.asc(), RoadmapNode.id.asc())
        )
        .scalars()
        .all()
    )
    edges = (
        session.execute(
            select(RoadmapEdge)
            .where(RoadmapEdge.roadmap_id == roadmap_id)
            .order_by(RoadmapEdge.id.asc())
        )
        .scalars()
        .all()
    )
    prereqs: dict[str, list[str]] = defaultdict(list)
    children: dict[str, list[str]] = defaultdict(list)
    for edge in edges:
        prereqs[edge.to_node].append(edge.from_node)
        children[edge.from_node].append(edge.to_node)
    return list(nodes), list(edges), prereqs, children


def _compute_streak(rows: list[NodeProgress]) -> dict[str, Any]:
    active_dates: set[date] = set()
    for row in rows:
        ts = row.completed_at or row.updated_at or row.started_at
        if ts is not None:
            if ts.tzinfo is not None:
                active_dates.add(ts.astimezone(timezone.utc).date())
            else:
                active_dates.add(ts.date())

    if not active_dates:
        return {"currentDays": 0, "longestDays": 0, "lastActiveDate": None}

    sorted_dates = sorted(active_dates)
    longest = 1
    run = 1
    for i in range(1, len(sorted_dates)):
        if sorted_dates[i] == sorted_dates[i - 1] + timedelta(days=1):
            run += 1
            if run > longest:
                longest = run
        else:
            run = 1

    today_utc = datetime.now(timezone.utc).date()
    last_active = sorted_dates[-1]
    current = 0
    if last_active in (today_utc, today_utc - timedelta(days=1)):
        cursor = last_active
        while cursor in active_dates:
            current += 1
            cursor -= timedelta(days=1)

    return {
        "currentDays": current,
        "longestDays": longest,
        "lastActiveDate": last_active.isoformat(),
    }


def _compute_badges(
    rows: list[NodeProgress],
    node_meta: dict[str, RoadmapNode],
    roadmap_totals: dict[str, int],
) -> list[dict[str, str]]:
    if not rows:
        return []

    completed_nodes = [
        node_meta[r.node_id]
        for r in rows
        if r.state == NodeProgressState.completed and r.node_id in node_meta
    ]
    myth_done = sum(1 for n in completed_nodes if n.kind == RoadmapNodeKind.myth)
    by_roadmap: dict[str, int] = defaultdict(int)
    for n in completed_nodes:
        by_roadmap[n.roadmap_id] += 1

    badges: list[dict[str, str]] = [
        {
            "id": "path_started",
            "titleEn": "First Path Started",
            "titleBn": "প্রথম পথচলা শুরু",
        }
    ]
    if myth_done >= 1:
        badges.append(
            {
                "id": "myth_buster",
                "titleEn": "Myth Buster",
                "titleBn": "ভুল ধারণা খণ্ডনকারী",
            }
        )
    if by_roadmap.get("evolution-from-zero", 0) >= 5:
        badges.append(
            {
                "id": "evolution_explorer",
                "titleEn": "Evolution Explorer",
                "titleBn": "বিবর্তন অভিযাত্রী",
            }
        )
    if by_roadmap.get("bioinformatics-foundations", 0) >= 5:
        badges.append(
            {
                "id": "bioinfo_builder",
                "titleEn": "Bioinformatics Builder",
                "titleBn": "বায়োইনফরমেটিক্স নির্মাতা",
            }
        )
    if by_roadmap.get("becoming-a-researcher", 0) >= 5:
        badges.append(
            {
                "id": "research_ready",
                "titleEn": "Research Apprentice",
                "titleBn": "গবেষণা শিক্ষানবিশ",
            }
        )
    if any(
        total > 0 and by_roadmap.get(rid, 0) >= total
        for rid, total in roadmap_totals.items()
    ):
        badges.append(
            {
                "id": "path_finisher",
                "titleEn": "Roadmap Finisher",
                "titleBn": "রোডম্যাপ সম্পন্নকারী",
            }
        )
    return badges


def _serialize_node(
    node: RoadmapNode,
    prereq_ids: list[str],
    progress: NodeProgress | None,
    completed_ids: set[str],
) -> dict[str, Any]:
    unlocked = all(pid in completed_ids for pid in prereq_ids)
    raw_state = _enum_str(progress.state) if progress is not None else None
    if raw_state == "completed":
        visual_state = "completed"
    elif raw_state == "started":
        visual_state = "started"
    elif unlocked:
        visual_state = "unlocked"
    else:
        visual_state = "locked"

    return {
        "id": node.id,
        "roadmapId": node.roadmap_id,
        "roadmap_id": node.roadmap_id,
        "title": {"en": node.title_en, "bn": node.title_bn},
        "title_en": node.title_en,
        "title_bn": node.title_bn,
        "description": {"en": node.description_en, "bn": node.description_bn},
        "description_en": node.description_en,
        "description_bn": node.description_bn,
        "kind": _enum_str(node.kind),
        "contentRef": node.content_ref,
        "content_ref": node.content_ref,
        "position": {"x": int(node.position_x), "y": int(node.position_y)},
        "estimatedMinutes": int(node.estimated_minutes),
        "estimated_minutes": int(node.estimated_minutes),
        "sortOrder": int(node.sort_order),
        "prerequisites": list(prereq_ids),
        "unlocked": unlocked,
        "state": visual_state,
        "progress": (
            {
                "state": raw_state,
                "startedAt": _iso(progress.started_at),
                "completedAt": _iso(progress.completed_at),
                "updatedAt": _iso(progress.updated_at),
            }
            if progress is not None
            else None
        ),
    }


def _summary_for(node_ids: set[str], progress_map: dict[str, NodeProgress]) -> dict[str, int]:
    total = len(node_ids)
    started = 0
    completed = 0
    for nid in node_ids:
        row = progress_map.get(nid)
        if row is None:
            continue
        if row.state == NodeProgressState.completed:
            completed += 1
        elif row.state == NodeProgressState.started:
            started += 1
    pct = round((completed / total) * 100) if total > 0 else 0
    return {
        "nodeCount": total,
        "startedCount": started,
        "completedCount": completed,
        "completionPct": pct,
    }


@router.get("/api/roadmaps")
def list_roadmaps(
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    roadmaps = (
        session.execute(
            select(Roadmap)
            .where(Roadmap.is_published.is_(True))
            .order_by(Roadmap.sort_order.asc(), Roadmap.id.asc())
        )
        .scalars()
        .all()
    )
    roadmap_ids = [r.id for r in roadmaps]
    nodes_by_roadmap: dict[str, set[str]] = defaultdict(set)
    edges_by_roadmap: dict[str, int] = defaultdict(int)

    if roadmap_ids:
        for node_id, r_id in session.execute(
            select(RoadmapNode.id, RoadmapNode.roadmap_id).where(
                RoadmapNode.roadmap_id.in_(roadmap_ids)
            )
        ).all():
            nodes_by_roadmap[r_id].add(node_id)

        for r_id, cnt in session.execute(
            select(RoadmapEdge.roadmap_id, func.count(RoadmapEdge.id))
            .where(RoadmapEdge.roadmap_id.in_(roadmap_ids))
            .group_by(RoadmapEdge.roadmap_id)
        ).all():
            edges_by_roadmap[r_id] = int(cnt)

    progress_map: dict[str, NodeProgress] = {}
    if viewer is not None:
        user_uuid = UUID(viewer.id)
        for row in (
            session.execute(
                select(NodeProgress).where(NodeProgress.user_id == user_uuid)
            )
            .scalars()
            .all()
        ):
            progress_map[row.node_id] = row

    items: list[dict[str, Any]] = []
    for r in roadmaps:
        summary = _summary_for(nodes_by_roadmap.get(r.id, set()), progress_map)
        items.append(
            {
                "id": r.id,
                "slug": r.slug,
                "level": _enum_str(r.level),
                "sortOrder": int(r.sort_order),
                "sort_order": int(r.sort_order),
                "estimatedHours": int(r.estimated_hours),
                "estimated_hours": int(r.estimated_hours),
                "title": {"en": r.title_en, "bn": r.title_bn},
                "title_en": r.title_en,
                "title_bn": r.title_bn,
                "description": {"en": r.description_en, "bn": r.description_bn},
                "description_en": r.description_en,
                "description_bn": r.description_bn,
                "nodeCount": summary["nodeCount"],
                "edgeCount": edges_by_roadmap.get(r.id, 0),
                "startedCount": summary["startedCount"],
                "completedCount": summary["completedCount"],
                "completionPct": summary["completionPct"],
            }
        )

    return {"ok": True, "roadmaps": items}


# Register static /placement route before parameterized /{roadmap_id} routes.
@router.post("/api/roadmaps/placement")
def submit_placement_quiz(
    body: PlacementBody,
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    raw_answers = (
        body.quiz_answers
        if body.quiz_answers is not None
        else body.placementAnswers
        if body.placementAnswers is not None
        else body.answers
    )
    placement_score = 0
    active_key = (
        PQ_PLACEMENT_ANSWER_KEY
        if isinstance(raw_answers, dict) and any(str(k).startswith("pq-") for k in raw_answers.keys())
        else PLACEMENT_ANSWER_KEY
    )
    placement_total = len(active_key)

    if isinstance(raw_answers, list):
        ordered_keys = list(PLACEMENT_ANSWER_KEY.keys())
        for idx, ans in enumerate(raw_answers[:placement_total]):
            try:
                if int(ans) == PLACEMENT_ANSWER_KEY[ordered_keys[idx]]:
                    placement_score += 1
            except (TypeError, ValueError):
                continue
    elif isinstance(raw_answers, dict):
        for qid, expected in active_key.items():
            if qid in raw_answers:
                try:
                    if int(raw_answers[qid]) == expected:
                        placement_score += 1
                except (TypeError, ValueError):
                    continue

    raw_myths = (
        body.misconception_answers
        if body.misconception_answers is not None
        else body.misconceptionAnswers
        if body.misconceptionAnswers is not None
        else body.mythAnswers
    )
    wrong_myths: list[str] = []
    seen_wrong: set[str] = set()
    myth_total = 0

    if isinstance(raw_myths, dict) and raw_myths:
        for key, ans in raw_myths.items():
            raw_key = str(key).strip()
            if raw_key in MC_PROMPT_KEY:
                myth_id, expected_true = MC_PROMPT_KEY[raw_key]
                myth_total += 1
                is_correct = False
                if isinstance(ans, bool):
                    is_correct = ans is expected_true
                elif isinstance(ans, (int, float)):
                    is_correct = bool(int(ans)) is expected_true
                elif isinstance(ans, str):
                    norm = ans.strip().lower()
                    if expected_true:
                        is_correct = norm in ("true", "fact", "yes", "correct", "1")
                    else:
                        is_correct = norm in ("false", "myth", "no", "incorrect", "0", "busted")
                if not is_correct and myth_id not in seen_wrong:
                    seen_wrong.add(myth_id)
                    wrong_myths.append(myth_id)
            elif raw_key in VALID_MYTH_ID_SET:
                myth_total += 1
                # Raw myth IDs represent false myth statements; false/myth/0 busts them.
                is_correct = False
                if isinstance(ans, bool):
                    is_correct = ans is False
                elif isinstance(ans, (int, float)):
                    is_correct = int(ans) == 0
                elif isinstance(ans, str):
                    normalized = ans.strip().lower()
                    is_correct = normalized in ("false", "myth", "no", "incorrect", "0", "busted")
                if not is_correct and raw_key not in seen_wrong:
                    seen_wrong.add(raw_key)
                    wrong_myths.append(raw_key)
    elif body.wrongMythIds:
        myth_total = len(VALID_MYTH_IDS)
        for mid in body.wrongMythIds:
            clean_mid = str(mid).strip()
            if clean_mid in VALID_MYTH_ID_SET and clean_mid not in seen_wrong:
                seen_wrong.add(clean_mid)
                wrong_myths.append(clean_mid)

    misconception_score = max(0, myth_total - len(wrong_myths))

    if placement_score <= 2 or len(wrong_myths) >= 3:
        recommended_level = "beginner"
    elif placement_score <= 4:
        recommended_level = "intermediate"
    else:
        recommended_level = "advanced"

    recommended_roadmap_id = LEVEL_TO_ROADMAP[recommended_level]
    persisted = False

    if viewer is not None:
        profile = session.get(Profile, UUID(viewer.id))
        if profile is not None:
            profile.learner_level = LearnerLevel(recommended_level)
            profile.updated_at = datetime.now(timezone.utc)
            session.commit()
            persisted = True

    return {
        "ok": True,
        "score": placement_score,
        "total": placement_total,
        "quiz_score": placement_score,
        "quiz_total": placement_total,
        "placementScore": placement_score,
        "placementTotal": placement_total,
        "misconceptionScore": misconception_score,
        "misconceptionTotal": myth_total,
        "misconception_score": misconception_score,
        "misconception_total": myth_total,
        "wrongMythIds": wrong_myths,
        "wrong_myth_ids": wrong_myths,
        "recommendedLevel": recommended_level,
        "recommended_level": recommended_level,
        "recommendedRoadmapId": recommended_roadmap_id,
        "recommended_roadmap_id": recommended_roadmap_id,
        "persisted": persisted,
    }


@router.get("/api/roadmaps/{roadmap_id}")
def get_roadmap_detail(
    roadmap_id: str,
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    roadmap = _find_roadmap(session, roadmap_id)
    nodes, edges, prereqs, _children = _load_roadmap_graph(session, roadmap.id)
    node_ids = {n.id for n in nodes}

    progress_map: dict[str, NodeProgress] = {}
    if viewer is not None and node_ids:
        user_uuid = UUID(viewer.id)
        for row in (
            session.execute(
                select(NodeProgress).where(
                    NodeProgress.user_id == user_uuid,
                    NodeProgress.node_id.in_(node_ids),
                )
            )
            .scalars()
            .all()
        ):
            progress_map[row.node_id] = row

    completed_ids = {
        nid for nid, row in progress_map.items() if row.state == NodeProgressState.completed
    }
    serialized_nodes = [
        _serialize_node(n, prereqs.get(n.id, []), progress_map.get(n.id), completed_ids)
        for n in nodes
    ]
    serialized_edges = [
        {
            "from_node": e.from_node,
            "to_node": e.to_node,
            "fromNode": e.from_node,
            "toNode": e.to_node,
        }
        for e in edges
    ]
    node_progress_payload = {
        nid: {
            "state": _enum_str(row.state),
            "startedAt": _iso(row.started_at),
            "completedAt": _iso(row.completed_at),
            "updatedAt": _iso(row.updated_at),
        }
        for nid, row in progress_map.items()
    }
    summary = _summary_for(node_ids, progress_map)

    return {
        "ok": True,
        "roadmap": {
            "id": roadmap.id,
            "slug": roadmap.slug,
            "level": _enum_str(roadmap.level),
            "sortOrder": int(roadmap.sort_order),
            "estimatedHours": int(roadmap.estimated_hours),
            "title": {"en": roadmap.title_en, "bn": roadmap.title_bn},
            "title_en": roadmap.title_en,
            "title_bn": roadmap.title_bn,
            "description": {"en": roadmap.description_en, "bn": roadmap.description_bn},
            "description_en": roadmap.description_en,
            "description_bn": roadmap.description_bn,
        },
        "nodes": serialized_nodes,
        "edges": serialized_edges,
        "nodeProgress": node_progress_payload,
        "summary": summary,
    }


@router.get("/api/roadmaps/{roadmap_id}/next")
def get_next_roadmap_node(
    roadmap_id: str,
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    roadmap = _find_roadmap(session, roadmap_id)
    nodes, _edges, prereqs, _children = _load_roadmap_graph(session, roadmap.id)
    node_ids = {n.id for n in nodes}

    progress_map: dict[str, NodeProgress] = {}
    if viewer is not None and node_ids:
        user_uuid = UUID(viewer.id)
        for row in (
            session.execute(
                select(NodeProgress).where(
                    NodeProgress.user_id == user_uuid,
                    NodeProgress.node_id.in_(node_ids),
                )
            )
            .scalars()
            .all()
        ):
            progress_map[row.node_id] = row

    completed_ids = {
        nid for nid, row in progress_map.items() if row.state == NodeProgressState.completed
    }
    serialized = [
        _serialize_node(n, prereqs.get(n.id, []), progress_map.get(n.id), completed_ids)
        for n in nodes
    ]

    # Prefer an already-started node, otherwise the first unlocked uncompleted node.
    next_node = next((n for n in serialized if n["state"] == "started"), None)
    if next_node is None:
        next_node = next((n for n in serialized if n["state"] == "unlocked"), None)
    all_completed = bool(nodes) and len(completed_ids) >= len(nodes)

    return {
        "ok": True,
        "roadmapId": roadmap.id,
        "node": next_node,
        "allCompleted": all_completed,
    }


@router.get("/api/progress/nodes")
def get_user_node_progress(
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    user_uuid = UUID(me.id)
    rows = (
        session.execute(
            select(NodeProgress)
            .where(NodeProgress.user_id == user_uuid)
            .order_by(NodeProgress.updated_at.desc())
        )
        .scalars()
        .all()
    )
    all_nodes = session.execute(select(RoadmapNode)).scalars().all()
    node_meta = {n.id: n for n in all_nodes}
    roadmap_totals: dict[str, int] = defaultdict(int)
    for n in all_nodes:
        roadmap_totals[n.roadmap_id] += 1

    items: list[dict[str, Any]] = []
    by_node_id: dict[str, dict[str, Any]] = {}
    completed_count = 0
    started_count = 0
    per_roadmap_completed: dict[str, int] = defaultdict(int)
    per_roadmap_started: dict[str, int] = defaultdict(int)

    for row in rows:
        meta = node_meta.get(row.node_id)
        r_id = meta.roadmap_id if meta is not None else None
        st = _enum_str(row.state)
        if row.state == NodeProgressState.completed:
            completed_count += 1
            if r_id:
                per_roadmap_completed[r_id] += 1
        elif row.state == NodeProgressState.started:
            started_count += 1
            if r_id:
                per_roadmap_started[r_id] += 1

        entry = {
            "nodeId": row.node_id,
            "node_id": row.node_id,
            "roadmapId": r_id,
            "state": st,
            "startedAt": _iso(row.started_at),
            "completedAt": _iso(row.completed_at),
            "updatedAt": _iso(row.updated_at),
        }
        items.append(entry)
        by_node_id[row.node_id] = entry

    per_roadmap = {
        rid: {
            "nodeCount": total,
            "startedCount": per_roadmap_started.get(rid, 0),
            "completedCount": per_roadmap_completed.get(rid, 0),
            "completionPct": round((per_roadmap_completed.get(rid, 0) / total) * 100)
            if total > 0
            else 0,
        }
        for rid, total in roadmap_totals.items()
    }

    return {
        "ok": True,
        "nodes": items,
        "byNodeId": by_node_id,
        "completedCount": completed_count,
        "startedCount": started_count,
        "byRoadmap": per_roadmap,
        "streak": _compute_streak(list(rows)),
        "badges": _compute_badges(list(rows), node_meta, roadmap_totals),
    }


@router.put("/api/progress/nodes/{node_id}")
def upsert_node_progress(
    node_id: str,
    body: NodeProgressPutBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    clean_node_id = node_id.strip()
    target_state_raw = body.state.strip().lower()
    if target_state_raw not in ("started", "completed"):
        raise ApiError(400, "state must be 'started' or 'completed'.")
    target_state = NodeProgressState(target_state_raw)

    node = session.get(RoadmapNode, clean_node_id)
    if node is None:
        raise ApiError(404, "Roadmap node not found.")

    user_uuid = UUID(me.id)
    now = datetime.now(timezone.utc)

    roadmap_nodes, _edges, prereqs, children = _load_roadmap_graph(session, node.roadmap_id)
    roadmap_node_ids = {n.id for n in roadmap_nodes}
    progress_map = {
        row.node_id: row
        for row in session.execute(
            select(NodeProgress).where(
                NodeProgress.user_id == user_uuid,
                NodeProgress.node_id.in_(roadmap_node_ids),
            )
        )
        .scalars()
        .all()
    }
    completed_before = {
        nid for nid, r in progress_map.items() if r.state == NodeProgressState.completed
    }

    existing = progress_map.get(clean_node_id)
    if existing is None:
        existing = NodeProgress(
            user_id=user_uuid,
            node_id=clean_node_id,
            state=target_state,
            started_at=now,
            completed_at=now if target_state == NodeProgressState.completed else None,
            updated_at=now,
        )
        session.add(existing)
        progress_map[clean_node_id] = existing
    else:
        existing.state = target_state
        if target_state == NodeProgressState.completed:
            if existing.completed_at is None:
                existing.completed_at = now
        else:
            existing.completed_at = None
        existing.updated_at = now

    session.commit()
    session.refresh(existing)

    completed_after = {
        nid for nid, r in progress_map.items() if r.state == NodeProgressState.completed
    }
    newly_unlocked: list[str] = []
    if target_state == NodeProgressState.completed and clean_node_id not in completed_before:
        for child_id in children.get(clean_node_id, []):
            req_ids = prereqs.get(child_id, [])
            was_unlocked = all(pid in completed_before for pid in req_ids)
            is_unlocked = all(pid in completed_after for pid in req_ids)
            if is_unlocked and not was_unlocked:
                newly_unlocked.append(child_id)

    return {
        "ok": True,
        "roadmapId": node.roadmap_id,
        "progress": {
            "nodeId": existing.node_id,
            "node_id": existing.node_id,
            "state": _enum_str(existing.state),
            "startedAt": _iso(existing.started_at),
            "completedAt": _iso(existing.completed_at),
            "updatedAt": _iso(existing.updated_at),
        },
        "newlyUnlocked": newly_unlocked,
        "roadmapSummary": _summary_for(roadmap_node_ids, progress_map),
    }
