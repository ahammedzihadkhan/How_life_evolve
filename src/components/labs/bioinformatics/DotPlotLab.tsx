import { useEffect, useMemo, useRef, useState } from 'react';

const PRESETS = [
  {
    id: 'identical',
    label: 'Identical (Main Diagonal)',
    seqX: 'ATGCTAGCATCGATCGATGC',
    seqY: 'ATGCTAGCATCGATCGATGC',
    note: 'Identical sequences produce an unbroken diagonal line from top-left to bottom-right.',
  },
  {
    id: 'indel',
    label: 'Indel (Shifted Diagonal)',
    seqX: 'ATGCTAGCATCGATCGATGC',
    seqY: 'ATGCTAGCAAAAATCGATCGATGC',
    note: 'An insertion/deletion shifts the remaining diagonal horizontally or vertically.',
  },
  {
    id: 'inversion',
    label: 'Inversion (Anti-Diagonal)',
    seqX: 'ATGCGGGGAAAATTTTCCCC',
    seqY: 'ATGCCCCCAAAATTTTGGGG',
    note: 'An inverted segment reverses direction and appears as an anti-diagonal line.',
  },
  {
    id: 'repeat',
    label: 'Tandem Repeats (Parallel Bands)',
    seqX: 'ATGCATGCATGCATGCATGC',
    seqY: 'ATGCATGCATGCATGCATGC',
    note: 'Repeated motifs create parallel diagonals offset from the main line.',
  },
];

