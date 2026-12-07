# How Life Evolves: Master Platform Transformation Plan

> **Non-Negotiable Home Page Rule:**
> The Home Page (`src/components/HomePage.tsx`) **ALWAYS starts at the very top with the live Natural Selection experience**. It is never hidden or pushed down behind onboarding popups, signup gates, or path-picker banners. All learning paths (Stage 0 Biology in 5 Minutes, Stage 1 Evolution Proof & Myth-Busters, Pillar 2 CS-to-Bioinformetrics Roadmap, and Pillar 3 Blog) sit cleanly below it or in dedicated top-bar routes.

---

## 1. Visual Plan Tree

### Platform Flow Tree

```mermaid
flowchart TD
    HOME["HOME PAGE (EN + বাংলা)\nALWAYS STARTS AT THE TOP WITH:\nLive Natural Selection Simulator & Evolution Hook"]

    HOME --> P1["PILLAR 1 (Priority #1): EVOLUTION FOR EVERYONE\nProve Evolution Is True · Fight Misinformation · Zero Bio Needed"]
    HOME --> P2["PILLAR 2 (Priority #2): CS -> DEEP EVOLUTION -> BIOINFORMETRICS\nComplete Engineering & Research Roadmap"]
    HOME --> P3["PILLAR 3 (Priority #3): EVIDENCE-BACKED SCIENCE BLOG\nBilingual Essays with Mandatory Numbered + Hyperlinked References"]

    P1 --> S0["STAGE 0: Biology in 5 Minutes (5 Everyday Ideas)\n1. Cells = Living Bricks\n2. DNA = 4-Letter Recipe Book\n3. Mutation = Copying Typos\n4. Natural Selection = Nature's Filter (links to Home Sim)\n5. Speciation = How 1 Language Splits Into 3"]
    S0 --> S1["STAGE 1: Why Evolution Is True & Essential to Life\n- Live Antibiotic Resistance Lab (why stopping meds breeds superbugs)\n- DNA Copy-Typo Ancestor Tree (CS git diff analogy)\n- 6 Pillars of Hard Proof (Real-time, DNA typos, Fossils, Body clues, Medicine, Islands)\n- Top 10 Evolution Myths Debunked (backed by real DOI papers)"]
    S1 --> HELP["Everywhere Learning Helpers\n- Depth Mode: Curious Beginner | CS / Student | Researcher\n- Click-to-Define EN + বাংলা Glossary (~120 terms)"]

    P2 --> V123["STAGE 2: Deep Evolution & Cellular Foundations\n- Vol 1: Molecular & DNA (5 Ch)\n- Vol 2: Evolution, Drift & Coalescent (5 Ch)\n- Vol 3: Cell Bioenergetics (5 Ch)\nCS Bridge: Bit flips, Markov chains, backward trees, hardware budgets"]
    V123 --> V4["STAGE 3: Computational Evolution & Bioinformatics\n- Vol 4: 10 Chapters + 10 Interactive Labs\nCS Bridge: DP alignment, k-mer hashing, De Bruijn graphs, HMMs"]
    V4 --> V5["STAGE 4: Bioinformetrics Mastery\n- Vol 5: 8 Chapters + 8 Interactive Labs\nCS Bridge: Search IR (BM25/TF-IDF), co-author networks, power laws, bursts"]
    V5 --> WB["STAGE 5: Live Bioinformetrics Research Workbench\n- Free no-key OpenAlex Live Literature API\n- Real publication growth, Bradford zones, h/g-index, burst & co-author charts\n- One-click CSV & BibTeX Export for CS Papers / Thesis"]

    P3 --> BLOGREAD["Public Magazine Reader\n- Series: Myth vs Science, Evolution in Real Life, CS Meets Bio, Paper Breakdowns\n- Numbered [1], [2] + Hyperlinked English References\n- Embeddable Interactive Labs inside articles\n- Optional EN / বাংলা Listen Mode"]
    P3 --> STUDIO["Google Docs Editorial Studio\n- Smart DOI Auto-Fill for References [1], [2]\n- Blogger Submit -> Admin Review Notes -> Approve & Publish\n- Reading Time Tracker, Stars, Likes, Comments"]

    S1 -. "Hooked and want deep science?" .-> V123

    ENGINE["PLATFORM ENGINE (Underneath Everything)\n- Clean Shareable URLs (/start, /proof, /myths, /roadmap, /workbench, /blog/:slug, /chapter/:id)\n- React.lazy() Code-Splitting (1.86 MB -> <350 kB fast mobile load)\n- Supabase Free Tier (Global Auth + Postgres RLS + Cloud Image Storage)"]
    HELP -.-> ENGINE
    WB -.-> ENGINE
    STUDIO -.-> ENGINE
```

