from __future__ import annotations

import argparse
import logging
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

# Allow reusing backend workers/models when run from repo root or container with backend mounted.
REPO_ROOT = Path(__file__).resolve().parent.parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
if BACKEND_DIR.is_dir() and str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

logging.basicConfig(level=logging.INFO, format="%(asctime)s [worker] %(levelname)s %(message)s")
log = logging.getLogger("hle-worker")


def run_hourly_biorxiv_ingest() -> dict[str, int]:
    from app.db.postgres import get_pg_session_factory
    from app.workers.paper_ingest import fetch_biorxiv_recent, upsert_papers

    items = fetch_biorxiv_recent(server="biorxiv", interval="7d")
    with get_pg_session_factory()() as session:
        res = upsert_papers(session, items)
    log.info("Hourly bioRxiv ingest complete: %s", res)
    return res


def run_daily_literature_ingest() -> dict[str, dict[str, int]]:
    from app.db.postgres import get_pg_session_factory
    from app.workers.paper_ingest import (
        fetch_europepmc_recent,
        fetch_pubmed_recent,
        upsert_papers,
    )

    out: dict[str, dict[str, int]] = {}
    with get_pg_session_factory()() as session:
        try:
            out["europepmc"] = upsert_papers(session, fetch_europepmc_recent())
        except Exception as exc:
            log.warning("Europe PMC ingest failed: %s", exc)
            out["europepmc"] = {"created": 0, "updated": 0}
        try:
            out["pubmed"] = upsert_papers(session, fetch_pubmed_recent())
        except Exception as exc:
            log.warning("PubMed ingest failed: %s", exc)
            out["pubmed"] = {"created": 0, "updated": 0}
    log.info("Daily literature ingest complete: %s", out)
    return out


def extract_video_poster(video_path: str | Path, output_path: str | Path) -> bool:
    """Extract a poster frame if ``ffmpeg`` is available on PATH."""
    try:
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(video_path),
                "-ss",
                "00:00:00.5",
                "-vframes",
                "1",
                str(output_path),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=15,
        )
        return Path(output_path).is_file()
    except Exception:
        return False


def dispatch_pending_notifications() -> dict[str, Any]:
    """Summarize unread notifications ready for optional email/push delivery."""
    from sqlalchemy import func, select
    from app.db.postgres import get_pg_session_factory
    from app.models.pg_models import Notification

    with get_pg_session_factory()() as session:
        unread = int(
            session.execute(
                select(func.count(Notification.id)).where(Notification.read_at.is_(None))
            ).scalar()
            or 0
        )
    return {"ok": True, "unreadPending": unread}


def run_scheduler_loop() -> None:
    log.info("Starting Architecture v2 worker loop (bioRxiv hourly, PubMed/EuropePMC daily).")
    last_hourly = 0.0
    last_daily = 0.0
    while True:
        now = time.monotonic()
        if now - last_hourly >= 3600:
            try:
                run_hourly_biorxiv_ingest()
            except Exception as exc:
                log.warning("bioRxiv job error: %s", exc)
            last_hourly = now
        if now - last_daily >= 86400:
            try:
                run_daily_literature_ingest()
            except Exception as exc:
                log.warning("Daily literature job error: %s", exc)
            last_daily = now
        try:
            dispatch_pending_notifications()
        except Exception as exc:
            log.warning("Notification dispatch check error: %s", exc)
        time.sleep(60)


def main() -> None:
    parser = argparse.ArgumentParser(description="How Life Evolves background worker.")
    parser.add_argument("--once", choices=["biorxiv", "daily", "notifications"], help="Run a single job and exit.")
    args = parser.parse_args()

    if args.once == "biorxiv":
        print(run_hourly_biorxiv_ingest())
    elif args.once == "daily":
        print(run_daily_literature_ingest())
    elif args.once == "notifications":
        print(dispatch_pending_notifications())
    else:
        run_scheduler_loop()


if __name__ == "__main__":
    main()
