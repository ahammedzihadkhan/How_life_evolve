import { useEffect, useMemo, useState } from 'react';
import { Play, RotateCcw, StepForward } from 'lucide-react';

type Dir = 'diag' | 'up' | 'left' | 'none';

interface CellData {
  score: number;
  dir: Dir;
  diagVal: number;
  upVal: number;
  leftVal: number;
  isMatch: boolean;
}

export function GlobalAlignmentLab() {
  const [seqA, setSeqA] = useState('GATTACA');
  const [seqB, setSeqB] = useState('GCATGCU');
  const [matchScore, setMatchScore] = useState(2);
  const [mismatchScore, setMismatchScore] = useState(-1);
  const [gapPenalty, setGapPenalty] = useState(-2);
  const [filledCount, setFilledCount] = useState(999);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);

  const a = useMemo(() => seqA.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 9) || 'GATTACA', [seqA]);
  const b = useMemo(() => seqB.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 9) || 'GCATGC', [seqB]);

  const { matrix, pathCells, alignedA, alignedB, midLine } = useMemo(() => {
    const rows = a.length + 1;
    const cols = b.length + 1;
    const dp: CellData[][] = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({
        score: 0,
        dir: 'none' as Dir,
        diagVal: 0,
        upVal: 0,
        leftVal: 0,
        isMatch: false,
      }))
    );

    for (let i = 1; i < rows; i++) {
      dp[i][0] = { score: i * gapPenalty, dir: 'up', diagVal: 0, upVal: dp[i - 1][0].score + gapPenalty, leftVal: 0, isMatch: false };
    }
    for (let j = 1; j < cols; j++) {
      dp[0][j] = { score: j * gapPenalty, dir: 'left', diagVal: 0, upVal: 0, leftVal: dp[0][j - 1].score + gapPenalty, isMatch: false };
    }

    for (let i = 1; i < rows; i++) {
      for (let j = 1; j < cols; j++) {
        const isMatch = a[i - 1] === b[j - 1];
        const diagVal = dp[i - 1][j - 1].score + (isMatch ? matchScore : mismatchScore);
        const upVal = dp[i - 1][j].score + gapPenalty;
        const leftVal = dp[i][j - 1].score + gapPenalty;
        const best = Math.max(diagVal, upVal, leftVal);
        const dir: Dir = best === diagVal ? 'diag' : best === upVal ? 'up' : 'left';
        dp[i][j] = { score: best, dir, diagVal, upVal, leftVal, isMatch };
      }
    }

    const path = new Set<string>();
    let i = rows - 1;
    let j = cols - 1;
    let alA = '';
    let alB = '';
    let mid = '';
    while (i > 0 || j > 0) {
      path.add(`${i},${j}`);
      const d = dp[i][j].dir;
      if (i > 0 && j > 0 && d === 'diag') {
        alA = a[i - 1] + alA;
        alB = b[j - 1] + alB;
        mid = (a[i - 1] === b[j - 1] ? '|' : '·') + mid;
        i--;
        j--;
      } else if (i > 0 && (d === 'up' || j === 0)) {
        alA = a[i - 1] + alA;
        alB = '-' + alB;
        mid = ' ' + mid;
        i--;
      } else {
        alA = '-' + alA;
        alB = b[j - 1] + alB;
        mid = ' ' + mid;
        j--;
      }
    }
    path.add('0,0');

    return { matrix: dp, pathCells: path, alignedA: alA, alignedB: alB, midLine: mid };
  }, [a, b, matchScore, mismatchScore, gapPenalty]);

  const totalInternal = a.length * b.length;
  const clampedFilled = Math.min(filledCount, totalInternal);
  const isComplete = clampedFilled >= totalInternal;

  useEffect(() => {
    if (!isPlaying) return;
    const t = window.setInterval(() => {
      setFilledCount((prev) => {
        if (prev + 1 >= totalInternal) {
          setIsPlaying(false);
          return totalInternal;
        }
        return prev + 1;
      });
    }, 110);
    return () => window.clearInterval(t);
  }, [isPlaying, totalInternal]);

  const activeInspect = selectedCell ?? [a.length, b.length];
  const inspCell = matrix[activeInspect[0]]?.[activeInspect[1]];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              Sequence 1 (vertical)
            </label>
            <input
              type="text"
              value={seqA}
              onChange={(e) => {
                setSeqA(e.target.value);
                setSelectedCell(null);
              }}
              className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs uppercase text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              Sequence 2 (horizontal)
            </label>
            <input
              type="text"
              value={seqB}
              onChange={(e) => {
                setSeqB(e.target.value);
                setSelectedCell(null);
              }}
              className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs uppercase text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="surface-raised grid grid-cols-1 gap-2.5 rounded-[12px] p-3 sm:grid-cols-3">
          <div>
            <div className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
              Match: +{matchScore}
            </div>
            <input type="range" min={1} max={5} value={matchScore} onChange={(e) => setMatchScore(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          </div>
          <div>
            <div className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
              Mismatch: {mismatchScore}
            </div>
            <input type="range" min={-4} max={0} value={mismatchScore} onChange={(e) => setMismatchScore(Number(e.target.value))} className="w-full accent-[var(--semantic-warn)]" />
          </div>
          <div>
            <div className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
              Gap: {gapPenalty}
            </div>
            <input type="range" min={-5} max={-1} value={gapPenalty} onChange={(e) => setGapPenalty(Number(e.target.value))} className="w-full accent-[var(--semantic-neg)]" />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (isComplete) setFilledCount(0);
            setIsPlaying((p) => !p);
          }}
          className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)] hover:opacity-90"
        >
          <Play className="h-4 w-4" strokeWidth={1.5} />
          <span>{isPlaying ? 'Pause' : 'Animate fill'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsPlaying(false);
            setFilledCount((prev) => (prev >= totalInternal ? 1 : prev + 1));
          }}
          className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <StepForward className="h-4 w-4" strokeWidth={1.5} />
          <span>Step +1 cell</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsPlaying(false);
            setFilledCount(totalInternal);
          }}
          className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          Fill all
        </button>

        <button
          type="button"
          onClick={() => {
            setIsPlaying(false);
            setFilledCount(0);
          }}
          className="btn-transition surface-raised inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
          <span>Clear</span>
        </button>
      </div>

      <div className="surface-card overflow-x-auto rounded-[12px] p-3">
        <table className="mx-auto border-collapse font-code text-xs">
          <thead>
            <tr>
              <th className="h-9 w-9" />
              <th className="h-9 w-11 text-[var(--ink-muted)]">–</th>
              {b.split('').map((ch, j) => (
                <th key={j} className="h-9 w-11 font-medium text-[var(--accent)]">
                  {ch}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={i}>
                <th className="h-11 w-9 font-medium text-[var(--semantic-warn)]">
                  {i === 0 ? '–' : a[i - 1]}
                </th>
                {row.map((cell, j) => {
                  const seqIdx = i > 0 && j > 0 ? (i - 1) * b.length + (j - 1) : -1;
                  const visible = seqIdx === -1 || seqIdx < clampedFilled;
                  const onPath = isComplete && pathCells.has(`${i},${j}`);
                  const isSelected = activeInspect[0] === i && activeInspect[1] === j;
                  const arrow =
                    cell.dir === 'diag' ? '↖' : cell.dir === 'up' ? '↑' : cell.dir === 'left' ? '←' : '';

                  return (
                    <td key={j} className="p-0.5">
                      <button
                        type="button"
                        onClick={() => setSelectedCell([i, j])}
                        className={`btn-transition relative flex h-11 w-11 flex-col items-center justify-center rounded-[8px] border text-xs font-medium tabular-nums ${onPath
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                          : isSelected
                            ? 'border-amber-500 bg-amber-500/15 text-[var(--ink-primary)]'
                            : 'surface-raised text-[var(--ink-primary)] hover:border-[var(--accent)]'
                          }`}
                      >
                        {visible ? (
                          <>
                            <span className="text-[9px] leading-none opacity-75">{arrow}</span>
                            <span>{cell.score}</span>
                          </>
                        ) : (
                          <span className="opacity-25">·</span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="surface-raised rounded-[12px] p-4 text-xs">
          <div className="mb-1.5 font-medium text-[var(--ink-primary)] tabular-nums">
            Cell ({activeInspect[0]}, {activeInspect[1]}) breakdown
          </div>
          {inspCell && activeInspect[0] > 0 && activeInspect[1] > 0 ? (
            <div className="space-y-1 font-code text-[var(--ink-secondary)]">
              <div>
                ↖ Diagonal ({a[activeInspect[0] - 1]} vs {b[activeInspect[1] - 1]}):{' '}
                <span className="font-medium text-[var(--ink-primary)]">{inspCell.diagVal}</span>
              </div>
              <div>
                ↑ Up (gap): <span className="font-medium text-[var(--ink-primary)]">{inspCell.upVal}</span>
              </div>
              <div>
                ← Left (gap): <span className="font-medium text-[var(--ink-primary)]">{inspCell.leftVal}</span>
              </div>
              <div className="pt-1 font-sans font-medium text-[var(--accent)]">
                Winner (max) = {inspCell.score}
              </div>
            </div>
          ) : (
            <div className="text-[var(--ink-muted)]">
              Click any interior cell to inspect its 3 candidate scores.
            </div>
          )}
        </div>

        <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--accent)]">
            <span>Optimal global alignment (traceback)</span>
            <span className="tabular-nums">Score: {matrix[a.length][b.length].score}</span>
          </div>
          <pre className="font-code text-sm leading-snug tracking-widest text-[var(--ink-primary)]">
            {`${alignedA}\n${midLine}\n${alignedB}`}
          </pre>
        </div>
      </div>
    </div>
  );
}
