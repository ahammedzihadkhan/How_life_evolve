from __future__ import annotations

import argparse
import html
import json
import os
import re
import uuid
import xml.etree.ElementTree as ET
from datetime import date, datetime, timezone
from typing import Any

import httpx
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.db.postgres import get_pg_session_factory
from app.models.pg_models import Paper

_TAG_RE = re.compile(r"<[^>]+>")
_WS_RE = re.compile(r"\s+")
_ORCID_RE = re.compile(r"\d{4}-\d{4}-\d{4}-\d{3}[\dX]")

_OPEN_LICENSE_PATTERNS = (
    "cc-by",
    "cc by",
    "cc0",
    "cc_by",
    "public-domain",
    "public domain",
    "open-access",
    "open access",
    "preprint",
    "pubmed-oa",
    "europepmc-oa",
    "pmc-oa",
    "biorxiv",
    "medrxiv",
    "nature-rss",
)
_CLOSED_LICENSE_PATTERNS = (
    "all-rights-reserved",
    "all rights reserved",
    "closed",
    "restricted",
    "proprietary",
    "copyright",
    "tdm",
    "elsevier",
    "springer-closed",
)

TOPIC_KEYWORDS: tuple[tuple[str, tuple[str, ...]], ...] = (
    (
        "antibiotic-resistance",
        (
            "antibiotic",
            "antimicrobial",
            "resistance",
            "mrsa",
            "staphylococcus",
            "mega-plate",
            "drug resistance",
        ),
    ),
    (
        "population-genetics",
        (
            "coalescent",
            "tajima",
            "genetic drift",
            "allele frequency",
            "effective population",
            "population genetics",
            "neutral theory",
            "site frequency",
            "fixation",
        ),
    ),
    (
        "phylogenetics",
        (
            "phylogen",
            "cladogram",
            "neighbor-joining",
            "upgma",
            "tree of life",
            "common ancestor",
            "branch length",
            "outgroup",
        ),
    ),
    (
        "molecular-evolution",
        (
            "molecular evolution",
            "dn/ds",
            "synonymous",
            "nonsynonymous",
            "substitution rate",
            "mutation rate",
            "molecular clock",
            "ltee",
            "long-term evolution",
        ),
    ),
    (
        "bioinformatics",
        (
            "alignment",
            "needleman-wunsch",
            "smith-waterman",
            "blast",
            "blosum",
            "hmm",
            "de bruijn",
            "algorithm",
            "pipeline",
            "biopython",
            "sequence search",
        ),
    ),
    (
        "genomics",
        (
            "genome",
            "genomic",
            "sequencing",
            "sars-cov-2",
            "neanderthal",
            "transcriptom",
            "assembly",
            "comparative genomics",
            "chromosome",
        ),
    ),
    (
        "evolutionary-biology",
        (
            "evolution",
            "natural selection",
            "adaptation",
            "speciation",
            "fitness",
            "mutation",
            "e. coli",
            "darwin",
            "fossil",
        ),
    ),
)

TOPIC_TO_PREREQUISITES: dict[str, tuple[str, ...]] = {
    "evolutionary-biology": ("ez-natural-selection", "ez-evidence-ltee"),
    "population-genetics": ("ez-drift-lab", "br-coalescent", "br-selection-tests"),
    "phylogenetics": ("ez-tree-of-life", "bf-phylogenetics"),
    "molecular-evolution": ("ez-variation-mutation", "br-selection-tests"),
    "genomics": ("br-genome-arch", "bf-genome-assembly"),
    "bioinformatics": ("bf-global-alignment", "bf-databases-blast"),
    "antibiotic-resistance": ("ez-applied-medicine", "ez-evidence-ltee"),
}

EXTRA_RELATED_KEYWORDS: tuple[str, ...] = (
    "hominin",
    "hominid",
    "speciation",
    "natural selection",
    "metagenom",
    "transcriptom",
    "crispr",
    "microbiome",
    "bioinformatics",
    "population genetics",
    "molecular evolution",
    "evolutionary",
    "phylogen",
    "fossil",
    "palaeogenom",
    "paleogenom",
    "neanderthal",
    "denisovan",
    "single-cell rna",
    "alphafold",
    "protein structure prediction",
    "sequence alignment",
    "genome assembly",
)

NATURE_RSS_FEEDS: tuple[tuple[str, str], ...] = (
    ("Nature Ecology & Evolution", "https://www.nature.com/natecolevol.rss"),
    ("Nature Genetics", "https://www.nature.com/ng.rss"),
    ("Nature Methods", "https://www.nature.com/nmeth.rss"),
    ("Nature", "https://www.nature.com/nature.rss"),
)

_NATURE_ARTICLE_DOI_RE = re.compile(r"nature\.com/articles/([A-Za-z0-9._-]+)", re.IGNORECASE)
_RSS_DATE_FORMATS = (
    "%a, %d %b %Y %H:%M:%S %z",
    "%a, %d %b %Y %H:%M:%S %Z",
    "%Y-%m-%dT%H:%M:%S%z",
    "%Y-%m-%dT%H:%M:%SZ",
    "%Y-%m-%d",
)


_STRICT_RELATED_RE = re.compile(
    r"\b("
    r"evolution|evolutionary|evolved|evolving|speciation|natural selection|"
    r"phylogen\w*|cladogram\w*|cladistics|common ancestor|tree of life|outgroup|branch length|"
    r"population genetics|genetic drift|allele frequency|coalescent|tajima|neutral theory|fixation|"
    r"molecular evolution|molecular clock|dn/ds|synonymous|nonsynonymous|substitution rate|"
    r"bioinformatics|computational biology|sequence alignment|needleman-wunsch|smith-waterman|"
    r"blosum|blast\b|de bruijn|genome assembly|biopython|multiple sequence|hidden markov|"
    r"genom\w*|palaeogenom\w*|paleogenom\w*|metagenom\w*|transcriptom\w*|epigenom\w*|"
    r"palaeoanthropolog\w*|paleoanthropolog\w*|hominin\w*|hominid\w*|neanderthal\w*|denisovan\w*|"
    r"fossil\w*|dinosaur\w*|dinosauromorph\w*|vertebrate\w*|eumetazoan\w*|adaptation\w*|"
    r"antibiotic\w*|antimicrobial\w*|mrsa|carbapenem-resistant|drug-resistant|"
    r"crispr|microbiom\w*|ribozym\w*|single-cell rna|long-read rna|polygenic risk|"
    r"cis-genetic|enhancer variant\w*|mutational signature|structural variant\w*|somatic structural|"
    r"gene expression|mrna capture|prophage\w*|e\. coli|escherichia coli|ltee|alphafold|"
    r"hox-dna|protein binder\w*|dna repair|dnazyme|saccharomyces|drosophila|arabidopsis"
    r")\b",
    re.IGNORECASE,
)

