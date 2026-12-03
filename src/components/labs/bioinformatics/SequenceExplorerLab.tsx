import { useEffect, useMemo, useRef, useState } from 'react';

const PRESETS = [
  {
    id: 'cpg',
    label: 'CpG Island (Promoter Region)',
    seq: 'ATATATATATATGCGCGCGCGCCGGCGCCGCGATATTTATATAGCGCGCCGGCCGCGCATATAT',
    qual: 'IIIIIIIIHHHHHHGGGGGGFFFFFEEEEEDDDCCBBBAAA@@@???>>>===<<<;;;:::9998',
  },
  {
    id: 'viral',
    label: 'Viral Genome Fragment',
    seq: 'ATGGCTAGCGATTGACCGGTTAGCTAGCTAGCGGCCATTAAGGCCGGATATGCTAGCTAA',
    qual: 'IIIIIIIHHHHGGGGFFFFFDDDDCCCCBBBBAAAA@@@@????>>>>====<<<<;;;;',
  },
  {
    id: 'lowq',
    label: 'FASTQ Read with Low-Quality Tail',
    seq: 'ATGCGTACGTAGCTAGCTAGCATCGATCGATCGATCGATTATATATATAGCGCGCGC',
    qual: 'IIIIIIIIIHHHHHGGGGFFFEEDDCCBAAA@@??>>==<<;;99775533221100/.',
  },
];

const COMPLEMENT: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };

function cleanDna(input: string): string {
  return input.toUpperCase().replace(/[^ATGC]/g, '').slice(0, 140);
}

