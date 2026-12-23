import { useEffect, useMemo, useState } from 'react';
import { useInViewport } from '../../../hooks/useInViewport';
import { Globe, Play, RotateCcw, StepForward } from 'lucide-react';
import { computeAlignment, type AlignRes } from '../../../db/computeClient';
import { DrilldownInspector, type DrilldownPayload } from '../../DrilldownInspector';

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
  const { ref: viewRef, isInView } = useInViewport<HTMLDivElement>();
  const [seqA, setSeqA] = useState('GATTACA');
  const [seqB, setSeqB] = useState('GCATGCU');
  const [matchScore, setMatchScore] = useState(2);
  const [mismatchScore, setMismatchScore] = useState(-1);
  const [gapPenalty, setGapPenalty] = useState(-2);
  const [filledCount, setFilledCount] = useState(999);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [apiAlign, setApiAlign] = useState<AlignRes | null>(null);
  const [apiBusy, setApiBusy] = useState(false);
  const [apiStatusNote, setApiStatusNote] = useState<string | null>(null);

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
    if (!isPlaying || !isInView) return;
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
  }, [isPlaying, isInView, totalInternal]);

  const activeInspect = selectedCell ?? [a.length, b.length];
  const inspCell = matrix[activeInspect[0]]?.[activeInspect[1]];

  const runFastApiVerify = async () => {
    setApiBusy(true);
    setApiStatusNote(null);
    const res = await computeAlignment({
      seq1: a,
      seq2: b,
      mode: 'global',
      scoring: 'dna',
      match: matchScore,
      mismatch: mismatchScore,
      gap: gapPenalty,
    });
    setApiBusy(false);
    if (res.ok && res.data) {
      setApiAlign(res.data);
      setApiStatusNote(
        `FastAPI verified: score ${res.data.score}, identity ${res.data.identityPct.toFixed(1)}%`
      );
    } else {
      setApiAlign(null);
      setApiStatusNote('FastAPI backend offline; showing exact local client DP matrix.');
    }
  };

  const cellDrilldown: DrilldownPayload = useMemo(() => {
    const [ci, cj] = activeInspect;
    if (ci > 0 && cj > 0 && inspCell) {
      const chA = a[ci - 1];
      const chB = b[cj - 1];
      const subScore = inspCell.isMatch ? matchScore : mismatchScore;
      const diagParent = matrix[ci - 1][cj - 1].score;
      const upParent = matrix[ci - 1][cj].score;
      const leftParent = matrix[ci][cj - 1].score;
      const apiProv = apiAlign?.provenance?.[ci]?.[cj] ?? null;

      return {
        badge: `DP Cell (${ci}, ${cj})`,
        computeSource: apiAlign ? 'fastapi' : 'local',
        title: `Recurrence Breakdown for (${chA} vs ${chB})`,
        subtitle: `Click any cell in the matrix above to inspect its 3 parent receptive-field cells highlighted in amber.`,
        latex: `M(${ci},${cj}) = \\max\\Big(\\underbrace{${diagParent} + (${subScore})}_{\\text{diag}},\\; \\underbrace{${upParent} + (${gapPenalty})}_{\\text{up}},\\; \\underbrace{${leftParent} + (${gapPenalty})}_{\\text{left}}\\Big) = ${inspCell.score}`,
        terms: [
          {
            label: `Diagonal (${chA} vs ${chB})`,
            value: `${diagParent} + (${subScore}) = ${inspCell.diagVal}`,
            note: inspCell.isMatch ? 'Character match' : 'Substitution mismatch',
            isWinner: inspCell.dir === 'diag',
          },
          {
            label: `Up (gap in Seq 2)`,
            value: `${upParent} + (${gapPenalty}) = ${inspCell.upVal}`,
            note: `Aligns ${chA} with gap -`,
            isWinner: inspCell.dir === 'up',
          },
          {
            label: `Left (gap in Seq 1)`,
            value: `${leftParent} + (${gapPenalty}) = ${inspCell.leftVal}`,
            note: `Aligns - with ${chB}`,
            isWinner: inspCell.dir === 'left',
          },
        ],
        summary: `Needleman-Wunsch chooses the highest of the 3 predecessor transitions into cell (${ci}, ${cj}), recording pointer "${inspCell.dir}" for traceback.`,
        footnote: apiProv
          ? `Python FastAPI cross-check: chosen=${apiProv.chosen}, sub=${apiProv.subScore}`
          : undefined,
      };
    }

    return {
      badge: `Boundary Cell (${ci}, ${cj})`,
      computeSource: apiAlign ? 'fastapi' : 'local',
      title: `Initialization Edge Cell (${ci}, ${cj})`,
      latex: `M(${ci},${cj}) = ${ci > 0 ? ci : cj} \\times (${gapPenalty}) = ${inspCell?.score ?? 0}`,
      summary:
        'Boundary cells represent pure leading gaps before the first interior match comparison. Click any interior cell to inspect its 3 candidate predecessor transitions.',
    };
  }, [activeInspect, inspCell, a, b, matchScore, mismatchScore, gapPenalty, matrix, apiAlign]);

  return (
    <div ref={viewRef} className="space-y-4">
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
                setApiAlign(null);
              }}
              className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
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
                setApiAlign(null);
              }}
              className="font-code surface-card h-10 w-full rounded-[8px] px-3 text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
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

        <button
          type="button"
          disabled={apiBusy}
          onClick={runFastApiVerify}
          className="btn-transition inline-flex min-h-9 items-center gap-1.5 rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] hover:border-[var(--accent)] disabled:opacity-50"
        >
          <Globe className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>{apiBusy ? 'Verifying...' : 'Verify via FastAPI'}</span>
        </button>
      </div>

      {apiStatusNote && (
        <div className="font-code text-[11px] text-[var(--ink-muted)]">{apiStatusNote}</div>
      )}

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
                  const isParentNeighbor =
                    activeInspect[0] > 0 &&
                    activeInspect[1] > 0 &&
                    ((i === activeInspect[0] - 1 && j === activeInspect[1] - 1) ||
                      (i === activeInspect[0] - 1 && j === activeInspect[1]) ||
                      (i === activeInspect[0] && j === activeInspect[1] - 1));
                  const arrow =
                    cell.dir === 'diag' ? '↖' : cell.dir === 'up' ? '↑' : cell.dir === 'left' ? '←' : '';

                  return (
                    <td key={j} className="p-0.5">
                      <button
                        type="button"
                        onClick={() => setSelectedCell([i, j])}
                        className={`btn-transition relative flex h-11 w-11 flex-col items-center justify-center rounded-[8px] border text-xs font-medium tabular-nums ${isSelected
                          ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--ink-primary)] ring-2 ring-[var(--accent-amber)]/40'
                          : isParentNeighbor
                            ? 'border-[var(--accent-amber)]/70 bg-[var(--accent-amber-soft)]/50 text-[var(--ink-primary)]'
                            : onPath
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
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

      <DrilldownInspector payload={cellDrilldown} />

      <div className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4">
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--accent-ink)]">
          <span>Optimal global alignment (traceback)</span>
          <span className="tabular-nums">
            Score: {apiAlign ? apiAlign.score : matrix[a.length][b.length].score}
          </span>
        </div>
        <pre className="font-code text-sm leading-snug text-[var(--ink-primary)] overflow-x-auto">
          {apiAlign
            ? `${apiAlign.alignedSeq1}\n${apiAlign.midline}\n${apiAlign.alignedSeq2}`
            : `${alignedA}\n${midLine}\n${alignedB}`}
        </pre>
      </div>
    </div>
  );
}