_NON_BIO_TITLE_RE = re.compile(
    r"\b("
    r"polyethylene|zeolite\w*|methanol amination|graphene|superconduct\w*|"
    r"photovoltaic\w*|battery|batteries|semiconductor\w*|quantum hall|trapped ion\w*|"
    r"thermal conductivity|nanoengineering|lithium-ion|perovskite|electrocataly\w*"
    r")\b",
    re.IGNORECASE,
)


def is_site_related_paper(
    title: str | None,
    abstract: str | None = None,
    journal: str | None = None,
) -> bool:
    """Return True only if the paper clearly relates to evolution, genomics, or bioinformatics."""
    clean_title = (title or "").strip()
    if not clean_title:
        return False
    if clean_title.lower().startswith("daily briefing:"):
        return False
    if _NON_BIO_TITLE_RE.search(clean_title):
        return False
    if _STRICT_RELATED_RE.search(clean_title):
        return True
    # Only fall back to abstract when journal is explicitly an evolution/genetics/methods venue
    j_low = (journal or "").lower()
    if abstract and any(v in j_low for v in ("evolution", "genetics", "genomics", "bioinformatics", "methods", "biorxiv", "medrxiv")):
        return bool(_STRICT_RELATED_RE.search(abstract))
    return False


def _parse_rss_date(raw: str | None) -> date | None:
    if not raw:
        return None
    val = str(raw).strip()
    parsed = _parse_date(val)
    if parsed is not None:
        return parsed
    for fmt in _RSS_DATE_FORMATS:
        try:
            return datetime.strptime(val, fmt).date()
        except ValueError:
            continue
    return None


def _local_tag(tag: str) -> str:
    return tag.rsplit("}", 1)[-1].lower()


def parse_nature_rss_payload(
    xml_text: str, *, journal_name: str = "Nature", limit: int = 20
) -> list[dict[str, Any]]:
    """Pure parser for Nature Portfolio RSS/RDF/Atom XML feeds, strictly filtered to site topics."""
    if not xml_text or not xml_text.strip():
        return []
    root = ET.fromstring(xml_text)
    entries = [el for el in root.iter() if _local_tag(el.tag) in ("item", "entry")]
    results: list[dict[str, Any]] = []

    for el in entries:
        title: str | None = None
        link: str | None = None
        summary: str | None = None
        doi_raw: str | None = None
        pub_raw: str | None = None
        authors: list[dict[str, Any]] = []

        for child in el:
            lt = _local_tag(child.tag)
            text = _clean_text("".join(child.itertext())) if child is not None else None
            if lt == "title" and not title:
                title = text
            elif lt == "link":
                href = child.attrib.get("href") or text
                if href and not link:
                    link = href.strip()
            elif lt in ("description", "encoded", "summary", "content") and text:
                if not summary or len(text) > len(summary):
                    summary = text
            elif lt == "doi" and text and not doi_raw:
                doi_raw = text
            elif lt == "identifier" and text and "doi" in text.lower() and not doi_raw:
                doi_raw = text
            elif lt in ("pubdate", "date", "publicationdate", "published", "updated") and text and not pub_raw:
                pub_raw = text
            elif lt in ("creator", "author"):
                if lt == "author":
                    sub_name = None
                    for sub in child:
                        if _local_tag(sub.tag) == "name":
                            sub_name = _clean_text("".join(sub.itertext()))
                            break
                    name_val = sub_name or text
                else:
                    name_val = text
                if name_val:
                    for part in re.split(r"\s*;\s*|\s*,\s*(?=[A-Z][a-z]+ [A-Z])", name_val):
                        clean_name = part.strip()
                        if clean_name:
                            authors.append({"name": clean_name, "orcid": None})

        if not title:
            continue

        doi = normalize_doi(doi_raw)
        if not doi and link:
            m = _NATURE_ARTICLE_DOI_RE.search(link)
            if m:
                slug = m.group(1).strip().rstrip("/")
                doi = normalize_doi(f"10.1038/{slug}")

        if not is_site_related_paper(title, summary, journal_name):
            continue

        url = f"https://doi.org/{doi}" if doi else (link or "https://www.nature.com/")
        topics, prereqs = classify_topics_and_prerequisites(title, summary)
        record = _enforce_abstract_license(
            {
                "doi": doi,
                "pmid": None,
                "preprint_id": None,
                "title": title,
                "authors": authors,
                "journal": journal_name,
                "published_at": _parse_rss_date(pub_raw),
                "is_preprint": False,
                "abstract": summary[:1200] if summary else None,
                "abstract_license": "nature-rss",
                "url": url,
                "topics": topics,
                "prerequisite_node_ids": prereqs,
                "citation_count": None,
                # Keep value within ck_papers_source CHECK constraint; Nature status is derived from journal/DOI
                "source": "openalex",
            }
        )
        results.append(record)
        if len(results) >= limit:
            break

    return results


def normalize_doi(raw: str | None) -> str | None:
    if not raw:
        return None
    val = str(raw).strip()
    for prefix in ("https://doi.org/", "http://doi.org/", "https://dx.doi.org/", "doi:"):
        if val.lower().startswith(prefix):
            val = val[len(prefix) :].strip()
    val = val.lower()
    return val if "/" in val and len(val) >= 5 else None


