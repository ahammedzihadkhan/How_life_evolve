import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Download,
  ExternalLink,
  Network,
  Search,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BioinformetricsWorkbenchProps {
  onGoHome: () => void;
  onOpenRoadmap: () => void;
  onSelectChapter: (chapterId: string) => void;
}

interface OpenAlexWork {
  id: string;
  title: string;
  doi?: string;
  publication_year?: number;
  cited_by_count: number;
  primary_location?: {
    source?: { display_name?: string };
  };
  authorships?: Array<{
    author?: { display_name?: string };
  }>;
}

interface YearBucket {
  year: number;
  count: number;
}

const PRESET_QUERIES = [
  'CRISPR evolution',
  'Antibiotic resistance evolution',
  'Peppered moth Biston betularia',
  'Wright-Fisher genetic drift',
  'Bioinformetrics Bradford law',
];

function computeHAndG(citationsDesc: number[]): { h: number; g: number } {
  let h = 0;
  let g = 0;
  let cum = 0;
  for (let i = 0; i < citationsDesc.length; i += 1) {
    const rank = i + 1;
    const c = citationsDesc[i];
    if (c >= rank) h = rank;
    cum += c;
    if (cum >= rank * rank) g = rank;
  }
  return { h, g };
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BioinformetricsWorkbench({
  onGoHome,
  onOpenRoadmap,
  onSelectChapter,
}: BioinformetricsWorkbenchProps) {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [queryInput, setQueryInput] = useState('CRISPR evolution');
  const [activeQuery, setActiveQuery] = useState('CRISPR evolution');
  const [works, setWorks] = useState<OpenAlexWork[]>([]);
  const [yearBuckets, setYearBuckets] = useState<YearBucket[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const runSearch = async (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setActiveQuery(trimmed);
    setLoading(true);
    setErrorMsg('');

    try {
      const enc = encodeURIComponent(trimmed);
      const [worksRes, trendRes] = await Promise.all([
        fetch(
          `https://api.openalex.org/works?search=${enc}&per-page=40&sort=cited_by_count:desc`
        ),
        fetch(
          `https://api.openalex.org/works?search=${enc}&group_by=publication_year`
        ),
      ]);

      if (!worksRes.ok) {
        throw new Error(`OpenAlex returned HTTP ${worksRes.status}`);
      }

      const worksJson = (await worksRes.json()) as {
        meta?: { count?: number };
        results?: OpenAlexWork[];
      };
      setTotalCount(worksJson.meta?.count ?? 0);
      setWorks(Array.isArray(worksJson.results) ? worksJson.results : []);

      if (trendRes.ok) {
        const trendJson = (await trendRes.json()) as {
          group_by?: Array<{ key: string; count: number }>;
        };
        const parsedYears = (trendJson.group_by ?? [])
          .map((g) => ({ year: Number(g.key), count: g.count }))
          .filter((b) => Number.isFinite(b.year) && b.year >= 2012 && b.year <= 2026)
          .sort((a, b) => a.year - b.year)
          .slice(-12);
        setYearBuckets(parsedYears);
      } else {
        setYearBuckets([]);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not reach OpenAlex live API. Check internet connectivity.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch('CRISPR evolution');
  }, []);

  const citedSorted = works.map((w) => w.cited_by_count).sort((a, b) => b - a);
  const { h: sampleH, g: sampleG } = computeHAndG(citedSorted);
  const totalSampleCitations = citedSorted.reduce((s, c) => s + c, 0);

  // Compute Bradford journal distribution across sample
  const journalMap = new globalThis.Map<string, { papers: number; citations: number }>();
  const authorMap = new globalThis.Map<string, { papers: number; citations: number }>();

  for (const w of works) {
    const jName = w.primary_location?.source?.display_name ?? 'Other / Preprint Repository';
    const prevJ = journalMap.get(jName) ?? { papers: 0, citations: 0 };
    journalMap.set(jName, {
      papers: prevJ.papers + 1,
      citations: prevJ.citations + w.cited_by_count,
    });

    for (const auth of (w.authorships ?? []).slice(0, 5)) {
      const aName = auth.author?.display_name;
      if (!aName) continue;
      const prevA = authorMap.get(aName) ?? { papers: 0, citations: 0 };
      authorMap.set(aName, {
        papers: prevA.papers + 1,
        citations: prevA.citations + w.cited_by_count,
      });
    }
  }

  const topJournals = Array.from(journalMap.entries())
    .sort((a, b) => b[1].papers - a[1].papers || b[1].citations - a[1].citations)
    .slice(0, 6);

  const topAuthors = Array.from(authorMap.entries())
    .sort((a, b) => b[1].citations - a[1].citations)
    .slice(0, 6);

  const maxYearCount = Math.max(1, ...yearBuckets.map((b) => b.count));

  const handleExportCsv = () => {
    const header = 'Title,Year,Journal,FirstAuthor,Citations,DOI';
    const rows = works.map((w) => {
      const title = (w.title ?? '').replace(/"/g, '""');
      const journal = (w.primary_location?.source?.display_name ?? '').replace(/"/g, '""');
      const firstAuthor = (w.authorships?.[0]?.author?.display_name ?? '').replace(/"/g, '""');
      const doi = w.doi ?? w.id;
      return `"${title}",${w.publication_year ?? ''},"${journal}","${firstAuthor}",${w.cited_by_count},"${doi}"`;
    });
    downloadFile(
      `openalex-${activeQuery.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
      [header, ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
  };

  const handleExportBibtex = () => {
    const entries = works.slice(0, 20).map((w, idx) => {
      const yr = w.publication_year ?? '2026';
      const author = w.authorships?.[0]?.author?.display_name ?? 'Unknown';
      const key = `${author.split(' ').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'ref'}${yr}_${idx + 1}`;
      const journal = w.primary_location?.source?.display_name ?? 'Preprint';
      return `@article{${key},
  title = {${w.title}},
  author = {${author}},
  journal = {${journal}},
  year = {${yr}},
  url = {${w.doi ?? w.id}}
}`;
    });
    downloadFile(
      `openalex-${activeQuery.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.bib`,
      entries.join('\n\n'),
      'application/x-bibtex;charset=utf-8'
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1220px] px-4 py-6 sm:px-6 sm:py-8 space-y-6 chapter-enter">
      {/* Header */}
      <header className="surface-card rounded-[16px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isBn ? 'হোমপেজ (প্রাকৃতিক নির্বাচন)' : 'Home (Natural Selection)'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectChapter('met-ch1')}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{isBn ? 'খণ্ড ৫ অধ্যায়গুলো পড়ো' : 'Study Vol. 5 Theory'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenRoadmap}
              className="btn-transition inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)]"
            >
              <span>{isBn ? 'রোডম্যাপ' : 'Master Roadmap'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-code text-[var(--accent-ink)]">
            <Network className="h-3.5 w-3.5" />
            <span>
              {isBn
                ? 'লাইভ OpenAlex বায়োইনফরমেট্রিক্স রিসার্চ ওয়ার্কবেঞ্চ'
                : 'Live OpenAlex Bioinformetrics Research Workbench · No API Key Needed'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {isBn
              ? 'জীববিজ্ঞান ও বিবর্তনের আসল গবেষণাপত্র বিশ্লেষণ করো'
              : 'Analyze Real Evolutionary & Biological Research Literature Live'}
          </h1>
          <p className="max-w-[70ch] text-sm text-[var(--ink-secondary)]">
            {isBn
              ? 'যেকোনো জৈব বিষয় বা বিজ্ঞানীর নাম লিখে রিয়েল-টাইম প্রকাশনার প্রবণতা, ব্র্যাডফোর্ড কোর জার্নাল, h/g-index ও BibTeX এক্সপোর্ট দেখো।'
              : 'Search any biological topic or researcher directly in OpenAlex to inspect publication bursts, Bradford core journals, top authors, h/g-index metrics, and export CSV or BibTeX.'}
          </p>
        </div>

        {/* Live Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(queryInput);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={
                isBn
                  ? 'বিষয় বা গবেষক খুঁজুন (ইংরেজিতে লিখুন, যেমন: CRISPR evolution)...'
                  : 'Enter topic, gene, organism, or scientist (e.g. CRISPR evolution)...'
              }
              className="h-10 w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] pl-9 pr-3 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-transition inline-flex h-10 items-center justify-center gap-1.5 rounded-[8px] px-4 text-xs font-medium disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{loading ? (isBn ? 'খোঁজা হচ্ছে...' : 'Querying OpenAlex...') : isBn ? 'লাইভ বিশ্লেষণ' : 'Analyze Live'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_QUERIES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setQueryInput(preset);
                void runSearch(preset);
              }}
              className="btn-transition rounded-full border border-[var(--hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
            >
              {preset}
            </button>
          ))}
        </div>
      </header>

      {errorMsg && (
        <div className="rounded-[12px] border border-[var(--semantic-neg)] bg-[var(--bg-card)] px-4 py-3 text-xs text-[var(--semantic-neg)]">
          {errorMsg}
        </div>
      )}

      {/* Metrics Strip */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: isBn ? 'মোট OpenAlex পেপার' : 'Matching Works (OpenAlex)',
            val: totalCount.toLocaleString(),
          },
          {
            label: isBn ? 'শীর্ষ ৪০ পেপারে মোট সাইটেশন' : 'Citations (Top 40 Works)',
            val: totalSampleCitations.toLocaleString(),
          },
          {
            label: isBn ? 'স্যাম্পল h-index' : 'Sample h-index (Top 40)',
            val: String(sampleH),
          },
          {
            label: isBn ? 'স্যাম্পল g-index' : 'Sample g-index (Top 40)',
            val: String(sampleG),
          },
        ].map((card) => (
          <div key={card.label} className="surface-card rounded-[12px] p-4 space-y-1">
            <div className="text-xs text-[var(--ink-muted)]">{card.label}</div>
            <div className="font-display text-2xl text-[var(--accent-ink)] tabular-nums">
              {card.val}
            </div>
          </div>
        ))}
      </section>

      {/* Yearly Growth Chart + Bradford Core Journals */}
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-card rounded-[16px] p-5 space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
              <BarChart3 className="h-4 w-4 text-[var(--accent)]" />
              <span>
                {isBn
                  ? `বার্ষিক প্রকাশনার ধারা (${activeQuery})`
                  : `Publication Velocity by Year (${activeQuery})`}
              </span>
            </div>
            <span className="font-code text-[11px] text-[var(--ink-muted)]">OpenAlex API</span>
          </div>

          {yearBuckets.length > 0 ? (
            <svg viewBox="0 0 560 190" className="w-full" role="img" aria-label="Yearly publication count bar chart">
              {yearBuckets.map((b, i) => {
                const barW = 34;
                const gap = 10;
                const x = 16 + i * (barW + gap);
                const h = Math.max(6, Math.round((b.count / maxYearCount) * 125));
                const y = 150 - h;
                return (
                  <g key={b.year}>
                    <rect x={x} y={y} width={barW} height={h} rx="4" fill="var(--accent)" opacity="0.88" />
                    <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="9" fill="var(--ink-muted)">
                      {b.count >= 1000 ? `${(b.count / 1000).toFixed(1)}k` : b.count}
                    </text>
                    <text x={x + barW / 2} y={168} textAnchor="middle" fontSize="9" fill="var(--ink-secondary)">
                      {String(b.year).slice(-2)}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <p className="py-10 text-center text-xs text-[var(--ink-muted)]">
              {loading ? 'Loading yearly counts...' : 'No yearly trend buckets returned.'}
            </p>
          )}
        </section>

        <section className="surface-card rounded-[16px] p-5 space-y-3 lg:col-span-5">
          <div className="text-xs font-medium uppercase tracking-wide text-[var(--ink-primary)] pb-2 border-b border-[var(--hairline)]">
            {isBn ? 'ব্র্যাডফোর্ড কোর জার্নাল (শীর্ষ ৬)' : 'Bradford Core Journals (Top 40 Sample)'}
          </div>
          <div className="space-y-2">
            {topJournals.map(([name, info]) => (
              <div key={name} className="rounded-[8px] bg-[var(--bg-raised)] px-3 py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-[var(--ink-primary)]">{name}</span>
                  <span className="shrink-0 font-code text-[11px] text-[var(--accent-ink)]">
                    {info.papers} papers · {info.citations.toLocaleString()} cit.
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Top Authors + Exportable Cited Papers */}
      <section className="surface-card rounded-[16px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
          <div>
            <h2 className="font-display text-lg text-[var(--ink-primary)]">
              {isBn
                ? 'শীর্ষ গবেষণাপত্র ও লেখক (অরিজিনাল ইংরেজি তথ্যসূত্র)'
                : 'Most-Cited Papers & Lead Authors'}
            </h2>
            {topAuthors.length > 0 && (
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Top authors in sample:{' '}
                {topAuthors.map(([name, st]) => `${name} (${st.papers})`).join(' · ')}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={works.length === 0}
              onClick={handleExportCsv}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={works.length === 0}
              onClick={handleExportBibtex}
              className="btn-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export BibTeX</span>
            </button>
          </div>
        </div>

        <ol className="space-y-2.5">
          {works.slice(0, 12).map((w, idx) => {
            const firstAuthor = w.authorships?.[0]?.author?.display_name ?? 'Unknown';
            const journal = w.primary_location?.source?.display_name ?? 'Preprint';
            const link = w.doi ?? w.id;
            return (
              <li
                key={w.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg-raised)] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-start gap-2">
                    <span className="font-code font-medium text-[var(--accent-ink)] shrink-0">
                      [{idx + 1}]
                    </span>
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[var(--ink-primary)] underline hover:text-[var(--accent-ink)]"
                    >
                      {w.title}
                      <ExternalLink className="ml-1 inline h-3 w-3" />
                    </a>
                  </div>
                  <div className="pl-6 text-[11px] text-[var(--ink-muted)]">
                    {firstAuthor} · {journal} ({w.publication_year ?? 'n.d.'})
                  </div>
                </div>
                <span className="font-code text-[11px] font-medium text-[var(--accent-ink)] shrink-0">
                  {w.cited_by_count.toLocaleString()} citations
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
