# How Life Evolves — Architecture v2 Reference

Architecture v2 transitions **How Life Evolves** from the legacy MongoDB prototype to a **PostgreSQL + Supabase Auth + FastAPI (SQLAlchemy 2 / Alembic) + Redis + Object Storage** platform while preserving all 4 bilingual textbook volumes, 25 chapters, interactive labs, and `/api/compute/*` scientific simulations. Legacy MongoDB (`backend/app/db/mongo.py`) and `server/` files remain intact until Phase 6 cutover is verified.

---

## Phase 1–7 Roadmap

| Phase | Scope | Primary Stack |
| --- | --- | --- |
| **Phase 1 — Foundation** | PostgreSQL schema, Alembic migrations, RLS, Supabase Google OAuth + email/password JWT (JWKS + httpOnly cookies, no JWT in `localStorage`), Onboarding (`/onboarding`), Facebook-like Profile (`/u/:handle`), progress & chapter overrides on Postgres | Postgres 16, SQLAlchemy 2, Alembic, Supabase Auth, Redis 7 |
| **Phase 2 — Scientific Feed & Media** | `commons_posts`, `post_media`, reactions, threaded comments, follows, bookmarks/saved collections, signed uploads to R2/Supabase Storage | Postgres, Object Storage (`avatars`, `covers`, `commons-media`), FastAPI |
| **Phase 3 — Editorial & Peer Review** | Bilingual blog workflow (`draft -> pending -> revision_requested -> approved / rejected`), reviewer queue, moderation audit logs, full-text search (`tsvector` GIN) | Postgres FTS, Reviewer/Admin RBAC |
| **Phase 4 — Research Papers & Citations** | Researcher paper cards, DOI/ORCID metadata, preprint breakdowns, verified researcher badge workflow, reading lists | Postgres, Crossref/ORCID enrichment |
| **Phase 5 — Personalized Learning & Compute** | Redis caching & rate limits, background simulation jobs, adaptive recommendations using `learner_level` and `interests`, quiz analytics | Redis, FastAPI, NumPy/SciPy/Biopython |
| **Phase 6 — Cutover & Legacy Removal** | Dual-write parity check, MongoDB -> Postgres backfill script, remove legacy MongoDB & `server/` runtime once parity passes | Alembic, backfill CLI |
| **Phase 7 — Hardening & Launch** | Strict CSP/CORS, Sentry/OTel metrics, automated backups, load testing, bilingual accessibility & mobile QA | CI/CD, Docker Compose / Managed Postgres |

---

## Key Architectural Decisions

1. **Supabase Auth + Local-Safe Stub**: `auth.users` is authoritative in Supabase. Migration `0001_phase1_foundation` creates a minimal `auth.users` table and `auth.uid()` function **only if schema `auth` does not exist**, so the exact same migration runs on both Supabase and vanilla Docker `postgres:16-alpine`.
2. **Role & Verification Integrity**: `profiles.role` (`member` | `reviewer` | `admin`) and `profiles.is_verified_researcher` cannot be self-updated via either FastAPI (`PATCH /api/profiles/me`) or direct Supabase access (enforced by RLS `WITH CHECK`). `handle_new_user()` always initializes new users as `'member'` and `is_verified_researcher = false`.
3. **Onboarding Trigger**: `handle_new_user()` leaves `profiles.handle` as `NULL` unless a valid handle is explicitly provided in metadata; the frontend routes authenticated users without a handle to `/onboarding`.
4. **No JWT in `localStorage`**: Access tokens live in memory / Supabase session / `httpOnly` cookies (`sb-access-token` or `hle_session`). Guest reading progress remains separate in browser storage.
5. **Security Defaults**: `/api/auth/demo` is disabled when `APP_ENV=production`, and wildcard `CORS_ORIGINS=*` is rejected in production.
6. **Static Curriculum + DB Overrides**: Bilingual chapters remain versioned in Git (`content/en/`, `content/bn/`, `src/data/`). Admin edits are stored separately in `public.chapter_overrides`.