### Page-by-Page Site Tree

```text
HOW LIFE EVOLVES (Bilingual: English + বাংলা)
│
├── 🏠 HOME PAGE (Starts immediately at the top with Live Natural Selection!)
│   ├── HERO & LIVE SIM: Interactive Natural Selection (Habitats, Mutations, Pure Drift)
│   └── Quick doorways below the Natural Selection fold:
│       ├── "New to biology? Learn the 5 basics in 5 min" ──► Stage 0 Starter
│       ├── "Why evolution is true (10 myths debunked)" ─────► Stage 1 Proof & Myths
│       └── "CS-to-Bioinformetrics Master Roadmap" ──────────► Stage 2–5 Roadmap
│
├── 🌱 PILLAR 1: EVOLUTION FOR EVERYONE (Priority #1)
│   ├── Stage 0 · Biology in 5 Minutes (Zero Latin Jargon)
│   │   ├── 1. Living Bricks (Cells)
│   │   ├── 2. 4-Letter Recipe Book (DNA & Genes)
│   │   ├── 3. Copying Typos (Random Mutations mini-sim)
│   │   ├── 4. Nature's Filter (Natural Selection — connects to Home Sim)
│   │   └── 5. Language Drift (Speciation & Branching Family Trees)
│   │
│   ├── Stage 1 · Why Evolution Is True & Indispensable
│   │   ├── 6 Pillars of Proof (Observed today, Shared DNA typos, Fossils, Body clues, Medicine, Islands)
│   │   ├── Top 10 Evolution Myths Debunked (EN + বাংলা + numbered hyperlinked DOI papers)
│   │   ├── New Lab A: Antibiotic Resistance Simulator (proving why medicine relies on evolution)
│   │   └── New Lab B: DNA Copy-Typo Ancestor Tree (git history of shared mutations)
│   │
│   └── Built-in Helpers (across chapters & blogs)
│       ├── 3-Tier Depth Switcher: [Curious Beginner] | [CS / Student] | [Researcher]
│       └── Click-to-Define Bilingual Glossary (~120 terms in EN + বাংলা)
│
├── 💻 PILLAR 2: CS → DEEP EVOLUTION → BIOINFORMETRICS ROADMAP (Priority #2)
│   ├── Interactive Master Roadmap (`src/components/CourseVisualMap.tsx`)
│   │   ├── Stage 2 · Vol 1–3: Molecular, Evolution & Cell (15 Ch · 15 Labs · CS analogies)
│   │   ├── Stage 3 · Vol 4: Bioinformatics Algorithms (10 Ch · 10 Labs · DP, Graphs, HMMs)
│   │   └── Stage 4 · Vol 5: Bioinformetrics Theory (8 Ch · 8 Labs · IR, Networks, Bursts)
│   │
│   └── Stage 5 · Live Bioinformetrics Research Workbench (Free OpenAlex API)
│       ├── Search any bio/evolution topic or researcher live
│       ├── Live Charts: Publication growth, Bradford zones, h/g-index, burst & co-author graphs
│       └── Export CSV & BibTeX for personal CS research papers
│
├── 📰 PILLAR 3: EVIDENCE-BACKED BIOLOGY BLOG (Priority #3)
│   ├── Reader Magazine (`src/components/BlogArchiveView.tsx`)
│   │   ├── Series: Myth vs Science · Evolution in Real Life · CS Meets Bio · Paper Breakdowns
│   │   ├── Numbered [1], [2] + Hyperlinked English References (no Bangla translation needed)
│   │   ├── Embeddable Interactive Labs inside posts
│   │   └── Optional EN / বাংলা Audio Listen Mode
│   │
│   └── Google Docs Editorial Studio (`src/components/AdminPanelView.tsx`)
│       ├── Smart DOI Auto-Fill for numbered Reference rows
│       ├── Insert Interactive Lab widget at cursor
│       └── Blogger Submit -> Admin Review Notes (`Revision Requested`) -> Approve & Publish
│
└── ⚙️ PLATFORM ENGINE
    ├── Clean Shareable URLs (`/start`, `/proof`, `/myths`, `/roadmap`, `/workbench`, `/blog/:slug`, `/chapter/:id`)
    ├── Bundle Code-Splitting via `React.lazy()` (1.86 MB -> <350 kB initial load)
    └── Supabase Free Tier (Global Auth, Postgres DB, Row-Level Security, Cloud Image Storage, Certificates)
```

