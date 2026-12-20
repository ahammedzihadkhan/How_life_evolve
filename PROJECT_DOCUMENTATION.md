# How Life Evolves — Complete Technical & Project Documentation

> **Repository:** `bio-informetrics` (`bangla-bio-interactive-textbook` v1.0.0)  
> **Brand / Product Title:** **How Life Evolves**  
> **Focus:** Bilingual (`English` / `বাংলা`) interactive textbook, simulation lab bench, evolutionary reference reader, science blog, and community commons focused equally on **Evolution** and **Bioinformatics**.  
> **Generated From Repository State:** Commit `9b16adb` + subsequent Galápagos cartographic map & Myth Busters upgrades.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Languages, Runtimes, Frameworks & Dependencies](#2-languages-runtimes-frameworks--dependencies)
3. [System Architecture](#3-system-architecture)
4. [Complete Repository Directory Map](#4-complete-repository-directory-map)
5. [Frontend Architecture & Routing](#5-frontend-architecture--routing)
6. [UI Design System, Typography & Media](#6-ui-design-system-typography--media)
7. [Curriculum, Books & Bilingual Content Architecture](#7-curriculum-books--bilingual-content-architecture)
8. [Interactive Labs, Simulations & Visual Engines](#8-interactive-labs-simulations--visual-engines)
9. [Scientific & Mathematical Compute Models](#9-scientific--mathematical-compute-models)
10. [Backend Architecture (Python FastAPI)](#10-backend-architecture-python-fastapi)
11. [Complete REST API Reference](#11-complete-rest-api-reference)
12. [Database Design (MongoDB, Legacy SQLite & Optional PostgreSQL)](#12-database-design-mongodb-legacy-sqlite--optional-postgresql)
13. [Authentication, Authorization & Security](#13-authentication-authorization--security)
14. [Static Assets, Seed Data & Local Storage](#14-static-assets-seed-data--local-storage)
15. [Build, Deployment, Environment Variables & Testing](#15-build-deployment-environment-variables--testing)
16. [Git History & Migration Status](#16-git-history--migration-status)

---

## 1. Project Overview

**How Life Evolves** combines:
- **Interactive Bilingual Textbook:** 4 core tracks (`25` chapters across Molecular Biology, Evolutionary Genomics, Evolutionary Cell Biology, and Bioinformatics Algorithms) plus **Futuyma & Kirkpatrick's *Evolution* (5th Edition, 2022)** (`1/22` live chapter with full text, figures, and animated explainers; `21` upcoming chapters). Total seeded chapter entries: `47`.
- **Dual-Explainer Reading Engine:**
  - **MLU-Explain-style scrollytelling** (`src/components/ScrollyStage.tsx`): Sticky visual canvas synced to narrative beats.
  - **CNN-Explainer-style interactive drill-down** (`src/components/DrilldownInspector.tsx`): Clickable DP cells, phylogenetic nodes, generations, and equation terms.
- **Hands-On Lab Bench:** 32 interactive lab components across Bioinformatics (`10`), Evolution (`12`), Molecular Biology (`5`), and Cell Biology (`5`), built on reusable templates (`SimulationTemplate.tsx`).
- **Science Communication & Community:**
  - **Evolution 101** structured curriculum (`#evo101`)
  - **Tree Room** phylogenetic primer (`#treeroom`)
  - **Evolution Proof & Myth Busters** (`#proof`) including static real-world photographs, peer-reviewed citations, and 10 misconception breakdowns
  - **Gossip-Style Evolution Stories** (`#gossip`) — 6 narrative deep-dives linked from the home simulation
  - **Blog / News Archive** (`#blog`) with editorial approval workflow
  - **EvoCommons** (`#commons`) — memes, 9:16 reels, thoughts, polls, reactions, follows, and nested comments
  - **Teach & Learn** (`#teach`) and **Admin Panel** (`#admin`)
- **Server-Side Scientific Compute:** Python FastAPI + NumPy / SciPy / Biopython engine providing `10` stateless compute endpoints with client-side offline fallback.
- **Bilingual Support (`EN` / `বাংলা`):** Live switching across navigation, tracks, chapters, labs, glossary, myths, stories, and custom **Bangla TTS** voice reader (`src/utils/banglaTtsEngine.ts`).

---

## 2. Languages, Runtimes, Frameworks & Dependencies

### 2.1 Programming & Markup Languages
| Layer | Languages |
| --- | --- |
| Frontend | TypeScript `5.8.2`, TSX (React `19.0.0`), CSS (`Tailwind CSS v4.0.14`), HTML5, SVG |
| Primary Backend | Python `>=3.11` (containerized on Python `3.13` slim; local venv Python `3.13`) |
| Legacy Backend | JavaScript ES Modules (`.mjs`, Node.js) |
| Database Query / Schema | MongoDB Query API (`pymongo`), SQL (`SQLite` in `server/`, `PostgreSQL` DDL in `docs/` & `supabase/`) |
| Math Rendering | LaTeX via **KaTeX `0.16.21`** |
| Tooling / Automation | PowerShell 5.1, Windows Batch (`go-online.bat`), Python scratch asset scripts, YAML (`docker-compose.yml`, GitHub Actions) |

### 2.2 Frontend Dependencies (`package.json`)
| Package | Version | Purpose |
| --- | --- | --- |
| `react` / `react-dom` | `^19.0.0` | UI rendering & concurrent hooks |
| `vite` | `^6.2.2` | Dev server, HMR, production bundling (`base: './'`), SSR build |
| `@vitejs/plugin-react` | `^4.3.4` | Fast Refresh & JSX transform |
| `tailwindcss` / `@tailwindcss/vite` | `^4.0.14` | Utility CSS v4 |
| `typescript` | `^5.8.2` | Static typing (`tsc -b`, `tsc --noEmit`) |
| `katex` / `@types/katex` | `^0.16.21` / `^0.16.7` | Mathematical formula rendering |
| `lucide-react` | `^0.483.0` | UI icons |
| `@supabase/supabase-js` | `^2.120.0` | Optional Supabase PostgreSQL/Auth adapter |
| `@fontsource/hind-siliguri` | `^5.2.6` | Bengali typography bundle |
| `@fontsource/noto-sans-bengali` | `^5.2.6` | Bengali typography fallback |

### 2.3 Primary Backend Dependencies (`backend/pyproject.toml`)
| Package | Version | Group | Purpose |
| --- | --- | --- | --- |
| `fastapi` | `>=0.115.0` | core | Async REST API framework & OpenAPI docs |
| `uvicorn[standard]` | `>=0.32.0` | core | ASGI HTTP server |
| `pymongo` | `>=4.10.0` | core | MongoDB driver |
| `dnspython` | `>=2.6.0` | core | MongoDB Atlas `mongodb+srv://` DNS resolution |
| `pydantic` / `pydantic-settings` | `>=2.9.0` / `>=2.6.0` | core | Request validation & `.env` settings |
| `pyjwt` | `>=2.9.0` | core | HS256 JWT token signing & verification |
| `argon2-cffi` | `>=23.1.0` | core | Argon2id password hashing |
| `python-multipart` | `>=0.0.12` | core | Multipart file uploads (`/api/uploads`) |
| `numpy` | `>=2.1.0` | `compute` | Numerical simulation & matrix math |
| `scipy` | `>=1.14.0` | `compute` | Statistical distributions & scientific math |
| `biopython` | `>=1.84` | `compute` | Biological sequence utilities & algorithms |
| `pytest` | `>=8.3.0` | `dev` | Test runner |
| `httpx` | `>=0.27.0` | `dev` | FastAPI test client |
| `mongomock` | `>=4.3.0` | `dev` | In-memory MongoDB mock for zero-Docker tests |

---

## 3. System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (React 19 + TypeScript + Vite 6)"]
        UI["Cinematic UI 2.0 Shell\nTopBar, SidebarToc (Index Tree), MobileBottomNav"]
        Views["Views: Home, Books, Chapter, Evo101, TreeRoom,\nProof/Myths, Gossip, Blog, Commons, Teach, Admin"]
        Labs["32 Interactive Labs + ScrollyStage + DrilldownInspector"]
        StaticData["Static Curriculum & Content\nsrc/data/*, content/en/*, content/bn/*, public/books/*"]
        ApiClient["src/db/apiClient.ts\nREST + Bearer JWT"]
        ComputeClient["src/db/computeClient.ts\nOffline Fallback"]
        LocalStore["localStorage Fallback\nauthStorage.ts, storage.ts"]
    end

    subgraph PrimaryBackend["Primary Backend (backend/ - Python FastAPI :4000)"]
        FastAPI["app/main.py\nCORS, GZip, Asset Cache, SPA dist/ Mount"]
        Routers["9 Routers\nhealth, auth, curriculum, progress, blogs,\ncommons, uploads, social, compute"]
        Security["app/core/security.py\nArgon2id + HS256 JWT + RBAC"]
        Compute["app/compute/\nevolution.py & bioinfo.py\n(NumPy, SciPy, Biopython)"]
        Uploads["backend/uploads/\nPortable Media Storage"]
    end

    subgraph Databases["Data Layer Options"]
        Mongo["MongoDB 7 / Atlas\n(Primary via PyMongo)\n12 Collections"]
        MockDB["mongomock\n(USE_MOCK_DB=true for pytest/CI)"]
        SQLite["Legacy server/ (Node.js + SQLite)\nhowlifeevolves.db (Migration Fallback)"]
        Supabase["Optional Supabase PostgreSQL\nsupabase/migrations/*.sql + RLS"]
    end

    UI --> Views
    Views --> Labs
    Views --> StaticData
    Views --> ApiClient
    Labs --> ComputeClient
    ApiClient -->|"HTTP /api/*"| FastAPI
    ComputeClient -->|"POST /api/compute/*"| FastAPI
    ApiClient -.->|"Offline fallback"| LocalStore
    FastAPI --> Routers
    Routers --> Security
    Routers --> Compute
    Routers --> Uploads
    Routers --> Mongo
    Routers -.->|"Test mode"| MockDB
    Client -.->|"Legacy parity"| SQLite
    Client -.->|"Optional cloud adapter"| Supabase
```

### Key Architectural Principles
1. **Static Content + Dynamic User State Split:** All textbook chapters, tracks, labs, SVG diagrams, bilingual JSON datasets, and Futuyma Chapter 1 Markdown/assets are versioned in Git and bundled cleanly for instant load times and offline resilience. Dynamic state (accounts, progress, quizzes, essays, memes, reactions, comments, follows, polls, story views, moderation logs) lives in MongoDB (or fallback stores).
2. **Dual-Backend Migration Safety:** Legacy Node.js + SQLite (`server/`) remains untouched during transition while the Python FastAPI + MongoDB (`backend/`) provides full API parity and scientific compute.
3. **Vite Dev Proxy & Single-Origin Production:** In development, `vite.config.ts` proxies `/api` and `/uploads` to `http://127.0.0.1:4000`. In production, FastAPI can optionally mount `./dist` (`SERVE_STATIC_DIST=true`) with SPA fallback so a single container serves both frontend and API.
4. **Chunk Splitting (`vite.config.ts`):** Rollup `manualChunks` splits `vendor-react`, `vendor-katex`, `vendor-icons`, `data-en`, `data-bn`, and `content-bundles` for efficient caching and smaller initial payloads.

---

## 4. Complete Repository Directory Map

```text
bio-informetrics/
├── index.html                        # HTML entry (title: "How Life Evolves")
├── package.json                      # Frontend scripts & dependencies
├── tsconfig.json                     # TypeScript compiler config
├── vite.config.ts                    # Vite 6 config, proxy, base './', manualChunks
├── docker-compose.yml                # MongoDB 7 + FastAPI backend container orchestration
├── go-online.bat                     # Windows quick-launch helper script
├── .env.example                      # Optional Supabase frontend env vars
├── README.md                         # Project overview & quickstart
├── BOOK_PLAN.md                      # Textbook structure plan
├── DESIGN.md                         # Visual design guidelines
├── PRODUCT.md                        # Product positioning & goals
├── PLATFORM_TRANSFORMATION_PLAN.md   # Platform evolution notes
├── PROJECT_DOCUMENTATION.md          # This comprehensive reference file
│
├── backend/                          # Primary Python FastAPI + MongoDB backend
│   ├── pyproject.toml                # Python package & dependency definitions
│   ├── Dockerfile                    # Portable Python 3.13 slim image
│   ├── .env.example                  # Backend env template
│   ├── seed_data/snapshot.json       # Seed data (5 tracks, 47 ch, 6 users, 7 blogs, 14 commons, 1 cmt)
│   ├── uploads/                      # Uploaded user media
│   ├── tests/
│   │   ├── conftest.py               # mongomock pytest fixture
│   │   ├── test_api_parity.py        # Full REST parity test suite
│   │   └── test_compute.py           # Scientific compute unit tests
│   └── app/
│       ├── main.py                   # App factory, lifespan, middleware, static dist/ mount
│       ├── config.py                 # Pydantic BaseSettings
│       ├── core/security.py          # Argon2id hashing, HS256 JWT, RBAC guards
│       ├── db/mongo.py               # MongoClient/mongomock factory & ensure_indexes
│       ├── db/seed.py                # Idempotent startup seeder
│       ├── compute/
│       │   ├── evolution.py          # Wright-Fisher, Kimura, Coalescent, LTEE, Phylo Clock
│       │   └── bioinfo.py            # NW/SW Align, BLAST Seed, HMM Viterbi, De Bruijn, BWT, NJ/UPGMA
│       └── routers/
│           ├── health.py             # GET /api/health
│           ├── auth.py               # Register, login, demo switch, logout, me, profiles
│           ├── curriculum.py         # Tracks & chapter CMS overrides
│           ├── progress.py           # User progress, prefs, bookmarks, quizzes, reading time
│           ├── blogs.py              # Essay CRUD & editorial moderation
│           ├── commons.py            # EvoCommons memes/reels/thoughts CRUD
│           ├── social.py             # Engagements, reactions, comments, follows, polls, stories
│           ├── uploads.py            # Multipart media upload & serving
│           └── compute.py            # 10 /api/compute/* scientific simulation endpoints
│
├── server/                           # Legacy Node.js + SQLite backend (kept for migration safety)
│   ├── index.mjs                     # HTTP server (:4000)
│   ├── db.mjs                        # SQLite schema & WAL DB manager
│   ├── seed.mjs                      # Node DB seeder
│   └── data/howlifeevolves.db        # SQLite database file (+ shm/wal)
│
├── supabase/                         # Optional cloud PostgreSQL migrations
│
├── docs/
│   ├── DATABASE_DESIGN.md            # MongoDB + PostgreSQL ER diagram, DDL, RLS, localStorage map
│   └── REARCHITECTURE_PLAN.md        # Cinematic UI 2.0 & FastAPI migration blueprint
│
├── scripts/
│   └── export_seed_snapshot.mjs      # Exports seed snapshot for backend/seed_data/snapshot.json
│
├── content/                          # Bilingual structured JSON content bundles
│   ├── en/                           # berkeley-structure, evolution-proof, glossary, ltee-experiment,
│   │                                 # meme-commons, neanderthal-3d, primate-tree, social-feed, stage0-basics
│   └── bn/                           # Matching Bengali translations of all 9 JSON bundles
│
├── books/
│   └── evolution-5th-edition-markdown/  # Full extracted Evolution 5th Ed. (Futuyma & Kirkpatrick 2022)
│                                        # 00-front-matter.md .. 22-chapter-22.md, appendix, glossary,
│                                        # literature-cited, index, FIGURES_AND_GRAPHS.md, Complete MD,
│                                        # + assets/chXX/{figures,graphs,photos,manifest.json}
│
├── public/                           # Static assets copied verbatim to dist/
│   ├── audio/                        # marsh-warbler.mp3, grasshopper-warbler.mp3
│   ├── blog-drift/                   # cheetah-bottleneck, drosophila, elephant-seals, pingelap-atoll
│   ├── books/evolution-5th-edition/  # Deployed Ch. 1 markdown, cover.webp, ch01 assets
│   ├── images/myths/                 # antibiotic-resistance-plate.jpg (1200x622 CC BY-SA 4.0)
│   ├── memes/                        # Science memes & Meme Maker templates
│   ├── specimens/                    # myth-{baboon,chimp,human}.jpg, neanderthal-vs-sapiens-{skeletons,skulls}
│   ├── 404.html                      # SPA fallback for static hosts
│   └── *.jpg                         # Hero specimen, Kolkata mystery cover, section thumbnails
│
└── src/                              # React 19 + TypeScript application source
    ├── main.tsx                      # Entry point
    ├── App.tsx                       # Root shell, routing, state orchestration
    ├── index.css                     # Optical Specimen Plate tokens, typography, animations
    ├── assets/fonts/kalpurush.woff2  # Bundled Bengali webfont
    ├── content/loader.ts             # Typed bilingual JSON loader & citation preservation
    ├── context/                      # AuthContext.tsx, LanguageContext.tsx
    ├── db/                           # apiClient.ts, computeClient.ts, repository.ts, supabaseClient.ts, types.ts
    ├── hooks/                        # useCinematicScroll.ts, useResizablePane.ts
    ├── types/textbook.ts             # Core domain TypeScript interfaces
    ├── utils/                        # router.ts, authStorage.ts, storage.ts, banglaTtsEngine.ts, citations.ts, textbook.ts
    ├── data/                         # Tracks, chapters, blogPosts, evolutionGossipStories,
    │                                 # bioinformatics (10), evolution (5), cellbio (5), molbio (5),
    │                                 # futuyma (ch01 + 21 coming soon), bn/ translations
    └── components/
        ├── (Core Shell & Views)      # TopBar, MobileBottomNav, SidebarToc, SiteFooter, ResizeSash,
        │                             # HomePage, BooksLibraryView, ChapterView, FullBookChapterReader,
        │                             # Evolution101View, TreeRoomView, OneZoomExplorer,
        │                             # EvolutionProofView, EvolutionGossipView, EvolutionStoriesBar,
        │                             # BlogArchiveView, EvolutionCommonsView, SocialDiscoveryFeed,
        │                             # TeachLearnView, CourseVisualMap, AdminPanelView, AuthPage, AuthModal
        ├── (Explainer & Shared UI)   # ScrollyStage, DrilldownInspector, MathFormula, CodeBlock,
        │                             # QuizSection, CollapsibleDropdown, LabFrame, LabRenderer,
        │                             # VoiceReaderBar, YouTubeEmbed, BookCover, MiniAlignmentBench,
        │                             # HeroLeafCreatures, EvolutionMotionStrip, ChapterVisualGraphics
        ├── labs/
        │   ├── SimulationTemplate.tsx
        │   ├── bioinformatics/       # 10 interactive labs
        │   ├── cellbio/              # 5 interactive labs
        │   ├── evolution/            # 12 interactive labs
        │   └── molbio/               # 5 interactive labs
        └── visuals/
            ├── BioinfoVisuals.tsx
            ├── CellbioVisuals.tsx
            ├── EvolutionVisuals.tsx
            ├── FutuymaVisuals.tsx    # Fig 1.3 SARS-CoV-2, Lamarck vs Darwin, Galápagos, Warbler, etc.
            ├── galapagosMapData.ts   # Real Wikimedia + Natural Earth 50m SVG coastlines
            └── MolbioVisuals.tsx
```

---

## 5. Frontend Architecture & Routing

### 5.1 Hash-Based Client Router (`src/utils/router.ts`)
Uses hash URLs (`#/...`) for portability across static hosts (GitHub Pages, LocalTunnel, file previews, FastAPI static mount) without requiring server-side rewrite rules.

| `AppViewMode` | Hash Route Example | Component | Purpose |
| --- | --- | --- | --- |
| `home` | `#/home` (default) | `HomePage.tsx` | Dual-focus Evolution & Bioinformatics landing + Natural Selection simulator |
| `evo101` | `#/evo101/:unit` | `Evolution101View.tsx` | 7-unit structured Evolution 101 curriculum |
| `treeroom` | `#/treeroom/:tab` | `TreeRoomView.tsx` | Phylogenetics primer (`primer`, `misinterpretations`, `field-guide`) |
| `teach` | `#/teach` | `TeachLearnView.tsx` | Educator & self-study resources |
| `commons` | `#/commons` | `EvolutionCommonsView.tsx` | Social feed: memes, 9:16 reels, thoughts, Meme Maker |
| `books` | `#/books` | `BooksLibraryView.tsx` | Library catalog of all books/tracks with bottom-pinned progress bars |
| `chapter` | `#/chapter/:chapterId` | `ChapterView.tsx` / `FullBookChapterReader.tsx` | Active chapter reader with **Index** Explorer sidebar tree |
| `map` | `#/map` | `CourseVisualMap.tsx` | Visual course roadmap |
| `blog` | `#/blog` or `#/blog/:slug` | `BlogArchiveView.tsx` | Science news & bilingual essay archive (newest-first + live Refresh) |
| `proof` | `#/proof/:tab` | `EvolutionProofView.tsx` | `stage0`, `experiments`, `evidence`, `myths`, `glossary` |
| `gossip` | `#/gossip/:topicId` | `EvolutionGossipView.tsx` | 6 gossip-style evolutionary explainer articles |
| `auth` | `#/auth` | `AuthPage.tsx` | Sign-in, registration & demo switcher |
| `blogger` | `#/blogger` | `AdminPanelView.tsx` | Blogger essay drafting & submission |
| `admin` | `#/admin` | `AdminPanelView.tsx` | Admin moderation, approvals & audit logs |

### 5.2 React Contexts & Hooks
- **`AuthContext.tsx`:** Manages active user, JWT session, demo account switching, profile list, blog posts (with live refresh & newest-first ordering), engagements, reactions, comments, progress sync, and offline `localStorage` fallback.
- **`LanguageContext.tsx`:** Switches live between `en` and `bn`, persists reader preferences, and updates document language attributes.
- **`useCinematicScroll.ts`:** Drives scroll-linked narrative transitions using `IntersectionObserver` + `requestAnimationFrame` while honoring `prefers-reduced-motion`.
- **`useResizablePane.ts`:** Powers smooth drag-to-resize split panes with `ResizeSash.tsx`.

### 5.3 Focused Sidebar Tree (`SidebarToc.tsx`)
Styled as an Explorer-style collapsible **Index** (`সূচিপত্র`):
- Shows **only chapters belonging to the currently opened book/track**.
- Collapsible tier folders (`Foundations`, `Intermediate`, `Advanced`) and disclosure chevrons for nested sub-chapters.
- Deep-link scrolling (`scrollToChapterAnchor`) auto-expands closed `<details>` blocks and scrolls cleanly below the fixed header.

---

## 6. UI Design System, Typography & Media

- **Premise:** *Natural-History Optical Specimen Plate & Precision Instrument Bench* (`src/index.css`).
- **Color Palette Tokens:**
  - Light mode: Warm archival paper (`#f6f3ec`) with optical emerald-teal accent (`#0f766e`) and fossil amber accent (`#b45309`).
  - Dark mode: Obsidian microscopy slate (`#0d1117`).
  - Crisp 1px hairlines (`--hairline`, `--hairline-strong`), layered surface elevation (`--bg-card`, `--bg-raised`, `surface-tonal`), reduced header blur.
- **Typography:**
  - English prose/headings: **Times New Roman** / **Arial**.
  - Mathematics: **Cambria Math** + **KaTeX `0.16.21`**.
  - Bengali: **Kalpurush** (`src/assets/fonts/kalpurush.woff2`), **Hind Siliguri**, **Noto Sans Bengali**.
- **Prose & Layout:** Justified long-form reading paragraphs (`prose-reading`), responsive grids using `grid-cols-[repeat(auto-fit,minmax(290px,1fr))]` for narrow split-pane stability, `overflowAnchor: 'none'` on dynamic simulation cards to prevent scroll jitter, and dedicated mobile navigation (`MobileBottomNav.tsx`).
- **Audio:** Real bird song clips in `public/audio/` (`marsh-warbler.mp3`, `grasshopper-warbler.mp3`) for Section 1.2 proximate vs. ultimate singing explainer + Web Speech / `banglaTtsEngine.ts` voice reader bar.

---

## 7. Curriculum, Books & Bilingual Content Architecture

### 7.1 Tracks (`src/data/tracks.ts` & `src/data/bn/tracks.ts`)
| Track ID | Title | Chapters | Status |
| --- | --- | --- | --- |
| `molbio` | Molecular Biology, Mutations & Gene Logic | `5` | All Live |
| `evolution` | Evolutionary Genomics, Drift & Coalescent | `5` | All Live |
| `cellbio` | Evolutionary Cell Biology & Drift-Barrier | `5` | All Live |
| `bioinformatics` | Bioinformatics algorithms for DNA and proteins | `10` | All Live |
| `futuyma` | Evolution (5th Edition — Futuyma & Kirkpatrick, 2022) | `22` | `1/22` Live (Ch. 1 live, Ch. 2–22 upcoming) |

### 7.2 Bilingual Content Bundles (`content/en/` & `content/bn/`)
| File | Contents |
| --- | --- |
| `berkeley-structure.json` | Evolution 101 curriculum structure |
| `evolution-proof.json` | Evidence pillars & 10 Myth Busters (incl. `does-not-affect-daily-life` with static Kirby–Bauer plate photo & 4 real-life cases) |
| `glossary.json` | Zero-jargon bilingual glossary |
| `ltee-experiment.json` | Richard Lenski's 75,000-generation *E. coli* experiment data |
| `meme-commons.json` | Starter EvoCommons memes, reels & templates |
| `neanderthal-3d.json` | *H. neanderthalensis* vs *H. sapiens* specimen comparison metadata |
| `primate-tree.json` | Primate phylogenetic nodes, divergence dates & molecular markers |
| `social-feed.json` | Discovery feed & myth polls |
| `stage0-basics.json` | Foundational cell/DNA/mutation/branching mini-lessons |

Scholarly citations in `src/content/loader.ts` are **always preserved in English** from `content/en/` across both languages.

### 7.3 Evolution Gossip Stories (`src/data/evolutionGossipStories.ts`)
Six bilingual, conversational deep-dive articles connected to the home Natural Selection simulation:
1. `genetic-drift` — Random sampling & Pingelap Atoll (1775)
2. `random-mutation` — Blind DNA typos & Luria-Delbruck / Rock Pocket Mice
3. `morph-shares` — Live scoreboard percentages & CoVariants SARS-CoV-2
4. `rare-survivor` — Standing variation & stickleback armor loss
5. `contrasting-eaten` — Visual contrast selection & Manchester peppered moths
6. `takeover-extinction` — S-shaped sweeps, lactase persistence & `4/s` rule

### 7.4 Extracted Reference Textbook (`books/evolution-5th-edition-markdown/`)
Complete Markdown extraction of *Evolution* 5th Edition (Douglas J. Futuyma & Mark Kirkpatrick, 2022):
- `00-front-matter.md` through `22-chapter-22.md`
- `23-appendix.md`, `24-glossary.md`, `25-literature-cited.md`, `26-index.md`
- `Evolution-5th-Edition-Complete.md` & `FIGURES_AND_GRAPHS.md`
- `assets/ch01/` .. `assets/ch22/` containing cropped `figures/`, `graphs/`, `photos/`, and `chXX-manifest.json`
- Chapter 1 is deployed live inside `public/books/evolution-5th-edition/`.

---

## 8. Interactive Labs, Simulations & Visual Engines

Built with reusable `SimulationTemplate.tsx` controls (`SimulationSelect`, `SimulationSegmentedMenu`, sticky dropdowns, collapsible side controls).

### 8.1 Bioinformatics Labs (`src/components/labs/bioinformatics/` — 10 labs)
- `SequenceExplorerLab.tsx`
- `CentralDogmaLab.tsx`
- `DotPlotLab.tsx`
- `GlobalAlignmentLab.tsx` (Needleman-Wunsch + cell drill-down)
- `LocalAlignmentBlosumLab.tsx` (Smith-Waterman + BLOSUM62)
- `BlastSeedLab.tsx`
- `PhylogenyLab.tsx` (UPGMA / Neighbor-Joining)
- `DeBruijnLab.tsx`
- `HmmViterbiLab.tsx`
- `StructureVolcanoLab.tsx`

### 8.2 Evolution Labs (`src/components/labs/evolution/` — 12 labs)
- `WrightFisherLab.tsx` (drift vs selection + Kimura check)
- `CoalescentTreeLab.tsx` (Kingman coalescent)
- `NeutralityTestsLab.tsx` (Tajima's `D`)
- `EvdStatisticsLab.tsx`
- `HumanEvoCasesLab.tsx`
- `GeneticDriftStorySim.tsx`
- `AntibioticResistanceLab.tsx`
- `LteeSimulationLab.tsx` (75,000-generation `Cit+` simulation)
- `DnaTypoTreeLab.tsx`
- `PrimateTreeLab.tsx` (interactive phylogenetic tree with freely draggable floating info window + clickable dotted interbreeding/gene-flow lines)
- `Neanderthal3DLab.tsx` (specimen skeletal/skull comparison)
- `FutuymaCh1Lab.tsx` (hosts Ch. 1 animated studios & sticky simulation dropdown)

### 8.3 Molecular Biology Labs (`src/components/labs/molbio/` — 5 labs)
- `GenomeArchitectureLab.tsx`, `MutationRepairLab.tsx`, `OperonLogicLab.tsx`, `ChromatinSplicingLab.tsx`, `ReplicationRecombLab.tsx`

### 8.4 Cell Biology Labs (`src/components/labs/cellbio/` — 5 labs)
- `CellularBudgetLab.tsx`, `DriftBarrierLab.tsx`, `MullersRatchetLab.tsx`, `StabilityProofreadLab.tsx`, `SubfunctionalizationLab.tsx`

### 8.5 Key Visual Modules (`src/components/visuals/`)
- **`FutuymaVisuals.tsx`:**
  - `AnimatedSarsEvolutionDiagram` — Synced Figure 1.3 viral phylogeny + infection share waves (`dateLabel · Month XX / 28`, stable non-jumping layout).
  - `AnimatedProximateUltimateDiagram` — Marsh Warbler vs Grasshopper Warbler with real MP3 audio playback.
  - `AnimatedLamarckVsDarwinDiagram` — 3-stage Figure 1.6 model with vector giraffes and interactive acacia canopy height slider.
  - `AnimatedGalapagosIslandDiagram` — Cartographic `viewBox="0 0 430 260"` map powered by real coastline polygons from **`galapagosMapData.ts`** (Wikimedia Commons `Galapagos_blank_map.svg` for 16 islands/islets + Natural Earth 50m WGS84 South America / Ecuador inset, calibrated `0° Equator`, `1°S`, `91°W`, `90°W` graticule, `50 km` scale bar, north arrow, and animated colonization arc).
  - `AnimatedInheritanceDiagram` & `AnimatedModernSynthesisDiagram`.
- **`BioinfoVisuals.tsx`**, **`EvolutionVisuals.tsx`**, **`CellbioVisuals.tsx`**, **`MolbioVisuals.tsx`**.

---

## 9. Scientific & Mathematical Compute Models

Implemented in Python (`backend/app/compute/`) with Pydantic validation (`backend/app/routers/compute.py`) and called from `src/db/computeClient.ts` (with graceful SSR/offline fallback).

### 9.1 Evolution Models (`backend/app/compute/evolution.py`)
| Function | Endpoint | Mathematical / Biological Model |
| --- | --- | --- |
| `_kimura_fixation_prob` | helper | Kimura diffusion fixation probability `u(p0)` for effective size `Ne`, selection `s`, dominance `h` |
| `run_wright_fisher` | `POST /api/compute/evolution/wright-fisher` | Forward discrete-generation Wright-Fisher binomial sampling with selection (`s`, `h`), mutation (`mu`), migration (`m`, `migrant_p`), heterozygosity, fixation/loss counts, per-generation inspection (`deltaSelection`, `samplingSd`, `meanFitness`) |
| `run_coalescent` | `POST /api/compute/evolution/coalescent` | Kingman backward coalescent simulation (`sample_size` 2–40, `Ne`, `theta`) |
| `run_ltee` | `POST /api/compute/evolution/ltee` | Long-Term Evolution Experiment trajectory simulation (relative fitness, mutation accumulation, `Cit+` sweep) |
| `run_phylo_clock` | `POST /api/compute/evolution/phylo-clock` | Molecular clock divergence dating & substitution rate estimation |

### 9.2 Bioinformatics Models (`backend/app/compute/bioinfo.py`)
| Function | Endpoint | Algorithm |
| --- | --- | --- |
| `run_alignment` | `POST /api/compute/bioinfo/align` | Needleman-Wunsch (global) & Smith-Waterman (local) DP with configurable scoring/BLOSUM62 and parent cell provenance |
| `run_blast_seed` | `POST /api/compute/bioinfo/blast-seed` | k-mer word seeding, hit extension & scoring |
| `run_hmm_viterbi` | `POST /api/compute/bioinfo/hmm-viterbi` | Hidden Markov Model Viterbi maximum-likelihood state decoding |
| `run_debruijn` | `POST /api/compute/bioinfo/debruijn` | k-mer De Bruijn assembly graph construction from sequencing reads |
| `run_bwt` | `POST /api/compute/bioinfo/bwt` | Burrows-Wheeler Transform & FM-Index exact pattern matching |
| `run_phylo_tree` | `POST /api/compute/bioinfo/tree` | Distance matrix calculation + UPGMA / Neighbor-Joining tree construction |

---

## 10. Backend Architecture (Python FastAPI)

Located in `backend/app/`:
- **`config.py`:** `Settings(BaseSettings)` reading `backend/.env` (`mongodb_uri`, `mongodb_db_name`, `use_mock_db`, `jwt_secret`, `app_env`, `allow_demo_switch`, `cors_origins`, `port`, `uploads_dir`, `serve_static_dist`, `static_dist_dir`, `seed_snapshot_path`).
- **`main.py`:** `create_app()` factory supporting dependency overrides for testing (`db_override`, `db_engine_override`, `uploads_dir_override`, `seed_on_startup`).
  - Middleware: `CORSMiddleware`, `GZipMiddleware(minimum_size=500)`, immutable `Cache-Control` for `/assets/*`.
  - Global `ApiError` JSON handler (`{"ok": false, "error": "..."}`).
  - Startup lifespan: connects MongoDB (or `mongomock`), creates indexes (`ensure_indexes`), runs idempotent seeding (`seed_database`).
  - Optional static SPA mount when `SERVE_STATIC_DIST=true` with 404 fallback to `dist/index.html` (excluding `/api/*` and `/uploads/*`).
- **`db/mongo.py`:** Supports live `MongoClient(..., serverSelectionTimeoutMS=5000)` and `mongomock.MongoClient()`.
- **`db/seed.py`:** Idempotently loads `backend/seed_data/snapshot.json` into `tracks`, `chapters`, `users`, `blog_posts`, `commons_posts`, and `comments`.

---

## 11. Complete REST API Reference

### Health & Curriculum
| Method | Path | Router | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | `health.py` | Service health & active DB engine |
| `GET` | `/api/curriculum` | `curriculum.py` | List tracks & chapters |
| `GET` | `/api/chapters/{chapter_id}` | `curriculum.py` | Fetch chapter record/override |
| `PUT` | `/api/chapters/{chapter_id}` | `curriculum.py` | Update chapter override (admin) |

### Authentication & Profiles
| Method | Path | Router | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | `auth.py` | Create account (201) + JWT |
| `POST` | `/api/auth/login` | `auth.py` | Authenticate with email/password + JWT |
| `POST` | `/api/auth/demo` | `auth.py` | Demo account switch (controlled by `ALLOW_DEMO_SWITCH`) |
| `POST` | `/api/auth/logout` | `auth.py` | Sign out |
| `GET` | `/api/auth/me` | `auth.py` | Current authenticated actor |
| `GET` | `/api/profiles` | `auth.py` | Public account directory |

### Progress & Preferences
| Method | Path | Router | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/progress` | `progress.py` | Fetch user preferences, completed/bookmarked chapters, quizzes |
| `PUT` | `/api/progress` | `progress.py` | Save preferences, completions, bookmarks & quiz scores |
| `POST` | `/api/reading-time` | `progress.py` | Accumulate chapter reading seconds |

### Blogs, EvoCommons & Uploads
| Method | Path | Router | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/blogs` | `blogs.py` | List approved essays (+ own/all for authors/admins) |
| `POST` | `/api/blogs` | `blogs.py` | Create/submit essay (blogger/admin) |
| `PATCH` | `/api/blogs/{slug}/status` | `blogs.py` | Approve/request revision/reject essay (admin) |
| `DELETE` | `/api/blogs/{slug}` | `blogs.py` | Delete essay |
| `GET` | `/api/commons` | `commons.py` | List active EvoCommons posts |
| `POST` | `/api/commons` | `commons.py` | Create meme/reel/thought (201) |
| `DELETE` | `/api/commons/{post_id}` | `commons.py` | Soft-delete post |
| `POST` | `/api/uploads` | `uploads.py` | Multipart media upload (201) |
| `GET` | `/uploads/{filename}` | `uploads.py` | Serve uploaded media |

### Social Engagements
| Method | Path | Router | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/engagements` | `social.py` | Fetch reactions & comments summary |
| `POST` | `/api/reactions/toggle` | `social.py` | Toggle like/star/brain reaction |
| `POST` | `/api/comments` | `social.py` | Add comment or nested reply (201) |
| `GET` | `/api/follows` | `social.py` | Fetch follow graph |
| `POST` | `/api/follows/toggle` | `social.py` | Follow/unfollow user |
| `GET` | `/api/reactions/brain` | `social.py` | Fetch brain-blown reactions |
| `GET` | `/api/polls` | `social.py` | Fetch poll vote counts |
| `POST` | `/api/polls/vote` | `social.py` | Cast/update poll vote |
| `GET` | `/api/stories/seen` | `social.py` | Fetch seen story IDs |
| `POST` | `/api/stories/seen` | `social.py` | Mark story as seen |

### Scientific Compute (`/api/compute/*`)
| Method | Path | Input Highlights |
| --- | --- | --- |
| `POST` | `/api/compute/evolution/wright-fisher` | `ne`, `p0`, `s`, `h`, `mu`, `migration`, `migrant_p`, `generations`, `replicates`, `seed` |
| `POST` | `/api/compute/evolution/coalescent` | `sample_size`, `ne`, `theta`, `seed` |
| `POST` | `/api/compute/evolution/ltee` | LTEE population parameters |
| `POST` | `/api/compute/evolution/phylo-clock` | Divergence / rate parameters |
| `POST` | `/api/compute/bioinfo/align` | Sequences, mode (`global`/`local`), scoring/BLOSUM62 |
| `POST` | `/api/compute/bioinfo/blast-seed` | Query, target, word size `k` |
| `POST` | `/api/compute/bioinfo/hmm-viterbi` | Observations, states, emissions, transitions |
| `POST` | `/api/compute/bioinfo/debruijn` | Reads list, `k` |
| `POST` | `/api/compute/bioinfo/bwt` | Text, optional pattern |
| `POST` | `/api/compute/bioinfo/tree` | Sequences or distance matrix, method (`upgma`/`nj`) |

---

## 12. Database Design (MongoDB, Legacy SQLite & Optional PostgreSQL)

### 12.1 Primary MongoDB Collections & Indexes (`backend/app/db/mongo.py`)
| Collection | Purpose | Indexes |
| --- | --- | --- |
| `tracks` | 5 textbook/book track definitions | `(sort_order ASC)` |
| `chapters` | 47 chapter metadata/override documents | `(track_id ASC, number ASC)` |
| `users` | Accounts (`email`, `password_hash`, `handle`, `role`, `preferences`) | `email` (unique), `handle_lower` (unique) |
| `user_progress` | Per-user chapter completion, bookmarks, quizzes, reading seconds | `(user_id ASC, chapter_id ASC)` (unique) |
| `blog_posts` | Essays, HTML/blocks, references, moderation status | `(status ASC, published_at DESC)` |
| `commons_posts` | Memes, 9:16 reels, thoughts (`deleted_at` soft-delete) | `(deleted_at ASC, created_at DESC)` |
| `reactions` | Likes, stars & brain reactions | `(user_id, target_type, target_id, reaction_type)` (unique); `(target_type, target_id)` |
| `comments` | Threaded discussions | `(target_type ASC, target_id ASC)` |
| `follows` | Creator follow graph | `(follower_id ASC, following_id ASC)` (unique) |
| `poll_votes` | One-vote-per-user myth polls | `(user_id ASC, poll_id ASC)` (unique) |
| `story_views` | Per-user story viewed flags | `(user_id ASC, story_id ASC)` (unique) |
| `moderation_logs` | Admin moderation audit trail | `(created_at DESC)` |

### 12.2 Seed Snapshot (`backend/seed_data/snapshot.json`)
| Entity | Seeded Count |
| --- | --- |
| `tracks` | `5` |
| `chapters` | `47` |
| `profiles` | `6` |
| `blogs` | `7` |
| `commons` | `14` |
| `comments` | `1` |

### 12.3 Legacy SQLite Schema (`server/db.mjs`)
Mirrors the relational model in `server/data/howlifeevolves.db` (WAL mode) with tables: `tracks`, `chapters`, `profiles`, `user_preferences`, `chapter_progress`, `quiz_attempts`, `blog_posts`, `commons_posts`, `post_reactions`, `comments`, `follows`, `poll_votes`, `story_views`, `moderation_logs`.

### 12.4 Optional Supabase PostgreSQL Schema (`docs/DATABASE_DESIGN.md` & `supabase/`)
Full relational DDL, foreign keys, `GIN` index on `blog_posts.tags_en`, **Row Level Security (RLS)** policies on all 12 tables, and object storage buckets (`commons-media` 15 MB max, `avatars` 2 MB max).

```mermaid
erDiagram
    USERS ||--o{ USER_PROGRESS : tracks
    USERS ||--o{ BLOG_POSTS : authors
    USERS ||--o{ COMMONS_POSTS : publishes
    USERS ||--o{ REACTIONS : reacts
    USERS ||--o{ COMMENTS : writes
    USERS ||--o{ FOLLOWS : follows
    USERS ||--o{ POLL_VOTES : votes
    USERS ||--o{ STORY_VIEWS : views
    USERS ||--o{ MODERATION_LOGS : audits
    TRACKS ||--o{ CHAPTERS : contains
```

---

## 13. Authentication, Authorization & Security

Implemented in `backend/app/core/security.py`:
- **Password Hashing:** **Argon2id** (`argon2.PasswordHasher`). Password hashes are never returned in API responses (`profile_to_public_account` returns `password: ""`).
- **Session Tokens:** **HS256 JWT** (`pyjwt`), `14-day` TTL (`_TOKEN_TTL_DAYS = 14`), passed via `Authorization: Bearer <token>`.
- **Role-Based Access Control (RBAC):**
  - `member` — Reads curriculum/blogs, tracks progress, creates EvoCommons posts, reacts, comments, follows, votes.
  - `blogger` — All `member` rights + submits bilingual blog essays (`require_blogger_or_admin`).
  - `admin` — Full moderation rights: approve/reject essays, manage chapter overrides, view/audit moderation logs (`require_admin`).
- **Production Hardening Notes:** Override `JWT_SECRET` (32+ random bytes), restrict `CORS_ORIGINS`, and set `ALLOW_DEMO_SWITCH=false` for public production deployments.

---

## 14. Static Assets, Seed Data & Local Storage

### Key Static Assets (`public/`)
- `public/images/myths/antibiotic-resistance-plate.jpg` — `1200×622` Kirby–Bauer susceptibility plate photo (CC BY-SA 4.0, Graham Beards / Wikimedia Commons)
- `public/audio/marsh-warbler.mp3` & `grasshopper-warbler.mp3` — Real bird songs
- `public/blog-drift/` — Cheetah bottleneck, *Drosophila*, elephant seals, Pingelap Atoll
- `public/specimens/` — Primate myth photos & Neanderthal vs *Homo sapiens* skulls/skeletons
- `public/memes/` — Science memes & Meme Maker blank templates
- `public/books/evolution-5th-edition/` — Live Futuyma Ch. 1 Markdown & WebP assets

### Browser `localStorage` Fallback Keys
| Key | Source | Purpose |
| --- | --- | --- |
| `hle_accounts_v1`, `hle_active_user_id_v1` | `src/utils/authStorage.ts` | Local accounts & active user |
| `bangla_bio_textbook_progress_v1` | `src/utils/storage.ts` | Guest progress & reader preferences |
| `hle_user_progress_v1_*`, `hle_user_reading_v1_*` | `src/utils/authStorage.ts` | Per-user offline progress & reading time |
| `hle_custom_blog_posts_v1` | `src/utils/authStorage.ts` | Offline custom essays |
| `hle_post_engagements_v1` | `src/utils/authStorage.ts` | Offline reactions & comments |
| `COMMONS_POSTS_KEY`, `COMMONS_BRAIN_KEY`, `COMMONS_FOLLOWING_KEY` | `EvolutionCommonsView.tsx` | Offline commons posts/reactions/follows |
| `POLL_VOTES_KEY`, `SEEN_STORAGE_KEY` | `SocialDiscoveryFeed.tsx`, `EvolutionStoriesBar.tsx` | Offline polls & seen stories |

---

## 15. Build, Deployment, Environment Variables & Testing

### Frontend Commands (`package.json`)
```powershell
npm run dev         # Start Vite dev server (proxies /api & /uploads -> :4000)
npm run typecheck   # tsc --noEmit
npm run build       # tsc -b && vite build -> dist/
npm run preview     # Preview built dist/
npm run server      # Legacy Node.js + SQLite server (:4000)
npm run db:seed     # Legacy Node.js SQLite seeder
```

### Primary Backend Commands (`backend/`)
```powershell
# Using Docker Compose (MongoDB 7 + FastAPI :4000)
docker compose up --build

# Running pytest with in-memory mongomock (no Docker required)
cd backend
pytest
```

### Backend Environment Variables (`backend/.env.example`)
| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://localhost:27017` | Atlas SRV, Docker `mongodb://mongo:27017`, or `mongomock://` |
| `MONGODB_DB_NAME` | `howlifeevolves` | MongoDB database name |
| `USE_MOCK_DB` | `false` | Force in-memory `mongomock` |
| `JWT_SECRET` | dev default | HS256 signing secret |
| `APP_ENV` | `development` | Environment label |
| `ALLOW_DEMO_SWITCH` | `true` | Enable/disable `/api/auth/demo` |
| `CORS_ORIGINS` | `*` | Allowed CORS origins |
| `PORT` | `4000` | Server port |
| `UPLOADS_DIR` | `./uploads` | Persistent upload path |
| `SERVE_STATIC_DIST` | `false` | Mount built frontend `dist/` directly from FastAPI |
| `STATIC_DIST_DIR` | `../dist` | Path to built frontend assets |

### Optional Frontend Environment Variables (`.env.example`)
- `VITE_API_BASE_URL` — Custom API origin (defaults to same origin `''`).
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` — Optional Supabase PostgreSQL mode.

### Deployment Options
- **Portable Full-Stack:** Docker Compose (`mongo:7` + `backend/Dockerfile`) with `SERVE_STATIC_DIST=true`.
- **Cloud Hosting:** MongoDB Atlas + FastAPI container (Render/Railway/Fly.io/Cloud Run) + static frontend (GitHub Pages/Vercel/Netlify).
- **Local Public Sharing:** `go-online.bat` or `npx --yes localtunnel --port 4000` (must be restarted if host process restarts).

---

## 16. Git History & Migration Status

Recent commits on `main`:
- `9b16adb` — `ci: enable GitHub Pages auto-configuration on deploy`
- `a89f66c` — `feat: index chapter tree, interactive Fig 1.3 tree, draggable phylogeny HUD, and live feeds`
- `c382a40` — `Phase 5: Full QA sign-off and updated README and database docs`
- `0dfe666` — `Phase 4: MLU-Explain Scrollytelling and CNN-Explainer Drill-Down Engine`
- `db927e1` — `Title: set browser tab title to How Life Evolves everywhere`

Uncommitted workspace enhancements verified with `npx tsc --noEmit` + `npm run build` (`vite v6.4.6`, exit `0`):
- **Cartographic Galápagos Map** (`src/components/visuals/galapagosMapData.ts` + `FutuymaVisuals.tsx`): Replaced sketch circles with real Wikimedia Commons + Natural Earth 50m WGS84 coastline polygons, graticule (`0° Equator`, `1°S`, `91°W`, `90°W`), `50 km` scale bar, north arrow, and non-overlapping labels.
- **Everyday Evolution Myth Buster** (`public/images/myths/antibiotic-resistance-plate.jpg`, `src/content/loader.ts`, `content/en/evolution-proof.json`, `content/bn/evolution-proof.json`, `src/components/EvolutionProofView.tsx`): Added scientifically accurate selective-filter explanation, 4 bilingual real-life case studies (MRSA/MDR-TB, Flu/WHO trees, Gros Michel/Cavendish bananas, Cancer clonal selection), peer-reviewed citations, and static Kirby–Bauer susceptibility plate photo.