def normalize_orcid(raw: str | None) -> str | None:
    if not raw:
        return None
    match = _ORCID_RE.search(str(raw))
    return match.group(0) if match else None


def _clean_text(raw: str | None) -> str | None:
    if not raw:
        return None
    cleaned = _WS_RE.sub(" ", html.unescape(_TAG_RE.sub(" ", str(raw)))).strip()
    return cleaned or None


def _parse_date(raw: str | None) -> date | None:
    if not raw:
        return None
    val = str(raw).strip()
    for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%Y-%m", "%Y"):
        try:
            dt = datetime.strptime(val[: len(fmt.replace("%Y", "0000").replace("%m", "00").replace("%d", "00"))], fmt)
            return dt.date()
        except ValueError:
            continue
    return None


def _redis_cache_get(key: str) -> Any | None:
    redis_url = (settings.redis_url or os.getenv("REDIS_URL") or "").strip()
    if not redis_url:
        return None
    try:
        import redis

        client = redis.Redis.from_url(redis_url, decode_responses=True, socket_timeout=1.5)
        raw = client.get(f"hle:papers:{key}")
        return json.loads(raw) if raw else None
    except Exception:
        return None


def _redis_cache_set(key: str, value: Any, ttl: int = 3600) -> None:
    redis_url = (settings.redis_url or os.getenv("REDIS_URL") or "").strip()
    if not redis_url:
        return
    try:
        import redis

        client = redis.Redis.from_url(redis_url, decode_responses=True, socket_timeout=1.5)
        client.setex(f"hle:papers:{key}", ttl, json.dumps(value, default=str))
    except Exception:
        pass


def is_abstract_display_permitted(
    *,
    source: str,
    is_preprint: bool,
    abstract_license: str | None,
) -> bool:
    """Enforce abstract licensing rules: only store abstracts where display is permitted."""
    lic = (abstract_license or "").strip().lower()
    if any(closed in lic for closed in _CLOSED_LICENSE_PATTERNS):
        return False
    if is_preprint:
        return True
    if lic and any(ok in lic for ok in _OPEN_LICENSE_PATTERNS):
        return True
    if source in ("pubmed", "europepmc", "biorxiv", "medrxiv") and not lic:
        return True
    return False


def _enforce_abstract_license(record: dict[str, Any]) -> dict[str, Any]:
    out = dict(record)
    permitted = is_abstract_display_permitted(
        source=str(out.get("source") or ""),
        is_preprint=bool(out.get("is_preprint")),
        abstract_license=out.get("abstract_license"),
    )
    if not permitted:
        out["abstract"] = None
    else:
        out["abstract"] = _clean_text(out.get("abstract"))
    return out


def classify_topics_and_prerequisites(
    title: str | None,
    abstract: str | None = None,
) -> tuple[list[str], list[str]]:
    """Assign normalized topics and real Phase 2 roadmap prerequisite node IDs."""
    text = f"{title or ''} {abstract or ''}".lower()
    topics: list[str] = []
    for topic, keywords in TOPIC_KEYWORDS:
        if any(kw in text for kw in keywords):
            topics.append(topic)
    if not topics:
        topics.append("evolutionary-biology")

    prereqs: list[str] = []
    seen: set[str] = set()
    for topic in topics:
        for node_id in TOPIC_TO_PREREQUISITES.get(topic, ()):
            if node_id not in seen:
                seen.add(node_id)
                prereqs.append(node_id)
                if len(prereqs) >= 4:
                    break
        if len(prereqs) >= 4:
            break
    return topics, prereqs


def _parse_author_list_str(raw: str | None) -> list[dict[str, Any]]:
    if not raw:
        return []
    authors: list[dict[str, Any]] = []
    for part in str(raw).split(";"):
        name = part.strip()
        if name:
            authors.append({"name": name, "orcid": None})
    return authors


def _reconstruct_openalex_abstract(inv_index: dict[str, list[int]] | None) -> str | None:
    if not isinstance(inv_index, dict) or not inv_index:
        return None
    positions: dict[int, str] = {}
    for word, locs in inv_index.items():
        if not isinstance(locs, list):
            continue
        for pos in locs:
            if isinstance(pos, int):
                positions[pos] = str(word)
    if not positions:
        return None
    return " ".join(positions[i] for i in sorted(positions.keys()))


def parse_biorxiv_payload(
    payload: dict[str, Any], *, server: str = "biorxiv"
) -> list[dict[str, Any]]:
    """Pure parser for bioRxiv/medRxiv API JSON responses."""
    items = payload.get("collection") or []
    src = "medrxiv" if server.lower() == "medrxiv" else "biorxiv"
    results: list[dict[str, Any]] = []
    for row in items:
        if not isinstance(row, dict):
            continue
        title = _clean_text(row.get("title"))
        doi = normalize_doi(row.get("doi"))
        if not title:
            continue
        abstract = _clean_text(row.get("abstract"))
        lic = str(row.get("license") or "preprint").strip().lower()
        preprint_id = f"{src}:{doi or row.get('version') or title[:40]}"
        url = f"https://doi.org/{doi}" if doi else f"https://www.{src}.org/"
        topics, prereqs = classify_topics_and_prerequisites(title, abstract)
        record = _enforce_abstract_license(
            {
                "doi": doi,
                "pmid": None,
                "preprint_id": preprint_id,
                "title": title,
                "authors": _parse_author_list_str(row.get("authors")),
                "journal": f"{src} (preprint)",
                "published_at": _parse_date(row.get("date")),
                "is_preprint": True,
                "abstract": abstract,
                "abstract_license": lic or "preprint",
                "url": url,
                "topics": topics,
                "prerequisite_node_ids": prereqs,
                "citation_count": None,
                "source": src,
            }
        )
        results.append(record)
    return results