---

## 2. Current Foundation & Structural Gaps

### Current Strengths
- **33 Bilingual Chapters (EN + বাংলা)** across 5 volumes (`Vol 1 Molecular`, `Vol 2 Evolution`, `Vol 3 Cell`, `Vol 4 Bioinformatics`, `Vol 5 Bioinformetrics`), 33 interactive labs, 66 custom SVG diagrams, KaTeX math, Python reference code, and 132 quiz questions.
- **Google Docs-Style Editorial Studio** (`src/components/AdminPanelView.tsx`) with mandatory numbered and hyperlinked English references plus a Blogger-to-Admin approval queue.
- **GitHub Pages Hosting** automated on `main`.

### 6 Structural Gaps to Bridge
1. **Non-bio intimidation**: Chapters display analogies, math derivations, and Python code at equal visual weight in `src/components/ChapterView.tsx`.
2. **Single-browser storage**: Accounts, submissions, comments, and study progress live in `localStorage` (`src/utils/authStorage.ts`) instead of a global database.
3. **State-only navigation**: `src/App.tsx` tracks pages in local React state rather than shareable URL routes.
4. **Simulated-only bioinformetrics**: Vol 5 labs use static toy datasets instead of live scientific literature data.
5. **Blog lacks magazine features**: No DOI auto-fill, inline embedded labs, editorial revision notes, author profiles, or audio listen mode.
6. **Heavy initial bundle**: All 33 chapters, 33 labs, and Bangla bundles load in one `1.86 MB` JS chunk.

---

## 3. Five-Step Execution Roadmap

| Build Step | Scope | Key Outcome |
| :--- | :--- | :--- |
| **Step 1** | **Pillar 1** (Stage 0 Zero-Bio 5-Min Starter + Stage 1 "Why Evolution Is True" Proof Wall & Top 10 Myths Debunked + Antibiotic Resistance & DNA Typo Labs + Beginner/CS/Researcher Depth Toggle + EN/BN Glossary) | Keeps Natural Selection first on the Home Page while making evolution crystal-clear and myth-proof for anyone without biology training. |
| **Step 2** | **Platform Engine Part A** (Real shareable URLs, GitHub Pages SPA routing, `React.lazy()` code-splitting `<350 kB`, OpenGraph/APA/BibTeX/RSS) | Instant mobile load speed and shareable links for every myth card, chapter, and blog article. |
| **Step 3** | **Pillar 2** (CS-to-Evolution-to-Bioinformetrics Master Roadmap upgrade + Live OpenAlex Bioinformetrics Research Workbench + DOI Auto-Fill in editor) | Gives CS students a clear deep-evolution -> bioinformatics -> live bioinformetrics research pipeline with real literature data. |
| **Step 4** | **Pillar 3 Upgrades** (Editorial blog categories, embeddable interactive labs inside blogs, `Revision Requested` feedback, author profiles, EN/BN audio listen mode) | Transforms the blog into an interactive public science publication. |
| **Step 5** | **Platform Engine Part B** (Supabase Auth + Postgres RLS tables `blog_posts`, `blog_references`, `blog_comments`, `blog_reactions`, `user_progress` + cloud image storage + Volume Certificates) | Unlocks real global multi-user publishing, discussions, and cross-device progress tracking. |
