import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Image as ImageIcon,
  Layers,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  AnimatedGalapagosIslandDiagram,
  AnimatedInheritanceDiagram,
  AnimatedLamarckVsDarwinDiagram,
  AnimatedModernSynthesisDiagram,
  AnimatedProximateUltimateDiagram,
  AnimatedSarsEvolutionDiagram,
} from './visuals/FutuymaVisuals';

export interface FullTextSourceConfig {
  bookSlug: string;
  markdownAssetUrl: string;
  assetBaseUrl: string;
  pdfPages: [number, number];
  words: number;
  authors: string;
  edition: string;
}

interface VisualMeta {
  id: string;
  order: number;
  section: string;
  page: number;
  category: string;
  position: string;
  path: string;
}

type DocNode =
  | { kind: 'page'; page: number }
  | { kind: 'unit'; text: string }
  | { kind: 'title'; text: string; subtitle?: string }
  | { kind: 'h2'; id: string; sectionKey: string; text: string }
  | { kind: 'h3'; text: string; isBox?: boolean }
  | { kind: 'sectionHead'; id: string; text: string }
  | { kind: 'objectives'; label: string; items: string[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'paragraph'; text: string }
  | { kind: 'divider' }
  | {
      kind: 'visual';
      meta: VisualMeta;
      heading: string;
      description: string;
      labels: string[];
      subPhotos: Array<{ label: string; path: string }>;
      credits: string;
    }
  | { kind: 'animated'; animId: 'sars' | 'proximate' | 'galapagos' | 'lamarck' | 'inheritance' | 'synthesis' };

function renderInlineText(
  text: string,
  onJumpFigure: (figId: string) => void
): ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|\[[0-9,\s]+\]|\bFIGURE\s+1\.\d+\b|\bFigure\s+1\.\d+\b)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[var(--ink-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (/^\[[0-9,\s]+\]$/.test(part)) {
      return (
        <span
          key={idx}
          className="mx-0.5 inline-block rounded bg-[var(--accent-soft)] px-1 font-math text-[11px] text-[var(--accent-ink)]"
        >
          {part}
        </span>
      );
    }
    const figMatch = /^(?:FIGURE|Figure)\s+1\.(\d+)$/.exec(part);
    if (figMatch) {
      const figId = `figure-1-${figMatch[1]}`;
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onJumpFigure(figId)}
          className="mx-0.5 inline-flex items-center rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-code text-[11px] font-medium text-[var(--accent-ink)] hover:underline"
        >
          {part}
        </button>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function parseBookMarkdown(markdown: string): {
  nodes: DocNode[];
  toc: Array<{ id: string; label: string }>;
} {
  const lines = markdown
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\uFFFD]/g, '')
    .split('\n');
  const nodes: DocNode[] = [];
  const toc: Array<{ id: string; label: string }> = [];
  let currentSection = '';
  const injectedAnims = new Set<string>();

  const maybeInjectAnimationBeforeNext = (nextSectionKey: string) => {
    if (currentSection === '1.1' && nextSectionKey !== '1.1' && !injectedAnims.has('sars')) {
      injectedAnims.add('sars');
      nodes.push({ kind: 'animated', animId: 'sars' });
    }
    if (currentSection === '1.2' && nextSectionKey !== '1.2' && !injectedAnims.has('proximate')) {
      injectedAnims.add('proximate');
      nodes.push({ kind: 'animated', animId: 'proximate' });
    }
    if (currentSection === '1.4' && nextSectionKey !== '1.4' && !injectedAnims.has('lamarck')) {
      injectedAnims.add('lamarck');
      nodes.push({ kind: 'animated', animId: 'lamarck' });
    }
    if (currentSection === '1.5' && nextSectionKey !== '1.5' && !injectedAnims.has('inheritance')) {
      injectedAnims.add('inheritance');
      nodes.push({ kind: 'animated', animId: 'inheritance' });
    }
    if (currentSection === '1.6' && nextSectionKey !== '1.6' && !injectedAnims.has('synthesis')) {
      injectedAnims.add('synthesis');
      nodes.push({ kind: 'animated', animId: 'synthesis' });
    }
  };

  let i = 0;
  let seenTopUnit = false;
  let seenMainTitle = false;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    // Page marker
    const pageMatch = /^<!--\s*Page\s+(\d+)\s*-->$/.exec(line);
    if (pageMatch) {
      nodes.push({ kind: 'page', page: Number(pageMatch[1]) });
      i++;
      continue;
    }

    // Explicit inline animated diagram marker
    const animMatch = /^<!--\s*animated:\s*(sars|proximate|galapagos|lamarck|inheritance|synthesis)\s*-->$/.exec(line);
    if (animMatch) {
      nodes.push({
        kind: 'animated',
        animId: animMatch[1] as 'sars' | 'proximate' | 'galapagos' | 'lamarck' | 'inheritance' | 'synthesis',
      });
      injectedAnims.add(animMatch[1]);
      i++;
      continue;
    }

    // Visual marker + blockquote block
    const visualMatch = /^<!--\s*visual:\s*(\{.*\})\s*-->$/.exec(line);
    if (visualMatch) {
      let meta: VisualMeta = {
        id: `visual-${i}`,
        order: 0,
        section: currentSection,
        page: 0,
        category: 'figure',
        position: 'center',
        path: '',
      };
      try {
        meta = JSON.parse(visualMatch[1]) as VisualMeta;
      } catch {
        // Ignore malformed JSON metadata
      }
      i++;
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i].trim().startsWith('>') || !lines[i].trim())) {
        const ql = lines[i].trim();
        if (!ql) {
          if (quoteLines.length > 0 && i + 1 < lines.length && !lines[i + 1].trim().startsWith('>')) {
            break;
          }
          i++;
          continue;
        }
        quoteLines.push(ql.replace(/^>\s?/, ''));
        i++;
      }

      let heading = '';
      let description = '';
      let labels: string[] = [];
      const subPhotos: Array<{ label: string; path: string }> = [];
      let credits = '';

      for (const ql of quoteLines) {
        if (!ql || ql.startsWith('![')) continue;
        if (ql.startsWith('**Description:**')) {
          description = ql.replace(/^\*\*Description:\*\*\s*/, '').trim();
        } else if (ql.startsWith('**Photo Description:**')) {
          description = ql.replace(/^\*\*Photo Description:\*\*\s*/, '').trim();
        } else if (ql.startsWith('**Graph / Diagram Labels & Annotations:**')) {
          const rawLabels = ql
            .replace(/^\*\*Graph \/ Diagram Labels & Annotations:\*\*\s*/, '')
            .replace(/`/g, '')
            .trim();
          labels = rawLabels.split('|').map((s) => s.trim()).filter(Boolean);
        } else if (ql.startsWith('**Extracted Individual Photos')) {
          const re = /\[([^\]]+)\]\(([^)]+)\)/g;
          let m: RegExpExecArray | null;
          while ((m = re.exec(ql)) !== null) {
            subPhotos.push({ label: m[1], path: m[2] });
          }
        } else if (ql.startsWith('**Photo / Source Credits:**') || ql.startsWith('**Photo Credit:**')) {
          credits = ql
            .replace(/^\*\*Photo \/ Source Credits:\*\*\s*/, '')
            .replace(/^\*\*Photo Credit:\*\*\s*/, '')
            .trim();
        } else if (!heading && ql.startsWith('**')) {
          heading = ql
            .replace(/\*\*/g, '')
            .replace(/\s*\*\(PDF p\..*$/, '')
            .trim();
        }
      }

      nodes.push({ kind: 'visual', meta, heading, description, labels, subPhotos, credits });
      continue;
    }

    if (line === '**UNIT I**') {
      if (!seenTopUnit) {
        seenTopUnit = true;
        nodes.push({ kind: 'unit', text: 'UNIT I' });
      }
      i++;
      continue;
    }

    if (line.startsWith('# ') && !seenMainTitle) {
      seenMainTitle = true;
      const titleText = line.slice(2).trim();
      let subtitle: string | undefined;
      if (i + 1 < lines.length && /^\*.*\*$/.test(lines[i + 1].trim())) {
        const subText = lines[i + 1].trim().slice(1, -1);
        if (!/^PDF Pages/i.test(subText)) {
          subtitle = subText;
        }
        i++;
      }
      nodes.push({ kind: 'title', text: titleText, subtitle });
      i++;
      continue;
    }

    if (line.startsWith('## ')) {
      const headingText = line.slice(3).replace(/\s+/g, ' ').trim();
      const secMatch = /^(1\.\d+)\s+/.exec(headingText);
      const nextSec = secMatch ? secMatch[1] : '';
      maybeInjectAnimationBeforeNext(nextSec);
      currentSection = nextSec;
      const id = nextSec
        ? `sec-${nextSec.replace('.', '-')}`
        : `sec-${headingText.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      nodes.push({ kind: 'h2', id, sectionKey: nextSec, text: headingText });
      toc.push({ id, label: nextSec ? `${nextSec} ${headingText.replace(/^1\.\d+\s+/, '').slice(0, 28)}` : headingText.slice(0, 28) });
      i++;
      continue;
    }

    if (line.startsWith('### ')) {
      const subText = line.slice(4).trim();
      const isBox = subText.startsWith('BOX ');
      nodes.push({ kind: 'h3', text: subText, isBox });
      if (isBox) {
        toc.push({ id: 'box-1-1', label: 'Box 1.1' });
      }
      i++;
      continue;
    }

    if (
      line === 'SUMMARY' ||
      line === 'SUGGESTIONS FOR FURTHER READING' ||
      line === 'PROBLEMS AND DISCUSSION TOPICS'
    ) {
      maybeInjectAnimationBeforeNext('end');
      currentSection = line;
      const id = `sec-${line.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      nodes.push({ kind: 'sectionHead', id, text: line });
      toc.push({
        id,
        label:
          line === 'SUMMARY'
            ? 'Summary'
            : line === 'SUGGESTIONS FOR FURTHER READING'
              ? 'Further Reading'
              : 'Problems',
      });
      i++;
      continue;
    }

    if (line === '---') {
      nodes.push({ kind: 'divider' });
      i++;
      continue;
    }

    if (line === '**Learning objectives**' || line === '**Learning objective**') {
      const label = line.replace(/\*\*/g, '');
      i++;
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (!cur) {
          i++;
          continue;
        }
        if (cur.startsWith('- ')) {
          items.push(cur.slice(2).trim());
          i++;
        } else {
          break;
        }
      }
      nodes.push({ kind: 'objectives', label, items });
      continue;
    }

    if (line.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (!cur) {
          i++;
          if (i < lines.length && lines[i].trim().startsWith('- ')) continue;
          break;
        }
        if (cur.startsWith('- ')) {
          items.push(cur.slice(2).trim());
          i++;
        } else {
          break;
        }
      }
      nodes.push({ kind: 'list', items });
      continue;
    }

    nodes.push({ kind: 'paragraph', text: line });
    i++;
  }

  maybeInjectAnimationBeforeNext('end');
  return { nodes, toc };
}

export function FullBookChapterReader({
  source,
  chapterId,
}: {
  source: FullTextSourceConfig;
  chapterId: string;
}) {
  const [rawMarkdown, setRawMarkdown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoomMedia, setZoomMedia] = useState<{ src: string; caption: string } | null>(null);
  const [expandedSubPhotos, setExpandedSubPhotos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    setRawMarkdown(null);
    setError(null);
    fetch(source.markdownAssetUrl, { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((txt) => {
        if (!cancelled) setRawMarkdown(txt);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load chapter markdown.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [source.markdownAssetUrl, chapterId]);

  useEffect(() => {
    if (!zoomMedia) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomMedia(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomMedia]);

  const parsed = useMemo(
    () => (rawMarkdown ? parseBookMarkdown(rawMarkdown) : { nodes: [], toc: [] }),
    [rawMarkdown]
  );

  const jumpToId = (elId: string) => {
    const target = document.getElementById(elId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (error) {
    return (
      <div className="surface-card rounded-[16px] p-6 text-sm text-[var(--ink-secondary)]" title={error}>
        The full textbook chapter is not part of this copy of the site. The summary and the labs on this page still work.
        For the full text, see the printed book by {source.authors}.
      </div>
    );
  }

  if (!rawMarkdown) {
    return (
      <div className="surface-card rounded-[16px] p-8 text-center text-sm text-[var(--ink-muted)]">
        Loading full Chapter 1 verbatim edition and original figures...
      </div>
    );
  }

  return (
    <section
      id="full-book-chapter"
      aria-label="Full Chapter Reading Edition"
      className="space-y-6"
    >
      {/* Archival Book Metadata + In-Chapter Section Navigator */}
      <div className="surface-card rounded-[16px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-2 font-medium text-[var(--accent-ink)]">
            <BookOpen className="h-4 w-4" strokeWidth={1.7} />
            <span>
              {source.authors} · {source.edition}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-math text-[11px] tabular-nums text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {source.words.toLocaleString()} words
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--accent-ink)]">
              <Layers className="h-3 w-3" />
              Original Figures + 5 Animated Explainers
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 hairline-t">
          {parsed.toc.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => jumpToId(item.id)}
              className="btn-transition rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Exact Full Chapter Document Flow */}
      <div className="surface-card rounded-[16px] p-5 sm:p-8 space-y-4">
        {parsed.nodes.map((node, idx) => {
          switch (node.kind) {
            case 'page':
              return null;

            case 'unit':
              return (
                <div
                  key={`unit-${idx}`}
                  className="font-code text-xs font-semibold tracking-normal text-[var(--accent-ink)]"
                >
                  {node.text}
                </div>
              );

            case 'title':
              return (
                <div key={`title-${idx}`} className="pb-3 hairline-b space-y-1">
                  <h2 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
                    {node.text}
                  </h2>
                  {node.subtitle && (
                    <div className="font-math text-xs text-[var(--ink-muted)]">
                      {node.subtitle}
                    </div>
                  )}
                </div>
              );

            case 'h2':
              return (
                <h2
                  key={node.id}
                  id={node.id}
                  className="scroll-mt-20 pt-5 font-display text-xl sm:text-2xl text-[var(--ink-primary)]"
                >
                  {node.text}
                </h2>
              );

            case 'h3':
              return (
                <h3
                  key={`h3-${idx}`}
                  id={node.isBox ? 'box-1-1' : undefined}
                  className={
                    node.isBox
                      ? 'scroll-mt-20 mt-6 rounded-t-[12px] border border-b-0 border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3 font-display text-base sm:text-lg font-medium text-[var(--accent-ink)]'
                      : 'pt-3 font-display text-lg font-medium text-[var(--ink-primary)]'
                  }
                >
                  {node.text}
                </h3>
              );

            case 'sectionHead':
              return (
                <h2
                  key={node.id}
                  id={node.id}
                  className="scroll-mt-20 pt-6 pb-2 border-b border-[var(--hairline)] font-display text-lg sm:text-xl font-medium text-[var(--ink-primary)]"
                >
                  {node.text}
                </h2>
              );

            case 'objectives':
              return (
                <div
                  key={`obj-${idx}`}
                  className="my-3 rounded-[12px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)] px-4 py-3.5 space-y-1.5"
                >
                  <div className="font-ui text-xs font-semibold text-[var(--accent-ink)]">
                    {node.label}
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--ink-secondary)]">
                    {node.items.map((it, k) => (
                      <li key={k} className="prose-reading">
                        {renderInlineText(it, jumpToId)}
                      </li>
                    ))}
                  </ul>
                </div>
              );

            case 'list':
              return (
                <ul
                  key={`list-${idx}`}
                  className="list-disc pl-5 space-y-2 text-[var(--ink-secondary)]"
                >
                  {node.items.map((it, k) => (
                    <li key={k} className="prose-reading">
                      {renderInlineText(it, jumpToId)}
                    </li>
                  ))}
                </ul>
              );

            case 'divider':
              return <hr key={`hr-${idx}`} className="my-4 border-[var(--hairline)]" />;

            case 'paragraph':
              return (
                <p
                  key={`p-${idx}`}
                  className="prose-reading text-[var(--ink-secondary)]"
                >
                  {renderInlineText(node.text, jumpToId)}
                </p>
              );

            case 'visual': {
              const imgUrl = `${source.assetBaseUrl}${node.meta.path}`;
              const subOpen = Boolean(expandedSubPhotos[node.meta.id]);
              return (
                <figure
                  key={node.meta.id}
                  id={node.meta.id}
                  className="scroll-mt-20 my-5 overflow-hidden rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--bg-raised)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] px-4 py-2.5 text-xs">
                    <span className="font-medium text-[var(--ink-primary)]">
                      {node.heading || `Figure ${node.meta.order}`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setZoomMedia({
                          src: imgUrl,
                          caption: node.description || node.heading,
                        })
                      }
                      className="btn-transition inline-flex items-center gap-1 rounded-[6px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 py-1 text-[11px] font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]"
                    >
                      <ZoomIn className="h-3 w-3" />
                      <span>Zoom</span>
                    </button>
                  </div>

                  <div className="bg-[var(--bg-card)] p-3 flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        setZoomMedia({
                          src: imgUrl,
                          caption: node.description || node.heading,
                        })
                      }
                      className="group relative block max-w-full cursor-zoom-in overflow-hidden rounded-[8px]"
                    >
                      <img
                        src={imgUrl}
                        alt={node.heading || node.meta.id}
                        loading="lazy"
                        className={
                          node.meta.id === 'charles-darwin-portrait'
                            ? 'max-h-[260px] w-auto max-w-full rounded-[8px] object-contain'
                            : 'max-h-[440px] w-auto max-w-full rounded-[8px] object-contain'
                        }
                      />
                    </button>
                  </div>

                  <figcaption className="border-t border-[var(--hairline)] px-4 py-3 space-y-2 text-xs text-[var(--ink-secondary)]">
                    {node.description && (
                      <p className="prose-reading leading-relaxed">
                        {renderInlineText(node.description, jumpToId)}
                      </p>
                    )}

                    {node.labels.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {node.labels.slice(0, 10).map((lbl, k) => (
                          <span
                            key={k}
                            className="rounded bg-[var(--bg-card)] px-2 py-0.5 font-code text-[10px] text-[var(--ink-muted)] hairline-all"
                          >
                            {lbl}
                          </span>
                        ))}
                      </div>
                    )}

                    {node.subPhotos.length > 0 && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSubPhotos((prev) => ({
                              ...prev,
                              [node.meta.id]: !prev[node.meta.id],
                            }))
                          }
                          className="btn-transition inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-ink)] hover:border-[var(--accent)]"
                        >
                          <ImageIcon className="h-3 w-3" />
                          <span>
                            Extracted Individual Photos ({node.subPhotos.length})
                          </span>
                          {subOpen ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>

                        {subOpen && (
                          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {node.subPhotos.map((sp) => {
                              const spUrl = `${source.assetBaseUrl}${sp.path}`;
                              return (
                                <button
                                  key={sp.path}
                                  type="button"
                                  onClick={() =>
                                    setZoomMedia({
                                      src: spUrl,
                                      caption: `${node.heading} (${sp.label})`,
                                    })
                                  }
                                  className="overflow-hidden rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-card)] p-1.5 text-left hover:border-[var(--accent)]"
                                >
                                  <img
                                    src={spUrl}
                                    alt={sp.label}
                                    loading="lazy"
                                    className="h-24 w-full rounded object-cover"
                                  />
                                  <div className="mt-1 font-code text-[10px] text-[var(--ink-muted)]">
                                    {sp.label}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {node.credits && (
                      <div className="text-[10px] text-[var(--ink-muted)]">
                        Credits: {node.credits}
                      </div>
                    )}
                  </figcaption>
                </figure>
              );
            }

            case 'animated':
              return (
                <div key={`anim-${node.animId}-${idx}`}>
                  {node.animId === 'sars' && <AnimatedSarsEvolutionDiagram />}
                  {node.animId === 'proximate' && <AnimatedProximateUltimateDiagram />}
                  {node.animId === 'galapagos' && <AnimatedGalapagosIslandDiagram />}
                  {node.animId === 'lamarck' && <AnimatedLamarckVsDarwinDiagram />}
                  {node.animId === 'inheritance' && <AnimatedInheritanceDiagram />}
                  {node.animId === 'synthesis' && <AnimatedModernSynthesisDiagram />}
                </div>
              );

            default:
              return null;
          }
        })}
      </div>

      {/* Lightbox Modal Portaled to Body */}
      {zoomMedia &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Zoomed textbook figure"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
            onClick={() => setZoomMedia(null)}
          >
            <div
              className="relative max-h-[90vh] max-w-4xl overflow-auto rounded-[16px] border border-white/15 bg-[var(--bg-card)] p-4 shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setZoomMedia(null)}
                  aria-label="Close figure zoom"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-raised)] text-[var(--ink-primary)] hover:bg-[var(--accent-soft)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <img
                src={zoomMedia.src}
                alt={zoomMedia.caption}
                className="mx-auto max-h-[72vh] w-auto rounded-[10px] object-contain"
              />
              {zoomMedia.caption && (
                <p className="prose-reading text-xs text-[var(--ink-secondary)]">
                  {zoomMedia.caption}
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
