# How Life Evolves (`প্রাণ কীভাবে বদলায়`)

An interactive bilingual (**English** / **বাংলা**) learning platform for **Evolutionary Biology, Molecular Biology, Cell Bioenergetics, and Bioinformatics Algorithms** built around MLU-Explain-style sticky scrollytelling, CNN-Explainer click-to-inspect math, live interactive simulations, and a **Python FastAPI + PostgreSQL** backend.

## Books & Curriculum

The textbook library (`#/books`) covers **4 volumes**, **25 chapters**, **50 custom SVG diagrams** (analogy + mechanism per chapter), and **100 quiz questions**:

| Vol. | Track ID | Title | Chapters | Focus |
| :--- | :--- | :--- | :---: | :--- |
| V1 | `molbio` | **Molecular Biology, Mutations & Gene Logic** | 5 | DNA encoding, replication errors, DNA repair, gene logic/operons, splicing & jumping genes |
| V2 | `evolution` | **Evolutionary Genomics, Drift & Coalescent** | 5 | Wright-Fisher selection/drift, Kingman coalescent trees, Tajima's D, molecular clocks, human evolution |
| V3 | `cellbio` | **Evolutionary Cell Biology & Drift-Barrier** | 5 | Cellular ATP bioenergetics, drift-barrier hypothesis, protein stability, endosymbiosis |
| V4 | `bioinformatics` | **Bioinformatics algorithms for DNA and proteins** | 10 | Dynamic programming alignment (NW/SW), BLAST seeding, Profile HMMs, De Bruijn graphs, BWT/FM-Index, UPGMA/Neighbor-Joining, RNA/protein folding |

**Evolution 101** (`#/evo101`) is a beginner course of 10 lessons with playable diagrams, key words and a short quiz each. It uses the same sidebar as the books. The text is in `content/{en,bn}/evo101-course.json` and the diagrams are in `src/components/diagrams/`. The **Myth Buster** (`#/proof/myths`) asks a question about each of 10 myths and reuses the same diagrams.

**Outside material:** blog posts marked "eLife digest" are reprinted under CC BY 4.0 or CC0 with author, link and licence on the page (`src/data/openDigests.json`). The Bangla versions are shortened translations made for this site. Photos in `public/images/open/` come from Wikimedia Commons and eLife, with credits shown under each picture.

## Key Features (Phases 1–5)

- **Dual-Flagship Home Bench (`#/`):** Instant switcher between the live **Evolution Bench** (`WrightFisherLab`) and the **Bioinformatics Bench** (`MiniAlignmentBench` real-time Needleman-Wunsch DNA aligner), paired with equal-weight **Evolution** and **Bioinformatics** pillar cards.
- **MLU-Explain Scrollytelling & CNN-Explainer Drilldown (`#/chapter/:id`):**
  - Every chapter opens with a sticky-visual `ScrollyStage` walkthrough (`IntersectionObserver` scroll-tracking + step controls) transitioning dynamically between `AnalogyDiagram` and `MechanismDiagram`.
  - Clickable formula cards and interactive lab cells (`GlobalAlignmentLab` receptive-field DP cells, `WrightFisherLab` Kimura diffusion inspector, `CoalescentTreeLab` clickable internal tree nodes) open `DrilldownInspector` with KaTeX equations and optional **FastAPI Python Verified** live compute.
- **Books Library & Focused Sidebar (`#/books`):** Browse, search, and filter all 4 textbook volumes. Inside a chapter, `SidebarToc` displays only the active book's chapters with a gliding edge collapse toggle.
- **Interactive Gossip Story Pages (`#/gossip/:topicId`):** Clicking any of the 6 telemetry or selection-step cards below the Natural Selection Beetle Arena opens a bilingual narrative explainer connecting the simulation to real-world biological case studies.
- **Learning Hubs & Community (`#/evo101`, `#/treeroom`, `#/teach`, `#/proof`, `#/roadmap`, `#/commons`, `#/blog`, `#/auth`):**
  - Curated curricula, OneZoom Tree of Life modal, 10 Myths debunked, EvoCommons memes/reels, border-to-border essays with embedded interactive labs (`[lab:...]`), compact collapsible footer, and Profile/About (`#/auth`).
