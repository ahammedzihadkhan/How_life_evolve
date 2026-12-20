from __future__ import annotations

import os
import time
import uuid

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.config import settings
from app.db.postgres import create_pg_engine, create_session_factory
from app.main import create_app
from app.models.pg_models import Paper, Post, Profile
from app.routers import papers_v2
from app.workers.paper_ingest import (
    parse_biorxiv_payload,
    parse_europepmc_payload,
    parse_openalex_work,
    parse_pubmed_payload,
    upsert_papers,
)

LIVE_PG_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@127.0.0.1:5432/howlifeevolves",
)


def _make_token(user_id: uuid.UUID, email: str = "phase5@example.com") -> str:
    now = int(time.time())
    return jwt.encode(
        {"sub": str(user_id), "email": email, "iat": now, "exp": now + 3600},
        settings.jwt_secret,
        algorithm="HS256",
    )


@pytest.fixture(scope="module")
def pg_engine():
    engine = create_pg_engine(LIVE_PG_URL)
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        engine.dispose()
        pytest.skip(f"Live PostgreSQL 16 not reachable at {LIVE_PG_URL}: {exc}")
    yield engine
    engine.dispose()


@pytest.fixture()
def live_p5(pg_engine, tmp_path):
    factory = create_session_factory(pg_engine)
    member_id = uuid.uuid4()
    researcher_id = uuid.uuid4()
    reviewer_id = uuid.uuid4()
    test_orcid = "0000-0002-1825-0097"
    test_doi = f"10.1101/test.phase5.{member_id.hex[:8]}"

    with factory() as session:
        session.execute(
            text(
                """
                INSERT INTO auth.users (id, email, raw_user_meta_data)
                VALUES
                  (:m, :em, CAST(:mm AS jsonb)),
                  (:res, :eres, CAST(:mres AS jsonb)),
                  (:rev, :erev, CAST(:mrev AS jsonb))
                """
            ),
            {
                "m": member_id,
                "em": f"p5-m-{member_id.hex[:8]}@example.com",
                "mm": f'{{"display_name": "P5 Member", "handle": "p5_m_{member_id.hex[:6]}"}}',
                "res": researcher_id,
                "eres": f"p5-res-{researcher_id.hex[:8]}@example.com",
                "mres": f'{{"display_name": "Dr. Researcher", "handle": "p5_res_{researcher_id.hex[:6]}"}}',
                "rev": reviewer_id,
                "erev": f"p5-rev-{reviewer_id.hex[:8]}@example.com",
                "mrev": f'{{"display_name": "P5 Reviewer", "handle": "p5_rev_{reviewer_id.hex[:6]}"}}',
            },
        )
        session.execute(
            text("UPDATE public.profiles SET orcid = :orcid WHERE id = :res"),
            {"orcid": test_orcid, "res": researcher_id},
        )
        session.execute(
            text("UPDATE public.profiles SET role = 'reviewer' WHERE id = :rev"),
            {"rev": reviewer_id},
        )
        session.commit()

    app = create_app(
        pg_session_factory_override=factory,
        uploads_dir_override=tmp_path / "uploads",
        seed_on_startup=False,
    )
    try:
        with TestClient(app) as client:
            yield {
                "client": client,
                "factory": factory,
                "member_id": member_id,
                "researcher_id": researcher_id,
                "reviewer_id": reviewer_id,
                "test_orcid": test_orcid,
                "test_doi": test_doi,
                "h_member": f"p5_m_{member_id.hex[:6]}",
                "h_researcher": f"p5_res_{researcher_id.hex[:6]}",
                "t_member": _make_token(member_id, "m@example.com"),
                "t_researcher": _make_token(researcher_id, "res@example.com"),
                "t_reviewer": _make_token(reviewer_id, "rev@example.com"),
            }
    finally:
        with factory() as session:
            session.execute(
                text("DELETE FROM public.moderation_logs WHERE actor_id IN (:m, :res, :rev)"),
                {"m": member_id, "res": researcher_id, "rev": reviewer_id},
            )
            session.execute(
                text("DELETE FROM auth.users WHERE id IN (:m, :res, :rev)"),
                {"m": member_id, "res": researcher_id, "rev": reviewer_id},
            )
            session.execute(
                text("DELETE FROM public.papers WHERE doi = :doi"),
                {"doi": test_doi},
            )
            session.commit()


def test_live_alembic_0005_rls_and_curated_papers(pg_engine) -> None:
    with pg_engine.connect() as conn:
        rev = conn.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        assert rev >= "0005_phase5_papers"

        paper_cnt = conn.execute(text("SELECT count(*) FROM public.papers")).scalar_one()
        assert paper_cnt >= 6

        for tbl in (
            "papers",
            "paper_summaries",
            "paper_saves",
            "paper_authorships",
            "paper_reactions",
        ):
            rls = conn.execute(
                text(
                    "SELECT relrowsecurity FROM pg_class c "
                    "JOIN pg_namespace n ON n.oid = c.relnamespace "
                    "WHERE n.nspname = 'public' AND c.relname = :tbl"
                ),
                {"tbl": tbl},
            ).scalar_one()
            assert rls is True, f"RLS not enabled on public.{tbl}"


