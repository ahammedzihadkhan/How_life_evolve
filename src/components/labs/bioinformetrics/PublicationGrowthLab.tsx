import { useEffect, useMemo, useRef, useState } from 'react';

const METADATA_PARTS = [
  {
    key: 'PMID',
    label: 'PMID: 33412456',
    desc: 'PubMed Unique Identifier — NLM sequential ID identifying every indexed biomedical article.',
  },
  {
    key: 'DOI',
    label: 'DOI: 10.1038/s41586-021-03819-2',
    desc: 'Digital Object Identifier — permanent resolution link that never breaks if publisher URLs change.',
  },
  {
    key: 'MeSH',
    label: 'MeSH: Protein Folding, Deep Learning',
    desc: 'Medical Subject Headings — curated ontology tags enabling exact conceptual retrieval.',
  },
  {
    key: 'ORCID',
    label: 'ORCID: 0000-0002-1825-0097',
    desc: 'Open Researcher and Contributor ID — 16-digit persistent ID disambiguating authors with identical names.',
  },
  {
    key: 'Refs',
    label: 'References (48) · Cited-by (14,200)',
    desc: 'Outgoing references trace intellectual ancestry; incoming citations measure scholarly impact.',
  },
];

export function PublicationGrowthLab() {
  const [growthRate, setGrowthRate] = useState(5.2);
  const [subFieldBoost, setSubFieldBoost] = useState(14);
  const [logScale, setLogScale] = useState(false);
  const [endYear, setEndYear] = useState(2025);
  const [selectedMeta, setSelectedMeta] = useState(METADATA_PARTS[0]);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const doublingTime = useMemo(() => (Math.log(2) / (growthRate / 100)).toFixed(1), [growthRate]);

  const series = useMemo(() => {
    const startYear = 1975;
    const n0 = 220;
    const sub0 = 2.5;
    const pts: { year: number; total: number; sub: number }[] = [];
    for (let y = startYear; y <= endYear; y += 2) {
      const dt = y - startYear;
      const total = n0 * Math.exp((growthRate / 100) * dt);
      const sub = sub0 * Math.exp((subFieldBoost / 100) * dt);
      pts.push({ year: y, total, sub: Math.min(total * 0.9, sub) });
    }
    return pts;
  }, [growthRate, subFieldBoost, endYear]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = 240;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const padL = 52;
    const padR = 16;
    const padT = 24;
    const padB = 32;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxTotal = Math.max(...series.map((p) => p.total), 500);
    const minLog = Math.log10(2);
    const maxLog = Math.log10(maxTotal * 1.15);

    const mapX = (idx: number) =>
      padL + (series.length > 1 ? (idx / (series.length - 1)) * plotW : plotW / 2);
    const mapY = (val: number) => {
      if (logScale) {
        const lv = Math.log10(Math.max(2, val));
        return padT + plotH - ((lv - minLog) / (maxLog - minLog)) * plotH;
      }
      return padT + plotH - (val / (maxTotal * 1.1)) * plotH;
    };

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.16)' : 'rgba(120,117,110,0.16)';
    for (let i = 0; i <= 4; i++) {
      const y = padT + (i / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
    }

    ctx.beginPath();
    series.forEach((pt, idx) => {
      const x = mapX(idx);
      const y = mapY(pt.total);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.beginPath();
    series.forEach((pt, idx) => {
      const x = mapX(idx);
      const y = mapY(pt.sub);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isDark ? '#fbbf24' : '#b45309';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = isDark ? '#a8a49c' : '#78756e';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText('1975', padL, height - 10);
    ctx.fillText(String(endYear), padL + plotW - 30, height - 10);

    ctx.fillStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.font = '11px IBM Plex Sans, sans-serif';
    ctx.fillText('— Total Biomedical Literature', padL, 14);
    ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
    ctx.fillText('— Genomics / AI-Bio Subfield', padL + 195, 14);
  }, [series, logScale, endYear]);

  const finalPoint = series[series.length - 1];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="surface-raised rounded-[12px] p-3.5">
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Annual growth rate (r)</span>
            <span className="text-[var(--accent)] tabular-nums">{growthRate.toFixed(1)}% / yr</span>
          </div>
          <input type="range" min={2.0} max={10.0} step={0.2} value={growthRate} onChange={(e) => setGrowthRate(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>

        <div className="surface-raised rounded-[12px] p-3.5">
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Emerging field boost (AI-Bio)</span>
            <span className="text-[var(--semantic-warn)] tabular-nums">{subFieldBoost.toFixed(0)}% / yr</span>
          </div>
          <input type="range" min={6} max={20} step={1} value={subFieldBoost} onChange={(e) => setSubFieldBoost(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
        </div>

        <div className="surface-raised rounded-[12px] p-3.5">
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Horizon &amp; Y-axis scale</span>
            <span className="tabular-nums text-[var(--ink-primary)]">{endYear}</span>
          </div>
          <div className="flex items-center gap-2">
            <input type="range" min={1995} max={2035} step={2} value={endYear} onChange={(e) => setEndYear(Number(e.target.value))} className="flex-1 accent-[var(--accent)]" />
            <button
              type="button"
              onClick={() => setLogScale((v) => !v)}
              className={`btn-transition rounded-[8px] border px-2.5 py-1 text-[11px] font-medium ${logScale
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'surface-card text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
            >
              {logScale ? 'Log10' : 'Linear'}
            </button>
          </div>
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3">
        <canvas ref={canvasRef} className="block h-[240px] w-full" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 text-xs">
          <div className="font-medium text-[var(--accent)] tabular-nums">
            Doubling time (Td): {doublingTime} years
          </div>
          <div className="mt-1 text-[var(--ink-secondary)] tabular-nums">
            Projected {endYear} annual volume:{' '}
            <strong className="font-medium text-[var(--ink-primary)]">
              {Math.round(finalPoint?.total ?? 0).toLocaleString()}k
            </strong>{' '}
            papers
            {logScale && ' (Notice how exponential growth becomes a straight line in Log10.)'}
          </div>
        </div>

        <div className="surface-raised rounded-[12px] p-4">
          <div className="mb-2 text-xs font-medium text-[var(--ink-primary)]">
            Click a scholarly metadata token to inspect
          </div>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {METADATA_PARTS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedMeta(m)}
                className={`btn-transition rounded-[4px] border px-2 py-1 font-code text-[11px] font-medium ${selectedMeta.key === m.key
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'surface-card text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
              >
                {m.key}
              </button>
            ))}
          </div>
          <div className="text-xs text-[var(--ink-secondary)]">
            <div className="font-code font-medium text-[var(--accent)]">{selectedMeta.label}</div>
            <p className="prose-reading mt-0.5">{selectedMeta.desc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