- **Typography & Bilingual Themes:** **Arial** everywhere with 1.5 line spacing, and **Kalpurush** for বাংলা letters (Arial has none), across Warm Archival Vellum (light), Obsidian Microscopy (dark), and `prefers-reduced-motion`.

## Portable Architecture & Compute Backend

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 4, KaTeX, Lucide Icons (`src/db/computeClient.ts` connects to `/api/compute/*` with seamless offline client fallback).
- **Backend (`backend/`):** Python FastAPI, SQLAlchemy 2, Alembic, PostgreSQL 16 and Redis (rate limits and cache). Supabase is optional and used for sign-in only.
- **No backend?** The static build (GitHub Pages) still works; profiles, progress and posts then stay in the visitor's browser.
- **10 Server-Side Scientific Compute Endpoints (`backend/app/routers/compute.py`):**
  - Evolution (`/api/compute/evolution/*`): `wright-fisher`, `coalescent`, `ltee`, `phylo-clock`
  - Bioinformatics (`/api/compute/bioinfo/*`): `align`, `blast-seed`, `hmm-viterbi`, `debruijn`, `bwt`, `tree`

## Project Structure

```text
backend/
  app/
    compute/         # Python/NumPy evolution & bioinformatics solvers (evolution.py, bioinfo.py)
    core/            # Security, JWT tokens & Argon2 password hashing
    db/              # PostgreSQL engine, roadmap sync & starter-content import
    routers/         # FastAPI routers (auth, profiles, posts, blogs, community, papers, compute, ...)
  seed_data/         # Deterministic seed snapshot (snapshot.json)
  tests/             # Pytest suites (phases 1-5, community, compute)
content/
  en/ & bn/          # Bilingual JSON bundles
src/
  components/        # Views, ScrollyStage, DrilldownInspector, EvolutionGossipView, labs/, visuals/
  data/              # Static chapter & track definitions + evolutionGossipStories.ts
  db/                # apiClient.ts, computeClient.ts, optional supabaseClient.ts (sign-in only)
  utils/             # Hash router, storage, citation formatters, Bangla TTS engine
docker-compose.yml   # PostgreSQL 16 + Redis + FastAPI stack
```

## Getting Started

### Local development

```bash
# 1. Database and cache
docker compose up -d postgres redis

# 2. Backend on port 4000 (copy backend/.env.example to backend/.env first)
cd backend
pip install -e ".[compute,dev]"
alembic upgrade head
python -m app.db.sync_roadmaps
uvicorn app.main:app --host 127.0.0.1 --port 4000

# 3. Frontend, in a second terminal
npm install
npm run dev
```

On Windows with the portable binaries in `backend/bin`, `go-online.bat` starts everything and opens a public Cloudflare tunnel.

### Put it online

**Full site (accounts, comments, posts).** You need a Linux server with Docker and a domain that points to it.

```bash
cp .env.production.example .env.production   # fill in the domain and two secrets
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

This builds the site, prepares the database, adds the starter posts on the first start and gets an HTTPS certificate. Hosts that build a Dockerfile from GitHub also work: use `backend/Dockerfile` with the repository root as the build folder, and set `APP_ENV=production`, `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET` and `CORS_ORIGINS`.

**Make yourself admin.** Register on the site first, then run:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec postgres \
  psql -U postgres -d howlifeevolves -c "UPDATE profiles SET role = 'admin' WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.org')"
```

**Back up** the `postgres_data` and `uploads` volumes.

**Reading site only.** Pushing to `main` publishes the static version to GitHub Pages. It has no shared accounts or comments.

**Textbook files.** `public/books` holds scans and full text from a copyrighted textbook. Git and Docker both skip it, and the site works without it. Publish it only with the publisher's permission.

### Verification & Release Checks

```bash
# Backend tests. The live suites write rows, so give them a separate, migrated and seeded
# database (see .github/workflows/ci.yml); without TEST_DATABASE_URL they are skipped.
cd backend
TEST_DATABASE_URL=postgresql+psycopg://postgres:postgres@127.0.0.1:5432/howlifeevolves_test pytest -q
cd ..

# Frontend TypeScript check, production build & SSR verification
npm run typecheck
npm test            # diagram maths, and English/Bangla lessons line up
npm run build
npx vite build --ssr src/main.tsx --outDir dist-ssr
```