---

## Phase 1 PostgreSQL Schema Summary (`0001_phase1_foundation`)

### Extensions
- `pgcrypto` (UUID generation)
- `citext` (case-insensitive unique handles & blog slugs)
- `pg_trgm` (trigram GIN search on `profiles.handle` and `profiles.display_name`)

### Enums
- `public.user_role`: `'member'`, `'reviewer'`, `'admin'`
- `public.profession_kind`: `'school_student'`, `'undergrad'`, `'grad_student'`, `'teacher'`, `'researcher'`, `'bioinformatician'`, `'clinician'`, `'developer'`, `'curious_learner'`, `'other'`
- `public.learner_level`: `'beginner'`, `'intermediate'`, `'advanced'`
- `public.blog_status`: `'draft'`, `'pending'`, `'approved'`, `'revision_requested'`, `'rejected'`

### Tables & RLS Summary

| Table | Key Columns & Constraints | Indexes | RLS Policy |
| --- | --- | --- | --- |
| `public.profiles` | `id uuid PK -> auth.users`, `handle citext UNIQUE` (nullable, regex check), `bio <= 500`, `role`, `is_verified_researcher`, `profession_kind`, `profession_title`, `institution`, `field`, `orcid`, `scholar_url`, `website`, `learner_level`, `interests text[]`, `preferred_lang ('en','bn')`, `preferences jsonb`, `onboarding_completed_at` | btree `role`, GIN `interests`, GIN trgm `handle`, GIN trgm `display_name` | Public read; owner update (cannot modify `role` or `is_verified_researcher`); admin update |
| `public.user_progress` | `id bigint PK`, `UNIQUE (user_id, chapter_id)`, `is_completed`, `is_bookmarked`, `reading_seconds >= 0`, `completed_at`, `last_read_at` | btree `(user_id, last_read_at DESC)`, btree `chapter_id` | Owner only (`FOR ALL`) |
| `public.quiz_attempts` | `id bigint PK`, `UNIQUE (user_id, chapter_id)`, `score >= 0`, `total > 0 AND score <= total`, `selected_answers jsonb` | btree `(user_id, updated_at DESC)` | Owner only (`FOR ALL`) |
| `public.chapter_overrides` | `id bigint PK`, `UNIQUE (chapter_id, lang)`, `title`, `short_title`, `subtitle`, `level`, `estimated_minutes > 0`, `payload jsonb`, `updated_by` | btree `chapter_id` | Admin only (`FOR ALL`) |
| `public.moderation_logs` | `id bigint PK`, `actor_id`, `target_type`, `target_id`, `action`, `note`, `metadata jsonb` | btree `created_at DESC`, btree `(target_type, target_id)` | Admin only (`FOR ALL`) |
| `public.blog_posts` | `id bigint PK`, `slug citext UNIQUE`, `author_id`, `category`, `series`, `status blog_status`, `review_note`, `reviewed_by`, `read_minutes > 0`, bilingual title/excerpt/html, `blocks`, `references_list`, `tags_en`, `tags_bn`, generated `search_vector tsvector` | btree `(status, published_at DESC)`, btree `(author_id, created_at DESC)`, GIN `tags_en`, GIN `search_vector` | Approved-or-own-or-reviewer/admin read; author insert (`draft`/`pending`); author update draft/revision only (cannot approve/reject); reviewer/admin update; author delete draft or admin delete |

### Running Migrations Locally

```powershell
# 1. Start local Postgres 16 & Redis 7
docker compose up -d postgres redis

# 2. Apply migrations (from backend/)
cd backend
$env:DATABASE_URL = "postgresql+psycopg://postgres:postgres@localhost:5432/howlifeevolves"
.\.venv\Scripts\alembic.exe upgrade head
```

Offline SQL generation (no live Postgres needed):

```powershell
cd backend
.\.venv\Scripts\alembic.exe upgrade head --sql
```
