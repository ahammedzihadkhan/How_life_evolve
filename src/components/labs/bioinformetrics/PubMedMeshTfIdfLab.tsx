import { useMemo, useState } from 'react';

interface BioAbstract {
  pmid: string;
  title: string;
  mesh: string[];
  text: string;
}

const CORPUS: BioAbstract[] = [
  {
    pmid: 'PMID:38101',
    title: 'CRISPR-Cas9 base editing in BRCA1 breast neoplasms',
    mesh: ['Neoplasms', 'Breast Neoplasms', 'CRISPR-Cas Systems', 'BRCA1'],
    text: 'CRISPR gene editing corrects BRCA1 mutations in triple negative breast neoplasms cells with high precision.',
  },
  {
    pmid: 'PMID:38102',
    title: 'Single-cell RNA sequencing of glioblastoma microenvironment',
    mesh: ['Neoplasms', 'Glioblastoma', 'Transcriptome'],
    text: 'Single cell transcriptomics reveals immune escape pathways inside glioblastoma brain neoplasms.',
  },
  {
    pmid: 'PMID:38103',
    title: 'AlphaFold2 structural modeling of melanoma kinase inhibitors',
    mesh: ['Neoplasms', 'Melanoma', 'Protein Folding'],
    text: 'Deep learning protein structure prediction accelerates kinase drug screening against melanoma.',
  },
  {
    pmid: 'PMID:38104',
    title: 'mRNA vaccine lipid nanoparticles trigger durable T-cell immunity',
    mesh: ['Vaccines', 'RNA, Messenger', 'Immunity'],
    text: 'Modified mRNA vaccine formulations stimulate neutralizing antibodies and memory T cell responses.',
  },
  {
    pmid: 'PMID:38105',
    title: 'De novo genome assembly of rice blast fungus using long reads',
    mesh: ['Genome', 'Sequence Analysis', 'Fungi'],
    text: 'Long read genome assembly resolves repeat regions in plant pathogen chromosomes.',
  },
  {
    pmid: 'PMID:38106',
    title: 'Targeted PARP inhibitor therapy for ovarian neoplasms',
    mesh: ['Neoplasms', 'Ovarian Neoplasms', 'BRCA1', 'Drug Therapy'],
    text: 'BRCA1 deficient ovarian neoplasms respond strongly to synthetic lethality PARP inhibitor therapy.',
  },
];

const MESH_CHILDREN: Record<string, string[]> = {
  neoplasms: ['breast neoplasms', 'glioblastoma', 'melanoma', 'ovarian neoplasms', 'cancer', 'tumor'],
};

const PRESET_QUERIES = [
  { label: 'Neoplasms (Test MeSH Explode)', q: 'neoplasms' },
  { label: 'BRCA1 + therapy', q: 'brca1 therapy' },
  { label: 'CRISPR OR AlphaFold', q: 'crispr alphafold' },
];

export function PubMedMeshTfIdfLab() {
  const [query, setQuery] = useState('neoplasms');
  const [explodeMesh, setExplodeMesh] = useState(true);
  const [k1, setK1] = useState(1.5);
  const [bParam, setBParam] = useState(0.75);

  const ranked = useMemo(() => {
    const rawTerms = query
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t && t !== 'and' && t !== 'or');

    const expandedTerms = new Set<string>(rawTerms);
    if (explodeMesh) {
      for (const t of rawTerms) {
        const children = MESH_CHILDREN[t];
        if (children) {
          children.forEach((c) => c.split(' ').forEach((w) => expandedTerms.add(w)));
        }
      }
    }

    const terms = Array.from(expandedTerms);
    const docs = CORPUS.map((doc) => {
      const full = `${doc.title} ${doc.mesh.join(' ')} ${doc.text}`.toLowerCase();
      const tokens = full.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean);
      return { doc, tokens };
    });

    const N = docs.length;
    const avgDl = docs.reduce((s, d) => s + d.tokens.length, 0) / N;

    const scored = docs.map(({ doc, tokens }) => {
      const dl = tokens.length;
      const tfMap: Record<string, number> = {};
      tokens.forEach((tk) => {
        tfMap[tk] = (tfMap[tk] ?? 0) + 1;
      });

      let score = 0;
      const matched: string[] = [];

      for (const term of terms) {
        const df = docs.filter((d) => d.tokens.includes(term)).length;
        if (df === 0) continue;
        const idf = Math.log((N - df + 0.5) / (df + 0.5) + 1);
        const tf = tfMap[term] ?? 0;
        if (tf > 0) {
          matched.push(term);
          const bm25 = idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - bParam + bParam * (dl / avgDl))));
          score += bm25;
        }
      }

      return { doc, score, matched: Array.from(new Set(matched)) };
    });

    return { terms, results: scored.sort((a, b) => b.score - a.score) };
  }, [query, explodeMesh, k1, bParam]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PRESET_QUERIES.map((p) => (
          <button
            key={p.q}
            type="button"
            onClick={() => setQuery(p.q)}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${query === p.q
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
              }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter PubMed query (e.g., neoplasms, crispr, brca1)..."
            className="surface-card h-10 w-full rounded-[8px] px-3 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setExplodeMesh((v) => !v)}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${explodeMesh
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                : 'surface-raised text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
          >
            MeSH tree explosion: {explodeMesh ? 'On (includes child terms)' : 'Off'}
          </button>
        </div>

        <div className="surface-raised grid grid-cols-2 gap-3 rounded-[12px] p-3.5">
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>BM25 k₁ (TF saturation)</span>
              <span className="tabular-nums text-[var(--ink-primary)]">{k1.toFixed(1)}</span>
            </div>
            <input type="range" min={0.5} max={2.5} step={0.1} value={k1} onChange={(e) => setK1(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Length norm (b)</span>
              <span className="tabular-nums text-[var(--ink-primary)]">{bParam.toFixed(2)}</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={bParam} onChange={(e) => setBParam(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
          </div>
        </div>
      </div>

      <div className="text-xs text-[var(--ink-secondary)]">
        Active query tokens ({ranked.terms.length}):{' '}
        <span className="font-code font-medium text-[var(--accent)]">
          {ranked.terms.join(', ') || '—'}
        </span>
      </div>

      <div className="space-y-2.5">
        {ranked.results.map(({ doc, score, matched }) => (
          <div
            key={doc.pmid}
            className={`btn-transition rounded-[12px] border p-3.5 ${score > 0
                ? 'surface-card border-[var(--accent)]/35'
                : 'surface-raised opacity-55'
              }`}
          >
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <span className="font-code text-xs font-medium text-[var(--accent)]">{doc.pmid}</span>
              <span className="rounded-[4px] bg-[var(--accent-soft)] px-2 py-0.5 font-code text-xs font-medium text-[var(--accent)] tabular-nums">
                BM25 = {score.toFixed(2)}
              </span>
            </div>
            <div className="text-sm font-medium text-[var(--ink-primary)]">{doc.title}</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {doc.mesh.map((tag) => (
                <span key={tag} className="surface-raised rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                  {tag}
                </span>
              ))}
            </div>
            {matched.length > 0 && (
              <div className="mt-1.5 font-code text-[11px] text-[var(--semantic-warn)]">
                Matched terms: {matched.join(', ')}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