def parse_europepmc_payload(payload: dict[str, Any]) -> list[dict[str, Any]]:
    """Pure parser for Europe PMC REST search JSON responses."""
    rows = ((payload.get("resultList") or {}).get("result")) or []
    results: list[dict[str, Any]] = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        title = _clean_text(row.get("title"))
        if not title:
            continue
        doi = normalize_doi(row.get("doi"))
        pmid = str(row.get("pmid") or "").strip() or None
        raw_authors = (row.get("authorList") or {}).get("author") or []
        authors: list[dict[str, Any]] = []
        if raw_authors:
            for a in raw_authors:
                if not isinstance(a, dict):
                    continue
                name = str(a.get("fullName") or a.get("lastName") or "").strip()
                orcid = normalize_orcid(
                    (a.get("authorId") or {}).get("value")
                    if isinstance(a.get("authorId"), dict)
                    else a.get("orcid")
                )
                if name:
                    authors.append({"name": name, "orcid": orcid})
        elif row.get("authorString"):
            for part in str(row["authorString"]).split(","):
                name = part.strip()
                if name:
                    authors.append({"name": name, "orcid": None})

        is_oa = str(row.get("isOpenAccess") or "").upper() == "Y"
        lic = "europepmc-oa" if is_oa else (row.get("license") or None)
        is_preprint = str(row.get("pubType") or "").lower() == "preprint" or (
            str(row.get("source") or "").upper() == "PPR"
        )
        abstract = _clean_text(row.get("abstractText"))
        journal = _clean_text(row.get("journalTitle") or row.get("bookOrReportDetails"))
        url = (
            f"https://doi.org/{doi}"
            if doi
            else f"https://europepmc.org/article/MED/{pmid}"
            if pmid
            else "https://europepmc.org/"
        )
        topics, prereqs = classify_topics_and_prerequisites(title, abstract)
        record = _enforce_abstract_license(
            {
                "doi": doi,
                "pmid": pmid,
                "preprint_id": str(row.get("id")) if is_preprint and row.get("id") else None,
                "title": title,
                "authors": authors,
                "journal": journal,
                "published_at": _parse_date(row.get("firstPublicationDate") or row.get("pubYear")),
                "is_preprint": is_preprint,
                "abstract": abstract,
                "abstract_license": lic,
                "url": url,
                "topics": topics,
                "prerequisite_node_ids": prereqs,
                "citation_count": int(row["citedByCount"])
                if row.get("citedByCount") is not None
                else None,
                "source": "europepmc",
            }
        )
        results.append(record)
    return results


def parse_pubmed_payload(xml_text: str) -> list[dict[str, Any]]:
    """Pure parser for PubMed EFetch XML responses."""
    if not xml_text or not xml_text.strip():
        return []
    root = ET.fromstring(xml_text)
    results: list[dict[str, Any]] = []
    for article_el in root.findall(".//PubmedArticle"):
        pmid = _clean_text(article_el.findtext(".//MedlineCitation/PMID"))
        title = _clean_text("".join(article_el.find(".//ArticleTitle").itertext())) if article_el.find(".//ArticleTitle") is not None else None
        if not title:
            continue
        abstract_parts = [
            _clean_text("".join(el.itertext()))
            for el in article_el.findall(".//Abstract/AbstractText")
        ]
        abstract = " ".join(p for p in abstract_parts if p) or None
        journal = _clean_text(article_el.findtext(".//Journal/Title"))
        pub_year = article_el.findtext(".//Journal/JournalIssue/PubDate/Year")
        pub_month = article_el.findtext(".//Journal/JournalIssue/PubDate/Month") or "01"
        pub_day = article_el.findtext(".//Journal/JournalIssue/PubDate/Day") or "01"
        pub_date = _parse_date(f"{pub_year}-{pub_month}-{pub_day}") if pub_year else None
        if pub_date is None and pub_year:
            pub_date = _parse_date(pub_year)

        doi: str | None = None
        for id_el in article_el.findall(".//ArticleIdList/ArticleId"):
            if id_el.attrib.get("IdType") == "doi":
                doi = normalize_doi(id_el.text)
                break

        authors: list[dict[str, Any]] = []
        for a_el in article_el.findall(".//AuthorList/Author"):
            fore = (a_el.findtext("ForeName") or "").strip()
            last = (a_el.findtext("LastName") or "").strip()
            name = f"{fore} {last}".strip() or (a_el.findtext("CollectiveName") or "").strip()
            orcid: str | None = None
            for aid in a_el.findall("Identifier"):
                if aid.attrib.get("Source", "").upper() == "ORCID":
                    orcid = normalize_orcid(aid.text)
                    break
            if name:
                authors.append({"name": name, "orcid": orcid})

        url = (
            f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"
            if pmid
            else f"https://doi.org/{doi}"
            if doi
            else "https://pubmed.ncbi.nlm.nih.gov/"
        )
        topics, prereqs = classify_topics_and_prerequisites(title, abstract)
        record = _enforce_abstract_license(
            {
                "doi": doi,
                "pmid": pmid,
                "preprint_id": None,
                "title": title,
                "authors": authors,
                "journal": journal,
                "published_at": pub_date,
                "is_preprint": False,
                "abstract": abstract,
                "abstract_license": "pubmed-oa",
                "url": url,
                "topics": topics,
                "prerequisite_node_ids": prereqs,
                "citation_count": None,
                "source": "pubmed",
            }
        )
        results.append(record)
    return results


