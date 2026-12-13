# How Life Evolves — Master Re-Architecture & Cinematic UI Plan

> **Scope:** Evolve the React 19 + TypeScript + Vite 6 bilingual (`EN` / `বাংলা`) platform while preserving all **4 volumes, 25 chapters, 30 interactive labs, 50 custom SVG diagrams, and 100 quizzes**. Rebuild the visual shell and chapter reader into a **Cinematic UI 2.0** experience combining **MLU-Explain scrollytelling** with **CNN-Explainer interactive drill-down**—with equal flagship focus on **Evolution** and **Bioinformatics**—backed by a portable **Python FastAPI + MongoDB Atlas** server with real scientific compute (`Biopython`, `NumPy`, `SciPy`).

---

## 1. Cinematic UI 2.0 Creative Direction (6-Axis System)

| Axis | Decision |
| :--- | :--- |
| **1. Physical Media Premise** | **Natural-History Optical Specimen Plate & Precision Instrument Bench.** Archival warm paper (`#f6f3ec` light) and obsidian microscopy slate (`#0d1117` dark), calibrated emerald-teal optical reticle (`#0f766e`), amber fossil accent (`#b45309`), and 1px registration hairlines. |
| **2. Type–Subject Z-Depth Grammar** | Editorial display typography (`Newsreader` / `Host Grotesk` + `Kalpurush` for Bangla, `JetBrains Mono` for formulas, DNA bases, and coordinates) anchored alongside live interactive subjects across L1–L2 depth planes. |
| **3. Lighting as Layout** | Subtle L0–L3 surface elevation and specular hairlines replace repetitive borders, keeping reading columns calm and interactive benches distinct. |
| **4. 1-Second Poster Rule** | First paint on desktop and mobile (`390px`) immediately communicates the dual thesis (**Evolution in Living Populations** and **Algorithms Inside Genomes**) via a live visual anchor. |
| **5. 1-Beat Tactile Payoff** | Changing a selection coefficient `s`, clicking a phylogenetic/coalescent node, or clicking a Needleman-Wunsch cell updates plots, highlights parent derivations, and reveals live equations on the next paint. |
| **6. Cinematic Pacing & Kinetic Rhythm** | **Hook → Opening → Held Scrollytelling Development → Sharp Cut → Interactive Payoff**, driven via `IntersectionObserver` + `requestAnimationFrame` CSS vars and honoring `prefers-reduced-motion`. |

---

## 2. Dual-Explainer Frontend Architecture (MLU-Explain × CNN-Explainer)

- **MLU-Explain Scrollytelling (`src/components/explainer/ScrollyStage.tsx`):** Two-column chapter flow (`~44%` scrollable narrative beats + `~56%` sticky interactive canvas) morphing cleanly as the reader moves through Intuition → Mechanism → Math → Evidence, collapsing cleanly on phones.
- **CNN-Explainer Interactive Drill-Down (`src/components/explainer/DrilldownInspector.tsx`):**
  - **Evolution Labs:** Click generations in Wright-Fisher for exact binomial sampling variance $p(1-p)/2N_e$; click coalescent nodes for $E[T_k] = \frac{4N_e}{k(k-1)}$ and Tajima's $D$ terms; click primate tree divergences for Ma dates and `2q13`/`GULO` molecular evidence; inspect LTEE Gen 31,500 `Cit+` duplication mechanics.
  - **Bioinformatics Labs:** Click DP cells $(i,j)$ in NW/SW/BLOSUM62 to highlight the 3 parent candidates (`diag`, `up`, `left`) with exact $\max(\cdot)$ math; inspect Viterbi state transitions, BLAST $E$-values, BWT LF-mapping steps, and Neighbor-Joining $Q(i,j)$ merges.
- **Navigation & Focused Reading:** Dedicated `#/books` library page alongside the focused active-book-only reading sidebar (`SidebarToc.tsx`).

---

## 3. Backend Architecture — Python FastAPI + MongoDB Atlas

```text
backend/
├── pyproject.toml              # FastAPI, Uvicorn, PyMongo, Pydantic v2, PyJWT, Argon2, Biopython, NumPy, SciPy
├── Dockerfile                  # Portable slim Python 3.13 container
├── .env.example                # MONGODB_URI, USE_MOCK_DB, JWT_SECRET, CORS_ORIGINS, SERVE_STATIC_DIST
└── app/
    ├── main.py                 # FastAPI factory, CORS, lifespan seeding, optional static dist/ mount
    ├── config.py                 # Pydantic BaseSettings
    ├── db/                     # MongoDB client, unique compound indexes, idempotent seeder
    ├── core/                   # Argon2 security, JWT tokens, RBAC dependencies, portable media storage
    ├── routers/                # health, auth, curriculum, progress, blogs, commons, social, uploads, compute
    └── compute/                # Phase 2: evolution.py (NumPy/Biopython) + bioinfo.py (DP, HMM, BWT, NJ)
```

### API Parity + Scientific Compute
- **100% API Parity** with [src/db/apiClient.ts](file:///c:/Users/zihad/Downloads/bio-informetrics/src/db/apiClient.ts) (`/api/health`, `/api/auth/*`, `/api/profiles`, `/api/curriculum`, `/api/chapters/*`, `/api/progress`, `/api/reading-time`, `/api/blogs/*`, `/api/commons/*`, `/api/uploads`, `/uploads/*`, `/api/engagements`, `/api/reactions/*`, `/api/comments`, `/api/follows/*`, `/api/polls/*`, `/api/stories/*`).
- **Phase 2 Scientific Compute (`/api/compute/*`):**
  - `/api/compute/evolution/*`: `wright-fisher`, `coalescent`, `ltee`, `phylo-clock`
  - `/api/compute/bioinfo/*`: `align` (with BLOSUM62 + parent cell provenance), `blast-seed`, `hmm-viterbi`, `debruijn`, `bwt`, `tree`

---

## 4. Phased Implementation Roadmap

1. **Phase 1 — Python FastAPI + MongoDB Atlas Foundation:** Seed exporter, `backend/` FastAPI parity server, `docker-compose.yml` (local MongoDB + API), `mongomock` test harness, `pytest` parity suite. *(Keep `server/` untouched until Phase 1–2 verify parity.)*
2. **Phase 2 — Scientific Compute Engine (`Biopython`, `NumPy`, `SciPy`):** Evolution & Bioinformatics compute endpoints + unit verification + frontend `computeClient.ts` with offline fallback.
3. **Phase 3 — Cinematic UI 2.0 Shell & Dual-Focus Home Redesign:** Optical Specimen tokens, Evolution + Bioinformatics hero stage, streamlined chrome.
4. **Phase 4 — MLU-Explain Scrollytelling & CNN-Explainer Drill-Down:** `ScrollyStage`, `DrilldownInspector`, upgraded `ChapterView` & flagship Evolution/Bioinformatics labs.
5. **Phase 5 — Full QA, Legacy Server Removal & Release:** Full test/build/SSR/Playwright audit across desktop, tablet, and mobile in `EN` & `বাংলা`.
