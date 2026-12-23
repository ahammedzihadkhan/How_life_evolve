from __future__ import annotations

import base64
import uuid
from collections import defaultdict
from datetime import date, datetime, timezone
from typing import Any
from urllib.parse import quote_plus
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel
from sqlalchemy import Text, and_, cast, delete, func, or_, select
from sqlalchemy.dialects.postgresql import ARRAY as PG_ARRAY, insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.config import settings
from app.core.rate_limit import enforce_comment_limit, get_rate_limiter
from app.core.security import ApiError
from app.core.supabase_auth import (
    PgUser,
    get_current_pg_user_optional,
    require_pg_user,
    require_reviewer_or_admin,
)
from app.db.postgres import get_pg_session
from app.models.pg_models import (
    Comment,
    Follow,
    ModerationLog,
    Paper,
    PaperAuthorship,
    PaperReaction,
    PaperSave,
    PaperSummary,
    Post,
    PostKind,
    Profile,
    ReactionKind,
    RoadmapNode,
)
from app.workers.paper_ingest import (
    lookup_paper_by_doi,
    normalize_doi,
    normalize_orcid,
    refresh_related_papers,
    upsert_papers,
)

router = APIRouter(tags=["papers-v2"])

MAX_COMMENT_DEPTH = 4


class PaperImportBody(BaseModel):
    doi: str


class PaperReactionBody(BaseModel):
    kind: str = "like"


class PaperCommentBody(BaseModel):
    body: str = ""
    parentId: str | None = None
    parent_id: str | None = None


class PaperShareBody(BaseModel):
    body: str = ""


class PaperClaimBody(BaseModel):
    profileId: str | None = None


class PaperSummaryCreateBody(BaseModel):
    lang: str = "en"
    body: str = ""


class PaperSummaryDecisionBody(BaseModel):
    action: str
    note: str | None = None


def _enum_val(val: Any) -> str:
    return str(getattr(val, "value", val))


def _iso(dt: datetime | date | None) -> str | None:
    return dt.isoformat() if dt is not None else None


def _parse_uuid(raw: str, msg: str = "Invalid ID.") -> UUID:
    try:
        return UUID(str(raw).strip())
    except (ValueError, TypeError) as exc:
        raise ApiError(404, msg) from exc


def _encode_cursor(pub_date: date | None, paper_id: UUID) -> str:
    d_str = pub_date.isoformat() if pub_date else "1970-01-01"
    raw = f"{d_str}|{paper_id}".encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _decode_cursor(cursor: str | None) -> tuple[date, UUID] | None:
    if not cursor or not cursor.strip():
        return None
    try:
        padded = cursor.strip() + "=" * (-len(cursor.strip()) % 4)
        decoded = base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8")
        d_str, uid_str = decoded.split("|", 1)
        return date.fromisoformat(d_str), UUID(uid_str)
    except Exception as exc:
        raise ApiError(400, "Invalid pagination cursor.") from exc