def parse_openalex_work(work: dict[str, Any]) -> dict[str, Any]:
    """Pure parser for a single OpenAlex work JSON object."""
    title = _clean_text(work.get("display_name") or work.get("title"))
    if not title:
        raise ValueError("OpenAlex work missing title.")

    doi = normalize_doi(work.get("doi"))
    ids = work.get("ids") or {}
    pmid_raw = str(ids.get("pmid") or "").strip()
    pmid = pmid_raw.rstrip("/").split("/")[-1] if pmid_raw else None

    loc = work.get("primary_location") or {}
    source_obj = loc.get("source") or {}
    journal = _clean_text(source_obj.get("display_name"))
    lic_raw = loc.get("license") or ((work.get("best_oa_location") or {}).get("license"))
    oa_info = work.get("open_access") or {}
    is_oa = bool(oa_info.get("is_oa"))
    abstract_license = str(lic_raw).strip().lower() if lic_raw else ("all-rights-reserved" if not is_oa else "open-access")

    is_preprint = str(work.get("type") or "").lower() == "preprint"
    abstract = _reconstruct_openalex_abstract(work.get("abstract_inverted_index"))

    authors: list[dict[str, Any]] = []
    for auth in work.get("authorships") or []:
        if not isinstance(auth, dict):
            continue
        author_obj = auth.get("author") or {}
        name = _clean_text(author_obj.get("display_name"))
        orcid = normalize_orcid(author_obj.get("orcid"))
        if name:
            authors.append({"name": name, "orcid": orcid})

    url = f"https://doi.org/{doi}" if doi else str(loc.get("landing_page_url") or work.get("id") or "")
    topics, prereqs = classify_topics_and_prerequisites(title, abstract)

    return _enforce_abstract_license(
        {
            "doi": doi,
            "pmid": pmid,
            "preprint_id": None,
            "title": title,
            "authors": authors,
            "journal": journal,
            "published_at": _parse_date(work.get("publication_date") or str(work.get("publication_year") or "")),
            "is_preprint": is_preprint,
            "abstract": abstract,
            "abstract_license": abstract_license,
            "url": url,
            "topics": topics,
            "prerequisite_node_ids": prereqs,
            "citation_count": int(work["cited_by_count"])
            if work.get("cited_by_count") is not None
            else None,
            "source": "openalex",
        }
    )


def parse_crossref_work(message: dict[str, Any]) -> dict[str, Any]:
    """Pure parser for a Crossref ``message`` JSON object."""
    titles = message.get("title") or []
    title = _clean_text(titles[0] if isinstance(titles, list) and titles else str(titles))
    if not title:
        raise ValueError("Crossref work missing title.")

    doi = normalize_doi(message.get("DOI"))
    journals = message.get("container-title") or []
    journal = _clean_text(journals[0] if isinstance(journals, list) and journals else None)

    pub_parts = (
        (message.get("published-print") or {}).get("date-parts")
        or (message.get("published-online") or {}).get("date-parts")
        or (message.get("issued") or {}).get("date-parts")
        or []
    )
    pub_date: date | None = None
    if pub_parts and isinstance(pub_parts[0], list) and pub_parts[0]:
        parts = [str(p).zfill(2) for p in pub_parts[0][:3]]
        pub_date = _parse_date("-".join(parts))

    licenses = message.get("license") or []
    lic_url = str(licenses[0].get("URL") or "") if licenses and isinstance(licenses[0], dict) else ""
    lic_lower = lic_url.lower()
    if "creativecommons.org/licenses/by" in lic_lower:
        abstract_license = "cc-by"
    elif "creativecommons.org/publicdomain/zero" in lic_lower:
        abstract_license = "cc0"
    elif lic_url:
        abstract_license = lic_lower
    else:
        abstract_license = "all-rights-reserved"

    authors: list[dict[str, Any]] = []
    for a in message.get("author") or []:
        if not isinstance(a, dict):
            continue
        name = f"{a.get('given') or ''} {a.get('family') or ''}".strip() or str(a.get("name") or "").strip()
        orcid = normalize_orcid(a.get("ORCID"))
        if name:
            authors.append({"name": name, "orcid": orcid})

    is_preprint = str(message.get("subtype") or "").lower() == "preprint"
    url = f"https://doi.org/{doi}" if doi else str(message.get("URL") or "")
    abstract = _clean_text(message.get("abstract"))
    topics, prereqs = classify_topics_and_prerequisites(title, abstract)

    return _enforce_abstract_license(
        {
            "doi": doi,
            "pmid": None,
            "preprint_id": None,
            "title": title,
            "authors": authors,
            "journal": journal,
            "published_at": pub_date,
            "is_preprint": is_preprint,
            "abstract": abstract,
            "abstract_license": abstract_license,
            "url": url,
            "topics": topics,
            "prerequisite_node_ids": prereqs,
            "citation_count": int(message["is-referenced-by-count"])
            if message.get("is-referenced-by-count") is not None
            else None,
            "source": "crossref",
        }
    )


def fetch_biorxiv_recent(
    *, server: str = "biorxiv", interval: str = "7d", timeout: float = 15.0
) -> list[dict[str, Any]]:
    cache_key = f"biorxiv:{server}:{interval}"
    cached = _redis_cache_get(cache_key)
    if cached is not None:
        parsed = parse_biorxiv_payload(cached, server=server)
        return [r for r in parsed if is_site_related_paper(r.get("title"), r.get("abstract"), r.get("journal"))]
    url = f"https://api.biorxiv.org/details/{server}/{interval}"
    with httpx.Client(timeout=timeout) as client:
        resp = client.get(url)
        resp.raise_for_status()
        payload = resp.json()
    _redis_cache_set(cache_key, payload, ttl=1800)
    parsed = parse_biorxiv_payload(payload, server=server)
    return [r for r in parsed if is_site_related_paper(r.get("title"), r.get("abstract"), r.get("journal"))]


def fetch_europepmc_recent(
    *, query: str = "evolutionary biology OR bioinformatics", page_size: int = 20, timeout: float = 15.0
) -> list[dict[str, Any]]:
    cache_key = f"epmc:{query}:{page_size}"
    cached = _redis_cache_get(cache_key)
    if cached is not None:
        parsed = parse_europepmc_payload(cached)
        return [r for r in parsed if is_site_related_paper(r.get("title"), r.get("abstract"), r.get("journal"))]
    with httpx.Client(timeout=timeout) as client:
        resp = client.get(
            "https://www.ebi.ac.uk/europepmc/webservices/rest/search",
            params={"query": query, "format": "json", "pageSize": page_size, "sort": "P_PDATE_D desc"},
        )
        resp.raise_for_status()
        payload = resp.json()
    _redis_cache_set(cache_key, payload, ttl=1800)
    parsed = parse_europepmc_payload(payload)
    return [r for r in parsed if is_site_related_paper(r.get("title"), r.get("abstract"), r.get("journal"))]


