# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyday curious learners and computer science students starting from zero biology background who want plain-English intuition, live visual simulations, mathematical rigor, runnable Python code, and interactive verification across evolution, molecular/cell biology, bioinformatics algorithms, and bioinformetrics research metrics.

## Product Purpose

**How Life Evolves** turns abstract evolutionary biology, molecular machinery, sequence algorithms, and scientific citation analytics into interactive mechanisms users can manipulate directly before reading equations or code. Success means a visitor immediately grasps how evolution works on the opening screen through a live green-leaf natural selection simulation, explores topics effortlessly via focused topic cards, and learns through a split workbench inside chapters where plain-language explanation sits alongside the interactive simulation.

## Positioning

Unlike static biology textbooks or equation-heavy bioinformatics notes, every chapter pairs plain-English intuition, real-time HTML5 Canvas / SVG simulations, visual concept breakdowns, KaTeX math formulations, Python implementations, and instant-feedback multiple-choice checks—ordered biology-first from molecules and evolution to cell energy, DNA algorithms, and research metrics.

## Operating Context

- **Home Hub (`viewMode = 'home'`):** No persistent sidebar. Opens immediately with a split hero pairing a concise Natural Selection cover narrative on the left and the live playable green-leaf beetle selection arena on the right, followed by four illustrated topic cards (Understanding Biology, Understanding Evolution, Bioinformetrics, Bioinformatics Algorithms) and a subtle entry to the 33-chapter roadmap.
- **Course Roadmap (`viewMode = 'map'`):** Interactive topological node map across all 5 volumes and 33 chapters grouped by foundational, intermediate, and advanced mastery tiers.
- **Chapter Split Workbench (`viewMode = 'chapter'`):** Collapsible sidebar Table of Contents for navigation across the 5 volumes, paired on wide screens (`xl+`) with a split workbench keeping chapter story, analogies, video companions, formulas, and breakdowns alongside the pinned live simulation lab, followed by Python reference code and quizzes.

## Capabilities and Constraints

- Preserve all 5 volumes (`molbio`, `evolution`, `cellbio`, `bioinformatics`, `bioinformetrics`), 33 chapters, 33 interactive lab components, 66 custom SVGs, and 132 MCQs with client-side localStorage persistence (`completedChapters`, `bookmarks`, `quizScores`, `theme`, `fontSize`).
- Keep SSR compatibility (`renderToString` without browser globals crashed during SSR).
- Preserve everyday accessible language (`How Life Evolves`) without academic jargon gatekeeping.
- Home page must keep zero sidebar and show topic thumbnails + short descriptions rather than dumping the entire 33-chapter syllabus inline.
- Light and dark reading themes must remain supported and legible across prose, math formulas, SVGs, canvases, and code blocks.

## Brand Commitments

- **Title:** How Life Evolves — Interactive Hub for Evolution, Biology & Science Research
- **Primary Visual Cover:** Natural Selection live beetle camouflage simulation on a veined green leaf with toggleable Dry Sand habitat, paired with `public/thumb-evolution.jpg` (`Evolution`), `public/thumb-biology.jpg` (`Biology`), `public/thumb-bioinformetrics.jpg` (`Bioinformetrics`), and `public/thumb-algorithms.jpg` (`Bioinformatics Algorithms`).
- **Companion Media:** Stated Clearly Natural Selection YouTube embed (`0SCjhI86grU`) inside `evo-ch1`.

## Evidence on Hand

- 33 chapter datasets across `src/data/` and 33 interactive lab modules across `src/components/labs/`.
- 5 macro studio photography assets in `public/`: `hero-specimen.jpg`, `thumb-biology.jpg`, `thumb-evolution.jpg`, `thumb-bioinformetrics.jpg`, `thumb-algorithms.jpg`.

## Product Principles

1. **Mechanism before jargon:** Let the simulation reveal the rule before naming technical terms.
2. **Everyday reader respect:** Keep prose welcoming, clear, and readable at `65ch–75ch` measure.
3. **Calm reading column, live workbench:** Separate narrative comprehension from active control manipulation cleanly on wide screens without cramping interactive canvases.
4. **Honest hierarchy:** Avoid redundant card-in-card clutter, decorative badges, or distracting chrome inside study spaces.
