import { useEffect, useMemo, useRef, useState } from 'react';

export function BibliometricLawsLab() {
  const [tab, setTab] = useState<'bradford' | 'lotka'>('bradford');
  const [totalArticles, setTotalArticles] = useState(900);
  const [kMultiplier, setKMultiplier] = useState(3.0);
  const [coreJournals, setCoreJournals] = useState(5);

  const [alpha, setAlpha] = useState(2.0);
  const [logLog, setLogLog] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const bradfordZones = useMemo(() => {
    const articlesPerZone = Math.round(totalArticles / 3);
    const z1 = coreJournals;
    const z2 = Math.round(coreJournals * kMultiplier);
    const z3 = Math.round(coreJournals * kMultiplier * kMultiplier);
    return { articlesPerZone, z1, z2, z3, totalJ: z1 + z2 + z3 };
  }, [totalArticles, kMultiplier, coreJournals]);

  const lotkaPoints = useMemo(() => {
    const pts: { n: number; authors: number }[] = [];
    const c = 1000;
    for (let n = 1; n <= 20; n++) {
      pts.push({ n, authors: c / Math.pow(n, alpha) });
    }
    return pts;
  }, [alpha]);

  useEffect(() => {
    if (tab !== 'lotka') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const padL = 48;
    const padR = 16;
    const padT = 20;
    const padB = 30;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxLogX = Math.log10(20);
    const maxLogY = Math.log10(1100);

    const mapX = (n: number) =>
      logLog ? padL + (Math.log10(n) / maxLogX) * plotW : padL + ((n - 1) / 19) * plotW;
    const mapY = (val: number) =>
      logLog
        ? padT + plotH - (Math.max(0, Math.log10(Math.max(1, val))) / maxLogY) * plotH
        : padT + plotH - (val / 1050) * plotH;

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.16)' : 'rgba(120,117,110,0.16)';
    ctx.strokeRect(padL, padT, plotW, plotH);

    ctx.beginPath();
    lotkaPoints.forEach((pt, idx) => {
      const x = mapX(pt.n);
      const y = mapY(pt.authors);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    lotkaPoints.forEach((pt) => {
      ctx.beginPath();
      ctx.arc(mapX(pt.n), mapY(pt.authors), 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
      ctx.fill();
    });

    ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText(logLog ? `Log-Log Plot (Slope = -${alpha.toFixed(1)})` : 'Linear Power Curve', padL + 10, 14);
  }, [tab, lotkaPoints, logLog, alpha]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('bradford')}
          className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${tab === 'bradford'
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
            }`}
        >
          Bradford&apos;s journal scattering (3 zones)
        </button>
        <button
          type="button"
          onClick={() => setTab('lotka')}
          className={`btn-transition min-h-9 rounded-[8px] border px-3.5 py-1.5 text-xs font-medium ${tab === 'lotka'
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
            }`}
        >
          Lotka &amp; Zipf power-law (log-log plot)
        </button>
      </div>

      {tab === 'bradford' ? (
        <div className="space-y-4">
          <div className="surface-raised grid gap-3 rounded-[12px] p-4 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Total articles</span>
                <span className="tabular-nums text-[var(--ink-primary)]">{totalArticles}</span>
              </div>
              <input type="range" min={300} max={1800} step={60} value={totalArticles} onChange={(e) => setTotalArticles(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Core journals (n₀)</span>
                <span className="tabular-nums text-[var(--ink-primary)]">{coreJournals}</span>
              </div>
              <input type="range" min={2} max={12} value={coreJournals} onChange={(e) => setCoreJournals(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Bradford multiplier (k)</span>
                <span className="text-[var(--semantic-warn)] tabular-nums">{kMultiplier.toFixed(1)}</span>
              </div>
              <input type="range" min={1.8} max={4.5} step={0.2} value={kMultiplier} onChange={(e) => setKMultiplier(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {[
              { name: 'Zone 1 (core nucleus)', journals: bradfordZones.z1, articles: bradfordZones.articlesPerZone, tone: 'border-[var(--accent)]/40 bg-[var(--accent-soft)]' },
              { name: 'Zone 2 (moderate)', journals: bradfordZones.z2, articles: bradfordZones.articlesPerZone, tone: 'border-amber-500/35 bg-amber-500/10' },
              { name: 'Zone 3 (peripheral)', journals: bradfordZones.z3, articles: bradfordZones.articlesPerZone, tone: 'surface-card' },
            ].map((z, i) => (
              <div key={i} className={`rounded-[12px] border p-4 ${z.tone}`}>
                <div className="text-xs font-medium text-[var(--ink-secondary)]">{z.name}</div>
                <div className="mt-2 text-2xl font-medium text-[var(--ink-primary)] tabular-nums">
                  {z.journals} journals
                </div>
                <div className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                  Equal yield: {z.articles} articles (~33.3%)
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-3 text-xs text-[var(--ink-primary)]">
            <span className="font-medium text-[var(--accent)]">Ratio (1 : k : k²):</span> Just{' '}
            <strong className="font-medium tabular-nums">{bradfordZones.z1}</strong> core journals supply 1/3 of all papers, whereas the final 1/3 scatters across{' '}
            <strong className="font-medium tabular-nums">{bradfordZones.z3}</strong> peripheral journals.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="surface-raised flex flex-wrap items-center justify-between gap-3 rounded-[12px] p-4">
            <div className="min-w-[200px] flex-1">
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Power-law exponent (α)</span>
                <span className="text-[var(--accent)] tabular-nums">α = {alpha.toFixed(1)}</span>
              </div>
              <input type="range" min={1.4} max={3.0} step={0.1} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
            </div>

            <button
              type="button"
              onClick={() => setLogLog((v) => !v)}
              className="btn-transition min-h-9 rounded-[8px] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:opacity-90"
            >
              {logLog ? 'Switch to linear' : 'Switch to log-log'}
            </button>
          </div>

          <div className="surface-card rounded-[12px] p-3">
            <canvas ref={canvasRef} className="block h-[220px] w-full" />
          </div>

          <div className="surface-raised rounded-[12px] p-4 text-xs text-[var(--ink-secondary)]">
            Under Lotka&apos;s Law (f(n) = C / n^α) with α = {alpha.toFixed(1)}, for every 1,000 single-paper authors, only{' '}
            <strong className="font-medium text-[var(--accent)] tabular-nums">{Math.round(1000 / Math.pow(5, alpha))}</strong>{' '}
            authors publish 5 papers.
          </div>
        </div>
      )}
    </div>
  );
}
