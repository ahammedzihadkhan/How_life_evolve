# How Life Evolves — Database Design (Architecture v2, PostgreSQL 16)

Authoritative PostgreSQL 16 schema, Alembic migrations (`0001` through `0005`), indexes, triggers, Row Level Security (RLS) policies, and object storage layout for **How Life Evolves**.

> **Architecture Split:** All static bilingual textbook chapters, tracks, interactive labs, SVG diagrams (`src/data/`, `content/en/`, `content/bn/`), and canonical learning roadmap DAGs (`content/roadmaps/*.json`) are versioned in Git. All dynamic accounts, learning progress, roadmap node progress, posts, reels, reactions, comments, follows, polls, story views, reports, notifications, editorial blogs, research papers, and moderation audit logs live in **PostgreSQL 16** (with **Redis 7+** for rate limits, caching, and async compute jobs).

---

## 1. Alembic Migration Chain (`backend/alembic/versions/`)

| Revision | Phase | Summary |
| --- | --- | --- |
| `0001_phase1_foundation` | Phase 1 | Extensions (`pgcrypto`, `citext`, `pg_trgm`), local-safe `auth.users` / `auth.uid()` stub, enums (`user_role`, `profession_kind`, `learner_level`, `blog_status`), tables (`profiles`, `user_progress`, `quiz_attempts`, `chapter_overrides`, `moderation_logs`, `blog_posts`), `set_updated_at()` & `handle_new_user()` triggers, RLS |
| `0002_phase2_roadmaps` | Phase 2 | Enums (`roadmap_node_kind`, `node_progress_state`), tables (`roadmaps`, `roadmap_nodes`, `roadmap_edges`, `node_progress`), `updated_at` triggers, RLS |
| `0003_phase3_posts` | Phase 3 | Enums (`post_kind`, `reaction_kind`), tables (`posts`, `post_reactions`, `blog_reactions`, `comments`, `follows`, `poll_votes`, `story_views`, `reports`, `notifications`), non-polymorphic FKs, partial & GIN indexes, RLS |
| `0004_phase4_blogs` | Phase 4 | Editorial triage columns on `blog_posts` (`word_count`, `has_references`, `is_bilingual`, `flagged_keywords`, `submitted_at`), oldest-first queue index `(status, created_at ASC)`, hardened `blog_posts` & `moderation_logs` RLS |
| `0005_phase5_papers` | Phase 5 | Tables (`papers`, `paper_summaries`, `paper_saves`, `paper_authorships`, `paper_reactions`), weighted `tsvector` FTS on `papers`, FK links from `posts.paper_id` & `comments.paper_id`, RLS |

---

## 2. Extensions & Domain Enums

### Extensions
- `pgcrypto` — `gen_random_uuid()`
- `citext` — case-insensitive unique `profiles.handle`, `blog_posts.slug`, `roadmaps.slug`
- `pg_trgm` — trigram GIN search on `profiles.handle` and `profiles.display_name`

### Enums (`public.*`)
- `user_role`: `'member'`, `'reviewer'`, `'admin'`
- `profession_kind`: `'school_student'`, `'undergrad'`, `'grad_student'`, `'teacher'`, `'researcher'`, `'bioinformatician'`, `'clinician'`, `'developer'`, `'curious_learner'`, `'other'`
- `learner_level`: `'beginner'`, `'intermediate'`, `'advanced'`
- `blog_status`: `'draft'`, `'pending'`, `'approved'`, `'revision_requested'`, `'rejected'`
- `roadmap_node_kind`: `'chapter'`, `'lab'`, `'myth'`, `'video'`, `'paper'`, `'quiz'`
- `node_progress_state`: `'started'`, `'completed'`
- `post_kind`: `'meme'`, `'thought'`, `'reel'`, `'video_link'`, `'paper_share'`
- `reaction_kind`: `'like'`, `'star'`, `'brain'`

---

## 3. Tables & Row Level Security Summary (24 Tables)

All 24 tables in `public` have **Row Level Security enabled**.