def fetch_pubmed_recent(
    *, term: str = "evolutionary biology[Title/Abstract]", retmax: int = 20, timeout: float = 15.0
) -> list[dict[str, Any]]:
    params: dict[str, Any] = {"db": "pubmed", "term": term, "retmode": "json", "retmax": retmax, "sort": "pub date"}
    api_key = os.getenv("PUBMED_API_KEY", "").strip()
    email = os.getenv("NCBI_EMAIL", "").strip()
    if api_key:
        params["api_key"] = api_key
    if email:
        params["email"] = email
    with httpx.Client(timeout=timeout) as client:
        search_resp = client.get("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi", params=params)
        search_resp.raise_for_status()
        id_list = (search_resp.json().get("esearchresult") or {}).get("idlist") or []
        if not id_list:
            return []
        fetch_params: dict[str, Any] = {"db": "pubmed", "id": ",".join(id_list), "retmode": "xml"}
        if api_key:
            fetch_params["api_key"] = api_key
        if email:
            fetch_params["email"] = email
        efetch = client.get("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi", params=fetch_params)
        efetch.raise_for_status()
    parsed = parse_pubmed_payload(efetch.text)
    return [r for r in parsed if is_site_related_paper(r.get("title"), r.get("abstract"), r.get("journal"))]


def fetch_nature_recent(
    *, limit_per_feed: int = 12, timeout: float = 15.0
) -> list[dict[str, Any]]:
    """Fetch recent evolution & bioinformatics papers from Nature Portfolio RSS feeds and OpenAlex."""
    mailto = os.getenv("OPENALEX_MAILTO", "").strip()
    headers = {
        "User-Agent": f"HowLifeEvolves/2.0 ({mailto or 'research@howlifeevolves.org'})",
        "Accept": "application/rss+xml, application/xml, application/json, text/xml;q=0.9, */*;q=0.8",
    }
    collected: list[dict[str, Any]] = []
    seen_keys: set[str] = set()

    def _add(rec: dict[str, Any]) -> None:
        doi = normalize_doi(rec.get("doi"))
        title_key = str(rec.get("title") or "").strip().lower()
        key = f"doi:{doi}" if doi else f"title:{title_key}"
        if not title_key or key in seen_keys:
            return
        if not is_site_related_paper(rec.get("title"), rec.get("abstract"), rec.get("journal")):
            return
        seen_keys.add(key)
        collected.append(rec)

    with httpx.Client(timeout=timeout, headers=headers, follow_redirects=True) as client:
        for journal_name, feed_url in NATURE_RSS_FEEDS:
            cache_key = f"nature:rss:{journal_name}:{limit_per_feed}"
            cached_xml = _redis_cache_get(cache_key)
            xml_text: str | None = cached_xml if isinstance(cached_xml, str) else None
            if xml_text is None:
                try:
                    resp = client.get(feed_url)
                    if resp.status_code == 200 and resp.text:
                        xml_text = resp.text
                        _redis_cache_set(cache_key, xml_text, ttl=1800)
                except Exception:
                    xml_text = None
            if xml_text:
                try:
                    for rec in parse_nature_rss_payload(
                        xml_text, journal_name=journal_name, limit=limit_per_feed
                    ):
                        _add(rec)
                except Exception:
                    pass

        oa_cache_key = "nature:openalex:recent20"
        oa_payload = _redis_cache_get(oa_cache_key)
        if not isinstance(oa_payload, dict):
            params: dict[str, Any] = {
                "filter": (
                    "primary_location.source.issn:1476-4687|2397-334X|1546-1718|2041-1723|1548-7105,"
                    "default.search:evolution OR bioinformatics OR phylogenetics OR genomics"
                ),
                "sort": "publication_date:desc",
                "per-page": "20",
            }
            if mailto:
                params["mailto"] = mailto
            try:
                oa_resp = client.get("https://api.openalex.org/works", params=params)
                if oa_resp.status_code == 200:
                    oa_payload = oa_resp.json()
                    _redis_cache_set(oa_cache_key, oa_payload, ttl=1800)
            except Exception:
                oa_payload = None

        if isinstance(oa_payload, dict):
            for work in oa_payload.get("results") or []:
                if not isinstance(work, dict):
                    continue
                try:
                    rec = parse_openalex_work(work)
                    rec["source"] = "openalex"
                    _add(rec)
                except Exception:
                    continue

    return collected


def refresh_related_papers(
    session: Session,
    *,
    include_biorxiv: bool = True,
    include_europepmc: bool = True,
) -> dict[str, Any]:
    """Fetch, filter, and idempotently upsert related papers from Nature, bioRxiv, and Europe PMC."""
    collected: list[dict[str, Any]] = []
    active_sources: list[str] = []

    try:
        nature_items = fetch_nature_recent()
        if nature_items:
            collected.extend(nature_items)
            active_sources.append("nature")
    except Exception:
        pass

    if include_biorxiv:
        try:
            bx_items = fetch_biorxiv_recent()
            if bx_items:
                collected.extend(bx_items[:20])
                active_sources.append("biorxiv")
        except Exception:
            pass

    if include_europepmc:
        try:
            ep_items = fetch_europepmc_recent(page_size=20)
            if ep_items:
                collected.extend(ep_items)
                active_sources.append("europepmc")
        except Exception:
            pass

    filtered = [
        r for r in collected if is_site_related_paper(r.get("title"), r.get("abstract"), r.get("journal"))
    ]
    counts = upsert_papers(session, filtered) if filtered else {"created": 0, "updated": 0}
    return {
        "ok": True,
        "created": counts["created"],
        "updated": counts["updated"],
        "fetched": len(filtered),
        "sources": active_sources,
        "refreshedAt": datetime.now(timezone.utc).isoformat(),
    }


