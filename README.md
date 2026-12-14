# How Life Evolves (`প্রাণ কীভাবে বদলায়`)

An interactive bilingual (**English** / **বাংলা**) learning platform for **Evolutionary Biology, Molecular Biology, Cell Bioenergetics, and Bioinformatics Algorithms** built around MLU-Explain-style sticky scrollytelling, CNN-Explainer click-to-inspect math, live interactive simulations, and a portable **Python FastAPI + MongoDB** compute backend.

## Books & Curriculum

The textbook library (`#/books`) covers **4 volumes**, **25 chapters**, **50 custom SVG diagrams** (analogy + mechanism per chapter), and **100 quiz questions**:

| Vol. | Track ID | Title | Chapters | Focus |
| :--- | :--- | :--- | :---: | :--- |
| V1 | `molbio` | **Molecular Biology, Mutations & Gene Logic** | 5 | DNA encoding, replication errors, DNA repair, gene logic/operons, splicing & jumping genes |
| V2 | `evolution` | **Evolutionary Genomics, Drift & Coalescent** | 5 | Wright-Fisher selection/drift, Kingman coalescent trees, Tajima's D, molecular clocks, human evolution |
| V3 | `cellbio` | **Evolutionary Cell Biology & Drift-Barrier** | 5 | Cellular ATP bioenergetics, drift-barrier hypothesis, protein stability, endosymbiosis |
| V4 | `bioinformatics` | **Bioinformatics algorithms for DNA and proteins** | 10 | Dynamic programming alignment (NW/SW), BLAST seeding, Profile HMMs, De Bruijn graphs, BWT/FM-Index, UPGMA/Neighbor-Joining, RNA/protein folding |

## Key Features (Phases 1–5)

- **Dual-Flagship Home Bench (`#/`):** Instant switcher between the live **Evolution Bench** (`WrightFisherLab`) and the **Bioinformatics Bench** (`MiniAlignmentBench` real-time Needleman-Wunsch DNA aligner), paired with equal-weight **Evolution** and **Bioinformatics** pillar cards.
- **MLU-Explain Scrollytelling & CNN-Explainer Drilldown (`#/chapter/:id`):**
  - Every chapter opens with a sticky-visual `ScrollyStage` walkthrough (`IntersectionObserver` scroll-tracking + step controls) transitioning dynamically between `AnalogyDiagram` and `MechanismDiagram`.
  - Clickable formula cards and interactive lab cells (`GlobalAlignmentLab` receptive-field DP cells, `WrightFisherLab` Kimura diffusion inspector, `CoalescentTreeLab` clickable internal tree nodes) open `DrilldownInspector` with Cambria Math / KaTeX equations and optional **FastAPI Python Verified** live compute.
- **Books Library & Focused Sidebar (`#/books`):** Browse, search, and filter all 4 textbook volumes. Inside a chapter, `SidebarToc` displays only the active book's chapters with a gliding edge collapse toggle.
- **Interactive Gossip Story Pages (`#/gossip/:topicId`):** Clicking any of the 6 telemetry or selection-step cards below the Natural Selection Beetle Arena opens a bilingual narrative explainer connecting the simulation to real-world biological case studies.
- **Learning Hubs & Community (`#/evo101`, `#/treeroom`, `#/teach`, `#/proof`, `#/roadmap`, `#/commons`, `#/blog`, `#/auth`):**
  - Curated curricula, OneZoom Tree of Life modal, 10 Myths debunked, EvoCommons memes/reels, border-to-border essays with embedded interactive labs (`[lab:...]`), compact collapsible footer, and Profile/About (`#/auth`).
- **Typography & Bilingual Themes:** Strict **Times New Roman** (headings & justified `.prose-reading` prose), **Arial** (UI controls & numeric readouts), **Cambria Math** (math equations only), and **Kalpurush** (বাংলা Unicode), across Warm Archival Vellum (light), Obsidian Microscopy (dark), and `prefers-reduced-motion`.

## Portable Architecture & Compute Backend

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 4, KaTeX, Lucide Icons (`src/db/computeClient.ts` connects to `/api/compute/*` with seamless offline client fallback).
- **Primary Backend (`backend/`):** Python FastAPI + MongoDB (`pymongo`, `pydantic`, `argon2-cffi`, `pyjwt`, optional `numpy`/`scipy`/`biopython`) with `mongomock://` zero-dependency test mode and `docker-compose.yml` portability.
- **10 Server-Side Scientific Compute Endpoints (`backend/app/routers/compute.py`):**
  - Evolution (`/api/compute/evolution/*`): `wright-fisher`, `coalescent`, `ltee`, `phylo-clock`
  - Bioinformatics (`/api/compute/bioinfo/*`): `align`, `blast-seed`, `hmm-viterbi`, `debruijn`, `bwt`, `tree`
- **Legacy Server (`server/`):** Preserved alongside `backend/` during transition (`node:http` + `node:sqlite`).

## Project Structure

```text
backend/
  app/
    compute/         # Python/NumPy evolution & bioinformatics solvers (evolution.py, bioinfo.py)
    core/            # Security, JWT tokens & Argon2 password hashing
    db/              # MongoDB client, 12-collection index bootstrap & snapshot seeding
    routers/         # FastAPI routers (auth, curriculum, progress, blogs, commons, social, uploads, compute)
  seed_data/         # Deterministic seed snapshot (snapshot.json)
  tests/             # Pytest parity & compute suites (test_api_parity.py, test_compute.py)
content/
  en/ & bn/          # Bilingual JSON bundles
src/
  components/        # Views, ScrollyStage, DrilldownInspector, EvolutionGossipView, labs/, visuals/
  data/              # Static chapter & track definitions + evolutionGossipStories.ts
  db/                # apiClient.ts, computeClient.ts, optional supabaseClient.ts, repository.ts
  utils/             # Hash router, storage, citation formatters, Bangla TTS engine
server/              # Legacy Node + SQLite API & static server (port 4000)
docker-compose.yml   # Portable MongoDB 7 + FastAPI backend stack
```

## Getting Started

### Option A: Portable Python FastAPI + MongoDB Stack (Docker)

```bash
docker compose up --build
```

Starts MongoDB (`27017`) and FastAPI (`4000`), automatically seeding collections from `backend/seed_data/snapshot.json`.

### Option B: Local Development (Frontend + Python Backend or Node Backend)

```bash
# 1. Install frontend dependencies & run Vite dev server
npm install
npm run dev

# 2. Run Python FastAPI backend in mock-DB or local MongoDB mode
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 4000
```

Or run the legacy Node + SQLite server on port `4000`:

```bash
npm run server
```

### Verification & Release Checks

```bash
# Backend API parity + scientific compute tests (uses mongomock)
pytest backend/tests -q

# Frontend TypeScript check, production build & SSR verification
npm run typecheck
npm run build
npx vite build --ssr src/main.tsx --outDir dist-ssr
```