def hydrate_papers(
    session: Session,
    papers: list[Paper],
    viewer: PgUser | None,
    *,
    include_details: bool = False,
) -> list[dict[str, Any]]:
    if not papers:
        return []

    paper_ids = [p.id for p in papers]

    reaction_counts: dict[UUID, dict[str, int]] = defaultdict(
        lambda: {"like": 0, "star": 0, "brain": 0}
    )
    for pid, kind, cnt in session.execute(
        select(PaperReaction.paper_id, PaperReaction.kind, func.count())
        .where(PaperReaction.paper_id.in_(paper_ids))
        .group_by(PaperReaction.paper_id, PaperReaction.kind)
    ).all():
        reaction_counts[pid][_enum_val(kind)] = int(cnt)

    comment_counts: dict[UUID, int] = defaultdict(int)
    for pid, cnt in session.execute(
        select(Comment.paper_id, func.count(Comment.id))
        .where(Comment.paper_id.in_(paper_ids), Comment.deleted_at.is_(None))
        .group_by(Comment.paper_id)
    ).all():
        if pid is not None:
            comment_counts[pid] = int(cnt)

    viewer_reactions: dict[UUID, list[str]] = defaultdict(list)
    saved_ids: set[UUID] = set()
    if viewer is not None:
        v_uuid = UUID(viewer.id)
        for pid, kind in session.execute(
            select(PaperReaction.paper_id, PaperReaction.kind).where(
                PaperReaction.user_id == v_uuid,
                PaperReaction.paper_id.in_(paper_ids),
            )
        ).all():
            viewer_reactions[pid].append(_enum_val(kind))
        for pid in session.execute(
            select(PaperSave.paper_id).where(
                PaperSave.user_id == v_uuid,
                PaperSave.paper_id.in_(paper_ids),
            )
        ).scalars():
            saved_ids.add(pid)

    prereq_map: dict[str, dict[str, Any]] = {}
    authorships_by_paper: dict[UUID, list[dict[str, Any]]] = defaultdict(list)
    summaries_by_paper: dict[UUID, list[dict[str, Any]]] = defaultdict(list)

    if include_details:
        all_prereq_ids = list(
            {nid for p in papers for nid in (p.prerequisite_node_ids or []) if nid}
        )
        if all_prereq_ids:
            for node in (
                session.execute(
                    select(RoadmapNode).where(RoadmapNode.id.in_(all_prereq_ids))
                )
                .scalars()
                .all()
            ):
                prereq_map[node.id] = {
                    "id": node.id,
                    "roadmapId": node.roadmap_id,
                    "kind": _enum_val(node.kind),
                    "contentRef": node.content_ref,
                    "titleEn": node.title_en,
                    "titleBn": node.title_bn,
                    "estimatedMinutes": int(node.estimated_minutes),
                }

        auth_rows = session.execute(
            select(PaperAuthorship).where(PaperAuthorship.paper_id.in_(paper_ids))
        ).scalars().all()
        if auth_rows:
            prof_ids = list({a.profile_id for a in auth_rows})
            profs = {
                pr.id: pr
                for pr in session.execute(select(Profile).where(Profile.id.in_(prof_ids)))
                .scalars()
                .all()
            }
            for a in auth_rows:
                pr = profs.get(a.profile_id)
                if pr is not None:
                    authorships_by_paper[a.paper_id].append(
                        {
                            "profileId": str(pr.id),
                            "handle": pr.handle,
                            "displayName": pr.display_name,
                            "avatarUrl": pr.avatar_url,
                            "avatarColor": pr.avatar_color,
                            "orcid": pr.orcid,
                            "verifiedVia": a.verified_via,
                            "isVerifiedResearcher": bool(pr.is_verified_researcher),
                        }
                    )

        sum_filters: list[Any] = [PaperSummary.paper_id.in_(paper_ids)]
        if viewer is None:
            sum_filters.append(PaperSummary.status == "approved")
        elif viewer.role not in ("reviewer", "admin"):
            sum_filters.append(
                or_(
                    PaperSummary.status == "approved",
                    PaperSummary.author_id == UUID(viewer.id),
                )
            )
        sum_rows = (
            session.execute(
                select(PaperSummary)
                .where(*sum_filters)
                .order_by(PaperSummary.created_at.desc())
            )
            .scalars()
            .all()
        )
        if sum_rows:
            s_author_ids = list({s.author_id for s in sum_rows})
            s_authors = {
                pr.id: pr
                for pr in session.execute(select(Profile).where(Profile.id.in_(s_author_ids)))
                .scalars()
                .all()
            }
            for s in sum_rows:
                sa = s_authors.get(s.author_id)
                summaries_by_paper[s.paper_id].append(
                    {
                        "id": str(s.id),
                        "paperId": str(s.paper_id),
                        "lang": s.lang,
                        "body": s.body,
                        "status": s.status,
                        "createdAt": _iso(s.created_at),
                        "updatedAt": _iso(s.updated_at),
                        "author": (
                            {
                                "id": str(sa.id),
                                "handle": sa.handle,
                                "displayName": sa.display_name,
                                "isVerifiedResearcher": bool(sa.is_verified_researcher),
                            }
                            if sa is not None
                            else None
                        ),
                    }
                )

    results: list[dict[str, Any]] = []
    for p in papers:
        scholar_query = (p.doi or "").strip() or (p.title or "").strip()
        scholar_url = (
            f"https://scholar.google.com/scholar?q={quote_plus(scholar_query)}"
            if scholar_query
            else None
        )
        enriched_authors: list[dict[str, Any]] = []
        for a in list(p.authors or []):
            if isinstance(a, dict):
                a_name = str(a.get("name") or "").strip()
                a_copy = dict(a)
                if a_name:
                    a_copy["scholarUrl"] = (
                        f"https://scholar.google.com/scholar?q={quote_plus(f'author:\"{a_name}\"')}"
                    )
                enriched_authors.append(a_copy)
            else:
                enriched_authors.append(a)
        is_nature = (
            str(p.source or "").lower() == "nature"
            or "nature" in str(p.journal or "").lower()
            or str(p.doi or "").lower().startswith("10.1038/")
        )
        item: dict[str, Any] = {
            "id": str(p.id),
            "doi": p.doi,
            "pmid": p.pmid,
            "preprintId": p.preprint_id,
            "title": p.title,
            "authors": enriched_authors,
            "journal": p.journal,
            "publishedAt": _iso(p.published_at),
            "isPreprint": bool(p.is_preprint),
            "isNature": is_nature,
            "abstract": p.abstract,
            "abstractLicense": p.abstract_license,
            "url": p.url,
            "scholarUrl": scholar_url,
            "topics": list(p.topics or []),
            "prerequisiteNodeIds": list(p.prerequisite_node_ids or []),
            "citationCount": p.citation_count,
            "source": p.source,
            "fetchedAt": _iso(p.fetched_at),
            "reactions": dict(reaction_counts[p.id]),
            "viewerReactions": list(viewer_reactions[p.id]),
            "isSaved": p.id in saved_ids,
            "commentCount": int(comment_counts[p.id]),
        }
        if include_details:
            item["prerequisiteNodes"] = [
                prereq_map[nid]
                for nid in (p.prerequisite_node_ids or [])
                if nid in prereq_map
            ]
            item["authorships"] = list(authorships_by_paper[p.id])
            item["summaries"] = list(summaries_by_paper[p.id])
        results.append(item)
    return results