def test_recorded_fixture_parsers_licensing_and_idempotent_upsert(pg_engine) -> None:
    """Zero external HTTP calls: test bioRxiv, Europe PMC, PubMed, OpenAlex + licensing."""
    # 1. bioRxiv preprint fixture (abstract permitted)
    biorxiv_items = parse_biorxiv_payload(
        {
            "collection": [
                {
                    "doi": "10.1101/2026.01.01.999999",
                    "title": "Phylogenetic inference of antibiotic resistance in bacteria",
                    "authors": "Darwin, C.; Wallace, A.",
                    "date": "2026-01-05",
                    "abstract": "We study genetic drift and antibiotic resistance evolution.",
                    "category": "evolutionary biology",
                }
            ]
        }
    )
    assert len(biorxiv_items) == 1
    assert biorxiv_items[0]["is_preprint"] is True
    assert biorxiv_items[0]["abstract"] is not None
    assert "phylogenetics" in biorxiv_items[0]["topics"]
    assert len(biorxiv_items[0]["prerequisite_node_ids"]) >= 1

    # 2. Europe PMC fixture (open access abstract permitted)
    epmc_items = parse_europepmc_payload(
        {
            "resultList": {
                "result": [
                    {
                        "doi": "10.1371/journal.pbio.3000001",
                        "pmid": "39999999",
                        "title": "Sequence alignment and genome assembly benchmarks",
                        "journalTitle": "PLOS Biology",
                        "firstPublicationDate": "2025-11-10",
                        "isOpenAccess": "Y",
                        "abstractText": "Comparative genomics alignment methods.",
                        "authorList": {"author": [{"fullName": "Jane Biologist"}]},
                    }
                ]
            }
        }
    )
    assert len(epmc_items) == 1
    assert epmc_items[0]["abstract"] is not None
    assert "bioinformatics" in epmc_items[0]["topics"]

    # 3. PubMed XML fixture with ORCID
    pubmed_xml = """<?xml version="1.0" encoding="UTF-8"?>
    <PubmedArticleSet>
      <PubmedArticle>
        <MedlineCitation>
          <PMID>38888888</PMID>
          <Article>
            <Journal><Title>Nature Ecology &amp; Evolution</Title></Journal>
            <ArticleTitle>Natural selection and coalescent dynamics</ArticleTitle>
            <Abstract><AbstractText>Population genetics coalescent study.</AbstractText></Abstract>
            <AuthorList>
              <Author>
                <ForeName>Ada</ForeName>
                <LastName>Evolver</LastName>
                <Identifier Source="ORCID">https://orcid.org/0000-0002-1825-0097</Identifier>
              </Author>
            </AuthorList>
          </Article>
        </MedlineCitation>
        <PubmedData>
          <ArticleIdList>
            <ArticleId IdType="doi">10.1038/s41559-025-00001-x</ArticleId>
          </ArticleIdList>
        </PubmedData>
      </PubmedArticle>
    </PubmedArticleSet>
    """
    pm_items = parse_pubmed_payload(pubmed_xml)
    assert len(pm_items) == 1
    assert pm_items[0]["pmid"] == "38888888"
    assert pm_items[0]["authors"][0]["orcid"] == "0000-0002-1825-0097"
    assert pm_items[0]["abstract"] is not None

    # 4. OpenAlex closed-license vs open-license abstract enforcement
    closed_work = parse_openalex_work(
        {
            "doi": "https://doi.org/10.1000/closed.abstract.test",
            "title": "Closed Access Molecular Evolution Study",
            "publication_date": "2025-05-01",
            "cited_by_count": 42,
            "open_access": {"is_oa": False},
            "primary_location": {
                "license": "publisher-specific-oa-closed",
                "landing_page_url": "https://publisher.example/article",
                "source": {"display_name": "Closed Journal"},
            },
            "abstract_inverted_index": {"Proprietary": [0], "abstract": [1]},
            "authorships": [{"author": {"display_name": "Closed Author"}}],
        }
    )
    assert closed_work["abstract"] is None, "Closed-license abstract must be dropped"
    assert closed_work["url"].startswith("https://")

    open_work = parse_openalex_work(
        {
            "doi": "https://doi.org/10.1000/open.abstract.test",
            "title": "Open Access Molecular Evolution Study",
            "publication_date": "2025-05-01",
            "open_access": {"is_oa": True},
            "primary_location": {
                "license": "cc-by",
                "landing_page_url": "https://oa.example/article",
                "source": {"display_name": "eLife"},
            },
            "abstract_inverted_index": {"Open": [0], "evolution": [1], "abstract": [2]},
            "authorships": [{"author": {"display_name": "Open Author"}}],
        }
    )
    assert open_work["abstract"] == "Open evolution abstract"

    # 5. Idempotent DOI upsert in a rolled-back transaction
    factory = create_session_factory(pg_engine)
    uniq_doi = f"10.1101/idemp.{uuid.uuid4().hex[:8]}"
    biorxiv_items[0]["doi"] = uniq_doi
    biorxiv_items[0]["preprint_id"] = uniq_doi
    try:
        with factory() as session:
            r1 = upsert_papers(session, [biorxiv_items[0]])
            assert r1["created"] == 1
            r2 = upsert_papers(session, [biorxiv_items[0]])
            assert r2["created"] == 0 and r2["updated"] == 1
    finally:
        with factory() as session:
            session.execute(text("DELETE FROM public.papers WHERE doi = :d"), {"d": uniq_doi})
            session.commit()


