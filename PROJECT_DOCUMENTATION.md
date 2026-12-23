# How Life Evolves — Encyclopedic Technical, Architecture & Database Documentation

> **Repository:** `bio-informetrics` (`bangla-bio-interactive-textbook` v1.0.0)  
> **Brand / Product Title:** **How Life Evolves**  
> **Languages:** Bilingual (`English` / `বাংলা`)  
> **Core Domain:** Evolutionary Biology, Population Genetics, Phylogenetics, Molecular Evolution, Genomics & Bioinformatics  
> **Snapshot Basis:** Commit `50f0da6` + Architecture v2 (Phases 1–5 verified on live PostgreSQL `16.9` + Redis `8.12.2`; Phase 6 legacy cleanup done) + Nature Portfolio RSS/OpenAlex live sync, Google Scholar links, Paper SVG visual plates, split 12px/15px typography, EN (`1`) / বাংলা (`1.2`) line spacing, bilingual Voice AI sync, and viewport-gated simulation pausing.

---

## Table of Contents

1. [Project Overview & Product Pillars](#1-project-overview--product-pillars)
2. [Languages, Runtimes & Complete Dependency Matrix](#2-languages-runtimes--complete-dependency-matrix)
3. [System Architecture & Data-Flow Diagrams (6 Mermaid Diagrams)](#3-system-architecture--data-flow-diagrams)
4. [Complete Repository Directory Map](#4-complete-repository-directory-map)
5. [Frontend Architecture, Routing, Contexts & Build Chunking](#5-frontend-architecture-routing-contexts--build-chunking)
6. [Complete Frontend Component Catalog (51 Root Components)](#6-complete-frontend-component-catalog-51-root-components)
7. [UI Design System, Typography, Voice AI & Viewport-Gated Performance](#7-ui-design-system-typography-voice-ai--viewport-gated-performance)
8. [Curriculum, Resources Hub, Guided Roadmaps & Bilingual Content](#8-curriculum-resources-hub-guided-roadmaps--bilingual-content)
9. [Interactive Labs (32), Simulations & Visual Engines](#9-interactive-labs-32-simulations--visual-engines)
10. [Scientific & Mathematical Compute Engine (Exact Schemas & Math)](#10-scientific--mathematical-compute-engine)
12. [Complete Database Design & Schema Reference (PostgreSQL 16.9)](#12-complete-database-design--schema-reference-postgresql-169)
13. [Complete REST API Reference (88 Routes Across 15 Routers)](#13-complete-rest-api-reference-88-routes-across-15-routers)
14. [Security, Rate Limiting, Media Validation, Sanitization & CSP](#14-security-rate-limiting-media-validation-sanitization--csp)
15. [Static Assets, Seed Data & Local Storage Fallback](#15-static-assets-seed-data--local-storage-fallback)
16. [Environment Variables, Local Ops Runbook, Testing & Troubleshooting](#16-environment-variables-local-ops-runbook-testing--troubleshooting)
17. [Git History & Architecture v2 Phase Tracker](#17-git-history--architecture-v2-phase-tracker)

---

## 1. Project Overview & Product Pillars

**How Life Evolves** is a full-stack bilingual educational platform structured around three interconnected pillars from [ARCHITECTURE_V2.md](docs/ARCHITECTURE_V2.md):

1. **Learn (Core):**
   - **Guided Learning Roadmaps (`content/roadmaps/*.json`):** 3 bilingual DAG paths (`39` nodes, `47` edges) with placement quiz, misconception check, locked/unlocked prerequisites, and progress rings.
   - **Resources Hub (`#/resources`):** 4 core textbook tracks (`25` live chapters), **Futuyma & Kirkpatrick's *Evolution* (5th Edition, 2022)** (`1/22` live chapter with full original text, figures, and animated explainers), **Evolution 101** (`7` units with matching Explorer sidebar tree), and the **OneZoom Tree of Life Explorer** (`2.2M+` living species).
   - **Dual-Explainer Reading Engine:** MLU-Explain-style scrollytelling (`ScrollyStage.tsx`) + CNN-Explainer-style drill-down inspection (`DrilldownInspector.tsx`).
   - **Hands-On Lab Bench:** `32` interactive labs across Bioinformatics (`10`), Evolution (`12`), Molecular Biology (`5`), and Cell Biology (`5`), built on `SimulationTemplate.tsx` and automatically paused off-screen via `useInViewport.tsx`.
   - **Literacy & Myth Busting (`#/proof`, `#/gossip`, `#/treeroom`):** `10` misconception deep-dives (including `does-not-affect-daily-life` with real `1200×622` Kirby–Bauer susceptibility plate photography and `4` bilingual case studies), zero-jargon glossary, LTEE overview, `6` gossip-style evolutionary narratives, and Tree Room primer.
2. **Connect:**
   - **Profiles & Onboarding (`#/u/:handle`, `#/onboarding`):** Facebook-style researcher/learner profiles with profession, institution, field, ORCID, Google Scholar, verified researcher badge, interests, and learning progress tab.
   - **Social Feed (`#/feed`, `#/commons`):** Thoughts, memes (Pillow WebP re-encoding + EXIF stripping), 9:16 reels (`ffprobe` duration validation), click-to-load `youtube-nocookie.com` video embeds, atomic reactions (`like`, `star`, `brain`), follows, nested comments (max depth `4`), notifications (`#/notifications`), and moderation reports queue.
   - **Editorial Blogs (`#/blog`, `#/blogger`, `#/admin`):** Any signed-in member can draft and submit bilingual essays through an enforced approval state machine (`draft` -> `pending` -> `approved` | `revision_requested` | `rejected`) with `nh3` + `DOMPurify` allowlist sanitization and `moderation_logs` audit trail.
3. **Research:**
   - **Research Papers Network (`#/papers`, `#/saved`):** Connected to **Nature Portfolio** (official RSS feeds + OpenAlex ISSN query), **bioRxiv**, **Europe PMC**, **PubMed**, **Crossref** (DOI import), and **Google Scholar** (official outbound deep links, author Scholar links, ORCID `iD`, BibTeX export).
   - **Strict Relevance Filtering & Auto-Refresh:** Word-boundary biological filter (`is_site_related_paper`) blocks newsletters and non-biology fields. Server auto-refreshes every `30` minutes (`1800`s); UI silently polls every `5` minutes when visible.
   - **Deterministic Scientific Visuals (`PaperVisualCard.tsx`):** Every paper renders a unique PRNG-seeded topic-matched SVG plate (compact thumbnail on feed cards, annotated `<figure>` on detail pages).

---

## 2. Languages, Runtimes & Complete Dependency Matrix

### 2.1 Languages & Runtimes
| Layer | Languages / Runtimes |
| --- | --- |
| Frontend | TypeScript `5.8.2`, TSX (React `19.0.0`), CSS (`Tailwind CSS v4.0.14`), HTML5, SVG |
| Backend / Compute / Worker | Python `>=3.11` (local venv Python `3.13`; Docker `python:3.13-slim`) |
| Database & Cache | PostgreSQL `16.9` (SQLAlchemy `2`, Alembic `1.13+`, `psycopg3`), `tsvector`, `pg_trgm`, RLS; Redis `8.12.2` |
| Math Typesetting | LaTeX via **KaTeX `0.16.21`** |
| Scripting & CI | PowerShell 5.1, Windows Batch (`go-online.bat`), YAML (`docker-compose.yml`, GitHub Actions) |

### 2.2 Frontend Dependencies (`package.json`)
| Package | Version | Type | Purpose |
| --- | --- | --- | --- |
| `react` / `react-dom` | `^19.0.0` | dep | UI rendering & concurrent hooks |
| `katex` | `^0.16.21` | dep | Math formula typesetting |
| `lucide-react` | `^0.483.0` | dep | Vector icon suite |
| `dompurify` | `^3.5.2` | dep | Client-side HTML allowlist sanitization |
| `@supabase/supabase-js` | `^2.120.0` | dep | Supabase Auth (Google OAuth + email/password) |
| `@fontsource/hind-siliguri` | `^5.2.6` | dep | Bengali UI webfont |
| `@fontsource/noto-sans-bengali` | `^5.2.6` | dep | Bengali fallback webfont |
| `@types/dompurify` | `^3.0.5` | dep | Type definitions for DOMPurify |
| `vite` | `^6.2.2` | dev | Dev server, proxy, production bundler (`base: './'`), SSR |
| `@vitejs/plugin-react` | `^4.3.4` | dev | Fast Refresh & JSX transform |
| `tailwindcss` / `@tailwindcss/vite` | `^4.0.14` | dev | Utility CSS v4 + `@theme` custom scale tokens |
| `typescript` | `^5.8.2` | dev | Static type-checking (`tsc -b`, `tsc --noEmit`) |
| `@types/katex` / `@types/react` / `@types/react-dom` | `^0.16.7` / `^19.0.10` / `^19.0.4` | dev | Type definitions |

### 2.3 Backend Dependencies (`backend/pyproject.toml`)
| Package | Version | Group | Purpose |
| --- | --- | --- | --- |
| `fastapi` | `>=0.115.0` | core | Async REST API & OpenAPI docs |
| `uvicorn[standard]` | `>=0.32.0` | core | ASGI HTTP server |
| `sqlalchemy` | `>=2.0.35` | core | ORM & Core SQL (PostgreSQL + SQLite tests) |
| `alembic` | `>=1.13.0` | core | Schema migrations (`0001`–`0005`) |
| `psycopg[binary]` | `>=3.2.0` | core | PostgreSQL v3 driver |
| `redis` | `>=5.0.0` | core | Caching, rate limiting & job store |
| `httpx` | `>=0.27.0` | core | Scholarly HTTP client & FastAPI test client |
| `pillow` | `>=10.4.0` | core | Image sniffing, WebP re-encoding & EXIF strip |
| `nh3` | `>=0.2.18` | core | Rust-backed HTML allowlist sanitizer |
| `pydantic` / `pydantic-settings` | `>=2.9.0` / `>=2.6.0` | core | Validation & `.env` settings loader |
| `pyjwt[crypto]` | `>=2.9.0` | core | HS256 & Supabase JWKS JWT verification |
| `argon2-cffi` | `>=23.1.0` | core | Argon2id password hashing |
| `python-multipart` | `>=0.0.12` | core | Multipart uploads (images, reels, avatars) |
| `numpy` | `>=2.1.0` | `compute` | Numerical arrays & stochastic sampling |
| `scipy` | `>=1.14.0` | `compute` | Statistical distributions & scientific math |
| `biopython` | `>=1.84` | `compute` | Biological sequence utilities |
| `pytest` | `>=8.3.0` | `dev` | Test runner |

---

## 3. System Architecture & Data-Flow Diagrams

### 3.1 High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["React 19 + TypeScript + Vite 6 SPA"]
        Shell["Shell: TopBar, SidebarToc (Index Tree), MobileBottomNav, SiteFooter"]
        Learn["Learn: Roadmaps, Resources (Books + Evo 101 + OneZoom), Chapters, 32 Labs, Myths"]
        Connect["Connect: Profiles, Onboarding, Feed, Reels, Blogs, Notifications, Admin"]
        Research["Research: Papers Feed, PaperVisualCard, DOI Import, Scholar & Nature Links"]
        Viewport["useInViewport.tsx: pauses off-screen labs, SVGs, canvases & lazy 3D"]
        WebWorker["computeFallback.worker.ts: client-side offline compute"]
    end

    subgraph Auth["Supabase Auth"]
        OAuth["Google OAuth + Email/Password (JWKS)"]
    end

    subgraph API["Primary FastAPI API (backend/app - :4000)"]
        Main["main.py: CSP, CORS, GZip, dist/ SPA mount, 30-min paper auto-refresh"]
        Routers["15 Routers (88 routes)"]
        Core["core/: security, supabase_auth, rate_limit, media, sanitize, youtube"]
        Ingest["workers/paper_ingest.py: RSS/REST parsers + strict bio filter"]
    end

    subgraph Data["Data & Cache Layer"]
        PG[("PostgreSQL 16.9 (24 tables, 8 enums, 30 CHECKs, RLS, tsvector)")]
        Redis[("Redis 8.12.2 (cache + rate limiter + job store)")]
        Uploads["backend/uploads (WebP images & reels)"]
    end

    subgraph Ext["External Scholarly APIs"]
        Nature["Nature Portfolio RSS + OpenAlex ISSN"]
        Sch["bioRxiv · Europe PMC · PubMed · Crossref · Google Scholar (links)"]
    end

    Client --> Auth
    Client -->|"REST /api/*"| Main
    Client -.->|"Offline fallback"| WebWorker
    Main --> Routers
    Routers --> Core
    Main --> Ingest
    Routers --> PG
    Routers --> Redis
    Routers --> Uploads
    Ingest --> Nature
    Ingest --> Sch
```

### 3.2 Authentication, JWKS & Onboarding Sequence

```mermaid
sequenceDiagram
    actor User
    participant SPA as "React SPA"
    participant Supa as "Supabase Auth"
    participant DB as "PostgreSQL (auth.users -> profiles)"
    participant API as "FastAPI (supabase_auth.py)"

    User->>SPA: Click "Continue with Google" or submit email/password
    SPA->>Supa: Authenticate via OAuth / credentials
    Supa->>DB: Insert row into auth.users
    DB->>DB: Trigger on_auth_user_created -> handle_new_user() inserts profiles row
    Supa-->>SPA: Session token (access JWT + refresh)
    SPA->>API: GET /api/profiles/me (Authorization: Bearer JWT or httpOnly cookie)
    API->>Supa: Verify JWT signature via cached JWKS client (or HS256 dev secret)
    API->>DB: Load profiles row + role (member | reviewer | admin)
    API-->>SPA: Hydrated profile (check onboarding_completed_at)
    alt First login (onboarding incomplete)
        SPA->>User: Route to #/onboarding (handle, profession, interests, lang, placement quiz)
        User->>SPA: Submit onboarding form
        SPA->>API: PATCH /api/profiles/me
        API->>DB: Update profiles & set onboarding_completed_at
    end
    SPA-->>User: Ready with synced progress, roadmaps & personalized papers
```

### 3.3 Editorial Blog Approval State Machine

```mermaid
stateDiagram-v2
    [*] --> draft: "Member creates draft (POST /api/blogs)"
    draft --> draft: "Author edits (PATCH /api/blogs/{id})"
    draft --> pending: "Author submits (POST /api/blogs/{id}/submit)"
    pending --> approved: "Reviewer/Admin approves"
    pending --> revision_requested: "Reviewer/Admin requests revision"
    pending --> rejected: "Reviewer/Admin rejects"
    revision_requested --> revision_requested: "Author revises draft"
    revision_requested --> pending: "Author resubmits"
    approved --> pending: "Author edits approved post (re-review)"
    approved --> [*]: "Publicly visible on #/blog"
    rejected --> [*]
```

*Every state transition writes an audit row to `moderation_logs` and creates a `notifications` record for the author. PostgreSQL RLS enforces that `member` accounts cannot self-approve.*

### 3.4 Research Papers Ingestion & Live Auto-Refresh Pipeline

```mermaid
flowchart LR
    A1["Nature RSS\n(EcoEvo, Genetics, Methods, Nature)"] --> C["Redis Cache\n(hle:papers:*, TTL 1800s)"]
    A2["OpenAlex ISSN\n(1476-4687 | 2397-334X |\n1546-1718 | 2041-1723 | 1548-7105)"] --> C
    A3["bioRxiv / medRxiv\n(7d window)"] --> C
    A4["Europe PMC REST"] --> C
    A5["PubMed E-utilities"] --> C
    C --> D["Pure Parsers + html.unescape()\n+ normalize_doi()"]
    D --> E["is_site_related_paper()\n(word-boundary bio regex;\nblocks Daily briefing & non-bio)"]
    E --> F["classify_topics_and_prerequisites()\n+ is_abstract_display_permitted()"]
    F --> G["upsert_papers()\n(in-batch dedup + idempotent upsert;\nsource='openalex' for Nature)"]
    G --> H[("PostgreSQL papers\n(tsvector A/B/C + GIN indexes)")]
    H --> I["FastAPI GET /api/papers\n(isNature, scholarUrl, for_me,\nlastRefreshedAt, autoRefreshSeconds)"]
    I --> J["PapersView.tsx\n(5-min silent poll + PaperVisualCard SVG)"]
```

### 3.5 Scientific Compute Execution, Caching & Fallback Sequence

```mermaid
sequenceDiagram
    actor User
    participant Lab as "Interactive Lab UI"
    participant Client as "src/db/computeClient.ts"
    participant API as "Compute Service / FastAPI"
    participant Redis as "Redis Cache & Job Store"
    participant Worker as "computeFallback.worker.ts"

    User->>Lab: Adjust parameters & click Run
    Lab->>Client: computeWrightFisher(params) / computeAlignment(params)
    Client->>API: POST /api/compute/{domain}/{model}
    alt Backend reachable
        API->>Redis: Lookup sha256(endpoint + canonical_json(params) + seed)
        alt Cache HIT
            Redis-->>API: Cached JSON result
        else Cache MISS
            API->>API: Run NumPy / SciPy / Biopython simulation
            API->>Redis: Store deterministic result
        end
        API-->>Client: JSON payload (or job_id for queued jobs)
        Client-->>Lab: Render charts, matrix & drill-down stats
    else Offline / API unavailable
        Client->>Worker: Dispatch local Web Worker fallback
        Worker-->>Client: Client-computed deterministic result
        Client-->>Lab: Seamless offline lab update
    end
```

### 3.6 Full Database Entity-Relationship Diagram (24 Tables)

```mermaid
erDiagram
    PROFILES ||--o{ USER_PROGRESS : "tracks"
    PROFILES ||--o{ QUIZ_ATTEMPTS : "submits"
    PROFILES ||--o{ CHAPTER_OVERRIDES : "updates"
    PROFILES ||--o{ MODERATION_LOGS : "acts"
    PROFILES ||--o{ BLOG_POSTS : "authors"
    PROFILES ||--o{ NODE_PROGRESS : "completes"
    PROFILES ||--o{ POSTS : "publishes"
    PROFILES ||--o{ POST_REACTIONS : "reacts"
    PROFILES ||--o{ BLOG_REACTIONS : "reacts"
    PROFILES ||--o{ PAPER_REACTIONS : "reacts"
    PROFILES ||--o{ COMMENTS : "writes"
    PROFILES ||--o{ FOLLOWS : "follower"
    PROFILES ||--o{ FOLLOWS : "following"
    PROFILES ||--o{ POLL_VOTES : "votes"
    PROFILES ||--o{ STORY_VIEWS : "views"
    PROFILES ||--o{ REPORTS : "reports"
    PROFILES ||--o{ NOTIFICATIONS : "receives"
    PROFILES ||--o{ PAPER_SUMMARIES : "writes"
    PROFILES ||--o{ PAPER_SAVES : "saves"
    PROFILES ||--o{ PAPER_AUTHORSHIPS : "claims"

    ROADMAPS ||--o{ ROADMAP_NODES : "contains"
    ROADMAPS ||--o{ ROADMAP_EDGES : "connects"
    ROADMAP_NODES ||--o{ ROADMAP_EDGES : "from_node"
    ROADMAP_NODES ||--o{ ROADMAP_EDGES : "to_node"
    ROADMAP_NODES ||--o{ NODE_PROGRESS : "tracks"

    POSTS ||--o{ POST_REACTIONS : "has"
    POSTS ||--o{ COMMENTS : "has"
    POSTS ||--o{ REPORTS : "flagged_in"

    BLOG_POSTS ||--o{ BLOG_REACTIONS : "has"
    BLOG_POSTS ||--o{ COMMENTS : "has"
    BLOG_POSTS ||--o{ REPORTS : "flagged_in"

    PAPERS ||--o{ POSTS : "shared_in"
    PAPERS ||--o{ PAPER_SUMMARIES : "summarized_by"
    PAPERS ||--o{ PAPER_SAVES : "saved_in"
    PAPERS ||--o{ PAPER_AUTHORSHIPS : "claimed_by"
    PAPERS ||--o{ PAPER_REACTIONS : "has"
    PAPERS ||--o{ COMMENTS : "has"

    COMMENTS ||--o{ COMMENTS : "parent_id"
    COMMENTS ||--o{ REPORTS : "flagged_in"
```

---

## 4. Complete Repository Directory Map

```text
bio-informetrics/
├── index.html                        # HTML entry (title: "How Life Evolves")
├── package.json                      # Frontend scripts & dependencies
├── tsconfig.json                     # TypeScript config
├── vite.config.ts                    # Vite 6 config, proxy, base './', manualChunks
├── docker-compose.yml                # Container orchestration
├── go-online.bat                     # Windows quick-launch helper
├── .env.example                      # Frontend env template
├── README.md                         # Quickstart README
├── BOOK_PLAN.md                      # Textbook structure plan
├── DESIGN.md                         # Visual design guidelines
├── PRODUCT.md                        # Product positioning
├── PROJECT_DOCUMENTATION.md          # This encyclopedic reference document
│
├── backend/                          # Primary FastAPI + PostgreSQL + Redis backend
│   ├── pyproject.toml                # Python package & dependency definitions
│   ├── Dockerfile                    # Whole site in one image (build from the repo root)
│   ├── start.sh                      # Migrate, seed an empty database, start the server
│   ├── .env.example                  # Backend env template
│   ├── bin/                          # (gitignored) Portable PostgreSQL 16.9 & Redis 8.12.2
│   ├── data/                         # (gitignored) Local pgdata & Redis dump
│   ├── uploads/                      # Uploaded WebP images & reels
│   ├── alembic/versions/             # 0001_phase1_foundation .. 0005_phase5_papers
│   ├── tests/                        # 8 pytest suites (parity, compute, phases 1-5)
│   └── app/
│       ├── main.py                   # App factory, CSP, CORS, GZip, auto-refresh loop, dist/ mount
│       ├── config.py                 # Pydantic BaseSettings
│       ├── core/                     # security, supabase_auth, rate_limit, media, sanitize, youtube
│       ├── db/                       # postgres.py, sync_roadmaps.py, starter-content importers
│       ├── models/pg_models.py       # SQLAlchemy 2 ORM (8 enums, 24 tables, 30 CHECK constraints)
│       ├── workers/paper_ingest.py   # Nature RSS, OpenAlex, Crossref, bioRxiv, Europe PMC, PubMed
│       ├── docs/                             # ARCHITECTURE_V2.md, DATABASE_DESIGN.md, REARCHITECTURE_PLAN.md
├── content/
│   ├── en/                           # 9 bilingual JSON bundles (English)
│   ├── bn/                           # 9 bilingual JSON bundles (বাংলা)
│   └── roadmaps/                     # evolution-from-zero, bioinformatics-foundations, becoming-a-researcher
├── books/
│   └── evolution-5th-edition-markdown/  # Extracted Futuyma & Kirkpatrick (2022) + assets/ch01..ch22
├── public/                           # audio/, blog-drift/, books/, images/myths/, memes/, specimens/, 404.html
└── src/                              # React 19 + TypeScript application (51 root components, 32 labs)
    ├── main.tsx, App.tsx, index.css
    ├── assets/fonts/kalpurush.woff2
    ├── content/loader.ts
    ├── context/                      # AuthContext.tsx, LanguageContext.tsx
    ├── db/                           # apiClient.ts, computeClient.ts, supabaseClient.ts (sign-in only)
    ├── hooks/                        # useCinematicScroll.ts, useInViewport.tsx, useResizablePane.ts
    ├── types/                        # textbook.ts, paper.ts, social.ts
    ├── utils/                        # router.ts, authStorage.ts, storage.ts, banglaTtsEngine.ts, sanitizeHtml.ts, citations.ts
    ├── data/                         # Tracks, chapters, blogPosts, evolutionGossipStories, bn/ translations
    └── components/                   # 51 root components + labs/ (32) + visuals/ (6)
```

---

## 5. Frontend Architecture, Routing, Contexts & Build Chunking

### 5.1 Client Hash Router (`src/utils/router.ts`)
| View Mode | Route Pattern | Component | Purpose |
| --- | --- | --- | --- |
| `home` | `#/home` (default) | `HomePage.tsx` | Dual-focus Evolution & Bioinformatics landing + Natural Selection simulator |
| `books` | `#/resources` (`#/books` compat) | `BooksLibraryView.tsx` | Resources hub: all 5 books, **Evolution 101** card, **OneZoom Tree of Life** |
| `evo101` | `#/evo101/:unit` | `Evolution101View.tsx` | 10-lesson beginner course (`content/{en,bn}/evo101-course.json`) with diagrams from `src/components/diagrams/`; uses the shared `SidebarToc` |
| `treeroom` | `#/treeroom/:tab` | `TreeRoomView.tsx` | Phylogenetics primer (`primer`, `misinterpretations`, `field-guide`) |
| `roadmaps` | `#/roadmaps` / `#/roadmaps/:id` | `RoadmapView.tsx` | Bilingual DAG learning roadmaps, node progress, placement quiz |
| `papers` | `#/papers` / `#/papers/:id` | `PapersView.tsx` | Research Papers hub (Nature Portfolio, Scholar, visual plates, auto-refresh) |
| `saved` | `#/saved` | `SavedView.tsx` | Saved papers reading list |
| `feed` | `#/feed` | `SocialFeedView.tsx` | Social feed (`Latest`, `Following`, `For You`, `Topic`) |
| `commons` | `#/commons` | `EvolutionCommonsView.tsx` | Memes, 9:16 reels, thoughts, Meme Maker |
| `profile` | `#/u/:handle` | `ProfileView.tsx` | User/researcher profile (`Posts`, `Blogs`, `Papers`, `Saved`, `About`, `Learning`) |
| `onboarding` | `#/onboarding` | `OnboardingView.tsx` | Post-login handle, profession, interests, language setup |
| `notifications` | `#/notifications` | `NotificationsView.tsx` | Notification center |
| `chapter` | `#/chapter/:chapterId` | `ChapterView.tsx` / `FullBookChapterReader.tsx` | Active chapter reader with **Index** Explorer sidebar tree |
| `map` | `#/map` | `CourseVisualMap.tsx` | Visual course roadmap |
| `blog` | `#/blog` / `#/blog/:slug` | `BlogArchiveView.tsx` | Approved science essays & news (newest-first + live Refresh) |
| `proof` | `#/proof/:tab` | `EvolutionProofView.tsx` | `stage0`, `experiments`, `evidence`, `myths`, `glossary` |
| `gossip` | `#/gossip/:topicId` | `EvolutionGossipView.tsx` | 6 gossip-style evolutionary explainer articles |
| `teach` | `#/teach` | `TeachLearnView.tsx` | Educator & self-study resources |
| `auth` | `#/auth` | `AuthPage.tsx` | Google OAuth, email/password sign-in & demo switcher |
| `blogger` | `#/blogger` | `AuthorBlogDashboard.tsx` | Member blog drafting & submission dashboard |
| `admin` | `#/admin` | `AdminPanelView.tsx` | Admin moderation (`AdminBlogsQueue`, `AdminReportsQueue`) |

### 5.2 Vite Proxy & Rollup Bundle Splitting (`vite.config.ts`)
- `base: './'` for portable relative asset paths (works on GitHub Pages, local FastAPI static mount, and CDNs).
- Dev server ignores `**/books/**`, `**/server/data/**`, and `**/server/uploads/**` to keep HMR fast.
- Dev server proxies `/api` and `/uploads` -> `http://127.0.0.1:4000`.
- Production `manualChunks` splits bundles cleanly into:
  - `vendor-react` (`react`, `react-dom`)
  - `vendor-katex` (`katex`)
  - `vendor-icons` (`lucide-react`)
  - `data-bn` (`/src/data/bn/`)
  - `data-en` (`/src/data/`)
  - `content-bundles` (`/content/`)
- Separate Web Worker chunk emitted automatically: `computeFallback.worker-*.js`.

---

## 6. Complete Frontend Component Catalog (51 Root Components)

| Domain | Components |
| --- | --- |
| **Shell & Navigation (`5`)** | `TopBar`, `MobileBottomNav`, `SidebarToc`, `SiteFooter`, `ResizeSash` |
| **Learning & Resources (`13`)** | `HomePage`, `BooksLibraryView`, `Evolution101View`, `OneZoomExplorer`, `TreeRoomView`, `ChapterView`, `FullBookChapterReader`, `RoadmapView`, `MisconceptionPlacementPanel`, `CourseVisualMap`, `EvolutionProofView`, `EvolutionGossipView`, `TeachLearnView` |
| **Social, Feed & Profiles (`10`)** | `ProfileView`, `OnboardingView`, `SocialFeedView`, `EvolutionCommonsView`, `SocialDiscoveryFeed`, `EvolutionStoriesBar`, `NotificationsView`, `SavedView`, `AuthPage`, `AuthModal` |
| **Research Papers (`2`)** | `PapersView`, `PaperVisualCard` |
| **Editorial & Admin (`5`)** | `BlogArchiveView`, `AuthorBlogDashboard`, `AdminPanelView`, `AdminBlogsQueue`, `AdminReportsQueue` |
| **Shared UI, Explainers & Media (`16`)** | `ScrollyStage`, `DrilldownInspector`, `MathFormula`, `CodeBlock`, `QuizSection`, `CollapsibleDropdown`, `LabFrame`, `LabRenderer`, `ProgressRing`, `VoiceReaderBar`, `YouTubeEmbed`, `BookCover`, `MiniAlignmentBench`, `HeroLeafCreatures`, `EvolutionMotionStrip`, `ChapterVisualGraphics` |

---

## 7. UI Design System, Typography, Voice AI & Viewport-Gated Performance

### 7.1 Visual Tokens & Font Stack (`src/index.css`)
- **Theme:** *Optical Specimen Plate & Precision Instrument Bench*
  - Light: `--bg-page: #f6f3ec`, `--bg-card: #fffdf9`, `--bg-raised: #f1ece2`, `--accent: #0f766e`, `--accent-amber: #b45309`.
  - Dark: `--bg-page: #0d1117`, `--bg-card: #151b22`, `--bg-raised: #1c242d`, `--accent: #2dd4bf`, `--accent-amber: #f59e0b`.
- **Fonts:** **Arial** for the whole site (text, headings, controls, numbers and formulas; KaTeX keeps its own tall brackets and sum/integral signs). Arial has no Bengali letters, so those come from **Kalpurush** (`src/assets/fonts/kalpurush.woff2`).

### 7.2 Split 12px Chrome / 15px Reading Typography Architecture
- **`<html>` stays at browser default `16px`** so `rem`-based paddings, margins, and icons never shift when adjusting reading size.
- **Chrome locked at `12px`:** `:root` `@theme` maps `text-xs` (`11px`), `text-sm` (`12px`), `text-base` (`12.5px`), `text-lg` (`14px`), `text-xl` (`15.5px`), `text-2xl` (`17px`), `text-3xl` (`19px`), `text-4xl`–`text-7xl` (`21px`–`24px`). Header, menus, settings, sidebars, dropdowns, tooltips, bottom nav, and footer stay locked at this scale.
- **Reading content defaults to `15px` (dynamic):** `App.tsx` sets `--content-text-scale = (progress.fontSize / 12).toFixed(4)` (default `15 / 12 = 1.25`) and `--content-font-size = ${progress.fontSize}px`. Inside `<main>`, every `--text-*` token, `.gdocs-prose`, and arbitrary `text-[...px]` class scales by `var(--content-text-scale)`.
- **In-page menu reset lock:** `main nav, main aside, main [role="menu"], main [role="listbox"], main [role="tablist"], main [role="tooltip"]` resets `--content-text-scale: 1` and fixed pixel tokens.
- **Settings panel bounds (`TopBar.tsx` + `storage.ts`):** Clamped `11`–`22`, Reset/Default `15`, presets **Compact (`13`)**, **Default (`15`)**, **Large (`18`)**.

### 7.3 Line Spacing (`src/index.css`)
- `line-height: 1.5` everywhere, in English and বাংলা: `@theme` tokens, `body`, `.prose-reading`, `.gdocs-prose`, and `[class*="leading-"]:not(.katex):not(.katex *)`.
- **KaTeX Math:** Excluded from global `leading-*` overrides so fractions/superscripts keep native metrics.

### 7.4 Bilingual Voice AI Sync (`VoiceReaderBar.tsx` & `TopBar.tsx`)
- Automatically defaults to active site language: plays **English voice** in `EN` and **বাংলা voice** in `বাংলা`, syncing tooltips (`English Text-to-Voice AI` / `বাংলা টেক্সট-টু-ভয়েস AI`), sample prompts, and controls.

### 7.5 Viewport-Gated Animation & Simulation Pausing (`useInViewport.tsx`)
- Uses `IntersectionObserver` (`threshold: 0.05`, `rootMargin: '40px 0px'`) + `document.visibilitychange`.
- CSS rule: `[data-viewport-paused="true"], [data-viewport-paused="true"] * { animation-play-state: paused !important; }`.
- `SimulationWindow` (`SimulationTemplate.tsx`) and `SvgShell` (`ChapterVisualGraphics.tsx`) automatically pause descendant CSS and SMIL `<svg>` timelines via `syncSvgAnimations()`.
- **19/19** lab and visual timer/`requestAnimationFrame` files audited and gated: `CentralDogmaLab`, `GlobalAlignmentLab`, `MullersRatchetLab`, `StabilityProofreadLab`, `SubfunctionalizationLab`, `AntibioticResistanceLab`, `CoalescentTreeLab`, `FutuymaCh1Lab`, `GeneticDriftStorySim`, `LteeSimulationLab`, `NeutralityTestsLab`, `PrimateTreeLab` (remains live when fullscreen modal is open), `WrightFisherLab` (both `arena` and `drift` `rAF` loops), `ChromatinSplicingLab`, `GenomeArchitectureLab`, `MutationRepairLab`, `OperonLogicLab`, `ReplicationRecombLab`, and all `6` animated diagrams in `FutuymaVisuals`.
- `EvolutionMotionStrip.tsx` cancels its 60fps canvas `rAF` off-screen/on tab switch; `HeroLeafCreatures.tsx` pauses breathing CSS off-screen; `Neanderthal3DLab.tsx` lazy-mounts Sketchfab 3D iframes only once scrolled into view (`hasBeenInView`).

---

## 8. Curriculum, Resources Hub, Guided Roadmaps & Bilingual Content

### 8.1 Textbook Tracks (`src/data/tracks.ts` & `src/data/bn/tracks.ts`)
| Track ID | Title | Chapters | Status |
| --- | --- | --- | --- |
| `molbio` | Molecular Biology, Mutations & Gene Logic | `5` | All Live |
| `evolution` | Evolutionary Genomics, Drift & Coalescent | `5` | All Live |
| `cellbio` | Evolutionary Cell Biology & Drift-Barrier | `5` | All Live |
| `bioinformatics` | Bioinformatics algorithms for DNA and proteins | `10` | All Live |
| `futuyma` | Evolution (5th Edition — Futuyma & Kirkpatrick, 2022) | `22` | `1/22` Live |

### 8.2 Guided Learning Roadmaps (`content/roadmaps/*.json`)
| File / ID | Level | Est. Hours | Nodes | Edges |
| --- | --- | --- | --- | --- |
| `evolution-from-zero.json` | `beginner` | `10` | `16` | `20` |
| `bioinformatics-foundations.json` | `intermediate` | `14` | `12` | `14` |
| `becoming-a-researcher.json` | `advanced` | `16` | `11` | `13` |
| **Total** | — | **`40`** | **`39`** | **`47`** |

Synced idempotently into PostgreSQL by `backend/app/db/sync_roadmaps.py` (auto-runs on startup if `roadmaps` table is empty).

### 8.3 Resources Hub (`#/resources` — `BooksLibraryView.tsx`)
Renamed from **Books** to **Resources** (`রিসোর্সসমূহ`): houses all `5` textbook tracks (bottom-pinned progress bars), the **Evolution 101** resource card (expandable `7`-unit list + matching Explorer sidebar tree inside `Evolution101View.tsx`), and the **OneZoom Tree of Life Explorer** (`#onezoom-life-tree`).

### 8.4 Bilingual Content Bundles (`content/en/` & `content/bn/`)
`berkeley-structure.json`, `evolution-proof.json`, `glossary.json`, `ltee-experiment.json`, `meme-commons.json`, `neanderthal-3d.json` (enriched bilingual biomechanics for all `6` anatomical regions), `primate-tree.json`, `social-feed.json`, `stage0-basics.json`. Scholarly citations are preserved in English across both languages.

---

## 9. Interactive Labs (32), Simulations & Visual Engines

| Track | Count | Labs |
| --- | --- | --- |
| **Bioinformatics** | `10` | `SequenceExplorerLab`, `CentralDogmaLab`, `DotPlotLab`, `GlobalAlignmentLab`, `LocalAlignmentBlosumLab`, `BlastSeedLab`, `PhylogenyLab`, `DeBruijnLab`, `HmmViterbiLab`, `StructureVolcanoLab` |
| **Evolution** | `12` | `WrightFisherLab`, `CoalescentTreeLab`, `NeutralityTestsLab`, `EvdStatisticsLab`, `HumanEvoCasesLab`, `GeneticDriftStorySim`, `AntibioticResistanceLab`, `LteeSimulationLab`, `DnaTypoTreeLab`, `PrimateTreeLab`, `Neanderthal3DLab`, `FutuymaCh1Lab` |
| **Molecular Biology** | `5` | `GenomeArchitectureLab`, `MutationRepairLab`, `OperonLogicLab`, `ChromatinSplicingLab`, `ReplicationRecombLab` |
| **Cell Biology** | `5` | `CellularBudgetLab`, `DriftBarrierLab`, `MullersRatchetLab`, `StabilityProofreadLab`, `SubfunctionalizationLab` |

**Notable Lab & Visual Highlights:**
- **`Neanderthal3DLab.tsx`:** Compacted header (`Museum 3D CT Osteology`), **Anatomical Region** `SimulationSelect<RegionId>` dropdown placed directly under the 3D viewport and above the *H. neanderthalensis* vs *H. sapiens* comparison boxes, enriched bilingual biomechanics notes (cold conservation, Bergmann's & Allen's rules, Kebara 2 respiration, upright spine, ambush vs endurance running), and lazy-loaded Sketchfab CT scans.
- **`PrimateTreeLab.tsx`:** Minimalist interactive tree with common ancestors, dotted interbreeding/gene-flow lines, and a freely draggable floating info window with a single top drag-bar close button.
- **`FutuymaVisuals.tsx` + `galapagosMapData.ts`:** SARS-CoV-2 Fig. 1.3 tree + waves, Proximate/Ultimate warbler songs (real MP3 audio), Lamarck vs Darwin, real Wikimedia Commons + Natural Earth 50m Galápagos cartographic map, Blending vs Mendelian inheritance, Modern Synthesis.
- **`PaperVisualCard.tsx`:** Deterministic PRNG-seeded SVG specimen plates for all `7` topics (`phylogenetics`, `population-genetics`, `molecular-evolution`, `genomics`, `bioinformatics`, `antibiotic-resistance`, `evolutionary-biology`), rendered in `compact` (`16:10` card thumbnail) and `detail` (annotated `<figure>`) modes.

---

## 10. Scientific & Mathematical Compute Engine

Implemented in `backend/app/compute/{evolution,bioinfo}.py`.

### 10.1 Exact Pydantic Request Schemas & Bounds (`backend/app/routers/compute.py`)
| Endpoint (under `/api/compute`) | Request Schema & Exact Field Bounds |
| --- | --- |
| `POST /evolution/wright-fisher` | `ne: int = 100 [2..10000]`, `p0: float = 0.5 [0..1]`, `s: float = 0.0 [-0.95..2]`, `h: float = 0.5 [0..1]`, `mu: float = 0.0 [0..0.25]`, `migration: float = 0.0 [0..0.5]`, `migrant_p: float = 0.5 [0..1]`, `generations: int = 100 [1..2000]`, `replicates: int = 12 [1..100]`, `seed: int \| None = None` |
| `POST /evolution/coalescent` | `sample_size: int = 10 [2..40]`, `ne: int = 1000 [10..100000]`, `theta: float = 4.0 (0..50]`, `seed: int \| None = None` |
| `POST /evolution/ltee` | `generations: int = 75000 [5000..100000]`, `step: int = 1500 [500..5000]`, `mutation_rate: float = 1.0 [0.1..10]`, `enable_citrate_event: bool = True`, `seed: int \| None = None` |
| `POST /evolution/phylo-clock` | `sequences: list[NamedSequence] [2..20]` (`name [1..64]`, `seq [1..2000]`), `mutation_rate_per_myr: float = 0.002 (0..0.5]` |
| `POST /bioinfo/align` | `seq1: str [1..1000]`, `seq2: str [1..1000]`, `mode: 'global' \| 'local' = 'global'`, `scoring: 'dna' \| 'blosum62' = 'dna'`, `match: float = 2.0 [-10..20]`, `mismatch: float = -1.0 [-20..10]`, `gap: float = -2.0 [-20..0]` |
| `POST /bioinfo/blast-seed` | `query: str [3..500]`, `database: str [3..2000]`, `k: int = 3 [2..12]`, `match: float = 2.0 [0.5..10]`, `mismatch: float = -3.0 [-15..-0.5]`, `drop_threshold: float = 4.0 [0..50]` |
| `POST /bioinfo/hmm-viterbi` | `sequence: str [1..1000]`, `states: list[str] [1..16]`, `start_probs: dict[str, float]`, `transitions: dict[str, dict[str, float]]`, `emissions: dict[str, dict[str, float]]` |
| `POST /bioinfo/debruijn` | `reads: list[str] [1..500]`, `k: int = 3 [2..15]` |
| `POST /bioinfo/bwt` | `text: str [1..2000]`, `pattern: str = '' [0..500]` |
| `POST /bioinfo/tree` | `method: 'nj' \| 'upgma' = 'nj'`, `labels: list[str] \| None`, `distance_matrix: list[list[float]] \| None`, `sequences: list[NamedSequence] \| None` |
| `GET /health` | Service health check |

### 10.2 Core Mathematical Models
- **Wright-Fisher & Kimura Fixation:** Binomial sampling $X_{t+1} \sim \text{Bin}(2N_e, p')$ with selection/dominance fitness shift, symmetric mutation $\mu$, migration $m$, and Kimura diffusion fixation probability $u(p_0)$.
- **Kingman Coalescent:** Backward exponential waiting times with rate $\binom{k}{2} / (2N_e)$ until MRCA, placing mutations proportionally to branch lengths at rate $\theta/2$.
- **Pairwise Dynamic Programming:** Needleman-Wunsch (global) and Smith-Waterman (local) with DNA or BLOSUM62 scoring and full cell-provenance traceback matrices.
- **HMM Viterbi / De Bruijn / BWT / Phylogeny:** Log-space Viterbi decoding, $k$-mer overlap graph construction, suffix-array BWT/FM-Index pattern search, and UPGMA/Neighbor-Joining distance tree construction.

---

## 11. Paper Ingestion Pipeline

### 11.1 In-Process Auto-Refresh & CLI (`backend/app/workers/paper_ingest.py`)
- **Nature Portfolio RSS Feeds (`NATURE_RSS_FEEDS`):** *Nature Ecology & Evolution*, *Nature Genetics*, *Nature Methods*, *Nature*.
- **OpenAlex ISSN Query:** `1476-4687` (*Nature*), `2397-334X` (*Nature Ecology & Evolution*), `1546-1718` (*Nature Genetics*), `2041-1723` (*Nature Communications*), `1548-7105` (*Nature Methods*).
- **Additional Feeds:** bioRxiv/medRxiv (`7d`), Europe PMC REST, PubMed E-utilities, Crossref DOI fallback.
- **Strict Relevance Filter (`is_site_related_paper`):** Word-boundary regex matching evolution, phylogenetics, population genetics, molecular evolution, genomics, antibiotic resistance, and bioinformatics; explicitly rejects `Daily briefing:` emails and non-bio titles (`polyethylene`, `zeolite`, `graphene`, `superconduct`, `photovoltaic`, `battery`, `semiconductor`, `quantum hall`, `nanoengineering`, `perovskite`, `electrocataly`).
- **Abstract Licensing (`is_abstract_display_permitted`):** Keeps abstracts only for open licenses (`cc-by`, `cc0`, `open-access`, `preprint`, `pubmed-oa`, `europepmc-oa`, `biorxiv`, `medrxiv`, `nature-rss`); strips abstracts for closed/restricted licenses.
- **HTML Unescaping & Dedup:** `html.unescape` inside `_clean_text(...)` + in-batch deduplication by `doi`, `pmid`, and `preprint_id` inside `upsert_papers(...)`.
- **CLI Flags:** `--seed-curated`, `--nature`, `--biorxiv`, `--europepmc`, `--pubmed`.
- **Auto-Refresh Schedule:** Server background task runs every `1800`s (`30` min) inside FastAPI `lifespan` (disabled automatically during pytest overrides); `PapersView.tsx` silently polls every `5` minutes when tab is visible.

---

## 12. Complete Database Design & Schema Reference (PostgreSQL 16.9)

Primary system of record: **PostgreSQL `16.9`** (`howlifeevolves`), defined in [pg_models.py](backend/app/models/pg_models.py) and migrated via **5 Alembic revisions** (`0001`–`0005`).

### 12.1 Custom ENUM Types (8)
| ENUM Name | Allowed Values |
| --- | --- |
| `user_role` | `'member'`, `'reviewer'`, `'admin'` |
| `profession_kind` | `'school_student'`, `'undergrad'`, `'grad_student'`, `'teacher'`, `'researcher'`, `'bioinformatician'`, `'clinician'`, `'developer'`, `'curious_learner'`, `'other'` |
| `learner_level` | `'beginner'`, `'intermediate'`, `'advanced'` |
| `blog_status` | `'draft'`, `'pending'`, `'approved'`, `'revision_requested'`, `'rejected'` |
| `roadmap_node_kind` | `'chapter'`, `'lab'`, `'myth'`, `'video'`, `'paper'`, `'quiz'` |
| `node_progress_state` | `'started'`, `'completed'` |
| `post_kind` | `'meme'`, `'thought'`, `'reel'`, `'video_link'`, `'paper_share'` |
| `reaction_kind` | `'like'`, `'star'`, `'brain'` |

### 12.2 Complete Table-by-Table Column Definitions (24 Tables)

#### Phase 1 — Foundation (`0001_phase1_foundation.py`)
| Table | Columns (Name: Type) |
| --- | --- |
| **`profiles`** | `id` (`UUID` PK, FK `auth.users`), `handle` (`citext` unique nullable), `display_name` (`text`), `bio` (`text`), `avatar_url` (`text` nullable), `cover_url` (`text` nullable), `avatar_color` (`text`), `role` (`user_role`), `is_verified_researcher` (`bool`), `profession_kind` (`profession_kind` nullable), `profession_title` (`text` nullable), `institution` (`text` nullable), `field` (`text` nullable), `orcid` (`text` nullable), `scholar_url` (`text` nullable), `website` (`text` nullable), `learner_level` (`learner_level` nullable), `interests` (`text[]`), `preferred_lang` (`text`), `preferences` (`jsonb`), `onboarding_completed_at` (`timestamptz` nullable), `created_at` (`timestamptz`), `updated_at` (`timestamptz`) |
| **`user_progress`** | `id` (`bigserial` PK), `user_id` (`UUID` FK `profiles`), `chapter_id` (`text`), `is_completed` (`bool`), `is_bookmarked` (`bool`), `reading_seconds` (`int`), `completed_at` (`timestamptz` nullable), `last_read_at` (`timestamptz`) |
| **`quiz_attempts`** | `id` (`bigserial` PK), `user_id` (`UUID` FK `profiles`), `chapter_id` (`text`), `score` (`int`), `total` (`int`), `selected_answers` (`jsonb`), `created_at` (`timestamptz`), `updated_at` (`timestamptz`) |
| **`chapter_overrides`** | `id` (`bigserial` PK), `chapter_id` (`text`), `lang` (`text`), `title` (`text` nullable), `short_title` (`text` nullable), `subtitle` (`text` nullable), `level` (`learner_level` nullable), `estimated_minutes` (`int` nullable), `payload` (`jsonb`), `updated_by` (`UUID` nullable FK `profiles`), `created_at` (`timestamptz`), `updated_at` (`timestamptz`) |
| **`moderation_logs`** | `id` (`bigserial` PK), `actor_id` (`UUID` nullable FK `profiles`), `target_type` (`text`), `target_id` (`text`), `action` (`text`), `note` (`text` nullable), `metadata_json` (`jsonb`), `created_at` (`timestamptz`) |
| **`blog_posts`** | `id` (`bigserial` PK), `slug` (`text` unique), `author_id` (`UUID` FK `profiles`), `category` (`text`), `series` (`text` nullable), `status` (`blog_status`), `review_note` (`text` nullable), `reviewed_by` (`UUID` nullable FK `profiles`), `reviewed_at` (`timestamptz` nullable), `read_minutes` (`int`), `title_en` (`text`), `title_bn` (`text`), `excerpt_en` (`text`), `excerpt_bn` (`text`), `html_en` (`text` nullable), `html_bn` (`text` nullable), `cover_url` (`text` nullable), `blocks` (`jsonb`), `references_list` (`jsonb`), `related_chapter_id` (`text` nullable), `tags_en` (`text[]`), `tags_bn` (`text[]`), `word_count` (`int`), `has_references` (`bool`), `is_bilingual` (`bool`), `flagged_keywords` (`text[]`), `submitted_at` (`timestamptz` nullable), `search_vector` (`tsvector` generated), `published_at` (`timestamptz` nullable), `created_at` (`timestamptz`), `updated_at` (`timestamptz`) |

#### Phase 2 — Roadmaps (`0002_phase2_roadmaps.py`)
| Table | Columns (Name: Type) |
| --- | --- |
| **`roadmaps`** | `id` (`text` PK), `slug` (`text` unique), `title_en` (`text`), `title_bn` (`text`), `description_en` (`text`), `description_bn` (`text`), `level` (`learner_level`), `estimated_hours` (`int`), `sort_order` (`int`), `is_published` (`bool`), `created_at` (`timestamptz`), `updated_at` (`timestamptz`) |
| **`roadmap_nodes`** | `id` (`text` PK), `roadmap_id` (`text` FK `roadmaps`), `title_en` (`text`), `title_bn` (`text`), `description_en` (`text`), `description_bn` (`text`), `kind` (`roadmap_node_kind`), `content_ref` (`text`), `position_x` (`int`), `position_y` (`int`), `estimated_minutes` (`int`), `sort_order` (`int`), `created_at` (`timestamptz`), `updated_at` (`timestamptz`) |
| **`roadmap_edges`** | `id` (`bigserial` PK), `roadmap_id` (`text` FK `roadmaps`), `from_node` (`text` FK `roadmap_nodes`), `to_node` (`text` FK `roadmap_nodes`) |
| **`node_progress`** | `id` (`bigserial` PK), `user_id` (`UUID` FK `profiles`), `node_id` (`text` FK `roadmap_nodes`), `state` (`node_progress_state`), `started_at` (`timestamptz`), `completed_at` (`timestamptz` nullable), `updated_at` (`timestamptz`) |

#### Phase 3 — Social Graph, Posts & Notifications (`0003_phase3_posts.py`)
| Table | Columns (Name: Type) |
| --- | --- |
| **`posts`** | `id` (`UUID` PK), `author_id` (`UUID` FK `profiles`), `kind` (`post_kind`), `body` (`text`), `media_key` (`text` nullable), `youtube_id` (`text` nullable), `paper_id` (`UUID` nullable FK `papers`), `topic_tags` (`text[]`), `fact_check_note` (`text` nullable), `fact_check_myth_id` (`text` nullable), `status` (`text`), `created_at` (`timestamptz`), `deleted_at` (`timestamptz` nullable) |
| **`post_reactions`** | `user_id` (`UUID` PK/FK `profiles`), `post_id` (`UUID` PK/FK `posts`), `kind` (`reaction_kind` PK), `created_at` (`timestamptz`) |
| **`blog_reactions`** | `user_id` (`UUID` PK/FK `profiles`), `blog_post_id` (`bigint` PK/FK `blog_posts`), `kind` (`reaction_kind` PK), `created_at` (`timestamptz`) |
| **`comments`** | `id` (`UUID` PK), `author_id` (`UUID` FK `profiles`), `post_id` (`UUID` nullable FK `posts`), `blog_post_id` (`bigint` nullable FK `blog_posts`), `paper_id` (`UUID` nullable FK `papers`), `parent_id` (`UUID` nullable FK `comments`), `body` (`text`), `is_author_response` (`bool`), `created_at` (`timestamptz`), `deleted_at` (`timestamptz` nullable) |
| **`follows`** | `follower_id` (`UUID` PK/FK `profiles`), `following_id` (`UUID` PK/FK `profiles`), `created_at` (`timestamptz`) |
| **`poll_votes`** | `user_id` (`UUID` PK/FK `profiles`), `poll_id` (`text` PK), `option_id` (`text`), `created_at` (`timestamptz`) |
| **`story_views`** | `user_id` (`UUID` PK/FK `profiles`), `story_id` (`text` PK), `viewed_at` (`timestamptz`) |
| **`reports`** | `id` (`UUID` PK), `reporter_id` (`UUID` FK `profiles`), `post_id` (`UUID` nullable FK `posts`), `comment_id` (`UUID` nullable FK `comments`), `blog_post_id` (`bigint` nullable FK `blog_posts`), `reason` (`text`), `status` (`text`), `created_at` (`timestamptz`) |
| **`notifications`** | `id` (`bigserial` PK), `user_id` (`UUID` FK `profiles`), `type` (`text`), `payload` (`jsonb`), `read_at` (`timestamptz` nullable), `created_at` (`timestamptz`) |

#### Phase 5 — Research Papers Network (`0005_phase5_papers.py`)
| Table | Columns (Name: Type) |
| --- | --- |
| **`papers`** | `id` (`UUID` PK), `doi` (`text` unique nullable), `pmid` (`text` unique nullable), `preprint_id` (`text` nullable), `title` (`text`), `authors` (`jsonb`), `journal` (`text` nullable), `published_at` (`date` nullable), `is_preprint` (`bool`), `abstract` (`text` nullable), `abstract_license` (`text` nullable), `url` (`text`), `topics` (`text[]`), `prerequisite_node_ids` (`text[]`), `citation_count` (`int` nullable), `source` (`text`), `search_vector` (`tsvector` generated: `title` A, `journal` B, `abstract` C), `fetched_at` (`timestamptz`) |
| **`paper_summaries`** | `id` (`UUID` PK), `paper_id` (`UUID` FK `papers`), `author_id` (`UUID` FK `profiles`), `lang` (`text`), `body` (`text`), `status` (`text`), `created_at` (`timestamptz`), `updated_at` (`timestamptz`) |
| **`paper_saves`** | `user_id` (`UUID` PK/FK `profiles`), `paper_id` (`UUID` PK/FK `papers`), `created_at` (`timestamptz`) |
| **`paper_authorships`** | `profile_id` (`UUID` PK/FK `profiles`), `paper_id` (`UUID` PK/FK `papers`), `verified_via` (`text`), `created_at` (`timestamptz`) |
| **`paper_reactions`** | `user_id` (`UUID` PK/FK `profiles`), `paper_id` (`UUID` PK/FK `papers`), `kind` (`reaction_kind` PK), `created_at` (`timestamptz`) |

> **Nature Portfolio `ck_papers_source` Compatibility:** Nature RSS and OpenAlex Nature works store `source = 'openalex'` to honor `ck_papers_source`. `isNature` and `GET /api/papers?source=nature` match `source = 'nature'`, `journal ILIKE '%nature%'`, or `doi ILIKE '10.1038/%'`.

### 12.3 All 30 Named SQL `CHECK` Constraints (`pg_models.py`)
| Constraint Name | Expression |
| --- | --- |
| `ck_profiles_bio_len` | `length(bio) <= 500` |
| `ck_profiles_preferred_lang` | `preferred_lang IN ('en', 'bn')` |
| `ck_profiles_handle_format` | `handle IS NULL OR handle::text ~ '^[a-zA-Z0-9_.-]{3,40}$'` |
| `ck_user_progress_reading_seconds` | `reading_seconds >= 0` |
| `ck_quiz_attempts_score_nonneg` | `score >= 0` |
| `ck_quiz_attempts_score_le_total` | `total > 0 AND score <= total` |
| `ck_chapter_overrides_lang` | `lang IN ('en', 'bn')` |
| `ck_chapter_overrides_minutes` | `estimated_minutes IS NULL OR estimated_minutes > 0` |
| `ck_moderation_logs_target_type` | `target_type IN ('blog', 'post', 'comment', 'profile', 'chapter', 'paper', 'other')` |
| `ck_blog_posts_category` | `category IN ('evolution', 'bioinformatics', 'bioinformetrics')` |
| `ck_blog_posts_series` | `series IS NULL OR series IN ('myth-vs-science', 'evolution-in-real-life', 'cs-meets-biology', 'paper-breakdowns')` |
| `ck_blog_posts_read_minutes` | `read_minutes > 0` |
| `ck_blog_posts_word_count_nonneg` | `word_count >= 0` |
| `ck_roadmaps_estimated_hours` | `estimated_hours > 0` |
| `ck_roadmap_nodes_estimated_minutes` | `estimated_minutes > 0` |
| `ck_roadmap_edges_no_self_loop` | `from_node <> to_node` |
| `ck_posts_body_len` | `length(body) <= 1000` |
| `ck_posts_youtube_id` | `youtube_id IS NULL OR youtube_id ~ '^[A-Za-z0-9_-]{11}$'` |
| `ck_posts_status` | `status IN ('visible', 'hidden', 'removed')` |
| `ck_posts_video_link_requires_yt` | `kind <> 'video_link' OR youtube_id IS NOT NULL` |
| `ck_posts_paper_share_requires_paper` | `kind <> 'paper_share' OR paper_id IS NOT NULL` |
| `ck_comments_body_len` | `length(trim(body)) > 0 AND length(body) <= 2000` |
| `ck_comments_single_target` | `num_nonnulls(post_id, blog_post_id, paper_id) = 1` |
| `ck_follows_no_self` | `follower_id <> following_id` |
| `ck_reports_status` | `status IN ('open', 'actioned', 'dismissed')` |
| `ck_papers_citation_count_nonneg` | `citation_count IS NULL OR citation_count >= 0` |
| `ck_papers_source` | `source IN ('pubmed', 'biorxiv', 'medrxiv', 'europepmc', 'openalex', 'crossref', 'user_import')` |
| `ck_paper_summaries_lang` | `lang IN ('en', 'bn')` |
| `ck_paper_summaries_status` | `status IN ('pending', 'approved', 'rejected')` |
| `ck_paper_authorships_verified_via` | `verified_via IN ('orcid', 'admin')` |

### 12.4 Triggers (9), Indexes (44+) & Atomic Patterns
- **Triggers:** `on_auth_user_created`, `trg_profiles_updated_at`, `trg_quiz_attempts_updated_at`, `trg_chapter_overrides_updated_at`, `trg_blog_posts_updated_at`, `trg_roadmaps_updated_at`, `trg_roadmap_nodes_updated_at`, `trg_node_progress_updated_at`, `trg_paper_summaries_updated_at`.
- **Indexes:**
  - *Profiles:* `idx_profiles_role`, `idx_profiles_interests` (GIN), `idx_profiles_handle_trgm` (`gin_trgm_ops`), `idx_profiles_display_name_trgm` (`gin_trgm_ops`).
  - *Progress & Audit:* `idx_user_progress_user_last_read`, `idx_user_progress_chapter`, `idx_quiz_attempts_user`, `idx_chapter_overrides_chapter`, `idx_moderation_logs_recent`, `idx_moderation_logs_target`.
  - *Blogs:* `idx_blog_posts_status_pub`, `idx_blog_posts_status_created_asc`, `idx_blog_posts_author`, `idx_blog_posts_tags_en` (GIN), `idx_blog_posts_search_vector` (GIN).
  - *Roadmaps:* `idx_roadmaps_sort_order`, `idx_roadmap_nodes_roadmap_order`, `idx_roadmap_nodes_content_ref`, `idx_roadmap_edges_roadmap`, `idx_roadmap_edges_to_node`, `idx_node_progress_user`, `idx_node_progress_node`.
  - *Social:* `idx_posts_feed_active` (partial), `idx_posts_author_created`, `idx_posts_topic_tags` (GIN), `idx_posts_status`, `idx_post_reactions_post_kind`, `idx_blog_reactions_blog_kind`, `idx_comments_post`, `idx_comments_blog`, `idx_comments_paper`, `idx_comments_parent`, `idx_follows_following`, `idx_poll_votes_poll_option`, `idx_reports_status_created`, `idx_reports_post`, `idx_notifications_user_created`.
  - *Papers:* `idx_papers_published_at` (`DESC`), `idx_papers_topics` (GIN), `idx_papers_search_vector` (GIN), `idx_paper_summaries_paper_status`, `idx_paper_saves_paper`, `idx_paper_authorships_paper`, `idx_paper_reactions_paper_kind`.
- **Concurrency & Pagination:**
  - *Atomic Toggles (saves, reactions, follows):* `INSERT ... ON CONFLICT DO NOTHING ... RETURNING ...`; if `None` returned, execute `DELETE` (immune to `psycopg3` `rowcount` quirks).
  - *Cursor Pagination:* URL-safe base64-encoded `YYYY-MM-DD|UUID` cursors (`_encode_cursor` / `_decode_cursor`) for stable infinite scrolling on `papers` and `posts`.
  - *Soft Delete:* `deleted_at` column excludes removed posts/comments from public feeds while preserving thread integrity.

### 12.5 Complete Row Level Security (RLS) Policy Matrix
RLS is active across all `24` tables and verified against a real `NOBYPASSRLS` PostgreSQL role:

| Table Group | Read Policy | Write / Modify Policy |
| --- | --- | --- |
| `profiles` | `profiles_public_read` | Owner updates own row; admin updates roles/verification |
| `user_progress`, `quiz_attempts`, `node_progress`, `story_views`, `paper_saves` | Owner only | Owner only |
| `chapter_overrides` | Admin/service | `chapter_overrides_admin_only` |
| `moderation_logs` | `moderation_logs_admin_read` | `moderation_logs_mod_insert`; admin update/delete |
| `blog_posts` | Approved public; own author; reviewer/admin all | Author insert; edit in `draft`/`revision_requested`; revert approved to `pending`; reviewer/admin decision update |
| `roadmaps`, `roadmap_nodes`, `roadmap_edges` | Public read | Admin insert/update/delete |
| `posts` | Visible public or own | Author insert/update; moderator status update; owner/admin delete |
| `post_reactions`, `blog_reactions`, `paper_reactions`, `follows`, `poll_votes` | Public read | Owner insert/delete (`poll_votes` owner all) |
| `comments` | Public read | Owner insert; owner/mod update; owner/admin delete |
| `reports` | Reporter own; mod/admin all | Reporter insert; mod update/delete |
| `notifications` | Owner select | Owner update/delete; owner/mod insert |
| `papers` | Public read | Auth insert (DOI import) / worker; admin update/delete |
| `paper_summaries` | Approved public or own | Author insert/update; reviewer/admin approve; owner/admin delete |
| `paper_authorships` | Public read | Verified researcher or admin insert; admin update/delete |

### 12.6 Redis Keyspace (`127.0.0.1:6379`)
- `hle:papers:*` — Cached scholarly API payloads (TTL `1800`s).
- Rate-limiter sliding windows — Per-user / global buckets from `rate_limit.py`.

---

## 13. Complete REST API Reference (88 Routes Across 15 Routers)

| Router | Routes | Complete Endpoint List |
| --- | --- | --- |
| **`health.py`** | `1` | `GET /api/health` |
| **`auth.py`** | `6` | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/profiles` |
| **`profiles_v2.py`** | `8` | `GET /api/profiles/me`, `PATCH /api/profiles/me`, `POST /api/profiles/me/avatar`, `POST /api/profiles/me/cover`, `GET /api/profiles/{handle}`, `GET /api/profiles/{handle}/posts`, `GET /api/profiles/{handle}/blogs`, `GET /api/profiles/{handle}/papers` |
| **`progress_v2.py`** | `3` | `GET /api/progress`, `PUT /api/progress`, `POST /api/reading-time` |
| **`curriculum.py`** | `2` | `GET /api/curriculum`, `GET /api/chapters/{chapter_id}` |
| **`chapters_v2.py`** | `2` | `GET /api/chapters/{chapter_id}/override`, `PUT /api/chapters/{chapter_id}` |
| **`roadmaps_v2.py`** | `6` | `GET /api/roadmaps`, `POST /api/roadmaps/placement`, `GET /api/roadmaps/{roadmap_id}`, `GET /api/roadmaps/{roadmap_id}/next`, `GET /api/progress/nodes`, `PUT /api/progress/nodes/{node_id}` |
| **`posts_v2.py`** | `7` | `POST /api/posts/upload-image`, `POST /api/posts/upload-reel`, `POST /api/posts`, `GET /api/posts`, `GET /api/posts/{post_id}`, `DELETE /api/posts/{post_id}`, `PATCH /api/admin/posts/{post_id}/moderate` |
| **`social_v2.py`** | `10` | `POST /api/posts/{post_id}/reactions`, `GET /api/posts/{post_id}/comments`, `POST /api/posts/{post_id}/comments`, `DELETE /api/comments/{comment_id}`, `POST /api/profiles/{handle}/follow`, `POST /api/reports`, `GET /api/admin/reports`, `PATCH /api/admin/reports/{report_id}`, `GET /api/notifications`, `POST /api/notifications/read` |
| **`blogs_v2.py`** | `12` | `POST /api/blogs`, `GET /api/blogs/mine`, `GET /api/blogs`, `GET /api/admin/blogs`, `POST /api/admin/blogs/{blog_id}/decision`, `GET /api/blogs/{slug_or_id}`, `PATCH /api/blogs/{blog_id}`, `POST /api/blogs/{blog_id}/submit`, `DELETE /api/blogs/{blog_id}`, `POST /api/blogs/{blog_id}/reactions`, `GET /api/blogs/{blog_id}/comments`, `POST /api/blogs/{blog_id}/comments` |
| **`papers_v2.py`** | `13` | `GET /api/papers` (`topic`, `source=nature\|biorxiv\|europepmc\|pubmed`, `since`, `preprint`, `following`, `for_me`, `q`, `cursor`, `limit`; returns `isNature`, `scholarUrl`, `authors[].scholarUrl`, `lastRefreshedAt`, `autoRefreshSeconds`), `POST /api/papers/refresh`, `GET /api/saved`, `POST /api/papers/import`, `GET /api/papers/{paper_id}`, `POST /api/papers/{paper_id}/save`, `POST /api/papers/{paper_id}/reactions`, `GET /api/papers/{paper_id}/comments`, `POST /api/papers/{paper_id}/comments`, `POST /api/papers/{paper_id}/share`, `POST /api/papers/{paper_id}/claim`, `POST /api/papers/{paper_id}/summaries`, `POST /api/admin/paper-summaries/{summary_id}/decision` |
| **`privacy_v2.py`** | `2` | `GET /api/account/export`, `DELETE /api/account` |
| **`uploads.py`** | `3` | `POST /api/uploads`, `GET /uploads/reels/{filename}`, `GET /uploads/{filename}` |
| **`compute.py`** | `12` | `GET /health`, `GET /jobs/{job_id}`, `POST /evolution/{wright-fisher,coalescent,ltee,phylo-clock}`, `POST /bioinfo/{align,blast-seed,hmm-viterbi,debruijn,bwt,tree}` (mounted under `/api/compute`) |

---

## 14. Security, Rate Limiting, Media Validation, Sanitization & CSP

### 14.1 Rate-Limiting Constants (`backend/app/core/rate_limit.py`)
| Bucket | Limit | Window | Notes |
| --- | --- | --- | --- |
| Post burst | `5` | `60s` | Per user |
| New-account daily posts (`< 7` days old) | `10` | `86400s` | Anti-spam ramp |
| Established-account daily posts | `60` | `86400s` | Per user |
| Comment burst | `15` | `60s` | Per user |
| Report burst | `10` | `60s` | Per user |
| DOI paper import | `10` | `60s` | Per user (`papers_v2.py`) |
| Global paper refresh | `2` | `60s` | Protects external scholarly APIs |

### 14.2 Media Upload Validation (`backend/app/core/media.py`)
- **Images (memes/avatars/covers):** `MAX_POST_IMAGE_BYTES = 5 MB`, `MAX_IMAGE_PIXELS = 25,000,000`, magic-byte sniffing (`sniff_image_format`), re-encoded via Pillow to **WebP** with **EXIF metadata stripped**.
- **Reels (9:16 video):** `MAX_REEL_BYTES = 50 MB`, `MAX_REEL_SECONDS = 60.0s`, magic-byte sniffing (`sniff_video_format`), validated with `ffprobe`.

### 14.3 HTML Sanitization & YouTube Embeds
- **`sanitize.py` (`nh3` server-side) + `sanitizeHtml.ts` (`DOMPurify` client-side):** Allowlist HTML tags/attributes, safe `http/https` URL validation, `analyze_blog_metadata()` word count, references detection, bilingual completeness check, and flagged keywords.
- **`youtube.py`:** Strict regex `^[A-Za-z0-9_-]{11}$`; stores **only** the 11-char ID; renders click-to-load `https://www.youtube-nocookie.com/embed/{id}` iframe with thumbnail `https://i.ytimg.com/vi/{id}/hqdefault.jpg`.

### 14.4 Content Security Policy (`backend/app/main.py`)
- `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'`
- `frame-src https://www.youtube-nocookie.com https://www.youtube.com https://sketchfab.com https://www.onezoom.org`
- `worker-src 'self' blob:`
- `img-src 'self' data: blob: https://i.ytimg.com [MEDIA_BASE_URL]`
- `media-src 'self' blob: [MEDIA_BASE_URL]`
- `connect-src 'self' https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co [SUPABASE_URL] [COMPUTE_BASE_URL]`

---

## 15. Static Assets, Seed Data & Local Storage Fallback

- `public/images/myths/antibiotic-resistance-plate.jpg` (`1200×622`, CC BY-SA 4.0)
- `public/audio/marsh-warbler.mp3` & `public/audio/grasshopper-warbler.mp3`
- `public/blog-drift/`, `public/specimens/`, `public/memes/`, `public/books/evolution-5th-edition/`
- `localStorage` fallback keys (`src/utils/authStorage.ts`, `src/utils/storage.ts`): guest/offline reading preferences (`fontSize` default `15`, clamped `11..22`), bookmarks, quiz scores, and drafts.

---

## 16. Environment Variables, Local Ops Runbook, Testing & Troubleshooting

### 16.1 Environment Variables (`backend/.env` & `.env`)
| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql+psycopg://postgres:postgres@127.0.0.1:5432/howlifeevolves` | Primary PostgreSQL DSN |
| `REDIS_URL` | `redis://127.0.0.1:6379/0` | Cache, rate limits & job store |
| `SUPABASE_URL` / `SUPABASE_JWKS_URL` | optional | Supabase Auth JWKS verification |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only | Privileged Supabase admin access |
| `JWT_SECRET` | dev secret (32+ chars in prod) | Local HS256 JWT fallback |
| `APP_ENV` | `development` | `development` / `staging` / `production` |
| `ALLOW_DEMO_SWITCH` | `false` | Enables `/api/auth/demo` (never in production; `go-online.bat` forces it off) |
| `CORS_ORIGINS` | `*` (explicit allowlist in prod) | Rejects `*` in production |
| `SERVE_STATIC_DIST` / `STATIC_DIST_DIR` | `true` / `../dist` | Single-origin SPA serving |
| `PAPER_AUTO_REFRESH_ENABLED` | `true` | Enables 30-min background refresh task |
| `PAPER_AUTO_REFRESH_SECONDS` | `1800` | Refresh interval in seconds |
| `OPENALEX_MAILTO`, `PUBMED_API_KEY`, `NCBI_EMAIL` | optional | Polite-pool scholarly API credentials |
| `MEDIA_BASE_URL` | optional | External media CDN origin |

Production (`APP_ENV=production`) refuses to start with an open `CORS_ORIGINS` or with a `JWT_SECRET` that is the development value or shorter than 32 characters. Deployment steps are in `README.md` under "Put it online".

### 16.2 Local Ops Runbook (Windows PowerShell 5.1)
```powershell
# 1) Start portable PostgreSQL 16.9 & Redis 8.12.2 (gitignored backend\bin\)
& "backend\bin\pgsql\bin\postgres.exe" -D "backend\data\pgdata" -h 127.0.0.1 -p 5432
& "backend\bin\redis\Redis-8.12.2-Windows-x64-cygwin\redis-server.exe" --port 6379 --bind 127.0.0.1 --dir "backend\data\redis"

# 2) Run Alembic migrations & launch FastAPI server on :4000
Set-Location backend
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 4000

# 3) Build frontend (FastAPI serves ./dist directly)
Set-Location ..
npx tsc --noEmit; if ($LASTEXITCODE -eq 0) { npm run build }
```

### 16.3 Pytest Suites (`backend/tests/`)
`test_phase1_postgres.py`, `test_phase2_roadmaps.py`, `test_phase3_posts.py`, `test_phase4_blogs.py`, `test_phase5_papers.py`, `test_compute.py`, `test_community.py`. The live suites need `TEST_DATABASE_URL` pointing at a separate migrated and seeded database; `.github/workflows/ci.yml` runs all of them.

---

## 17. Git History & Architecture v2 Phase Tracker

Recent commits on `main`:
- `50f0da6` — `feat: add backend API, curriculum data, frontend components, and tests for bio-informetrics platform`
- `9b16adb` — `ci: enable GitHub Pages auto-configuration on deploy`
- `a89f66c` — `feat: index chapter tree, interactive Fig 1.3 tree, draggable phylogeny HUD, and live feeds`
- `c382a40` — `Phase 5: Full QA sign-off and updated README and database docs`
- `0dfe666` — `Phase 4: MLU-Explain Scrollytelling and CNN-Explainer Drill-Down Engine`

| Phase | Status |
| --- | --- |
| **Phase 1 — Foundation (PG, Alembic, Auth, Profiles, Progress)** | Verified (`test_phase1_postgres.py` 10/10) |
| **Phase 2 — Learning Core (Roadmaps DAG, Placement, Misconceptions)** | Verified (`test_phase2_roadmaps.py` 4/4) |
| **Phase 3 — Social Posts, Media, YouTube, Reports, Notifications** | Verified (`test_phase3_posts.py` 6/6) |
| **Phase 4 — Blog Submission & Approval Workflow + Sanitization** | Verified (`test_phase4_blogs.py` 4/4) |
| **Phase 5 — Research Papers, Nature/Scholar, Visuals, Auto-Refresh** | Verified (`test_phase5_papers.py` 4/4 + live PG16 sync) |
| **Phase 6 — Reels, Privacy, Hardening & Cleanup** | MongoDB, Node server and the unused `compute/` & `worker/` services removed; final verification pending |
| **Phase 7 — Growth (Search, Recommendations, Journal Clubs, PWA)** | Planned |
