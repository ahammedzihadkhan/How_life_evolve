#!/bin/sh
# Prepares the database, then starts the site. Safe to run on every start.
set -e
alembic upgrade head
python -m app.db.sync_roadmaps
# Starter posts go into an empty database only, so posts an admin removed stay removed.
if python -c "import sys; from sqlalchemy import text; from app.db.postgres import get_pg_session_factory as f; sys.exit(0 if f()().execute(text('SELECT count(*) FROM profiles')).scalar() == 0 else 1)"; then
  python -m app.db.migrate_legacy_commons
  python -m app.db.migrate_legacy_blogs
  python -m app.workers.paper_ingest --seed-curated
fi
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-4000}"