def test_papers_api_import_save_share_orcid_claim_and_summaries(
    live_p5, monkeypatch: pytest.MonkeyPatch
) -> None:
    client: TestClient = live_p5["client"]
    hm = {"Authorization": f"Bearer {live_p5['t_member']}"}
    hres = {"Authorization": f"Bearer {live_p5['t_researcher']}"}
    hrev = {"Authorization": f"Bearer {live_p5['t_reviewer']}"}

    # Mock lookup_paper_by_doi (no live external HTTP!)
    from app.workers.paper_ingest import classify_topics_and_prerequisites

    def _fake_lookup(doi: str) -> dict:
        title = "Experimental Evolution of Antibiotic Resistance and Genetic Drift"
        abstract = "We investigate genetic drift and antibiotic resistance in bacteria."
        topics, prereqs = classify_topics_and_prerequisites(title, abstract)
        return {
            "doi": doi,
            "pmid": None,
            "preprint_id": doi,
            "title": title,
            "authors": [
                {"name": "Dr. Researcher", "orcid": live_p5["test_orcid"]},
                {"name": "Coauthor Two", "orcid": None},
            ],
            "journal": "bioRxiv",
            "published_at": "2026-02-01",
            "is_preprint": True,
            "abstract": abstract,
            "abstract_license": "preprint",
            "url": f"https://doi.org/{doi}",
            "topics": topics,
            "prerequisite_node_ids": prereqs,
            "citation_count": 12,
            "source": "user_import",
        }

    monkeypatch.setattr(papers_v2, "lookup_paper_by_doi", _fake_lookup)

    # 1. Import by DOI (and verify idempotent second call)
    imp1 = client.post("/api/papers/import", headers=hm, json={"doi": live_p5["test_doi"]})
    assert imp1.status_code in (200, 201)
    paper_id = imp1.json()["paper"]["id"]

    imp2 = client.post("/api/papers/import", headers=hm, json={"doi": live_p5["test_doi"]})
    assert imp2.status_code in (200, 201)
    assert imp2.json()["paper"]["id"] == paper_id

    # 2. Filter GET /api/papers by topic, preprint, q
    f_res = client.get("/api/papers?topic=antibiotic-resistance&preprint=true&q=Genetic%20Drift")
    assert f_res.status_code == 200
    assert any(p["id"] == paper_id for p in f_res.json()["items"])

    # 3. GET /api/papers/{id} hydrates prerequisiteNodes from roadmap_nodes
    det_res = client.get(f"/api/papers/{paper_id}", headers=hm)
    assert det_res.status_code == 200
    det = det_res.json()["paper"]
    assert len(det["prerequisiteNodes"]) >= 1

    # 4. Save paper -> appears in GET /api/saved
    save_res = client.post(f"/api/papers/{paper_id}/save", headers=hm)
    assert save_res.status_code == 200
    assert save_res.json()["saved"] is True

    saved_list = client.get("/api/saved", headers=hm)
    assert saved_list.status_code == 200
    assert any(p["id"] == paper_id for p in saved_list.json()["items"])

    # 5. Paper reactions toggle
    rx = client.post(f"/api/papers/{paper_id}/reactions", headers=hm, json={"kind": "brain"})
    assert rx.status_code == 200
    assert rx.json()["active"] is True
    assert rx.json()["reactions"]["brain"] == 1

    # 6. Share paper to feed -> creates posts row with kind='paper_share'
    sh = client.post(
        f"/api/papers/{paper_id}/share",
        headers=hm,
        json={"body": "Must-read resistance paper!"},
    )
    assert sh.status_code in (200, 201)
    shared_post = sh.json()["post"]
    assert shared_post["kind"] == "paper_share"
    assert shared_post["paperId"] == paper_id

    # 7. ORCID authorship claim -> sets is_verified_researcher=True + auto isAuthorResponse on comment
    claim = client.post(f"/api/papers/{paper_id}/claim", headers=hres, json={})
    assert claim.status_code in (200, 201)
    assert claim.json()["verifiedVia"] == "orcid"

    with live_p5["factory"]() as session:
        prof = session.get(Profile, live_p5["researcher_id"])
        assert prof is not None and prof.is_verified_researcher is True

    c_auth = client.post(
        f"/api/papers/{paper_id}/comments",
        headers=hres,
        json={"body": "Happy to answer questions about our methodology!"},
    )
    assert c_auth.status_code in (200, 201)
    assert c_auth.json()["comment"]["isAuthorResponse"] is True

    # 8. Plain-language summaries: member -> pending -> reviewer approves; verified researcher -> auto-approved
    sum_m = client.post(
        f"/api/papers/{paper_id}/summaries",
        headers=hm,
        json={"lang": "bn", "body": "সহজ বাংলায় অ্যান্টিবায়োটিক প্রতিরোধের ব্যাখ্যা।"},
    )
    assert sum_m.status_code in (200, 201)
    sum_id = sum_m.json()["summary"]["id"]
    assert sum_m.json()["summary"]["status"] == "pending"

    dec = client.post(
        f"/api/admin/paper-summaries/{sum_id}/decision",
        headers=hrev,
        json={"action": "approve"},
    )
    assert dec.status_code == 200
    assert dec.json()["summary"]["status"] == "approved"

    sum_v = client.post(
        f"/api/papers/{paper_id}/summaries",
        headers=hres,
        json={"lang": "en", "body": "Author plain-language summary of our findings."},
    )
    assert sum_v.status_code in (200, 201)
    assert sum_v.json()["summary"]["status"] == "approved"