export function DotPlotLab() {
  const [presetId, setPresetId] = useState(PRESETS[1].id);
  const [seqX, setSeqX] = useState(PRESETS[1].seqX);
  const [seqY, setSeqY] = useState(PRESETS[1].seqY);
  const [windowSize, setWindowSize] = useState(3);
  const [threshold, setThreshold] = useState(3);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    subX: string;
    subY: string;
    matches: number;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const cleanX = useMemo(() => seqX.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 32) || 'ATGC', [seqX]);
  const cleanY = useMemo(() => seqY.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 32) || 'ATGC', [seqY]);
  const effectiveT = Math.min(threshold, windowSize);

  const dotMatrix = useMemo(() => {
    const rows = cleanY.length;
    const cols = cleanX.length;
    const matrix: { isDot: boolean; matches: number }[][] = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({ isDot: false, matches: 0 }))
    );

    const half = Math.floor(windowSize / 2);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let matches = 0;
        let valid = 0;
        for (let k = -half; k <= half; k++) {
          if (windowSize % 2 === 0 && k === half) continue;
          const rr = r + k;
          const cc = c + k;
          if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
            valid++;
            if (cleanY[rr] === cleanX[cc]) matches++;
          }
        }
        matrix[r][c] = { isDot: valid >= effectiveT && matches >= effectiveT, matches };
      }
    }
    return matrix;
  }, [cleanX, cleanY, windowSize, effectiveT]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 340;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, size, size);

    const pad = 26;
    const gridW = size - pad - 10;
    const gridH = size - pad - 10;
    const cellW = gridW / cleanX.length;
    const cellH = gridH / cleanY.length;

    ctx.font = '500 10px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    cleanX.split('').forEach((ch, c) => {
      ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
      ctx.fillText(ch, pad + c * cellW + cellW / 2, 13);
    });
    cleanY.split('').forEach((ch, r) => {
      ctx.fillStyle = isDark ? '#a8a49c' : '#57554e';
      ctx.fillText(ch, 13, pad + r * cellH + cellH / 2);
    });

    for (let r = 0; r < cleanY.length; r++) {
      for (let c = 0; c < cleanX.length; c++) {
        const x = pad + c * cellW;
        const y = pad + r * cellH;
        ctx.strokeStyle = isDark ? 'rgba(168,164,156,0.14)' : 'rgba(120,117,110,0.16)';
        ctx.strokeRect(x, y, cellW, cellH);

        if (dotMatrix[r][c].isDot) {
          ctx.fillStyle = isDark ? '#4cc38a' : '#1b6b56';
          ctx.beginPath();
          ctx.arc(x + cellW / 2, y + cellH / 2, Math.max(2.5, Math.min(cellW, cellH) * 0.34), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (hoverInfo) {
      ctx.strokeStyle = isDark ? '#fbbf24' : '#b45309';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad + hoverInfo.x * cellW, pad + hoverInfo.y * cellH, cellW, cellH);
    }
  }, [cleanX, cleanY, dotMatrix, hoverInfo]);

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) * 340) / rect.width;
    const py = ((e.clientY - rect.top) * 340) / rect.height;
    const pad = 26;
    const gridW = 340 - pad - 10;
    const c = Math.floor(((px - pad) / gridW) * cleanX.length);
    const r = Math.floor(((py - pad) / gridW) * cleanY.length);
    if (c >= 0 && c < cleanX.length && r >= 0 && r < cleanY.length) {
      const half = Math.floor(windowSize / 2);
      setHoverInfo({
        x: c,
        y: r,
        subX: cleanX.slice(Math.max(0, c - half), c + half + 1),
        subY: cleanY.slice(Math.max(0, r - half), r + half + 1),
        matches: dotMatrix[r][c].matches,
      });
    } else {
      setHoverInfo(null);
    }
  }

  const activePreset = PRESETS.find((p) => p.id === presetId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setPresetId(p.id);
              setSeqX(p.seqX);
              setSeqY(p.seqY);
              setHoverInfo(null);
            }}
            className={`btn-transition min-h-9 rounded-[8px] border px-3 py-1.5 text-xs font-medium ${presetId === p.id
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'surface-card text-[var(--ink-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]'
              }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[350px_1fr]">
        <div className="surface-card mx-auto w-full max-w-[340px] rounded-[12px] p-2">
          <canvas
            ref={canvasRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverInfo(null)}
            className="block aspect-square w-full cursor-crosshair"
          />
        </div>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Horizontal sequence X
              </label>
              <input
                type="text"
                value={seqX}
                onChange={(e) => setSeqX(e.target.value)}
                className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Vertical sequence Y
              </label>
              <input
                type="text"
                value={seqY}
                onChange={(e) => setSeqY(e.target.value)}
                className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="surface-raised space-y-3 rounded-[12px] p-4">
            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Window size (W)</span>
                <span className="font-medium text-[var(--accent)] tabular-nums">
                  {windowSize}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={7}
                step={2}
                value={windowSize}
                onChange={(e) => {
                  const nextW = Number(e.target.value);
                  setWindowSize(nextW);
                  if (threshold > nextW) setThreshold(nextW);
                }}
                className="w-full accent-[var(--accent)]"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
                <span>Stringency threshold (T / W)</span>
                <span className="font-medium text-[var(--semantic-warn)] tabular-nums">
                  {effectiveT} / {windowSize}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={windowSize}
                value={effectiveT}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-[var(--semantic-warn)]"
              />
            </div>
          </div>

          {activePreset && (
            <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3.5 text-xs leading-relaxed text-[var(--ink-primary)]">
              <span className="font-medium text-[var(--accent)]">Pattern signature:</span>{' '}
              {activePreset.note}
            </div>
          )}

          <div className="surface-card rounded-[12px] p-3.5 text-xs">
            {hoverInfo ? (
              <div className="space-y-1">
                <div className="font-medium text-[var(--ink-primary)] tabular-nums">
                  Cell (X={hoverInfo.x + 1}, Y={hoverInfo.y + 1})
                </div>
                <div className="font-code text-[var(--ink-secondary)]">
                  Window X: {hoverInfo.subX} | Window Y: {hoverInfo.subY}
                </div>
                <div className="font-medium text-[var(--accent)] tabular-nums">
                  Matches: {hoverInfo.matches} / {windowSize}
                </div>
              </div>
            ) : (
              <span className="text-[var(--ink-muted)]">
                Hover over any grid cell to inspect the window match score.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
