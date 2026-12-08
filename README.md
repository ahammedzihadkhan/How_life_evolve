# How Life Evolves (`প্রাণ কীভাবে বদলায়`)

An interactive bilingual (**English** / **বাংলা**) web platform for learning **molecular biology, evolution, cell bioenergetics, and bioinformatics algorithms** through live simulations, custom SVG diagrams, guided stories, and hands-on coding exercises.

## Books & Curriculum

The textbook library (`#/books`) is organized into **4 volumes**, **25 chapters**, **50 custom SVG diagrams** (analogy + mechanism per chapter), and **100 quiz questions**:

| Vol. | Track ID | Title | Chapters | Focus |
| :--- | :--- | :--- | :---: | :--- |
| V1 | `molbio` | **Molecular Biology, Mutations & Gene Logic** | 5 | DNA encoding, replication errors, DNA repair, gene logic/operons, splicing & jumping genes |
| V2 | `evolution` | **Evolutionary Genomics, Drift & Coalescent** | 5 | Wright-Fisher drift, backward coalescent trees, Tajima's D, molecular clocks, human evolution |
| V3 | `cellbio` | **Evolutionary Cell Biology & Drift-Barrier** | 5 | Cellular ATP bioenergetics, drift-barrier hypothesis, protein stability, endosymbiosis |
| V4 | `bioinformatics` | **Bioinformatics algorithms for DNA and proteins** | 10 | Dynamic programming alignment (NW/SW), BLAST seeding, Profile HMMs, De Bruijn graphs, BWT/FM-Index, UPGMA/Neighbor-Joining, RNA/protein folding |

## Key Features

- **Books Library (`#/books`) & Focused Reading Mode (`#/chapter/:id`):** Browse and search across all textbook volumes with completion tracking and expandable chapter drawers. While reading a book, the sidebar (`SidebarToc`) displays only the active book and its chapters.
- **Interactive Evolution & Bioinformatics Labs:** Hands-on simulations inside chapters and dedicated hubs, including Wright-Fisher selection/drift, Richard Lenski's 75,000-generation LTEE flask explorer, antibiotic resistance dynamics, shared DNA copy-typos, primate phylogeny, OneZoom Tree of Life modal, and interactive bioinformatics algorithm visualizers.
- **Structured Learning Pathways:**
  - **Evolution 101 (`#/evo101`)** & **The Tree Room (`#/treeroom`)** for tree-reading fundamentals and common misconceptions.
  - **Teach & Learn (`#/teach`)**, **Proof & 10 Myths (`#/proof`)**, and **CS-to-Bioinformatics Roadmap (`#/roadmap`)**.
  - **EvoCommons (`#/commons`)** & **Evolution Blog + Bioinformatics Archive (`#/blog`)** with interactive labs, citations, Bangla/English TTS reader support, and role-based authoring (`#/write`, `#/admin`).
- **Dynamic Node + SQLite Backend (`server/`):** Serves built static assets (`dist/`) alongside a REST API for authentication, progress/reading-time sync, quizzes, comments, reactions, polls, uploads, and blog/chapter management.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 4, KaTeX, Lucide Icons
- **Backend:** Node.js HTTP server (`node:http`) with built-in SQLite (`node:sqlite`), HMAC-signed session tokens, and automatic idempotent seeding (`server/seed.mjs`)
- **Localization:** Full English and Bengali (`content/en/`, `content/bn/`, `src/data/bn/`) with Bengali TTS pronunciation rules

## Project Structure

```text
content/
  en/ & bn/          # Bilingual JSON bundles (curriculum guides, glossary, social feed, meme commons)
src/
  components/        # Views (HomePage, BooksLibraryView, ChapterView, BlogArchiveView, etc.), labs/, visuals/
  data/              # TypeScript chapter & track definitions (molbio, evolution, cellbio, bioinformatics, bn/)
  db/                # API client, Supabase optional client, and repository helpers
  utils/             # Hash router, storage, citation formatters, Bangla TTS engine
server/
  index.mjs          # HTTP server + REST API + static file server (port 4000 by default)
  db.mjs             # SQLite schema & migrations
  seed.mjs           # Initial tracks, chapters, demo profiles, blogs, and commons posts
public/              # Static images, specimen thumbnails, and GitHub Pages 404 fallback
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Development Mode (Vite + API Server)

Run the API server in one terminal and the Vite dev server (proxies `/api` and `/uploads` to `http://127.0.0.1:4000`) in another:

```bash
npm run server
npm run dev
```

### 3. Typecheck & Production Build

```bash
npm run typecheck
npm run build
```

Optional SSR bundle check:

```bash
npx vite build --ssr src/main.tsx --outDir dist-ssr
```

### 4. Production Server (Static `dist/` + SQLite API)

After `npm run build`, start the Node server:

```bash
npm start
```

By default, the server listens at `http://127.0.0.1:4000` (or `0.0.0.0:$PORT` when `PORT` is set). To re-seed the SQLite database manually:

```bash
npm run db:seed
```