def test_live_postgres_rls_phase5_saves_and_summaries(pg_engine) -> None:
    """Real NOBYPASSRLS PostgreSQL 16 RLS proof on paper_saves & paper_summaries."""
    user_a = uuid.uuid4()
    user_b = uuid.uuid4()

    with pg_engine.connect() as conn:
        trans = conn.begin()
        try:
            conn.execute(
                text(
                    """
                    DO $$
                    BEGIN
                      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hle_rls_p5_verifier') THEN
                        CREATE ROLE hle_rls_p5_verifier NOLOGIN NOBYPASSRLS;
                      END IF;
                    END
                    $$;
                    GRANT USAGE ON SCHEMA public, auth TO hle_rls_p5_verifier;
                    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO hle_rls_p5_verifier;
                    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO hle_rls_p5_verifier;
                    """
                )
            )
            conn.execute(
                text("INSERT INTO auth.users (id, email) VALUES (:a, :ea), (:b, :eb)"),
                {
                    "a": user_a,
                    "ea": f"rls5-a-{user_a.hex[:8]}@example.com",
                    "b": user_b,
                    "eb": f"rls5-b-{user_b.hex[:8]}@example.com",
                },
            )
            sample_paper = conn.execute(
                text("SELECT id FROM public.papers LIMIT 1")
            ).scalar_one()

            # Seed a save for user_b
            conn.execute(
                text("INSERT INTO public.paper_saves (user_id, paper_id) VALUES (:b, :pid)"),
                {"b": user_b, "pid": sample_paper},
            )

            # Enforce RLS as member user_a
            conn.execute(text("SET LOCAL ROLE hle_rls_p5_verifier"))
            conn.execute(
                text("SELECT set_config('request.jwt.claim.sub', :uid, true)"),
                {"uid": str(user_a)},
            )

            # 1. User A cannot see User B's paper_saves
            assert (
                conn.execute(
                    text("SELECT count(*) FROM public.paper_saves WHERE user_id = :b"),
                    {"b": user_b},
                ).scalar_one()
                == 0
            )

            # 2. User A cannot insert paper_saves for User B
            sp1 = conn.begin_nested()
            with pytest.raises(Exception) as exc1:
                conn.execute(
                    text("INSERT INTO public.paper_saves (user_id, paper_id) VALUES (:b, :pid)"),
                    {"b": user_b, "pid": sample_paper},
                )
            sp1.rollback()
            assert "row-level security" in str(exc1.value).lower()

            # 3. User A cannot self-approve a paper_summary directly in PostgreSQL
            sp2 = conn.begin_nested()
            with pytest.raises(Exception) as exc2:
                conn.execute(
                    text(
                        "INSERT INTO public.paper_summaries (paper_id, author_id, lang, body, status) "
                        "VALUES (:pid, :a, 'en', 'Self-approved summary', 'approved')"
                    ),
                    {"pid": sample_paper, "a": user_a},
                )
            sp2.rollback()
            assert "row-level security" in str(exc2.value).lower()
        finally:
            trans.rollback()