export function SequenceExplorerLab() {
  const [selectedPreset, setSelectedPreset] = useState(PRESETS[0].id);
  const [rawSeq, setRawSeq] = useState(PRESETS[0].seq);
  const [qualStr, setQualStr] = useState(PRESETS[0].qual);
  const [windowSize, setWindowSize] = useState(8);
  const [phredCutoff, setPhredCutoff] = useState(20);
  const [showRevComp, setShowRevComp] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const seq = useMemo(() => cleanDna(rawSeq) || 'ATGC', [rawSeq]);

  const metrics = useMemo(() => {
    let a = 0,
      t = 0,
      g = 0,
      c = 0;
    for (const ch of seq) {
      if (ch === 'A') a++;
      else if (ch === 'T') t++;
      else if (ch === 'G') g++;
      else if (ch === 'C') c++;
    }
    const len = seq.length;
    const gcPct = ((g + c) / len) * 100;
    const atPct = ((a + t) / len) * 100;
    const tm = 2 * (a + t) + 4 * (g + c);
    const revComp = seq
      .split('')
      .reverse()
      .map((b) => COMPLEMENT[b] ?? 'N')
      .join('');
    return { a, t, g, c, len, gcPct, atPct, tm, revComp };
  }, [seq]);

  const slidingWindows = useMemo(() => {
    const w = Math.min(windowSize, seq.length);
    const points: { pos: number; gc: number; skew: number }[] = [];
    for (let i = 0; i <= seq.length - w; i++) {
      const sub = seq.slice(i, i + w);
      let g = 0,
        c = 0;
      for (const ch of sub) {
        if (ch === 'G') g++;
        else if (ch === 'C') c++;
      }
      const gc = ((g + c) / w) * 100;
      const skew = g + c > 0 ? (g - c) / (g + c) : 0;
      points.push({ pos: i + 1, gc, skew });
    }
    return points;
  }, [seq, windowSize]);

  const phredScores = useMemo(() => {
    return seq.split('').map((_, i) => {
      const ch = qualStr[i];
      if (!ch) return 35;
      return Math.max(2, Math.min(42, ch.charCodeAt(0) - 33));
    });
  }, [seq, qualStr]);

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

    const padL = 42;
    const padR = 16;
    const padT = 22;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.16)' : 'rgba(120,117,110,0.16)';
    ctx.lineWidth = 1;
    for (const val of [0, 25, 50, 75, 100]) {
      const y = padT + plotH - (val / 100) * plotH;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();

      ctx.fillStyle = isDark ? '#a8a49c' : '#78756e';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(`${val}%`, 6, y + 4);
    }

    const barW = Math.max(2, plotW / phredScores.length - 1);
    phredScores.forEach((q, idx) => {
      const x = padL + (idx / phredScores.length) * plotW;
      const barH = (q / 45) * plotH * 0.65;
      const y = padT + plotH - barH;
      ctx.fillStyle =
        q < phredCutoff
          ? isDark
            ? 'rgba(244,63,94,0.45)'
            : 'rgba(225,29,72,0.32)'
          : isDark
            ? 'rgba(76,195,138,0.24)'
            : 'rgba(27,107,86,0.20)';
      ctx.fillRect(x, y, barW, barH);
    });

    if (slidingWindows.length > 1) {
      ctx.beginPath();
      slidingWindows.forEach((pt, i) => {
        const x = padL + (i / (slidingWindows.length - 1)) * plotW;
        const y = padT + plotH - (pt.gc / 100) * plotH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = isDark ? '#fbbf24' : '#b45309';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const cutY = padT + plotH - (phredCutoff / 45) * plotH * 0.65;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = isDark ? '#fb7185' : '#e11d48';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(padL, cutY);
    ctx.lineTo(padL + plotW, cutY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
    ctx.font = '11px IBM Plex Sans, sans-serif';
    ctx.fillText(', Sliding GC%', padL, 14);
    ctx.fillStyle = isDark ? '#4cc38a' : '#1b6b56';
    ctx.fillText('■ Phred Score (Q)', padL + 115, 14);
    ctx.fillStyle = isDark ? '#fb7185' : '#e11d48';
    ctx.fillText(`-- Q Cutoff (${phredCutoff})`, padL + 240, 14);
  }, [slidingWindows, phredScores, phredCutoff]);

  const lowQualCount = phredScores.filter((q) => q < phredCutoff).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setSelectedPreset(p.id);
              setRawSeq(p.seq);
              setQualStr(p.qual);
            }}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${selectedPreset === p.id
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
              }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="seq-explorer-input"
            className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
          >
            DNA sequence (edit A, T, G, C freely)
          </label>
          <textarea
            id="seq-explorer-input"
            rows={3}
            value={rawSeq}
            onChange={(e) => setRawSeq(e.target.value)}
            className="font-code surface-card w-full rounded-[8px] p-2.5 text-xs tracking-wider text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="surface-raised space-y-3 rounded-[12px] p-4">
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Sliding window size (w)</span>
              <span className="font-medium text-[var(--accent)] tabular-nums">
                {windowSize} bp
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={20}
              value={windowSize}
              onChange={(e) => setWindowSize(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Minimum Phred threshold (Q)</span>
              <span className="font-medium text-[var(--semantic-neg)] tabular-nums">
                Q{phredCutoff} (err ≤ {(Math.pow(10, -phredCutoff / 10) * 100).toFixed(2)}%)
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={38}
              value={phredCutoff}
              onChange={(e) => setPhredCutoff(Number(e.target.value))}
              className="w-full accent-[var(--semantic-neg)]"
            />
          </div>
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3">
        <canvas ref={canvasRef} className="block h-[240px] w-full" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-xs text-[var(--ink-muted)]">Length</div>
          <div className="mt-0.5 text-lg font-medium text-[var(--ink-primary)] tabular-nums">
            {metrics.len} bp
          </div>
        </div>
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-xs text-[var(--ink-muted)]">GC content</div>
          <div className="mt-0.5 text-lg font-medium text-[var(--semantic-warn)] tabular-nums">
            {metrics.gcPct.toFixed(1)}%
          </div>
        </div>
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-xs text-[var(--ink-muted)]">Wallace Tm</div>
          <div className="mt-0.5 text-lg font-medium text-[var(--accent)] tabular-nums">
            {metrics.tm}°C
          </div>
        </div>
        <div className="surface-card rounded-[12px] p-3">
          <div className="text-xs text-[var(--ink-muted)]">Low-quality bases</div>
          <div className="mt-0.5 text-lg font-medium text-[var(--semantic-neg)] tabular-nums">
            {lowQualCount}
          </div>
        </div>
      </div>

      <div className="surface-raised rounded-[12px] p-4">
        <button
          type="button"
          onClick={() => setShowRevComp((v) => !v)}
          className="btn-transition min-h-9 rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)]"
        >
          {showRevComp
            ? 'Hide reverse complement'
            : 'Show reverse complement (5′→3′ opposite strand)'}
        </button>

        {showRevComp && (
          <div className="mt-3 space-y-1.5 font-code text-xs">
            <div className="text-[var(--ink-muted)]">
              Original 5&apos;→3&apos;: <span className="break-all text-[var(--ink-primary)]">{seq}</span>
            </div>
            <div className="text-[var(--accent)]">
              RevComp 5&apos;→3&apos;: <span className="break-all font-medium">{metrics.revComp}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