### 3.1 Phase 1 — Foundation (`0001_phase1_foundation`)
| Table | Key Columns & Constraints | RLS Summary |
| --- | --- | --- |
| `profiles` | `id uuid PK -> auth.users`, `handle citext UNIQUE` (nullable, regex `^[a-zA-Z0-9_.-]{3,40}$`), `bio <= 500`, `role`, `is_verified_researcher`, `profession_kind`, `profession_title`, `institution`, `field`, `orcid`, `scholar_url`, `website`, `learner_level`, `interests text[]`, `preferred_lang ('en','bn')`, `preferences jsonb`, `onboarding_completed_at` | Public read; owner update (cannot change `role` or `is_verified_researcher`); admin update |
| `user_progress` | `id bigint PK`, `UNIQUE (user_id, chapter_id)`, `is_completed`, `is_bookmarked`, `reading_seconds >= 0`, `completed_at`, `last_read_at` | Owner only (`FOR ALL`) |
| `quiz_attempts` | `id bigint PK`, `UNIQUE (user_id, chapter_id)`, `score >= 0`, `total > 0 AND score <= total`, `selected_answers jsonb` | Owner only (`FOR ALL`) |
| `chapter_overrides` | `id bigint PK`, `UNIQUE (chapter_id, lang)`, `title`, `short_title`, `subtitle`, `level`, `estimated_minutes > 0`, `payload jsonb`, `updated_by` | Admin only (`FOR ALL`) |
| `moderation_logs` | `id bigint PK`, `actor_id`, `target_type`, `target_id`, `action`, `note`, `metadata jsonb`, `created_at` | Reviewer/admin INSERT; admin SELECT/UPDATE/DELETE |
| `blog_posts` | `id bigint PK`, `slug citext UNIQUE`, `author_id`, `category`, `series`, `status blog_status`, `review_note`, `reviewed_by`, `reviewed_at`, `read_minutes > 0`, bilingual title/excerpt/html, `blocks`, `references_list`, `tags_en`, `tags_bn`, `word_count`, `has_references`, `is_bilingual`, `flagged_keywords`, `submitted_at`, generated `search_vector tsvector` | Approved/own/mod read; author insert `draft`/`pending`; author edit draft/revision (cannot self-approve/reject); author edit approved resets to `pending`; reviewer/admin approve/reject/request revision; author delete non-approved or admin delete |

### 3.2 Phase 2 — Learning Roadmaps (`0002_phase2_roadmaps`)
| Table | Key Columns & Constraints | RLS Summary |
| --- | --- | --- |
| `roadmaps` | `id text PK`, `slug citext UNIQUE`, bilingual title/description, `level`, `estimated_hours > 0`, `sort_order`, `is_published` | Public read (published); admin write |
| `roadmap_nodes` | `id text PK`, `roadmap_id FK`, bilingual title/description, `kind roadmap_node_kind`, `content_ref`, `position_x`, `position_y`, `estimated_minutes > 0`, `sort_order` | Public read; admin write |
| `roadmap_edges` | `id bigint PK`, `roadmap_id FK`, `from_node FK`, `to_node FK`, `UNIQUE (from_node, to_node)`, `CHECK (from_node <> to_node)` | Public read; admin write |
| `node_progress` | `id bigint PK`, `user_id FK`, `node_id FK`, `state node_progress_state`, `started_at`, `completed_at`, `updated_at`, `UNIQUE (user_id, node_id)` | Owner only (`FOR ALL`) |

Synced idempotently from Git (`content/roadmaps/*.json`) via `python -m app.db.sync_roadmaps`.