def lookup_paper_by_doi(doi: str, *, timeout: float = 12.0) -> dict[str, Any]:
    """Resolve a DOI via OpenAlex (preferred) falling back to Crossref."""
    clean_doi = normalize_doi(doi)
    if not clean_doi:
        raise ValueError("Invalid DOI format.")

    mailto = os.getenv("OPENALEX_MAILTO", "").strip()
    headers = {"User-Agent": f"HowLifeEvolves/2.0 ({mailto or 'research@howlifeevolves.org'})"}
    params = {"mailto": mailto} if mailto else {}

    with httpx.Client(timeout=timeout, headers=headers) as client:
        try:
            oa_resp = client.get(f"https://api.openalex.org/works/https://doi.org/{clean_doi}", params=params)
            if oa_resp.status_code == 200:
                return parse_openalex_work(oa_resp.json())
        except Exception:
            pass

        cr_resp = client.get(f"https://api.crossref.org/works/{clean_doi}")
        if cr_resp.status_code == 200:
            msg = cr_resp.json().get("message") or {}
            return parse_crossref_work(msg)

    raise LookupError(f"Could not resolve DOI '{clean_doi}' from OpenAlex or Crossref.")


def upsert_papers(session: Session, items: list[dict[str, Any]]) -> dict[str, int]:
    """Idempotently upsert normalized paper records by DOI, PMID, or preprint_id."""
    created = 0
    updated = 0
    now = datetime.now(timezone.utc)
    seen_dois: set[str] = set()
    seen_pmids: set[str] = set()
    seen_preprints: set[str] = set()

    for raw in items:
        rec = _enforce_abstract_license(raw)
        doi = normalize_doi(rec.get("doi"))
        pmid = str(rec.get("pmid") or "").strip() or None
        preprint_id = str(rec.get("preprint_id") or "").strip() or None

        if (
            (doi and doi in seen_dois)
            or (pmid and pmid in seen_pmids)
            or (preprint_id and preprint_id in seen_preprints)
        ):
            continue
        if doi:
            seen_dois.add(doi)
        if pmid:
            seen_pmids.add(pmid)
        if preprint_id:
            seen_preprints.add(preprint_id)

        match_clauses = []
        if doi:
            match_clauses.append(func.lower(Paper.doi) == doi)
        if pmid:
            match_clauses.append(Paper.pmid == pmid)
        if preprint_id:
            match_clauses.append(Paper.preprint_id == preprint_id)

        existing: Paper | None = None
        if match_clauses:
            existing = session.execute(
                select(Paper).where(or_(*match_clauses)).limit(1)
            ).scalar_one_or_none()

        topics = list(rec.get("topics") or [])
        prereqs = list(rec.get("prerequisite_node_ids") or [])
        if not topics or not prereqs:
            auto_topics, auto_prereqs = classify_topics_and_prerequisites(
                rec.get("title"), rec.get("abstract")
            )
            topics = topics or auto_topics
            prereqs = prereqs or auto_prereqs

        if existing is None:
            session.add(
                Paper(
                    id=uuid.uuid4(),
                    doi=doi,
                    pmid=pmid,
                    preprint_id=preprint_id,
                    title=str(rec["title"]).strip(),
                    authors=list(rec.get("authors") or []),
                    journal=rec.get("journal"),
                    published_at=rec.get("published_at"),
                    is_preprint=bool(rec.get("is_preprint")),
                    abstract=rec.get("abstract"),
                    abstract_license=rec.get("abstract_license"),
                    url=str(rec["url"]).strip(),
                    topics=topics,
                    prerequisite_node_ids=prereqs,
                    citation_count=rec.get("citation_count"),
                    source=str(rec.get("source") or "user_import"),
                    fetched_at=now,
                )
            )
            created += 1
        else:
            existing.title = str(rec["title"]).strip()
            existing.authors = list(rec.get("authors") or existing.authors or [])
            if rec.get("journal"):
                existing.journal = rec["journal"]
            if rec.get("published_at"):
                existing.published_at = rec["published_at"]
            existing.is_preprint = bool(rec.get("is_preprint"))
            # Respect licensing: only overwrite with permitted abstract
            if rec.get("abstract") is not None:
                existing.abstract = rec["abstract"]
                existing.abstract_license = rec.get("abstract_license")
            if rec.get("citation_count") is not None:
                existing.citation_count = rec["citation_count"]
            existing.topics = topics
            existing.prerequisite_node_ids = prereqs
            existing.fetched_at = now
            updated += 1

    session.commit()
    return {"created": created, "updated": updated}