def _profile_interest_topics(profile: Profile | None) -> list[str]:
    if profile is None:
        return []
    raw_terms = [str(x).strip().lower() for x in (profile.interests or []) if str(x).strip()]
    if profile.field and profile.field.strip():
        raw_terms.append(profile.field.strip().lower())
    if not raw_terms:
        return []
    mapping = (
        ("antibiotic-resistance", ("antibiotic", "antimicrobial", "resistance", "mrsa", "amr")),
        ("population-genetics", ("population", "drift", "coalescent", "allele", "neutral")),
        ("phylogenetics", ("phylogen", "tree", "clad", "systematics", "taxonomy")),
        ("molecular-evolution", ("molecular", "mutation", "substitution", "ltee", "dn/ds")),
        ("bioinformatics", ("bioinfo", "algorithm", "alignment", "computational", "blast", "hmm")),
        ("genomics", ("genom", "sequencing", "transcriptom", "assembly", "crispr")),
        ("evolutionary-biology", ("evolution", "selection", "speciation", "adaptation", "darwin", "ecology")),
    )
    matched: list[str] = []
    for slug, cues in mapping:
        if any(cue in term or term == slug for term in raw_terms for cue in cues):
            matched.append(slug)
    return matched


@router.get("/api/papers")
def list_papers(
    topic: str | None = Query(None),
    source: str | None = Query(None),
    since: str | None = Query(None),
    preprint: bool | None = Query(None),
    following: bool = Query(False),
    for_me: bool = Query(False),
    q: str | None = Query(None),
    cursor: str | None = Query(None),
    limit: int = Query(20, ge=1, le=50),
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    filters: list[Any] = []
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"

    if preprint is not None:
        filters.append(Paper.is_preprint.is_(preprint))

    clean_source = (source or "").strip().lower()
    if clean_source == "nature":
        filters.append(
            or_(
                func.lower(Paper.source) == "nature",
                Paper.journal.ilike("%nature%"),
                Paper.doi.ilike("10.1038/%"),
            )
        )
    elif clean_source and clean_source != "all":
        filters.append(func.lower(Paper.source) == clean_source)

    if since:
        try:
            since_date = date.fromisoformat(since.strip())
            filters.append(Paper.published_at >= since_date)
        except ValueError as exc:
            raise ApiError(400, "since must be YYYY-MM-DD.") from exc

    if following:
        if viewer is None:
            return {
                "ok": True,
                "items": [],
                "nextCursor": None,
                "hasMore": False,
                "lastRefreshedAt": None,
                "autoRefreshSeconds": settings.paper_auto_refresh_seconds,
            }
        followed_ids = list(
            session.execute(
                select(Follow.following_id).where(Follow.follower_id == UUID(viewer.id))
            ).scalars()
        )
        if not followed_ids:
            return {
                "ok": True,
                "items": [],
                "nextCursor": None,
                "hasMore": False,
                "lastRefreshedAt": None,
                "autoRefreshSeconds": settings.paper_auto_refresh_seconds,
            }
        authored_ids = set(
            session.execute(
                select(PaperAuthorship.paper_id).where(
                    PaperAuthorship.profile_id.in_(followed_ids)
                )
            ).scalars()
        )
        shared_ids = set(
            session.execute(
                select(Post.paper_id).where(
                    Post.author_id.in_(followed_ids),
                    Post.paper_id.is_not(None),
                    Post.deleted_at.is_(None),
                )
            ).scalars()
        )
        combined_ids = list(authored_ids | shared_ids)
        if not combined_ids:
            return {
                "ok": True,
                "items": [],
                "nextCursor": None,
                "hasMore": False,
                "lastRefreshedAt": None,
                "autoRefreshSeconds": settings.paper_auto_refresh_seconds,
            }
        filters.append(Paper.id.in_(combined_ids))

    my_topics: list[str] = []
    if for_me and viewer is not None:
        profile = session.get(Profile, UUID(viewer.id))
        my_topics = _profile_interest_topics(profile)
        if my_topics and dialect == "postgresql":
            filters.append(
                or_(*[cast(Paper.topics, PG_ARRAY(Text)).contains([t]) for t in my_topics])
            )

    clean_topic = (topic or "").strip().lower()
    if clean_topic and dialect == "postgresql":
        filters.append(cast(Paper.topics, PG_ARRAY(Text)).contains([clean_topic]))

    if q and q.strip():
        query_text = q.strip()
        if dialect == "postgresql":
            filters.append(
                or_(
                    Paper.search_vector.op("@@")(func.plainto_tsquery("english", query_text)),
                    Paper.title.ilike(f"%{query_text}%"),
                    Paper.journal.ilike(f"%{query_text}%"),
                    Paper.doi.ilike(f"%{query_text}%"),
                )
            )
        else:
            pat = f"%{query_text}%"
            filters.append(
                or_(
                    Paper.title.ilike(pat),
                    Paper.abstract.ilike(pat),
                    Paper.journal.ilike(pat),
                )
            )

    decoded = _decode_cursor(cursor)
    if decoded is not None:
        cur_date, cur_id = decoded
        filters.append(
            or_(
                Paper.published_at < cur_date,
                and_(Paper.published_at == cur_date, Paper.id < cur_id),
            )
        )

    need_py_topic_filter = dialect != "postgresql" and (bool(clean_topic) or bool(my_topics))
    fetch_limit = 200 if need_py_topic_filter else limit + 1
    rows = (
        session.execute(
            select(Paper)
            .where(*filters)
            .order_by(Paper.published_at.desc(), Paper.id.desc())
            .limit(fetch_limit)
        )
        .scalars()
        .all()
    )

    if need_py_topic_filter:
        if clean_topic:
            rows = [
                p for p in rows if clean_topic in [str(t).lower() for t in (p.topics or [])]
            ]
        if my_topics:
            my_set = set(my_topics)
            rows = [
                p for p in rows if any(str(t).lower() in my_set for t in (p.topics or []))
            ]

    last_refreshed = session.execute(select(func.max(Paper.fetched_at))).scalar()
    has_more = len(rows) > limit
    page_rows = list(rows[:limit])
    next_cursor = (
        _encode_cursor(page_rows[-1].published_at, page_rows[-1].id)
        if has_more and page_rows
        else None
    )
    items = hydrate_papers(session, page_rows, viewer, include_details=False)
    return {
        "ok": True,
        "items": items,
        "nextCursor": next_cursor,
        "hasMore": has_more,
        "lastRefreshedAt": _iso(last_refreshed),
        "autoRefreshSeconds": settings.paper_auto_refresh_seconds,
    }


@router.post("/api/papers/refresh")
def trigger_papers_refresh(
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    get_rate_limiter().enforce(
        "papers:global_refresh",
        limit=2,
        window_seconds=60,
        message="Papers were just refreshed. Please wait a minute.",
    )
    return refresh_related_papers(session)


@router.get("/api/saved")
def list_saved_papers(
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    rows = (
        session.execute(
            select(Paper)
            .join(PaperSave, PaperSave.paper_id == Paper.id)
            .where(PaperSave.user_id == UUID(me.id))
            .order_by(PaperSave.created_at.desc())
        )
        .scalars()
        .all()
    )
    items = hydrate_papers(session, list(rows), me, include_details=False)
    return {"ok": True, "items": items, "total": len(items)}


@router.post("/api/papers/import", status_code=status.HTTP_201_CREATED)
def import_paper_by_doi(
    body: PaperImportBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    get_rate_limiter().enforce(
        f"paper_import:{me.id}",
        limit=10,
        window_seconds=60,
        message="Importing papers too quickly.",
    )
    clean_doi = normalize_doi(body.doi)
    if not clean_doi:
        raise ApiError(400, "Invalid DOI format.")

    existing = session.execute(
        select(Paper).where(func.lower(Paper.doi) == clean_doi)
    ).scalar_one_or_none()
    if existing is not None:
        return {
            "ok": True,
            "paper": hydrate_papers(session, [existing], me, include_details=True)[0],
            "imported": False,
        }

    try:
        record = lookup_paper_by_doi(clean_doi)
    except ValueError as exc:
        raise ApiError(400, str(exc)) from exc
    except LookupError as exc:
        raise ApiError(404, str(exc)) from exc
    except Exception as exc:
        raise ApiError(502, "Failed to reach external scholarly metadata API.") from exc

    upsert_papers(session, [record])
    saved = session.execute(
        select(Paper).where(func.lower(Paper.doi) == clean_doi)
    ).scalar_one_or_none()
    if saved is None:
        raise ApiError(500, "Failed to persist imported paper.")

    return {
        "ok": True,
        "paper": hydrate_papers(session, [saved], me, include_details=True)[0],
        "imported": True,
    }


@router.get("/api/papers/{paper_id}")
def get_paper_detail(
    paper_id: str,
    viewer: PgUser | None = Depends(get_current_pg_user_optional),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    paper_uuid = _parse_uuid(paper_id, "Paper not found.")
    paper = session.get(Paper, paper_uuid)
    if paper is None:
        raise ApiError(404, "Paper not found.")
    hydrated = hydrate_papers(session, [paper], viewer, include_details=True)[0]
    return {"ok": True, "paper": hydrated}


@router.post("/api/papers/{paper_id}/save")
def toggle_save_paper(
    paper_id: str,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    paper_uuid = _parse_uuid(paper_id, "Paper not found.")
    if session.get(Paper, paper_uuid) is None:
        raise ApiError(404, "Paper not found.")

    user_uuid = UUID(me.id)
    now = datetime.now(timezone.utc)
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    if dialect == "postgresql":
        ins = (
            pg_insert(PaperSave)
            .values(user_id=user_uuid, paper_id=paper_uuid, created_at=now)
            .on_conflict_do_nothing(index_elements=["user_id", "paper_id"])
            .returning(PaperSave.paper_id)
        )
    elif dialect == "sqlite":
        ins = (
            sqlite_insert(PaperSave)
            .values(user_id=user_uuid, paper_id=paper_uuid, created_at=now)
            .on_conflict_do_nothing(index_elements=["user_id", "paper_id"])
            .returning(PaperSave.paper_id)
        )
    else:
        raise ApiError(500, "Unsupported database dialect.")

    inserted = session.execute(ins).scalar_one_or_none()
    if inserted is not None:
        saved = True
    else:
        session.execute(
            delete(PaperSave).where(
                PaperSave.user_id == user_uuid, PaperSave.paper_id == paper_uuid
            )
        )
        saved = False

    session.commit()
    return {"ok": True, "paperId": str(paper_uuid), "saved": saved, "isSaved": saved}


@router.post("/api/papers/{paper_id}/reactions")
def toggle_paper_reaction(
    paper_id: str,
    body: PaperReactionBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    paper_uuid = _parse_uuid(paper_id, "Paper not found.")
    if session.get(Paper, paper_uuid) is None:
        raise ApiError(404, "Paper not found.")

    raw_kind = body.kind.strip().lower()
    try:
        kind = ReactionKind(raw_kind)
    except ValueError as exc:
        raise ApiError(400, "Reaction kind must be like, star, or brain.") from exc

    user_uuid = UUID(me.id)
    now = datetime.now(timezone.utc)
    dialect = session.bind.dialect.name if session.bind is not None else "postgresql"
    if dialect == "postgresql":
        ins = (
            pg_insert(PaperReaction)
            .values(user_id=user_uuid, paper_id=paper_uuid, kind=kind, created_at=now)
            .on_conflict_do_nothing(index_elements=["user_id", "paper_id", "kind"])
            .returning(PaperReaction.paper_id)
        )
    elif dialect == "sqlite":
        ins = (
            sqlite_insert(PaperReaction)
            .values(user_id=user_uuid, paper_id=paper_uuid, kind=kind, created_at=now)
            .on_conflict_do_nothing(index_elements=["user_id", "paper_id", "kind"])
            .returning(PaperReaction.paper_id)
        )
    else:
        raise ApiError(500, "Unsupported database dialect.")

    inserted = session.execute(ins).scalar_one_or_none()
    if inserted is not None:
        active = True
    else:
        session.execute(
            delete(PaperReaction).where(
                PaperReaction.user_id == user_uuid,
                PaperReaction.paper_id == paper_uuid,
                PaperReaction.kind == kind,
            )
        )
        active = False

    session.commit()
    counts = {"like": 0, "star": 0, "brain": 0}
    for k, cnt in session.execute(
        select(PaperReaction.kind, func.count())
        .where(PaperReaction.paper_id == paper_uuid)
        .group_by(PaperReaction.kind)
    ).all():
        counts[_enum_val(k)] = int(cnt)
    mine = [
        _enum_val(k)
        for k in session.execute(
            select(PaperReaction.kind).where(
                PaperReaction.paper_id == paper_uuid,
                PaperReaction.user_id == user_uuid,
            )
        ).scalars()
    ]
    return {
        "ok": True,
        "paperId": str(paper_uuid),
        "kind": raw_kind,
        "active": active,
        "reactions": counts,
        "viewerReactions": mine,
    }


def _compute_depths(comments: list[Comment]) -> dict[UUID, int]:
    parent_by_id = {c.id: c.parent_id for c in comments}
    cache: dict[UUID, int] = {}

    def depth_of(cid: UUID) -> int:
        if cid in cache:
            return cache[cid]
        pid = parent_by_id.get(cid)
        if pid is None or pid not in parent_by_id:
            cache[cid] = 1
        else:
            cache[cid] = min(MAX_COMMENT_DEPTH + 1, depth_of(pid) + 1)
        return cache[cid]

    for c in comments:
        depth_of(c.id)
    return cache


@router.get("/api/papers/{paper_id}/comments")
def list_paper_comments(
    paper_id: str,
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    paper_uuid = _parse_uuid(paper_id, "Paper not found.")
    if session.get(Paper, paper_uuid) is None:
        raise ApiError(404, "Paper not found.")

    rows = (
        session.execute(
            select(Comment)
            .where(Comment.paper_id == paper_uuid, Comment.deleted_at.is_(None))
            .order_by(Comment.created_at.asc())
        )
        .scalars()
        .all()
    )
    author_ids = list({c.author_id for c in rows})
    authors = (
        {
            p.id: p
            for p in session.execute(select(Profile).where(Profile.id.in_(author_ids)))
            .scalars()
            .all()
        }
        if author_ids
        else {}
    )
    depths = _compute_depths(list(rows))
    items = [
        {
            "id": str(c.id),
            "paperId": str(c.paper_id),
            "parentId": str(c.parent_id) if c.parent_id else None,
            "depth": depths.get(c.id, 1),
            "body": c.body,
            "isAuthorResponse": bool(c.is_author_response),
            "createdAt": _iso(c.created_at),
            "author": (
                {
                    "id": str(authors[c.author_id].id),
                    "handle": authors[c.author_id].handle,
                    "displayName": authors[c.author_id].display_name,
                    "avatarUrl": authors[c.author_id].avatar_url,
                    "avatarColor": authors[c.author_id].avatar_color,
                    "isVerifiedResearcher": bool(authors[c.author_id].is_verified_researcher),
                }
                if c.author_id in authors
                else None
            ),
        }
        for c in rows
    ]
    return {"ok": True, "items": items, "total": len(items)}


@router.post("/api/papers/{paper_id}/comments", status_code=status.HTTP_201_CREATED)
def add_paper_comment(
    paper_id: str,
    body: PaperCommentBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    enforce_comment_limit(me.id)

    paper_uuid = _parse_uuid(paper_id, "Paper not found.")
    if session.get(Paper, paper_uuid) is None:
        raise ApiError(404, "Paper not found.")

    text_body = (body.body or "").strip()
    if not text_body:
        raise ApiError(400, "Comment body cannot be empty.")
    if len(text_body) > 2000:
        raise ApiError(400, "Comment must be 2000 characters or fewer.")

    raw_parent = (body.parentId or body.parent_id or "").strip()
    parent_comment: Comment | None = None
    depth = 1
    if raw_parent:
        parent_uuid = _parse_uuid(raw_parent, "Parent comment not found.")
        parent_comment = session.get(Comment, parent_uuid)
        if (
            parent_comment is None
            or parent_comment.deleted_at is not None
            or parent_comment.paper_id != paper_uuid
        ):
            raise ApiError(404, "Parent comment not found.")
        depth = 2
        cursor = parent_comment.parent_id
        seen: set[UUID] = {parent_comment.id}
        while cursor is not None and cursor not in seen:
            seen.add(cursor)
            depth += 1
            if depth > MAX_COMMENT_DEPTH:
                raise ApiError(400, f"Maximum reply nesting depth ({MAX_COMMENT_DEPTH}) reached.")
            anc = session.get(Comment, cursor)
            cursor = anc.parent_id if anc is not None else None

    user_uuid = UUID(me.id)
    is_paper_author = (
        session.execute(
            select(PaperAuthorship.profile_id).where(
                PaperAuthorship.paper_id == paper_uuid,
                PaperAuthorship.profile_id == user_uuid,
            )
        ).scalar_one_or_none()
        is not None
    )

    now = datetime.now(timezone.utc)
    comment = Comment(
        id=uuid.uuid4(),
        author_id=user_uuid,
        paper_id=paper_uuid,
        parent_id=parent_comment.id if parent_comment is not None else None,
        body=text_body,
        is_author_response=is_paper_author,
        created_at=now,
    )
    session.add(comment)
    session.commit()
    session.refresh(comment)
    author = session.get(Profile, user_uuid)

    return {
        "ok": True,
        "comment": {
            "id": str(comment.id),
            "paperId": str(comment.paper_id),
            "parentId": str(comment.parent_id) if comment.parent_id else None,
            "depth": depth,
            "body": comment.body,
            "isAuthorResponse": bool(comment.is_author_response),
            "createdAt": _iso(comment.created_at),
            "author": (
                {
                    "id": str(author.id),
                    "handle": author.handle,
                    "displayName": author.display_name,
                    "avatarUrl": author.avatar_url,
                    "avatarColor": author.avatar_color,
                    "isVerifiedResearcher": bool(author.is_verified_researcher),
                }
                if author is not None
                else None
            ),
        },
    }


@router.post("/api/papers/{paper_id}/share", status_code=status.HTTP_201_CREATED)
def share_paper_to_feed(
    paper_id: str,
    body: PaperShareBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    from app.routers.posts_v2 import hydrate_posts

    paper_uuid = _parse_uuid(paper_id, "Paper not found.")
    paper = session.get(Paper, paper_uuid)
    if paper is None:
        raise ApiError(404, "Paper not found.")

    commentary = (body.body or "").strip()
    if len(commentary) > 1000:
        raise ApiError(400, "Commentary must be 1000 characters or fewer.")

    post = Post(
        id=uuid.uuid4(),
        author_id=UUID(me.id),
        kind=PostKind.paper_share,
        body=commentary,
        paper_id=paper.id,
        topic_tags=list(paper.topics or [])[:8],
        status="visible",
        created_at=datetime.now(timezone.utc),
    )
    session.add(post)
    session.commit()
    session.refresh(post)

    hydrated = hydrate_posts(session, [post], me)[0]
    return {"ok": True, "post": hydrated}


@router.post("/api/papers/{paper_id}/claim")
def claim_paper_authorship(
    paper_id: str,
    body: PaperClaimBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    paper_uuid = _parse_uuid(paper_id, "Paper not found.")
    paper = session.get(Paper, paper_uuid)
    if paper is None:
        raise ApiError(404, "Paper not found.")

    target_uuid = UUID(me.id)
    verified_via = "orcid"
    if body.profileId and body.profileId.strip() != me.id:
        if me.role != "admin":
            raise ApiError(403, "Only admins can verify authorship for another profile.")
        target_uuid = _parse_uuid(body.profileId, "Profile not found.")
        verified_via = "admin"

    profile = session.get(Profile, target_uuid)
    if profile is None:
        raise ApiError(404, "Profile not found.")

    if verified_via == "orcid":
        user_orcid = normalize_orcid(profile.orcid)
        if not user_orcid:
            if me.role == "admin":
                verified_via = "admin"
            else:
                raise ApiError(
                    400,
                    "Add your ORCID iD to your profile before claiming paper authorship.",
                )
        else:
            author_orcids = {
                normalize_orcid(a.get("orcid"))
                for a in (paper.authors or [])
                if isinstance(a, dict) and a.get("orcid")
            }
            if user_orcid not in author_orcids:
                if me.role == "admin":
                    verified_via = "admin"
                else:
                    raise ApiError(
                        403,
                        f"Your ORCID ({user_orcid}) does not match any listed author on this paper.",
                    )

    now = datetime.now(timezone.utc)
    existing = session.execute(
        select(PaperAuthorship).where(
            PaperAuthorship.profile_id == target_uuid,
            PaperAuthorship.paper_id == paper_uuid,
        )
    ).scalar_one_or_none()
    if existing is None:
        session.add(
            PaperAuthorship(
                profile_id=target_uuid,
                paper_id=paper_uuid,
                verified_via=verified_via,
                created_at=now,
            )
        )
    profile.is_verified_researcher = True
    profile.updated_at = now
    session.commit()

    return {
        "ok": True,
        "paperId": str(paper_uuid),
        "profileId": str(target_uuid),
        "verifiedVia": existing.verified_via if existing is not None else verified_via,
        "isVerifiedResearcher": True,
    }


@router.post("/api/papers/{paper_id}/summaries", status_code=status.HTTP_201_CREATED)
def submit_paper_summary(
    paper_id: str,
    body: PaperSummaryCreateBody,
    me: PgUser = Depends(require_pg_user),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    paper_uuid = _parse_uuid(paper_id, "Paper not found.")
    if session.get(Paper, paper_uuid) is None:
        raise ApiError(404, "Paper not found.")

    lang = body.lang.strip().lower()
    if lang not in ("en", "bn"):
        raise ApiError(400, "lang must be 'en' or 'bn'.")

    text_body = (body.body or "").strip()
    if not text_body:
        raise ApiError(400, "Summary body cannot be empty.")
    if len(text_body) > 4000:
        raise ApiError(400, "Summary must be 4000 characters or fewer.")

    auto_approve = me.is_verified_researcher or me.role in ("reviewer", "admin")
    summary_status = "approved" if auto_approve else "pending"
    now = datetime.now(timezone.utc)

    summary = PaperSummary(
        id=uuid.uuid4(),
        paper_id=paper_uuid,
        author_id=UUID(me.id),
        lang=lang,
        body=text_body,
        status=summary_status,
        created_at=now,
        updated_at=now,
    )
    session.add(summary)
    session.commit()
    session.refresh(summary)

    return {
        "ok": True,
        "summary": {
            "id": str(summary.id),
            "paperId": str(summary.paper_id),
            "lang": summary.lang,
            "body": summary.body,
            "status": summary.status,
            "createdAt": _iso(summary.created_at),
        },
    }


@router.post("/api/admin/paper-summaries/{summary_id}/decision")
def decide_paper_summary(
    summary_id: str,
    body: PaperSummaryDecisionBody,
    me: PgUser = Depends(require_reviewer_or_admin),
    session: Session = Depends(get_pg_session),
) -> dict[str, Any]:
    s_uuid = _parse_uuid(summary_id, "Summary not found.")
    summary = session.get(PaperSummary, s_uuid)
    if summary is None:
        raise ApiError(404, "Summary not found.")

    action = body.action.strip().lower()
    if action not in ("approve", "reject"):
        raise ApiError(400, "action must be approve or reject.")

    summary.status = "approved" if action == "approve" else "rejected"
    summary.updated_at = datetime.now(timezone.utc)
    session.add(
        ModerationLog(
            actor_id=UUID(me.id),
            target_type="paper",
            target_id=str(summary.paper_id),
            action=f"summary:{action}",
            note=body.note or f"Paper summary {summary.id} -> {summary.status}",
            metadata_json={"summaryId": str(summary.id), "status": summary.status},
            created_at=datetime.now(timezone.utc),
        )
    )
    session.commit()
    session.refresh(summary)

    return {
        "ok": True,
        "summary": {
            "id": str(summary.id),
            "paperId": str(summary.paper_id),
            "status": summary.status,
        },
    }
