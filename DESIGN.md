---
name: How Life Evolves — Clay & Pine Specimen Studio
description: Warm botanical limestone and forest-pine design system uniting a split natural selection cover, clean photography cards, and a split chapter workbench.
colors:
  bg-deep: "#e2d9cb"
  bg-page: "#efe9e0"
  bg-card: "#f8f5ef"
  bg-raised: "#e6dfd3"
  ink-primary: "#22261f"
  ink-secondary: "#43483e"
  ink-muted: "#5a5c53"
  accent: "#2e5b44"
  accent-ink: "#234935"
  on-accent: "#f8f5ef"
  inv-bg: "#181d17"
  inv-surface: "#22261f"
  inv-ink: "#efe9e0"
  inv-accent: "#54b986"
  semantic-pos: "#1f7a4c"
  semantic-neg: "#b91c1c"
  semantic-warn: "#9a5b07"
typography:
  display:
    fontFamily: "Host Grotesk, system-ui, sans-serif"
    fontSize: "3.125rem"
    fontWeight: 500
    lineHeight: 1.03
    letterSpacing: "-0.035em"
  display-md:
    fontFamily: "Host Grotesk, system-ui, sans-serif"
    fontSize: "2.375rem"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  section-heading:
    fontFamily: "Host Grotesk, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  heading:
    fontFamily: "Host Grotesk, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Host Grotesk, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  body-compact:
    fontFamily: "Host Grotesk, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  brand-label:
    fontFamily: "Host Grotesk, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "Host Grotesk, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "16px"
  hero: "20px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "8px"
    height: "40px"
    padding: "0 16px"
  button-hero:
    backgroundColor: "{colors.inv-accent}"
    textColor: "{colors.inv-bg}"
    rounded: "10px"
    height: "44px"
    padding: "0 20px"
---

# Design System — How Life Evolves

## Overview

**How Life Evolves** pairs a botanical natural-history monograph aesthetic (**Clay & Pine** light reading surface `#efe9e0` and **Obsidian Pine** dark specimen stage `#161915` / `#181d17`) with functional split workbenches. Display headlines, reading copy, and technical code share an aligned `1320px` outer grid (`page-wrap`) across the header, Home Hub, Course Roadmap, and Chapter Split Workbench.

## Colors

- **Light Ground Ramp:** `--bg-deep: #e2d9cb` (persistent sidebar rail), `--bg-page: #efe9e0` (page & top bar), `--bg-card: #f8f5ef` (primary reading cards), `--bg-raised: #e6dfd3` (open tonal panels & table segments).
- **Dark Specimen Mode:** `--bg-deep: #111411`, `--bg-page: #161915`, `--bg-card: #1d211b`, `--bg-raised: #242922`, `--inv-ink: #efe9e0`, `--accent: #54b986`.
- **Accessibility:** Primary ink (`#22261f` on `#efe9e0`, `#efe9e0` on `#161915`) exceeds `12:1` contrast; muted inks (`#5a5c53` light, `#98948a` dark) stay above `4.5:1`.

## Typography

- **Primary Sans & Display:** Self-hosted variable `@font-face` **`Host Grotesk`** (`400`, `500`, `600` in `src/assets/fonts/host-grotesk-*.woff2`).
- **Code & Tabular Telemetry:** `@fontsource/jetbrains-mono` paired with `font-variant-numeric: tabular-nums`.
- **Prose Measure:** Long-form reading sections enforce `65ch–68ch` line length and `1.65` line height with user-adjustable sizing (`14px–22px`).

## Layout

- **Shared Outer Grid:** `.page-wrap` (`max-width: 1320px`, horizontal padding `20px` -> `32px` -> `40px`) aligns TopBar, HomePage, CourseVisualMap, and ChapterView identically.
- **Home Cover (`viewMode = 'home'`):** No sidebar. Opens with a 12-column split hero pairing headline/actions (`lg:col-span-5`) with the live playable green-leaf Natural Selection arena (`lg:col-span-7`), followed by a `2×2` grid of pure 16:9 macro photography topic cards.
- **Chapter Workbench (`viewMode = 'chapter'`):** Collapsible `264px` Table of Contents sidebar plus an `xl` two-column split workbench (`minmax(0,1fr) minmax(440px,1.06fr)`) keeping chapter notes and math beside the sticky live simulation canvas, with an inline **Expand lab** toggle for full-width inspection.

## Elevation & Depth

- Rest cards are defined cleanly by `1px solid var(--hairline)` and tonal contrast rather than rest blur shadows (`--shadow-sm: none`).
- Linked cards lift `-2px` on fine-pointer hover (`180ms cubic-bezier(0.2, 0.8, 0.2, 1)`) with subtle `--shadow-hover` (`0 12px 26px -12px rgba(34, 38, 31, 0.16)`).
- Avoid nested card-in-card borders: inner groups use `.surface-tonal` (`background-color: var(--bg-raised)`) or open hairline dividers.

## Shapes

- Hero container: `20px` outer radius, inner stage `16px`.
- Primary cards and code blocks: `16px`.
- Controls, tabs, and tonal strips: `8px–12px`.

## Components

- **TopBar:** Sticky `60px` opaque ground header with inline `/` / `Ctrl+K` search popover, `Roadmap` toggle, chapter font-size stepper, and theme switch.
- **Topic Cards:** Unobstructed `16:9` photography (`transform: scale(1.03)` over `580ms` on hover) separated cleanly from typography below.
- **Interactive Sliders & Browser Surfaces:** Custom styled range thumbs, `--accent` `::selection` highlights, theme-aware custom scrollbars, and `2px` accent `:focus-visible` outlines.

## Do's and Don'ts

- **Do** keep pure macro photography free of gradient scrims or overlaid badges inside topic cards.
- **Do** preserve the sidebar-free Home Cover with Natural Selection playable above the fold.
- **Don't** place decorative kickers/eyebrows above `h1` headings or generic section numbers (`01`/`02`) above prose headings.
- **Don't** nest bordered cards inside bordered cards; step hierarchy with tonal backgrounds (`surface-tonal`) and hairlines.