### 3.3 Phase 3 — Social Feed, Reactions, Comments & Moderation (`0003_phase3_posts`)
| Table | Key Columns & Constraints | RLS Summary |
| --- | --- | --- |
| `posts` | `id uuid PK`, `author_id FK`, `kind post_kind`, `body <= 1000`, `media_key`, `youtube_id` (11-char regex), `paper_id FK -> papers`, `topic_tags text[]` (GIN), `fact_check_note`, `fact_check_myth_id`, `status ('visible','hidden','removed')`, `deleted_at` | Visible/own/mod read; owner insert `visible`; owner update `visible`; mod update; owner/admin delete |
| `post_reactions` | `PRIMARY KEY (user_id, post_id, kind)` | Public read; owner insert/delete |
| `blog_reactions` | `PRIMARY KEY (user_id, blog_post_id, kind)` (`blog_post_id bigint`) | Public read; owner insert/delete |
| `comments` | `id uuid PK`, `author_id FK`, nullable `post_id` / `blog_post_id` / `paper_id` (`num_nonnulls = 1`), `parent_id FK`, `body <= 2000`, `is_author_response`, `deleted_at` | Active/own/mod read; owner insert; owner/mod update; owner/admin delete |
| `follows` | `PRIMARY KEY (follower_id, following_id)`, `CHECK (follower_id <> following_id)` | Public read; owner insert/delete |
| `poll_votes` | `PRIMARY KEY (user_id, poll_id)`, `option_id` | Public read; owner write |
| `story_views` | `PRIMARY KEY (user_id, story_id)`, `viewed_at` | Owner only (`FOR ALL`) |
| `reports` | `id uuid PK`, `reporter_id FK`, `post_id` / `comment_id` / `blog_post_id`, `reason`, `status ('open','actioned','dismissed')` | Reporter insert & read own; reviewer/admin read/update/delete |
| `notifications` | `id bigserial PK`, `user_id FK`, `type`, `payload jsonb`, `read_at`, `created_at` | Owner select/update/delete; owner or mod insert |

### 3.4 Phase 5 — Research Papers Network (`0005_phase5_papers`)
| Table | Key Columns & Constraints | RLS Summary |
| --- | --- | --- |
| `papers` | `id uuid PK`, unique `doi` / `pmid` / `preprint_id`, `title`, `authors jsonb`, `journal`, `published_at date`, `is_preprint`, license-aware `abstract` & `abstract_license`, `url`, `topics text[]` (GIN), `prerequisite_node_ids text[]`, `citation_count >= 0`, `source`, generated `search_vector tsvector` (GIN) | Public read; authenticated insert; admin update/delete |
| `paper_summaries` | `id uuid PK`, `paper_id FK`, `author_id FK`, `lang ('en','bn')`, `body`, `status ('pending','approved','rejected')` | Approved/own/mod read; author insert/edit `pending`; reviewer/admin update; owner/admin delete |
| `paper_saves` | `PRIMARY KEY (user_id, paper_id)`, `created_at` | Owner only (`FOR ALL`) |
| `paper_authorships` | `PRIMARY KEY (profile_id, paper_id)`, `verified_via ('orcid','admin')` | Public read; verified ORCID self-claim or admin insert; admin update/delete |
| `paper_reactions` | `PRIMARY KEY (user_id, paper_id, kind)` | Public read; owner insert/delete |

---

## 4. Object Storage Keys

| Prefix / Bucket | Access | Allowed Types | Max Size | Key Pattern |
| --- | --- | --- | --- | --- |
| `avatars` | Public read, owner write | JPEG, PNG, WebP | 2 MB | `{user_id}/avatar.webp` |
| `covers` | Public read, owner write | JPEG, PNG, WebP | 4 MB | `{user_id}/cover.webp` |
| `posts` (`commons-media`) | Public read, auth upload (Pillow EXIF-stripped WebP) | JPEG, PNG, WebP, GIF | 5 MB | `posts/{uuid}.webp` |
| `reels` (`commons-media`) | Public read, auth upload (magic-byte validated) | MP4, WebM (`<= 60s`) | 50 MB | `reels/{uuid}.{ext}` |

---

## 5. Services & Operations

```powershell
# Start full Architecture v2 stack (postgres, redis, api, compute, worker)
docker compose up -d --build

# Run migrations
cd backend
.\.venv\Scripts\alembic.exe upgrade head

# Idempotent roadmap sync & curated paper seed
.\.venv\Scripts\python.exe -m app.db.sync_roadmaps
.\.venv\Scripts\python.exe -m app.workers.paper_ingest --seed-curated
```
