import { useEffect, useMemo, useRef, useState } from 'react';

const SAMPLE_DNA = 'AAATTTAAAGCGCGCGGCCGGCCGCGAATTTTATATATGGGCGCGCCGCGAAATT';

const STATES = [
  { id: 0, name: 'Intergenic (AT-rich)', short: 'I', color: '#78756e' },
  { id: 1, name: 'Exon (GC-rich)', short: 'E', color: '#1b6b56' },
  { id: 2, name: 'Intron (AT-biased)', short: 'N', color: '#b45309' },
] as const;

export function HmmViterbiLab() {
  const [seq, setSeq] = useState(SAMPLE_DNA);
  const [stayProb, setStayProb] = useState(0.88);
  const [exonGcBias, setExonGcBias] = useState(0.76);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const cleanSeq = useMemo(() => seq.toUpperCase().replace(/[^ATGC]/g, '').slice(0, 60) || 'ATGC', [seq]);

  const viterbi = useMemo(() => {
    const T = cleanSeq.length;
    const stay = stayProb;
    const leave = (1 - stay) / 2;

    const trans: number[][] = [
      [stay, leave, leave],
      [leave, stay, leave],
      [leave, leave, stay],
    ];

    const emitProb = (state: number, base: string): number => {
      const isGC = base === 'G' || base === 'C';
      if (state === 1) return isGC ? exonGcBias / 2 : (1 - exonGcBias) / 2;
      if (state === 0) return isGC ? 0.14 : 0.36;
      return isGC ? 0.18 : 0.32;
    };

    const V: number[][] = Array.from({ length: 3 }, () => Array(T).fill(-Infinity));
    const back: number[][] = Array.from({ length: 3 }, () => Array(T).fill(0));

    for (let s = 0; s < 3; s++) {
      V[s][0] = Math.log(1 / 3) + Math.log(emitProb(s, cleanSeq[0]));
    }

    for (let t = 1; t < T; t++) {
      for (let s = 0; s < 3; s++) {
        let bestVal = -Infinity;
        let bestPrev = 0;
        for (let prev = 0; prev < 3; prev++) {
          const val = V[prev][t - 1] + Math.log(trans[prev][s]);
          if (val > bestVal) {
            bestVal = val;
            bestPrev = prev;
          }
        }
        V[s][t] = bestVal + Math.log(emitProb(s, cleanSeq[t]));
        back[s][t] = bestPrev;
      }
    }

    const path = Array(T).fill(0);
    let bestLast = 0;
    for (let s = 1; s < 3; s++) {
      if (V[s][T - 1] > V[bestLast][T - 1]) bestLast = s;
    }
    path[T - 1] = bestLast;
    for (let t = T - 1; t > 0; t--) {
      path[t - 1] = back[path[t]][t];
    }

    return { V, path, T };
  }, [cleanSeq, stayProb, exonGcBias]);

  useEffect(() => {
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

    const padL = 78;
    const padR = 16;
    const plotW = width - padL - padR;
    const T = viterbi.T;
    const stepX = T > 1 ? plotW / (T - 1) : plotW;
    const rowY = [65, 118, 171];

    ctx.font = '500 11px IBM Plex Sans, sans-serif';
    ctx.textBaseline = 'middle';
    STATES.forEach((st, idx) => {
      ctx.fillStyle = st.id === 1 && isDark ? '#4cc38a' : st.color;
      ctx.fillText(`${st.short} (${st.name.split(' ')[0]})`, 8, rowY[idx]);

      ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.14)' : 'rgba(120,117,110,0.16)';
      ctx.beginPath();
      ctx.moveTo(padL, rowY[idx]);
      ctx.lineTo(padL + plotW, rowY[idx]);
      ctx.stroke();
    });

    ctx.font = '500 10px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    for (let t = 0; t < T; t++) {
      const x = padL + t * stepX;
      const base = cleanSeq[t];
      const isGC = base === 'G' || base === 'C';
      ctx.fillStyle = isGC ? (isDark ? '#4cc38a' : '#1b6b56') : isDark ? '#a8a49c' : '#78756e';
      ctx.fillText(base, x, 20);

      const st = viterbi.path[t];
      ctx.fillStyle = st === 1 ? (isDark ? '#4cc38a' : '#1b6b56') : st === 2 ? '#d97706' : '#78756e';
      ctx.fillRect(x - Math.max(2, stepX * 0.4), 30, Math.max(4, stepX * 0.8), 7);
    }

    ctx.beginPath();
    for (let t = 0; t < T; t++) {
      const x = padL + t * stepX;
      const y = rowY[viterbi.path[t]];
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = isDark ? '#fbbf24' : '#b45309';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    for (let t = 0; t < T; t++) {
      const x = padL + t * stepX;
      for (let s = 0; s < 3; s++) {
        const active = viterbi.path[t] === s;
        ctx.beginPath();
        ctx.arc(x, rowY[s], active ? 4.2 : 2.1, 0, Math.PI * 2);
        ctx.fillStyle = active
          ? isDark
            ? '#fbbf24'
            : '#b45309'
          : isDark
            ? 'rgba(168,164,156,0.35)'
            : 'rgba(120,117,110,0.3)';
        ctx.fill();
      }
    }
  }, [cleanSeq, viterbi]);

  function toggleRegion(idx: number) {
    const arr = cleanSeq.split('');
    arr[idx] = arr[idx] === 'G' || arr[idx] === 'C' ? 'A' : 'G';
    setSeq(arr.join(''));
  }

  const exonCount = viterbi.path.filter((s) => s === 1).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="surface-raised rounded-[12px] p-3.5">
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Sticky self-transition probability (P)</span>
            <span className="text-[var(--accent)] tabular-nums">
              {(stayProb * 100).toFixed(0)}%
            </span>
          </div>
          <input type="range" min={0.55} max={0.97} step={0.02} value={stayProb} onChange={(e) => setStayProb(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </div>

        <div className="surface-raised rounded-[12px] p-3.5">
          <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
            <span>Exon GC emission bias</span>
            <span className="text-[var(--semantic-warn)] tabular-nums">
              {(exonGcBias * 100).toFixed(0)}%
            </span>
          </div>
          <input type="range" min={0.54} max={0.92} step={0.02} value={exonGcBias} onChange={(e) => setExonGcBias(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-xs text-[var(--ink-secondary)]">
          Click any nucleotide below to flip A/T ↔ G/C and watch the Viterbi path recalculate:
        </div>
        <div className="flex flex-wrap gap-1 font-code">
          {cleanSeq.split('').map((b, idx) => {
            const st = viterbi.path[idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleRegion(idx)}
                className={`btn-transition h-7 w-6 rounded-[4px] border text-[11px] font-medium ${st === 1
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'surface-card text-[var(--ink-secondary)] hover:border-[var(--accent)]'
                  }`}
              >
                {b}
              </button>
            );
          })}
        </div>
      </div>

      <div className="surface-card rounded-[12px] p-3">
        <canvas ref={canvasRef} className="block h-[220px] w-full" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-3 text-xs">
        <span className="prose-reading text-[var(--ink-primary)]">
          Decoded coding exon length: <strong className="font-medium tabular-nums text-[var(--accent)]">{exonCount}</strong> /{' '}
          <strong className="font-medium tabular-nums">{viterbi.T}</strong> bp
        </span>
        <button
          type="button"
          onClick={() => setSeq(SAMPLE_DNA)}
          className="btn-transition surface-card rounded-[8px] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          Reset sample DNA
        </button>
      </div>
    </div>
  );
}