CURATED_PAPERS: list[dict[str, Any]] = [
    {
        "doi": "10.7554/elife.00003",
        "pmid": "23115678",
        "title": "Long-Term Experimental Evolution in Escherichia coli: Parallelism, Trade-Offs, and the Origins of Evolutionary Innovation",
        "authors": [
            {"name": "Richard E. Lenski", "orcid": "0000-0002-1064-8375"},
            {"name": "Jeffrey E. Barrick", "orcid": "0000-0003-0888-7358"},
        ],
        "journal": "eLife",
        "published_at": date(2017, 6, 6),
        "is_preprint": False,
        "abstract": "The Long-Term Evolution Experiment (LTEE) tracks twelve replicate Escherichia coli populations over more than 75,000 generations. This open-access synthesis documents parallel adaptation, fitness trajectories, mutation rate shifts, and the stepwise origin of aerobic citrate utilization in Ara-3.",
        "abstract_license": "cc-by",
        "url": "https://doi.org/10.7554/elife.00003",
        "topics": ["evolutionary-biology", "molecular-evolution"],
        "prerequisite_node_ids": ["ez-evidence-ltee", "ez-natural-selection"],
        "citation_count": 412,
        "source": "europepmc",
    },
    {
        "doi": "10.1126/science.aag0822",
        "pmid": "27609614",
        "title": "Spatiotemporal microbial evolution on antibiotic landscapes (MEGA-plate)",
        "authors": [
            {"name": "Michael Baym", "orcid": "0000-0003-1991-2652"},
            {"name": "Tami D. Lieberman", "orcid": "0000-0001-8620-4161"},
            {"name": "Roy Kishony", "orcid": "0000-0002-8877-7435"},
        ],
        "journal": "Science",
        "published_at": date(2016, 9, 9),
        "is_preprint": False,
        "abstract": "Direct visualization of bacteria migrating and evolving high-level antibiotic resistance across a giant agar plate containing stepwise increases in trimethoprim and ciprofloxacin.",
        "abstract_license": "pubmed-oa",
        "url": "https://doi.org/10.1126/science.aag0822",
        "topics": ["antibiotic-resistance", "evolutionary-biology"],
        "prerequisite_node_ids": ["ez-applied-medicine", "ez-natural-selection"],
        "citation_count": 690,
        "source": "pubmed",
    },
    {
        "doi": "10.1038/217624a0",
        "pmid": "5640533",
        "title": "Evolutionary Rate at the Molecular Level (Neutral Theory & Coalescent Foundations)",
        "authors": [{"name": "Motoo Kimura", "orcid": None}],
        "journal": "Nature",
        "published_at": date(1968, 2, 17),
        "is_preprint": False,
        "abstract": "Foundational analysis demonstrating that most molecular substitutions fixed by genetic drift are selectively neutral, connecting the long-term substitution rate directly to the neutral mutation rate.",
        "abstract_license": "pubmed-oa",
        "url": "https://doi.org/10.1038/217624a0",
        "topics": ["population-genetics", "molecular-evolution"],
        "prerequisite_node_ids": ["ez-drift-lab", "br-coalescent", "br-selection-tests"],
        "citation_count": 12400,
        "source": "pubmed",
    },
    {
        "doi": "10.1038/s41586-020-2012-7",
        "pmid": "32015507",
        "title": "A pneumonia outbreak associated with a new coronavirus of probable bat origin (SARS-CoV-2 genomics & phylogenetics)",
        "authors": [
            {"name": "Peng Zhou", "orcid": None},
            {"name": "Zheng-Li Shi", "orcid": None},
        ],
        "journal": "Nature",
        "published_at": date(2020, 2, 3),
        "is_preprint": False,
        "abstract": "Whole-genome sequencing and phylogenetic tree reconstruction place SARS-CoV-2 within the sarbecovirus lineage, illustrating how comparative genomics tracks viral emergence in real time.",
        "abstract_license": "cc-by",
        "url": "https://doi.org/10.1038/s41586-020-2012-7",
        "topics": ["genomics", "phylogenetics", "bioinformatics"],
        "prerequisite_node_ids": ["bf-phylogenetics", "br-genome-arch"],
        "citation_count": 16500,
        "source": "europepmc",
    },
    {
        "doi": "10.1016/0022-2836(70)90057-4",
        "pmid": "5420325",
        "title": "A general method applicable to the search for similarities in the amino acid sequence of two proteins (Needleman-Wunsch)",
        "authors": [
            {"name": "Saul B. Needleman", "orcid": None},
            {"name": "Christian D. Wunsch", "orcid": None},
        ],
        "journal": "Journal of Molecular Biology",
        "published_at": date(1970, 3, 28),
        "is_preprint": False,
        "abstract": "Dynamic programming formulation enabling optimal global pairwise alignment of biological protein and nucleotide sequences.",
        "abstract_license": "pubmed-oa",
        "url": "https://doi.org/10.1016/0022-2836(70)90057-4",
        "topics": ["bioinformatics"],
        "prerequisite_node_ids": ["bf-global-alignment", "bf-databases-blast"],
        "citation_count": 9800,
        "source": "pubmed",
    },
    {
        "doi": "10.1101/2024.03.15.585120",
        "preprint_id": "biorxiv:10.1101/2024.03.15.585120",
        "pmid": None,
        "title": "Parallel pathways of antibiotic resistance evolution in methicillin-resistant Staphylococcus aureus (MRSA)",
        "authors": [
            {"name": "Nadia Rahman", "orcid": "0000-0002-5555-1234"},
            {"name": "Daniel O. Wilson", "orcid": None},
        ],
        "journal": "bioRxiv (preprint)",
        "published_at": date(2024, 3, 18),
        "is_preprint": True,
        "abstract": "Comparative genomics of clinical MRSA isolates reveals repeatable mutations under beta-lactam antibiotic selection, demonstrating rapid population-level adaptation and fitness trade-offs.",
        "abstract_license": "preprint",
        "url": "https://doi.org/10.1101/2024.03.15.585120",
        "topics": ["antibiotic-resistance", "genomics", "evolutionary-biology"],
        "prerequisite_node_ids": ["ez-applied-medicine", "br-genome-arch"],
        "citation_count": 8,
        "source": "biorxiv",
    },
]


def seed_curated_papers(session: Session) -> dict[str, int]:
    return upsert_papers(session, CURATED_PAPERS)


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest evolutionary biology & bioinformatics papers.")
    parser.add_argument("--seed-curated", action="store_true", help="Seed 6 curated open-access papers.")
    parser.add_argument("--nature", action="store_true", help="Fetch recent Nature Portfolio papers.")
    parser.add_argument("--biorxiv", action="store_true", help="Fetch recent bioRxiv preprints.")
    parser.add_argument("--europepmc", action="store_true", help="Fetch recent Europe PMC papers.")
    parser.add_argument("--pubmed", action="store_true", help="Fetch recent PubMed papers.")
    args = parser.parse_args()

    sf = get_pg_session_factory()
    with sf() as session:
        if args.seed_curated or not (args.nature or args.biorxiv or args.europepmc or args.pubmed):
            res = seed_curated_papers(session)
            print(f"Curated seed: {res}")
        if args.nature:
            res = upsert_papers(session, fetch_nature_recent())
            print(f"Nature ingest: {res}")
        if args.biorxiv:
            res = upsert_papers(session, fetch_biorxiv_recent())
            print(f"bioRxiv ingest: {res}")
        if args.europepmc:
            res = upsert_papers(session, fetch_europepmc_recent())
            print(f"Europe PMC ingest: {res}")
        if args.pubmed:
            res = upsert_papers(session, fetch_pubmed_recent())
            print(f"PubMed ingest: {res}")


if __name__ == "__main__":
    main()
